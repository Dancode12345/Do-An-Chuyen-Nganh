import { parseMaxTeams, countSlots } from "./team-capacity.mjs";
import { HttpError,requireAdmin,requireManager } from "./auth.mjs";
import {normalizeCompetitionProfile,readCompetitionProfile,sameCompetitionProfile} from "../src/utils/competition-profile.js";

export function parseTournamentFields(body) {
  const text=(key,max,required=false)=>{
    const raw=body[key];
    if(typeof raw!=="string")throw new HttpError(400,"Thông tin giải đấu không hợp lệ.");
    const value=raw.trim();
    if((required&&!value)||value.length>max)throw new HttpError(400,"Tên giải, mùa giải hoặc thông tin mô tả không hợp lệ.");
    return value;
  };
  const date=(value)=>{
    if(value===""||value===null||value===undefined)return null;
    if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.slice(0,4)==="0000")throw new HttpError(400,"Ngày tổ chức không hợp lệ.");
    const d=new Date(value+"T00:00:00Z");
    if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value)throw new HttpError(400,"Ngày tổ chức không hợp lệ.");
    return value;
  };
  const name=text("name",160,true),season=text("season",80,true),organizer=text("organizer",160),venue=text("venue",180);
  const format=body.format;
  if(!["round_robin","group_knockout","knockout","double_round_robin"].includes(format))throw new HttpError(400,"Thể thức thi đấu không hợp lệ.");
  const startsOn=date(body.startsOn),endsOn=date(body.endsOn);
  if(startsOn&&endsOn&&startsOn>endsOn)throw new HttpError(400,"Ngày kết thúc không được trước ngày bắt đầu.");
  let competitionProfile;
  if(Object.hasOwn(body,"competitionProfile")){
    if(body.competitionProfile===null)competitionProfile=null;
    else try{competitionProfile=normalizeCompetitionProfile(body.competitionProfile);}catch(e){throw new HttpError(400,e.message);}
  }
  return {name,season,organizer,venue,format,startsOn,endsOn,...(competitionProfile!==undefined?{competitionProfile}:{})};
}

export function nextTournamentState(current,action,matchCount=0){
  if(action==="open_registration"){
    if(current.status!=="draft")throw new HttpError(409,"Chỉ giải nháp mới có thể mở đăng ký.");
    return {...current,status:"registration"};
  }
  if(action==="publish"){
    if(current.status==="draft")throw new HttpError(409,"Hãy mở đăng ký trước khi công bố giải.");
    return {...current,is_published:true};
  }
  if(action==="unpublish")return {...current,is_published:false};
  if(action==="start"){
    if(current.status!=="registration"||matchCount<1)throw new HttpError(409,"Cần mở đăng ký và lập lịch ít nhất một trận trước khi bắt đầu giải.");
    return {...current,status:"in_progress"};
  }
  throw new HttpError(400,"Thao tác giải đấu không hợp lệ.");
}

export const tournamentFields = "id,name,season,organizer,venue,format,status,is_published,is_demo,starts_on::text,ends_on::text,champion_team_id,registration_online,max_teams";
export function mapManagedTournament(t) {
  return {maxTeams:t.max_teams??32,id:t.id,name:t.name,season:t.season,organizer:t.organizer,venue:t.venue,format:t.format,competitionProfile:readCompetitionProfile(t.competition_profile),status:t.status,isPublished:t.is_published,isDemo:t.is_demo,startsOn:t.starts_on,endsOn:t.ends_on,championTeamId:t.champion_team_id,registrationOnline:!!t.registration_online};
}

// Serialize mutations on the actor and tournament. Membership revocation locks the same user row.
export async function withActorTransaction(pool,actor,work){
  const client=await pool.connect();
  try{
    await client.query("BEGIN");
    const {rows:[active]}=await client.query("SELECT id,role,COALESCE((to_jsonb(users)->>'must_change_password')::boolean,false) AS must_change_password FROM users WHERE id=$1 AND is_active=true FOR UPDATE",[actor.id]);
    if(!active||active.role!==actor.role)throw new HttpError(401,"Phiên đăng nhập không còn hợp lệ.");
    if(active.must_change_password)throw new HttpError(403,"Cần đổi mật khẩu tạm.");
    const result=await work(client);
    await client.query("COMMIT");
    return result;
  }catch(error){await client.query("ROLLBACK").catch(()=>{});throw error;}
  finally{client.release();}
}
export async function lockTournament(client,actor,id){
  requireManager(actor);
  if(typeof id!=="string"||!/^[-A-Za-z0-9_]{1,100}$/.test(id))throw new HttpError(400,"Mã giải đấu không hợp lệ.");
  const {rows:[current]}=await client.query(`SELECT ${tournamentFields},to_jsonb(t)->'competition_profile' AS competition_profile FROM tournaments t WHERE t.id=$1 AND ($2::text='admin' OR EXISTS (SELECT 1 FROM tournament_memberships m WHERE m.tournament_id=t.id AND m.user_id=$3::uuid)) FOR UPDATE OF t`,[id,actor.role,actor.id]);
  if(!current)throw new HttpError(403,"Bạn không có quyền quản lý giải đấu này.");
  return current;
}
async function recordAudit(client,actor,id,action,details={}){
  await client.query("INSERT INTO audit_logs(user_id,tournament_id,action,entity_id,details) VALUES($1,$2,$3,$2,$4::jsonb)",[actor.id,id,"tournament."+action,JSON.stringify(details)]);
}
export async function createTournament(pool,actor,body){
  requireManager(actor);
  const f=parseTournamentFields(body);
  return withActorTransaction(pool,actor,async client=>{
    let row;
    const maxTeams=parseMaxTeams(body.maxTeams);
    const values=[f.name,f.season,f.organizer,f.venue,f.format,f.startsOn,f.endsOn,maxTeams];
    if(f.competitionProfile){
      ({rows:[row]}=await client.query(`INSERT INTO tournaments(name,season,organizer,venue,format,starts_on,ends_on,max_teams,competition_profile) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb) RETURNING ${tournamentFields},competition_profile`,[...values,JSON.stringify(f.competitionProfile)]));
    }else{
      ({rows:[row]}=await client.query(`INSERT INTO tournaments(name,season,organizer,venue,format,starts_on,ends_on,max_teams) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING ${tournamentFields}`,values));
    }
    if(actor.role==="btc")await client.query("INSERT INTO tournament_memberships(tournament_id,user_id) VALUES($1,$2)",[row.id,actor.id]);
    await recordAudit(client,actor,row.id,"create",{maxTeams,format:f.format,competitionProfile:f.competitionProfile||null});
    return mapManagedTournament(row);
  });
}
export async function updateTournament(pool,actor,body){
  const action=body.action,id=body.tournamentId;
  if(action==="mark_demo")requireAdmin(actor);
  if(!["delete","edit","open_registration","publish","unpublish","start","mark_demo","registration_enable","registration_disable"].includes(action))throw new HttpError(400,"Thao tác giải đấu không hợp lệ.");
  return withActorTransaction(pool,actor,async client=>{
    const current=await lockTournament(client,actor,id);
    if(action==="delete"){
      if(typeof body.confirmName!=="string" || body.confirmName.trim()!==current.name.trim()
        || body.confirmSeason!==current.season || body.confirmStatus!==current.status){
        throw new HttpError(409,"Tên xác nhận không khớp hoặc giải đã thay đổi. Hãy tải lại và kiểm tra giải.");
      }
      // Audit survives the cascade via entity_id and ON DELETE SET NULL.
      await recordAudit(client,actor,id,"delete",{name:current.name,season:current.season,status:current.status});
      const result=await client.query("DELETE FROM tournaments WHERE id=$1 RETURNING id",[id]);
      if(result.rowCount!==1)throw new HttpError(409,"Không thể xóa giải. Hãy tải lại danh sách.");
      return {id,deleted:true};
    }
    let row;
    if(action==="registration_enable"||action==="registration_disable"){
      const enable=action==="registration_enable";
      if(enable){
        if(current.status!=="registration"||!current.is_published||current.is_demo)throw new HttpError(409,"Chỉ bật đăng ký trực tuyến cho giải thật, đã công bố và đang mở đăng ký.");
        const {rows:[schedule]}=await client.query("SELECT EXISTS(SELECT 1 FROM matches WHERE tournament_id=$1) AS found",[id]);
        if(schedule.found)throw new HttpError(409,"Giải đã lập lịch, không nhận thêm đội.");
      }
      ({rows:[row]}=await client.query(`UPDATE tournaments SET registration_online=$2 WHERE id=$1 RETURNING ${tournamentFields}`,[id,enable]));
    }else if(action==="mark_demo"){
      if(current.status!=="completed")throw new HttpError(409,"Chỉ đánh dấu minh họa sau khi giải kết thúc.");
      ({rows:[row]}=await client.query(`UPDATE tournaments SET is_demo=true,is_published=false,registration_online=false WHERE id=$1 RETURNING ${tournamentFields}`,[id]));
    }else if(action==="edit"){
      if(current.status==="completed")throw new HttpError(409,"Giải đã kết thúc, không thể sửa thông tin thông thường.");
      const f=parseTournamentFields(body);
      const maxTeams=body.maxTeams===undefined?(current.max_teams??32):parseMaxTeams(body.maxTeams);
      if(maxTeams!==(current.max_teams??32)){
        if(current.status==="in_progress")throw new HttpError(409,"Giải đã bắt đầu, không thể đổi giới hạn.");
        if(maxTeams<await countSlots(client,id))throw new HttpError(409,"Giới hạn thấp hơn số đội đã duyệt và chờ duyệt.");
      }
      const profileChanged=f.competitionProfile!==undefined&&!sameCompetitionProfile(f.competitionProfile,current.competition_profile);
      if(profileChanged){
        if(!["draft","registration"].includes(current.status))throw new HttpError(409,"Không đổi loại hình hoặc điều kiện tham dự khi giải đã bắt đầu.");
        const {rows:[used]}=await client.query("SELECT EXISTS(SELECT 1 FROM teams WHERE tournament_id=$1) AS has_teams, EXISTS(SELECT 1 FROM matches WHERE tournament_id=$1) AS has_matches, (SELECT COALESCE(MAX(n),0)::int FROM (SELECT count(*) AS n FROM players WHERE tournament_id=$1 GROUP BY team_id) s) AS largest_roster",[id]);
        if(used?.has_matches||(readCompetitionProfile(current.competition_profile)&&used?.has_teams))throw new HttpError(409,"Không đổi cấu hình tham dự sau khi đã có đội hoặc lập lịch. Hãy tạo giải mới nếu cần đổi loại hình.");
        if(f.competitionProfile&&used?.largest_roster>f.competitionProfile.rosterLimit)throw new HttpError(409,"Giới hạn mới nhỏ hơn danh sách cầu thủ đã có.");
      }
      if(f.format!==current.format){
        if(!["draft","registration"].includes(current.status))throw new HttpError(409,"Không được đổi thể thức khi giải đang diễn ra hoặc đã kết thúc.");
        const {rows:[counts]}=await client.query("SELECT (SELECT count(*)::int FROM teams WHERE tournament_id=$1) + (SELECT count(*)::int FROM tournament_groups WHERE tournament_id=$1) + (SELECT count(*)::int FROM matches WHERE tournament_id=$1) AS total",[id]);
        if(counts.total>0)throw new HttpError(409,"Không được đổi thể thức sau khi đã thêm đội, chia bảng hoặc lập lịch.");
      }
      const {rows:[outside]}=await client.query("SELECT EXISTS(SELECT 1 FROM matches WHERE tournament_id=$1 AND (($2::date IS NOT NULL AND (kickoff AT TIME ZONE 'Asia/Ho_Chi_Minh')::date<$2::date) OR ($3::date IS NOT NULL AND (kickoff AT TIME ZONE 'Asia/Ho_Chi_Minh')::date>$3::date))) AS found",[id,f.startsOn,f.endsOn]);
      if(outside?.found)throw new HttpError(409,"Ngày tổ chức mới không bao gồm toàn bộ lịch đã lập.");
      const values=[id,f.name,f.season,f.organizer,f.venue,f.format,f.startsOn,f.endsOn,maxTeams];
      if(profileChanged){
        ({rows:[row]}=await client.query(`UPDATE tournaments SET name=$2,season=$3,organizer=$4,venue=$5,format=$6,starts_on=$7,ends_on=$8,max_teams=$9,competition_profile=$10::jsonb WHERE id=$1 RETURNING ${tournamentFields},competition_profile`,[...values,JSON.stringify(f.competitionProfile||{})]));
      }else{
        ({rows:[row]}=await client.query(`UPDATE tournaments SET name=$2,season=$3,organizer=$4,venue=$5,format=$6,starts_on=$7,ends_on=$8,max_teams=$9 WHERE id=$1 RETURNING ${tournamentFields}`,values));
      }
    }else{
      let matchCount=0;
      if(action==="start"){
        const {rows:[count]}=await client.query("SELECT count(*)::int AS total FROM matches WHERE tournament_id=$1 AND kickoff IS NOT NULL",[id]);
        matchCount=count.total;
        const {rows:[invalid]}=await client.query("SELECT EXISTS(SELECT 1 FROM teams t WHERE t.tournament_id=$1 AND (t.status='pending' OR (t.status='approved' AND NOT EXISTS(SELECT 1 FROM matches m WHERE m.tournament_id=t.tournament_id AND (m.home_team_id=t.id OR m.away_team_id=t.id))))) OR EXISTS(SELECT 1 FROM matches WHERE tournament_id=$1 AND (kickoff IS NULL OR status<>'scheduled')) AS found",[id]);
        if(invalid.found)throw new HttpError(409,"Cần hoàn tất duyệt đội và lịch thi đấu trước khi bắt đầu giải.");
        const profile=readCompetitionProfile(current.competition_profile);
        if(profile){
          const {rows:[roster]}=await client.query("SELECT t.name, count(p.id)::int AS total FROM teams t LEFT JOIN players p ON p.tournament_id=t.tournament_id AND p.team_id=t.id WHERE t.tournament_id=$1 AND t.status='approved' GROUP BY t.id,t.name HAVING count(p.id)<$2 OR count(p.id)>$3 ORDER BY t.name LIMIT 1",[id,profile.playersPerSide,profile.rosterLimit]);
          if(roster)throw new HttpError(409,"Đội "+roster.name+" có "+roster.total+" cầu thủ. Cần từ "+profile.playersPerSide+" đến "+profile.rosterLimit+" cầu thủ trước khi bắt đầu.");
        }
      }
      const next=nextTournamentState(current,action,matchCount);
      ({rows:[row]}=await client.query(`UPDATE tournaments SET status=$2,is_published=$3,registration_online=registration_online AND $2='registration' AND $3 WHERE id=$1 RETURNING ${tournamentFields}`,[id,next.status,next.is_published]));
    }
    if(!Object.hasOwn(row,"competition_profile"))row.competition_profile=current.competition_profile;
    await recordAudit(client,actor,id,action,{maxTeams:row.max_teams,competitionProfile:readCompetitionProfile(row.competition_profile),status:row.status,isPublished:row.is_published,isDemo:row.is_demo,registrationOnline:!!row.registration_online});
    return mapManagedTournament(row);
  });
}
