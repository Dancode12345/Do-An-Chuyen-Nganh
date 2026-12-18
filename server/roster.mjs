import {groupLimit} from "../src/utils/group-format.js";
import { checkTransition } from "./team-capacity.mjs";
import { HttpError } from "./auth.mjs";
import {randomInt} from "node:crypto";
import {parseContact} from "./team-contact.mjs";
import {readCompetitionProfile} from "../src/utils/competition-profile.js";
import { mediaId,assertMediaAccess } from "./media.mjs";
import { withActorTransaction,lockTournament,mapManagedTournament } from "./tournament-admin.mjs";

export function requiredText(value,max,label){if(typeof value!=="string"||!value.trim()||value.trim().length>max)throw new HttpError(400,label+" không hợp lệ.");return value.trim();}

export function parseGroup(body){
  const code=requiredText(body.code,12,"Mã bảng").toUpperCase();
  if(!/^[A-Z0-9_-]{1,12}$/.test(code))throw new HttpError(400,"Mã bảng chỉ gồm chữ A-Z, số, dấu gạch ngang hoặc gạch dưới.");
  return {code,name:requiredText(body.name,60,"Tên bảng")};
}

export function parseTeam(body,format){
  const name=requiredText(body.name,120,"Tên đội");
  const shortName=requiredText(body.shortName,24,"Tên viết tắt");
  const color=body.color||"#17A964";
  if(typeof color!=="string"||!/^#[0-9a-f]{6}$/i.test(color))throw new HttpError(400,"Màu nhận diện không hợp lệ.");
  const logo=typeof body.logo==="string"?body.logo.trim():"";
  if(logo){
    let valid=!!mediaId(logo)||/^\/logodoi\/[^/\\?#\x00-\x1f]+$/u.test(logo)&&!logo.includes("..");
    if(!valid){try{const u=new URL(logo);valid=u.protocol==="https:"&&!u.username&&!u.password;}catch{}}
    if(!valid||logo.length>1000)throw new HttpError(400,"Logo phải là đường dẫn /logodoi/ hoặc URL HTTPS hợp lệ.");
  }
  const group=body.group===""||body.group==null?null:requiredText(body.group,12,"Mã bảng").toUpperCase();
  if(group&&(!/^[A-Z0-9_-]{1,12}$/.test(group)||format!=="group_knockout"))throw new HttpError(400,"Giải này không hỗ trợ bảng đấu hoặc mã bảng không hợp lệ.");
  return {name,shortName,color,logo:logo||"/logodoi/BTT.jpg",group};
}

export function parsePlayer(body){
  const name=requiredText(body.name,100,"Họ và tên");
  const raw=body.number;
  const number=typeof raw==="number"?raw:typeof raw==="string"&&/^\d{1,2}$/.test(raw.trim())?Number(raw.trim()):NaN;
  if(!Number.isInteger(number)||number<1||number>99)throw new HttpError(400,"Số áo phải là số nguyên từ 1 đến 99.");
  const position=body.position||"";
  if(typeof position!=="string"||!["","Thủ môn","Hậu vệ","Tiền vệ","Tiền đạo"].includes(position))throw new HttpError(400,"Vị trí thi đấu không hợp lệ.");
  return {name,number,position};
}

export function parsePlayerAvatar(value){
 if(value===null||value==="")return null;
 if(!mediaId(value))throw new HttpError(400,"Ảnh cầu thủ phải được tải lên hệ thống.");
 return value;
}
export function assertRosterEditable(status){
  if(!["draft","registration"].includes(status))throw new HttpError(409,"Chỉ được sửa danh sách đăng ký trước khi giải bắt đầu.");
}

export function nextTeamStatus(current,next,hasMatches){
  if(!["pending","approved","rejected","withdrawn"].includes(next))throw new HttpError(400,"Trạng thái đội không hợp lệ.");
  if(current!==next&&hasMatches)throw new HttpError(409,"Đội đã có lịch thi đấu. Cần xử lý lịch trước khi đổi trạng thái.");
  return next;
}

const validId=value=>typeof value==="string"&&/^[-A-Za-z0-9_]{1,100}$/.test(value);
function checkId(value,label){if(!validId(value))throw new HttpError(400,label+" không hợp lệ.");return value;}
async function audit(client,actor,tid,action,entity,details={}){
  await client.query("INSERT INTO audit_logs(user_id,tournament_id,action,entity_id,details) VALUES($1,$2,$3,$4,$5::jsonb)",[actor.id,tid,action,entity,JSON.stringify(details)]);
}
async function requireTeam(client,tid,teamId){
  checkId(teamId,"Mã đội");
  const {rows:[team]}=await client.query("SELECT id,name,short_name,group_code,status FROM teams WHERE tournament_id=$1 AND id=$2 FOR UPDATE",[tid,teamId]);
  if(!team)throw new HttpError(404,"Không tìm thấy đội trong giải này.");
  return team;
}
async function teamHasMatches(client,tid,teamId){
  const {rows:[row]}=await client.query("SELECT EXISTS(SELECT 1 FROM matches WHERE tournament_id=$1 AND (home_team_id=$2 OR away_team_id=$2)) AS found",[tid,teamId]);
  return row.found;
}
async function requireGroup(client,tid,group){
  if(!group)return;
  const {rowCount}=await client.query("SELECT code FROM tournament_groups WHERE tournament_id=$1 AND code=$2",[tid,group]);
  if(!rowCount)throw new HttpError(400,"Bảng đấu không thuộc giải này.");
}
export async function ensureUniqueTeam(client,tid,teamId,fields){
  const {rowCount}=await client.query("SELECT id FROM teams WHERE tournament_id=$1 AND ($2::text IS NULL OR id<>$2) AND (lower(btrim(name))=lower($3) OR lower(btrim(short_name))=lower($4))",[tid,teamId,fields.name,fields.shortName]);
  if(rowCount)throw new HttpError(409,"Tên đội hoặc tên viết tắt đã tồn tại trong giải.");
}
export async function getRoster(pool,actor,tid){
  return withActorTransaction(pool,actor,async client=>{
    const tournament=await lockTournament(client,actor,tid);
    const {rows:groups}=await client.query("SELECT code,name FROM tournament_groups WHERE tournament_id=$1 ORDER BY code",[tid]);
    const {rows:teams}=await client.query("SELECT t.id,t.name,t.short_name,t.logo,t.color,t.group_code,t.status,t.representative_name,t.contact_phone,t.contact_email,t.affiliation,EXISTS(SELECT 1 FROM matches m WHERE m.tournament_id=t.tournament_id AND (m.home_team_id=t.id OR m.away_team_id=t.id)) AS has_matches FROM teams t WHERE t.tournament_id=$1 ORDER BY t.created_at,t.id",[tid]);
    const {rows:players}=await client.query("SELECT id,team_id,name,jersey_number,position,to_jsonb(players)->>'avatar_url' AS avatar_url FROM players WHERE tournament_id=$1 ORDER BY team_id,jersey_number",[tid]);
    const grouped=new Map();
    for(const p of players){
      if(!grouped.has(p.team_id))grouped.set(p.team_id,[]);
      grouped.get(p.team_id).push({id:p.id,name:p.name,number:p.jersey_number,position:p.position,avatarUrl:p.avatar_url||null});
    }
    const {rows:[schedule]}=await client.query("SELECT EXISTS(SELECT 1 FROM matches WHERE tournament_id=$1) AS found",[tid]);
    return {hasSchedule:!!schedule?.found,tournament:mapManagedTournament(tournament),groups,teams:teams.map(t=>({id:t.id,name:t.name,shortName:t.short_name,logo:t.logo,color:t.color,group:t.group_code,status:t.status,hasMatches:t.has_matches,representative:t.representative_name||"",phone:t.contact_phone||"",email:t.contact_email||"",affiliation:t.affiliation||"",players:grouped.get(t.id)||[]}))};
  });
}
export function balancedGroupDraw(teams,groups,pick=randomInt){
 const approved=teams.filter(t=>t.status==="approved");
 if(groups.length<2||groups.length>groupLimit(approved.length)||new Set(groups.map(g=>g.code)).size!==groups.length||approved.length>32||teams.some(t=>t.status==="pending")||approved.some(t=>t.group_code))throw new HttpError(409,"Cần tối thiểu 2 đội đã duyệt mỗi bảng, chưa phân bảng và không còn hồ sơ chờ duyệt.");
 const ids=approved.map(t=>t.id);
 if(new Set(ids).size!==ids.length)throw new HttpError(400,"Đội bóng bị trùng.");
 for(let i=ids.length-1;i>0;i--){const j=pick(i+1);[ids[i],ids[j]]=[ids[j],ids[i]];}
 return ids.map((id,i)=>({id,group:groups[i%groups.length].code}));
}
export async function mutateRoster(pool,actor,body){
  const tid=body.tournamentId;
  try{
    return await withActorTransaction(pool,actor,async client=>{
      const tournament=await lockTournament(client,actor,tid);
      assertRosterEditable(tournament.status);
      const action=body.action;
      if(["group_create","group_remove","group_draw","team_create","team_status"].includes(action)){
        const {rows:[schedule]}=await client.query("SELECT EXISTS(SELECT 1 FROM matches WHERE tournament_id=$1) AS found",[tid]);
        if(schedule?.found)throw new HttpError(409,"Đã lập lịch. Hãy xóa lịch chưa thi đấu trước khi đổi danh sách đội hoặc bảng.");
      }
      let entity,details={};
      if(action==="group_create"){
        if(tournament.format!=="group_knockout")throw new HttpError(409,"Thể thức này không chia bảng.");
        const {rows:existingGroups}=await client.query("SELECT code FROM tournament_groups WHERE tournament_id=$1",[tid]);
        const limit=groupLimit(tournament.max_teams);
        if(existingGroups.length>=limit)throw new HttpError(409,"Mỗi bảng cần ít nhất hai đội. Hãy kiểm tra giới hạn đội của giải.");
        if(body.totalGroups!==undefined){
          const target=body.totalGroups;
          if(!Number.isInteger(target)||target<2||target>limit||target<=existingGroups.length)
            throw new HttpError(400,"Số bảng không hợp lệ. Hãy tải lại danh sách.");
          const used=new Set(existingGroups.map(g=>g.code));
          const added=[];
          for(const code of "ABCDEFGHIJKLMNOPQRSTUVWXYZ"){
            if(used.size===target)break;
            if(used.has(code))continue;
            await client.query("INSERT INTO tournament_groups(tournament_id,code,name) VALUES($1,$2,$3)",[tid,code,"Bảng "+code]);
            used.add(code);added.push(code);
          }
          entity=tid;details={added};
        }else{
        const f=parseGroup(body);
        await client.query("INSERT INTO tournament_groups(tournament_id,code,name) VALUES($1,$2,$3)",[tid,f.code,f.name]);
        entity=f.code;
        }
      }else if(action==="group_draw"){
        if(tournament.format!=="group_knockout"||tournament.is_demo)throw new HttpError(409,"Giải không hỗ trợ bốc thăm.");
        const {rows:groups}=await client.query("SELECT code FROM tournament_groups WHERE tournament_id=$1 ORDER BY code",[tid]);
        const {rows:teams}=await client.query("SELECT id,status,group_code FROM teams WHERE tournament_id=$1 ORDER BY id",[tid]);
        const redraw=body.redraw===true;
        const draw=balancedGroupDraw(redraw?teams.map(t=>({...t,group_code:null})):teams,groups);
        for(const row of draw)await client.query("UPDATE teams SET group_code=$3 WHERE tournament_id=$1 AND id=$2",[tid,row.id,row.group]);
        entity=tid;details={draw,redraw};
      }else if(action==="group_remove"){
        if(tournament.format!=="group_knockout")throw new HttpError(409,"Thể thức này không chia bảng.");
        const code=parseGroup({code:body.code,name:"Bảng"}).code;
        const {rows:[used]}=await client.query("SELECT EXISTS(SELECT 1 FROM teams WHERE tournament_id=$1 AND group_code=$2) AS found",[tid,code]);
        if(used.found)throw new HttpError(409,"Bảng còn đội bóng, hãy chuyển đội sang bảng khác trước.");
        const result=await client.query("DELETE FROM tournament_groups WHERE tournament_id=$1 AND code=$2",[tid,code]);
        if(!result.rowCount)throw new HttpError(404,"Không tìm thấy bảng.");
        entity=code;
      }else if(action==="team_create"||action==="team_edit"){
        const f=parseTeam(body,tournament.format);
        const contact=Object.hasOwn(body,"representative")||Object.hasOwn(body,"phone")||Object.hasOwn(body,"email")||Object.hasOwn(body,"affiliation")?parseContact(body):null;
        await assertMediaAccess(client,tid,f.logo);
        const team=action==="team_edit"?await requireTeam(client,tid,body.teamId):null;
        await requireGroup(client,tid,f.group);
        await ensureUniqueTeam(client,tid,team?.id??null,f);
        if(team){
          if(team.group_code!==f.group&&await teamHasMatches(client,tid,team.id))throw new HttpError(409,"Không thể chuyển bảng khi đội đã có lịch thi đấu.");
          await client.query("UPDATE teams SET name=$3,short_name=$4,logo=$5,color=$6,group_code=$7 WHERE tournament_id=$1 AND id=$2",[tid,team.id,f.name,f.shortName,f.logo,f.color,f.group]);
          entity=team.id;
        }else{
          await checkTransition(client,tournament,null,"pending");
          const {rows:[row]}=await client.query("INSERT INTO teams(tournament_id,name,short_name,logo,color,group_code,status) VALUES($1,$2,$3,$4,$5,$6,'pending') RETURNING id",[tid,f.name,f.shortName,f.logo,f.color,f.group]);
          entity=row.id;
        }
        if(contact)await client.query("UPDATE teams SET representative_name=$3,contact_phone=$4,contact_email=$5,affiliation=$6 WHERE tournament_id=$1 AND id=$2",[tid,entity,contact.representative,contact.phone,contact.email,contact.affiliation]);
      }else if(action==="team_status"){
        const team=await requireTeam(client,tid,body.teamId);
        const status=nextTeamStatus(team.status,body.status,await teamHasMatches(client,tid,team.id));
        await checkTransition(client,tournament,team.status,status);
        await client.query("UPDATE teams SET status=$3 WHERE tournament_id=$1 AND id=$2",[tid,team.id,status]);
        entity=team.id;details={status};
      }else if(["player_create","player_edit","player_remove"].includes(action)){
        const team=await requireTeam(client,tid,body.teamId);
        if(["rejected","withdrawn"].includes(team.status))throw new HttpError(409,"Đội đã bị từ chối hoặc rút lui.");
        if(action==="player_create"){
          const profile=readCompetitionProfile(tournament.competition_profile);
          if(profile){
            const {rows:[count]}=await client.query("SELECT count(*)::int AS total FROM players WHERE tournament_id=$1 AND team_id=$2",[tid,team.id]);
            if(count.total>=profile.rosterLimit)throw new HttpError(409,"Đội đã đạt giới hạn "+profile.rosterLimit+" cầu thủ của giải.");
          }
          const f=parsePlayer(body);
          const {rows:[row]}=await client.query("INSERT INTO players(tournament_id,team_id,name,jersey_number,position) VALUES($1,$2,$3,$4,$5) RETURNING id",[tid,team.id,f.name,f.number,f.position]);
          entity=row.id;
        }else{
          checkId(body.playerId,"Mã cầu thủ");
          const {rows:[player]}=await client.query("SELECT id FROM players WHERE tournament_id=$1 AND team_id=$2 AND id=$3 FOR UPDATE",[tid,team.id,body.playerId]);
          if(!player)throw new HttpError(404,"Không tìm thấy cầu thủ thuộc đội này.");
          if(action==="player_remove"){
            const {rows:[used]}=await client.query("SELECT EXISTS(SELECT 1 FROM match_events WHERE tournament_id=$1 AND player_id=$2) AS found",[tid,player.id]);
            if(used.found)throw new HttpError(409,"Cầu thủ đã có sự kiện trận đấu, không thể xóa hồ sơ.");
            const {rows:[lineupSchema]}=await client.query("SELECT to_regclass('match_lineups') IS NOT NULL AS ready");
            if(lineupSchema.ready&&(await client.query("SELECT 1 FROM match_lineups WHERE tournament_id=$1 AND team_id=$2 AND player_id=$3 LIMIT 1",[tid,team.id,player.id])).rowCount)throw new HttpError(409,"Cầu thủ đang có trong đội hình trận. Hãy thay thế hoặc bỏ cầu thủ khỏi đội hình trước.");
            await client.query("DELETE FROM players WHERE tournament_id=$1 AND team_id=$2 AND id=$3",[tid,team.id,player.id]);
          }else{
            const f=parsePlayer(body);
            await client.query("UPDATE players SET name=$4,jersey_number=$5,position=$6 WHERE tournament_id=$1 AND team_id=$2 AND id=$3",[tid,team.id,player.id,f.name,f.number,f.position]);
          }
          entity=player.id;
        }
        if(action!=="player_remove"&&body.avatarUrl!==undefined){
          const avatar=parsePlayerAvatar(body.avatarUrl);
          await assertMediaAccess(client,tid,avatar);
          await client.query("UPDATE players SET avatar_url=$4 WHERE tournament_id=$1 AND team_id=$2 AND id=$3",[tid,team.id,entity,avatar]);
        }
        details={teamId:team.id};
      }else throw new HttpError(400,"Thao tác đăng ký không hợp lệ.");
      await audit(client,actor,tid,"roster."+action,entity,details);
      return {id:entity};
    });
  }catch(error){
    if(error.code==="23505")throw new HttpError(409,"Mã bảng, tên viết tắt hoặc số áo đã tồn tại.");
    if(error.code==="23503")throw new HttpError(409,"Dữ liệu đang được tham chiếu bởi bản ghi khác.");
    throw error;
  }
}
