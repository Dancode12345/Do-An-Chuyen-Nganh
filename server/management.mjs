import { HttpError, requireAdmin, validUsername, normalizeUsername, validPassword, hashPassword, requireTournamentAccess, requireManager } from "./auth.mjs";
import { mapManagedTournament,tournamentFields } from "./tournament-admin.mjs";

export async function getManagementOverview(pool,user) {
  requireManager(user);
  const {rows:tournaments}=await pool.query(
    `SELECT ${tournamentFields}, EXISTS(SELECT 1 FROM matches m WHERE m.tournament_id=t.id) AS has_schedule, (SELECT count(*)::int FROM teams slot WHERE slot.tournament_id=t.id AND slot.status IN ('pending','approved')) AS registered_teams, to_jsonb(t)->'competition_profile' AS competition_profile, (SELECT c.name FROM teams c WHERE c.tournament_id=t.id AND c.id=t.champion_team_id) AS champion_name, (SELECT c.logo FROM teams c WHERE c.tournament_id=t.id AND c.id=t.champion_team_id) AS champion_logo FROM tournaments t WHERE ($1::text='admin' OR EXISTS (SELECT 1 FROM tournament_memberships m WHERE m.tournament_id=t.id AND m.user_id=$2::uuid)) ORDER BY t.created_at DESC,t.id`,
    [user.role,user.id]
  );
  let users=[];
  if(user.role==="admin") {
    const result=await pool.query("SELECT u.id,u.username,u.display_name,u.role,u.is_active,COALESCE((to_jsonb(u)->>'must_change_password')::boolean,false) AS must_change_password,ARRAY(SELECT m.tournament_id FROM tournament_memberships m WHERE m.user_id=u.id ORDER BY m.tournament_id) AS tournament_ids FROM users u ORDER BY u.created_at,u.id");
    users=result.rows.map(u=>({id:u.id,username:u.username,displayName:u.display_name,role:u.role,isActive:u.is_active,mustChangePassword:!!u.must_change_password,tournamentIds:u.tournament_ids}));
  }
  return {tournaments:tournaments.map(t=>({...mapManagedTournament(t),hasSchedule:t.has_schedule,registeredTeams:t.registered_teams,championName:t.status==="completed"?t.champion_name||null:null,championLogo:t.status==="completed"?t.champion_logo||null:null})),users};
}
export async function createOrganizer(pool,actor,body) {
  requireAdmin(actor);
  const username=normalizeUsername(body.username);
  const name=typeof body.displayName==="string"?body.displayName.trim():"";
  if(!validUsername(username)||!name||name.length>100||!validPassword(body.password))throw new HttpError(400,"Tên đăng nhập 3–40 ký tự (a-z, 0-9, _, ., -), tên hiển thị và mật khẩu 12–128 ký tự là bắt buộc.");
  const tournamentId=body.tournamentId;
  await requireTournamentAccess(pool,actor,tournamentId);
  const passwordHash=await hashPassword(body.password);
  const client=await pool.connect();
  try {
    await client.query("BEGIN");
    const {rows:[schema]}=await client.query("SELECT to_regclass('referee_assignments') IS NOT NULL AS ready");
    const sql=schema.ready?"INSERT INTO users(username,display_name,password_hash,role,must_change_password) VALUES($1,$2,$3,'btc',true) RETURNING id,username,display_name,role":"INSERT INTO users(username,display_name,password_hash,role) VALUES($1,$2,$3,'btc') RETURNING id,username,display_name,role";
    const {rows:[u]}=await client.query(sql,[username,name,passwordHash]);
    await client.query("INSERT INTO tournament_memberships(tournament_id,user_id) VALUES($1,$2)",[tournamentId,u.id]);
    await client.query("INSERT INTO audit_logs(user_id,tournament_id,action,entity_id) VALUES($1,$2,'user.create',$3)",[actor.id,tournamentId,u.id]);
    await client.query("COMMIT");
    return {id:u.id,username:u.username,displayName:u.display_name,role:u.role};
  }catch(error){
    await client.query("ROLLBACK").catch(()=>{});
    if(error.code==="23505")throw new HttpError(409,"Tên đăng nhập đã tồn tại.");
    throw error;
  }finally{client.release();}
}
export async function updateOrganizer(pool,actor,body) {
  requireAdmin(actor);
  const id=body.userId;
  if(typeof id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw new HttpError(400,"Mã tài khoản không hợp lệ.");
  if(!["set_active","assign","unassign"].includes(body.action))throw new HttpError(400,"Thao tác không hợp lệ.");
  if(body.action==="set_active"&&typeof body.isActive!=="boolean")throw new HttpError(400,"Trạng thái tài khoản không hợp lệ.");
  if(body.action!=="set_active")await requireTournamentAccess(pool,actor,body.tournamentId);
  const client=await pool.connect();
  try{
    await client.query("BEGIN");
    const target=await client.query("SELECT id FROM users WHERE id=$1 AND role='btc' FOR UPDATE",[id]);
    if(!target.rowCount)throw new HttpError(404,"Không tìm thấy tài khoản BTC.");
    if(body.action==="set_active"){
      await client.query("UPDATE users SET is_active=$1 WHERE id=$2",[body.isActive,id]);
      if(!body.isActive)await client.query("DELETE FROM user_sessions WHERE user_id=$1",[id]);
    }else if(body.action==="assign"){
      await client.query("INSERT INTO tournament_memberships(tournament_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING",[body.tournamentId,id]);
    }else{
      await client.query("DELETE FROM tournament_memberships WHERE tournament_id=$1 AND user_id=$2",[body.tournamentId,id]);
    }
    await client.query("INSERT INTO audit_logs(user_id,tournament_id,action,entity_id,details) VALUES($1,$2,$3,$4,$5::jsonb)",[actor.id,body.action==="set_active"?null:body.tournamentId,"user."+body.action,id,JSON.stringify(body.action==="set_active"?{isActive:body.isActive}:{})]);
    await client.query("COMMIT");
    return {id};
  }catch(error){await client.query("ROLLBACK").catch(()=>{});throw error;}finally{client.release();}
}
