import { visibleCoachTournaments } from "../src/utils/coach-directory.js";
import { requireFreeSlot, checkTransition } from "./team-capacity.mjs";

import {HttpError,requireAdmin,requireManager,normalizeUsername,validUsername,validPassword,hashPassword} from "./auth.mjs";
import {withActorTransaction,lockTournament} from "./tournament-admin.mjs";
import {parsePlayer,assertRosterEditable,requiredText,ensureUniqueTeam} from "./roster.mjs";
import {parsePublicRegistration,insertRegisteredPlayer} from "./registration.mjs";
import {storeTournamentImage,decodePlayerImage} from "./media.mjs";
import {readCompetitionProfile} from "../src/utils/competition-profile.js";
import {parseResult,validateEvents} from "./competition-rules.mjs";
import {checkNotLaterRound,writeMatchResult} from "./competition.mjs";

const roles=["referee","coach"];
export function requireStaff(actor){
  if(!roles.includes(actor?.role)||actor.mustChangePassword)throw new HttpError(403,"Khu vực dành cho trọng tài hoặc HLV.");
}
export function staffRole(value){if(!roles.includes(value))throw new HttpError(400,"Vai trò không hợp lệ.");return value;}
const id=value=>{if(typeof value!=="string"||!/^[-A-Za-z0-9_]{1,100}$/.test(value))throw new HttpError(400,"Mã đối tượng không hợp lệ.");return value;};
const uuid=value=>{if(typeof value!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))throw new HttpError(400,"Mã tài khoản không hợp lệ.");return value;};
async function ready(client){
  const {rows:[r]}=await client.query("SELECT to_regclass('referee_assignments') IS NOT NULL AND to_regclass('coach_assignments') IS NOT NULL AND to_regclass('match_reports') IS NOT NULL AND to_regclass('match_lineups') IS NOT NULL AS ready");
  if(!r?.ready)throw new HttpError(409,"Cần chạy npm run db:setup trên database đang kết nối để bật phân quyền mở rộng.");
}
async function audit(c,a,tid,action,entity,details={}){
  await c.query("INSERT INTO audit_logs(user_id,tournament_id,action,entity_id,details) VALUES($1,$2,$3,$4,$5::jsonb)",[a.id,tid,"staff."+action,entity,JSON.stringify(details)]);
}
async function lockStaffTournament(c,tid){
  const {rows:[t]}=await c.query("SELECT id,name,season,status,is_demo,is_published,registration_online,max_teams,competition_profile FROM tournaments WHERE id=$1 FOR UPDATE",[id(tid)]);
  if(!t)throw new HttpError(404,"Không tìm thấy giải.");
  return t;
}
function editable(t){if(t.is_demo||t.status==="completed")throw new HttpError(409,"Giải minh họa hoặc đã kết thúc, chỉ xem dữ liệu.");}
async function findMatch(c,tid,mid){
  const {rows:[m]}=await c.query("SELECT * FROM matches WHERE tournament_id=$1 AND id=$2",[tid,id(mid)]);
  if(!m)throw new HttpError(404,"Không tìm thấy trận trong giải.");return m;
}
async function matchPlayers(c,tid,m){
  return (await c.query("SELECT id,team_id,name,jersey_number,position FROM players WHERE tournament_id=$1 AND team_id IN ($2,$3) ORDER BY team_id,jersey_number",[tid,m.home_team_id,m.away_team_id])).rows;
}
async function assignment(c,actor,tid,target){
  requireStaff(actor);
  const sql=actor.role==="referee"
    ?"SELECT 1 FROM referee_assignments WHERE tournament_id=$1 AND match_id=$2 AND user_id=$3"
    :"SELECT 1 FROM coach_assignments WHERE tournament_id=$1 AND team_id=$2 AND user_id=$3";
  if(!(await c.query(sql,[tid,id(target),actor.id])).rowCount)throw new HttpError(403,"Bạn không được phân công đối tượng này.");
}
export function validateLineup(starters,subs,players,side){
  if(!Number.isInteger(side)||side<2||side>11)throw new HttpError(409,"BTC cần cấu hình số cầu thủ trên sân trước khi đăng ký đội hình.");
  if(!Array.isArray(starters)||!Array.isArray(subs)||starters.length!==side||starters.length+subs.length>32)throw new HttpError(400,"Đội hình chính phải đủ "+side+" người, tổng tối đa 32.");
  const all=[...starters,...subs],allowed=new Set(players.map(p=>p.id));
  if(new Set(all).size!==all.length||all.some(p=>!allowed.has(p)))throw new HttpError(400,"Cầu thủ trùng hoặc không thuộc đội.");
  return [...starters.map(playerId=>({playerId,isStarter:true})),...subs.map(playerId=>({playerId,isStarter:false}))];
}
export function validateReport(m,body,players){
  if(m.status==="finished")throw new HttpError(409,"Trận đã có kết quả chính thức.");
  const result=parseResult(m,{...body,status:"finished"});
  const checked=validateEvents(m,result,body.events,players);
  const notes=parseReportNotes(body.notes);
  return {payload:{status:"finished",homeScore:result.homeScore,awayScore:result.awayScore,homePenalties:result.homePenalties,awayPenalties:result.awayPenalties,events:checked.rows.map(e=>({playerId:e.playerId,kind:e.kind,minute:e.minute})),notes},needsReview:checked.needsReview};
}
export async function getStaffManagement(pool,actor,tid){
  requireManager(actor);
  return withActorTransaction(pool,actor,async c=>{
    const t=await lockTournament(c,actor,tid);await ready(c);
    const accounts=(await c.query("SELECT u.id,u.username,u.display_name,u.role,u.is_active,u.must_change_password,EXISTS(SELECT 1 FROM tournament_memberships tm WHERE tm.tournament_id=$1 AND tm.user_id=u.id) AS in_scope FROM users u WHERE u.role IN ('referee','coach') AND ($2='admin' OR (u.role='referee' AND u.is_active) OR EXISTS(SELECT 1 FROM tournament_memberships tm WHERE tm.tournament_id=$1 AND tm.user_id=u.id)) ORDER BY u.display_name,u.id",[tid,actor.role])).rows;
    const teams=(await c.query("SELECT id,name,status FROM teams WHERE tournament_id=$1 ORDER BY name",[tid])).rows;
    const matches=(await c.query("SELECT m.id,m.round_name,m.kickoff,m.status,m.home_team_id,m.away_team_id,m.stage,h.name AS home_name,a.name AS away_name FROM matches m JOIN teams h ON h.tournament_id=m.tournament_id AND h.id=m.home_team_id JOIN teams a ON a.tournament_id=m.tournament_id AND a.id=m.away_team_id WHERE m.tournament_id=$1 ORDER BY m.kickoff,m.id",[tid])).rows;
    const players=(await c.query("SELECT id,team_id,name,jersey_number FROM players WHERE tournament_id=$1 ORDER BY jersey_number",[tid])).rows;
    const referees=(await c.query("SELECT match_id,user_id FROM referee_assignments WHERE tournament_id=$1",[tid])).rows;
    const coaches=(await c.query("SELECT team_id,user_id FROM coach_assignments WHERE tournament_id=$1",[tid])).rows;
    const reports=(await c.query("SELECT match_id,submitted_by,payload,status,revision,needs_review,review_reason,submitted_at FROM match_reports WHERE tournament_id=$1 ORDER BY submitted_at DESC",[tid])).rows;
    const lineups=(await c.query("SELECT match_id,team_id,player_id,is_starter FROM match_lineups WHERE tournament_id=$1",[tid])).rows;
    return {tournamentId:tid,status:t.status,isDemo:t.is_demo,playersPerSide:readCompetitionProfile(t.competition_profile)?.playersPerSide||null,accounts,teams,matches,players,referees,coaches,reports,lineups};
  });
}
export async function mutateStaff(pool,actor,b){
  requireManager(actor);
  try{return await withActorTransaction(pool,actor,async c=>{
    await ready(c);
    if(b.action==="set_active"||b.action==="reset_password"){
      requireAdmin(actor);
      const uid=uuid(b.userId);
      const {rows:[target]}=await c.query("SELECT id FROM users WHERE id=$1 AND role IN ('btc','referee','coach') FOR UPDATE",[uid]);
      if(!target)throw new HttpError(404,"Không tìm thấy tài khoản nhân sự.");
      if(b.action==="set_active"){
        if(typeof b.isActive!=="boolean")throw new HttpError(400,"Trạng thái không hợp lệ.");
        await c.query("UPDATE users SET is_active=$2 WHERE id=$1",[uid,b.isActive]);
      }else{
        const hash=await hashPassword(b.password);
        await c.query("UPDATE users SET password_hash=$2,must_change_password=true WHERE id=$1",[uid,hash]);
      }
      await c.query("DELETE FROM user_sessions WHERE user_id=$1",[uid]);
      await audit(c,actor,null,b.action,uid,b.action==="set_active"?{isActive:b.isActive}:{});
      return {id:uid};
    }
    const globalCoach=b.action==="create"&&b.role==="coach"&&actor.role==="admin";
    const tid=globalCoach?null:id(b.tournamentId);
    const t=globalCoach?null:await lockTournament(c,actor,tid);
    if(b.action==="create"){
      if(t)editable(t);const role=staffRole(b.role),username=normalizeUsername(b.username),name=requiredText(b.displayName,100,"Tên hiển thị");
      if(!validUsername(username)||!validPassword(b.password))throw new HttpError(400,"Tên đăng nhập hoặc mật khẩu tạm không hợp lệ.");
      const hash=await hashPassword(b.password);
      const {rows:[u]}=await c.query("INSERT INTO users(username,display_name,password_hash,role,must_change_password) VALUES($1,$2,$3,$4,true) RETURNING id",[username,name,hash,role]);
      if(tid)await c.query("INSERT INTO tournament_memberships(tournament_id,user_id) VALUES($1,$2)",[tid,u.id]);
      await audit(c,actor,tid,"create",u.id,{role});return {id:u.id};
    }
    if(b.action==="grant_referee"){
      editable(t);
      const uid=uuid(b.userId);
      const granted=await c.query(`INSERT INTO tournament_memberships(tournament_id,user_id)
        SELECT $1,id FROM users WHERE id=$2 AND role='referee' AND is_active
        ON CONFLICT DO NOTHING RETURNING user_id`,[tid,uid]);
      if(!granted.rowCount)throw new HttpError(409,"Trọng tài không hoạt động hoặc đã thuộc giải này.");
      await audit(c,actor,tid,"grant_referee",uid);
      return {id:uid};
    }
    if(["assign","unassign","revoke_scope"].includes(b.action)){
      const role=staffRole(b.role),uid=uuid(b.userId);
      const {rows:[u]}=await c.query("SELECT id,is_active FROM users WHERE id=$1 AND role=$2",[uid,role]);
      if(!u)throw new HttpError(404,"Không tìm thấy tài khoản đúng vai trò.");
      const member=(await c.query("SELECT 1 FROM tournament_memberships WHERE tournament_id=$1 AND user_id=$2",[tid,uid])).rowCount;
      if(!member&&actor.role!=="admin")throw new HttpError(403,"Tài khoản không thuộc giải được quản lý.");
      if(b.action==="revoke_scope"){
        await c.query("DELETE FROM tournament_memberships WHERE tournament_id=$1 AND user_id=$2",[tid,uid]);
        await audit(c,actor,tid,b.action,uid,{role});return {id:uid};
      }
      const table=role==="referee"?"referee_assignments":"coach_assignments",key=role==="referee"?"match_id":"team_id";
      const target=id(b.targetId);
      if(b.action==="assign"){
        editable(t);if(!u.is_active)throw new HttpError(409,"Tài khoản đã khóa.");
        if(role==="referee"){
          const m=await findMatch(c,tid,target);if(m.status==="finished")throw new HttpError(409,"Trận đã kết thúc.");
        }else{
          const {rows:[team]}=await c.query("SELECT status FROM teams WHERE tournament_id=$1 AND id=$2",[tid,target]);
          if(!team||!["approved","pending"].includes(team.status))throw new HttpError(409,"Đội không đủ điều kiện phân công.");
        }
        if(!member)await c.query("INSERT INTO tournament_memberships(tournament_id,user_id) VALUES($1,$2)",[tid,uid]);
        await c.query("INSERT INTO "+table+"(tournament_id,"+key+",user_id) VALUES($1,$2,$3) ON CONFLICT(tournament_id,"+key+") DO UPDATE SET user_id=EXCLUDED.user_id",[tid,target,uid]);
      }else await c.query("DELETE FROM "+table+" WHERE tournament_id=$1 AND "+key+"=$2 AND user_id=$3",[tid,target,uid]);
      await audit(c,actor,tid,b.action,target,{role,userId:uid});return {id:target};
    }
    if(b.action==="save_lineup"){
      editable(t);return saveLineup(c,actor,t,b);
    }
    if(b.action==="approve_report"||b.action==="reject_report"){
      editable(t);if(t.status!=="in_progress")throw new HttpError(409,"Giải chưa bắt đầu.");
      const m=await findMatch(c,tid,b.matchId);
      const {rows:[report]}=await c.query("SELECT * FROM match_reports WHERE tournament_id=$1 AND match_id=$2 FOR UPDATE",[tid,m.id]);
      if(!report||report.status!=="pending"||report.revision!==b.revision)throw new HttpError(409,"Biên bản đã thay đổi. Hãy tải lại.");
      if(m.status==="finished")throw new HttpError(409,"Trận đã có kết quả chính thức.");
      let reason="";
      if(b.action==="approve_report"){
        const matches=(await c.query("SELECT * FROM matches WHERE tournament_id=$1",[tid])).rows;
        checkNotLaterRound(m,matches);
        await writeMatchResult(c,tid,m,report.payload,await matchPlayers(c,tid,m));
      }else reason=requiredText(b.reason,300,"Lý do trả lại");
      await c.query("UPDATE match_reports SET status=$3,reviewed_by=$4,review_reason=$5,reviewed_at=now() WHERE tournament_id=$1 AND match_id=$2",[tid,m.id,b.action==="approve_report"?"approved":"rejected",actor.id,reason]);
      await audit(c,actor,tid,b.action,m.id,{revision:report.revision,reason});return {id:m.id};
    }
    throw new HttpError(400,"Thao tác nhân sự không hợp lệ.");
  });}catch(e){if(["23505","23503","23514"].includes(e.code))throw new HttpError(409,"Dữ liệu trùng hoặc vi phạm ràng buộc.");throw e;}
}
// Coach profiles use the same validation and teams/players tables as public registration.
export function parseReportNotes(value){
  if(value===undefined||value===null)return "";
  if(typeof value!=="string"||value.trim().length>1000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value))throw new HttpError(400,"Ghi chú biên bản không hợp lệ (tối đa 1000 ký tự).");
  return value.trim();
}
export function requireWorkspaceAction(actor,action){
  requireStaff(actor);
  const allowed=actor.role==="referee"?["submit_report"]:["team_register","team_edit","player_create","player_edit","player_remove"];
  if(!allowed.includes(action))throw new HttpError(403,actor.role==="referee"?"Trọng tài chỉ được gửi biên bản trận.":"HLV/Đội trưởng chỉ quản lý hồ sơ đội bóng của mình.");
}
async function assertCoachRegistrationOpen(c,t,{creating=false}={}){
  if(creating?t.status!=="registration":!["draft","registration"].includes(t.status))throw new HttpError(409,"Chỉ đăng ký hoặc sửa hồ sơ trước khi giải bắt đầu.");
  const {rows:[schedule]}=await c.query("SELECT EXISTS(SELECT 1 FROM matches WHERE tournament_id=$1) AS found",[t.id]);
  if(schedule.found)throw new HttpError(409,"Giải đã lập lịch. Hồ sơ đội đã khóa, liên hệ BTC nếu cần điều chỉnh.");
}
async function registerCoachTeam(c,actor,t,b){
  const tid=t.id;
  if(!t.is_published||!t.registration_online)throw new HttpError(409,"Giải chưa mở hoặc đã đóng đăng ký trực tuyến.");
  await assertCoachRegistrationOpen(c,t,{creating:true});
  if((await c.query("SELECT 1 FROM coach_assignments WHERE tournament_id=$1 AND user_id=$2 LIMIT 1",[tid,actor.id])).rowCount)throw new HttpError(409,"Bạn đã có đội trong giải này. Hãy quản lý hồ sơ đội hiện tại.");
  const f=parsePublicRegistration(b);
  if(!f.players.length)throw new HttpError(400,"Đăng ký ít nhất một thành viên đội bóng.");
  const max=readCompetitionProfile(t.competition_profile)?.rosterLimit||32;
  if(f.players.length>max)throw new HttpError(400,"Giải chỉ cho phép tối đa "+max+" cầu thủ.");
  const {rows:[limits]}=await c.query("SELECT count(*) FILTER(WHERE status IN ('pending','approved'))::int AS active,count(*)::int AS total FROM teams WHERE tournament_id=$1",[tid]);
  requireFreeSlot(t,limits.active);
  if(limits.total>=128)throw new HttpError(409,"Đã đạt giới hạn đăng ký. Liên hệ BTC.");
  await ensureUniqueTeam(c,tid,null,f);
  const logo=f.image?(await storeTournamentImage(c,tid,f.image)).url:"/logodoi/BTT.jpg";
  const {rows:[row]}=await c.query("INSERT INTO teams(tournament_id,name,short_name,logo,color,representative_name,contact_phone,contact_email,affiliation,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending') RETURNING id",[tid,f.name,f.shortName,logo,f.color,f.representative,f.phone,f.email,f.affiliation]);
  for(const player of f.players)await insertRegisteredPlayer(c,tid,row.id,player);
  await c.query("INSERT INTO tournament_memberships(tournament_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING",[tid,actor.id]);
  await c.query("INSERT INTO coach_assignments(tournament_id,team_id,user_id) VALUES($1,$2,$3)",[tid,row.id,actor.id]);
  await audit(c,actor,tid,"team_register",row.id,{players:f.players.length,status:"pending"});
  return {id:row.id,status:"pending"};
}
export async function getWorkspace(pool,actor){
  requireStaff(actor);
  return withActorTransaction(pool,actor,async c=>{
    await ready(c);
    if(actor.role==="coach"){
      // Visibility is broader than write access. registerCoachTeam rechecks under lock.
      const tournaments=(await c.query(`
        SELECT t.id,t.name,t.season,t.status,t.is_demo,t.is_published,t.registration_online,
               t.format,t.venue,t.organizer,t.starts_on::text,t.ends_on::text,t.competition_profile,t.max_teams,
               (SELECT count(*)::int FROM teams slot WHERE slot.tournament_id=t.id
                  AND slot.status IN ('pending','approved')) AS registered_teams,
               EXISTS(SELECT 1 FROM coach_assignments ca WHERE ca.tournament_id=t.id AND ca.user_id=$1) AS has_team,
               EXISTS(SELECT 1 FROM matches m WHERE m.tournament_id=t.id) AS has_schedule
        FROM tournaments t
        WHERE t.is_published AND NOT t.is_demo AND t.status<>'draft'
        ORDER BY CASE t.status WHEN 'registration' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END,
                 t.created_at DESC,t.id`,[actor.id])).rows;
      const teams=(await c.query("SELECT x.tournament_id,x.id,x.name,x.short_name,x.logo,x.color,x.status,x.representative_name,x.contact_phone,x.contact_email,x.affiliation,t.name AS tournament_name,t.status AS tournament_status,t.is_demo,t.competition_profile,EXISTS(SELECT 1 FROM matches m WHERE m.tournament_id=t.id) AS has_schedule FROM coach_assignments ca JOIN teams x ON x.tournament_id=ca.tournament_id AND x.id=ca.team_id JOIN tournaments t ON t.id=x.tournament_id WHERE ca.user_id=$1 ORDER BY t.name,x.name",[actor.id])).rows;
      const players=(await c.query("SELECT p.tournament_id,p.id,p.team_id,p.name,p.jersey_number,p.position,p.avatar_url FROM players p WHERE EXISTS(SELECT 1 FROM coach_assignments ca WHERE ca.user_id=$1 AND ca.tournament_id=p.tournament_id AND ca.team_id=p.team_id) ORDER BY p.jersey_number",[actor.id])).rows;
      return {role:actor.role,tournaments:visibleCoachTournaments(tournaments),teams,players,matches:[],lineups:[],reports:[]};
    }
    const tournaments=(await c.query("SELECT t.id,t.name,t.season FROM tournaments t JOIN tournament_memberships tm ON tm.tournament_id=t.id WHERE tm.user_id=$1 ORDER BY t.created_at DESC",[actor.id])).rows;
    const matches=(await c.query("SELECT m.tournament_id,m.id,m.round_name,m.kickoff,m.status,m.stage,m.home_team_id,m.away_team_id,m.home_score,m.away_score,m.venue,t.name AS tournament_name,t.status AS tournament_status,t.is_demo,h.name AS home_name,a.name AS away_name FROM matches m JOIN tournaments t ON t.id=m.tournament_id JOIN teams h ON h.tournament_id=m.tournament_id AND h.id=m.home_team_id JOIN teams a ON a.tournament_id=m.tournament_id AND a.id=m.away_team_id WHERE EXISTS(SELECT 1 FROM referee_assignments ra WHERE ra.tournament_id=m.tournament_id AND ra.match_id=m.id AND ra.user_id=$1) ORDER BY m.kickoff,m.id",[actor.id])).rows;
    const players=(await c.query("SELECT p.tournament_id,p.id,p.team_id,p.name,p.jersey_number,p.position FROM players p WHERE EXISTS(SELECT 1 FROM referee_assignments ra JOIN matches m ON m.tournament_id=ra.tournament_id AND m.id=ra.match_id WHERE ra.user_id=$1 AND m.tournament_id=p.tournament_id AND p.team_id IN(m.home_team_id,m.away_team_id)) ORDER BY p.jersey_number",[actor.id])).rows;
    const lineups=(await c.query("SELECT l.tournament_id,l.match_id,l.team_id,l.player_id,l.is_starter FROM match_lineups l WHERE EXISTS(SELECT 1 FROM referee_assignments ra WHERE ra.user_id=$1 AND ra.tournament_id=l.tournament_id AND ra.match_id=l.match_id)",[actor.id])).rows;
    const reports=(await c.query("SELECT r.tournament_id,r.match_id,r.payload,r.status,r.revision,r.needs_review,r.review_reason FROM match_reports r JOIN referee_assignments a ON a.tournament_id=r.tournament_id AND a.match_id=r.match_id WHERE a.user_id=$1",[actor.id])).rows;
    return {role:actor.role,tournaments,teams:[],matches,players,lineups,reports};
  });
}
export async function mutateWorkspace(pool,actor,b){
  requireWorkspaceAction(actor,b.action);
  try{return await withActorTransaction(pool,actor,async c=>{
    await ready(c);const tid=id(b.tournamentId),t=await lockStaffTournament(c,tid);editable(t);
    if(actor.role==="referee"){
      await assignment(c,actor,tid,b.matchId);
      if(t.status!=="in_progress")throw new HttpError(409,"Giải chưa bắt đầu.");
      const m=await findMatch(c,tid,b.matchId);
      const {rows:[old]}=await c.query("SELECT status FROM match_reports WHERE tournament_id=$1 AND match_id=$2 FOR UPDATE",[tid,m.id]);
      if(old&&old.status!=="rejected")throw new HttpError(409,"Biên bản đang chờ duyệt hoặc đã duyệt.");
      const report=validateReport(m,b,await matchPlayers(c,tid,m));
      await c.query("INSERT INTO match_reports(tournament_id,match_id,submitted_by,payload,status,needs_review) VALUES($1,$2,$3,$4::jsonb,'pending',$5) ON CONFLICT(tournament_id,match_id) DO UPDATE SET submitted_by=EXCLUDED.submitted_by,payload=EXCLUDED.payload,status='pending',needs_review=EXCLUDED.needs_review,revision=match_reports.revision+1,review_reason='',reviewed_by=NULL,reviewed_at=NULL,submitted_at=now()",[tid,m.id,actor.id,JSON.stringify(report.payload),report.needsReview]);
      await audit(c,actor,tid,"submit_report",m.id,{needsReview:report.needsReview});return {id:m.id};
    }
    if(b.action==="team_register")return registerCoachTeam(c,actor,t,b);
    const teamId=id(b.teamId);await assignment(c,actor,tid,teamId);
    const {rows:[team]}=await c.query("SELECT status,logo FROM teams WHERE tournament_id=$1 AND id=$2",[tid,teamId]);
    if(!team||!["approved","pending","rejected"].includes(team.status))throw new HttpError(409,"Đội không còn đủ điều kiện.");
    await assertCoachRegistrationOpen(c,t);
    await checkTransition(c,t,team.status,"pending");
    if(b.action==="team_edit"){
      const f=parsePublicRegistration({...b,players:[]});
      await ensureUniqueTeam(c,tid,teamId,f);
      const logo=f.image?(await storeTournamentImage(c,tid,f.image)).url:b.removeLogo===true?"/logodoi/BTT.jpg":team.logo;
      await c.query("UPDATE teams SET name=$3,short_name=$4,logo=$5,color=$6,representative_name=$7,contact_phone=$8,contact_email=$9,affiliation=$10,status='pending' WHERE tournament_id=$1 AND id=$2",[tid,teamId,f.name,f.shortName,logo,f.color,f.representative,f.phone,f.email,f.affiliation]);
      await audit(c,actor,tid,"team_edit",teamId,{status:"pending"});return {id:teamId,status:"pending"};
    }
    const players=(await c.query("SELECT id FROM players WHERE tournament_id=$1 AND team_id=$2",[tid,teamId])).rows;
    const profile=readCompetitionProfile(t.competition_profile);
    assertRosterEditable(t.status);
    let pid=b.playerId;
    if(b.action==="player_create"){
      if(players.length>=(profile?.rosterLimit||32))throw new HttpError(409,"Đã đạt giới hạn cầu thủ.");
      const p=parsePlayer(b);
      const avatarImage=decodePlayerImage(b.avatarImage);
      if(avatarImage&&b.playerConsent!==true)throw new HttpError(400,"Xác nhận quyền cung cấp và công bố ảnh cầu thủ.");
      ({rows:[{id:pid}]}=await insertRegisteredPlayer(c,tid,teamId,{...p,avatarImage}));
    }else{
      if(!players.some(p=>p.id===pid))throw new HttpError(404,"Cầu thủ không thuộc đội.");
      if(b.action==="player_remove"){
        if(players.length<=1)throw new HttpError(409,"Hồ sơ đội cần ít nhất một thành viên.");
        const {rows:[used]}=await c.query("SELECT EXISTS(SELECT 1 FROM match_events WHERE tournament_id=$1 AND player_id=$2) AS found",[tid,pid]);
        if(used.found)throw new HttpError(409,"Cầu thủ đã có sự kiện.");
        if((await c.query("SELECT 1 FROM match_lineups WHERE tournament_id=$1 AND team_id=$2 AND player_id=$3 LIMIT 1",[tid,teamId,pid])).rowCount)throw new HttpError(409,"Cầu thủ đang có trong đội hình trận. Hãy thay thế hoặc bỏ cầu thủ khỏi đội hình trước.");
        await c.query("DELETE FROM players WHERE tournament_id=$1 AND team_id=$2 AND id=$3",[tid,teamId,pid]);
      }else{
        const p=parsePlayer(b);
        const avatarImage=decodePlayerImage(b.avatarImage);
        if(avatarImage&&b.playerConsent!==true)throw new HttpError(400,"Xác nhận quyền cung cấp và công bố ảnh cầu thủ.");
        if(avatarImage&&b.removeAvatar===true)throw new HttpError(400,"Không thể vừa thay vừa gỡ ảnh.");
        if(avatarImage||b.removeAvatar===true){
          const avatar=avatarImage?(await storeTournamentImage(c,tid,avatarImage)).url:null;
          await c.query("UPDATE players SET name=$4,jersey_number=$5,position=$6,avatar_url=$7 WHERE tournament_id=$1 AND team_id=$2 AND id=$3",[tid,teamId,pid,p.name,p.number,p.position,avatar]);
        }else await c.query("UPDATE players SET name=$4,jersey_number=$5,position=$6 WHERE tournament_id=$1 AND team_id=$2 AND id=$3",[tid,teamId,pid,p.name,p.number,p.position]);
      }
    }
    await c.query("UPDATE teams SET status='pending' WHERE tournament_id=$1 AND id=$2",[tid,teamId]);
    await audit(c,actor,tid,b.action,pid,{teamId,status:"pending"});return {id:pid,status:"pending"};
  });}catch(e){if(["23505","23503","23514"].includes(e.code))throw new HttpError(409,"Dữ liệu trùng hoặc vi phạm ràng buộc.");throw e;}
}

async function saveLineup(c,actor,t,b){
  const tid=t.id,teamId=id(b.teamId);
  const {rows:[team]}=await c.query("SELECT status FROM teams WHERE tournament_id=$1 AND id=$2",[tid,teamId]);
  const m=await findMatch(c,tid,b.matchId);
  if(!team||!["registration","in_progress"].includes(t.status)||team.status!=="approved"||m.status!=="scheduled"||!m.kickoff||new Date(m.kickoff)<=new Date()||![m.home_team_id,m.away_team_id].includes(teamId))throw new HttpError(409,"Chỉ đăng ký đội hình trước giờ trận chưa thi đấu.");
  const players=(await c.query("SELECT id FROM players WHERE tournament_id=$1 AND team_id=$2",[tid,teamId])).rows;
  const rows=validateLineup(b.starters,b.substitutes,players,readCompetitionProfile(t.competition_profile)?.playersPerSide);
  await c.query("DELETE FROM match_lineups WHERE tournament_id=$1 AND match_id=$2 AND team_id=$3",[tid,m.id,teamId]);
  for(const r of rows)await c.query("INSERT INTO match_lineups(tournament_id,match_id,team_id,player_id,is_starter,submitted_by) VALUES($1,$2,$3,$4,$5,$6)",[tid,m.id,teamId,r.playerId,r.isStarter,actor.id]);
  await audit(c,actor,tid,"save_lineup",m.id,{teamId,starters:b.starters.length,substitutes:b.substitutes.length});return {id:m.id};
}
