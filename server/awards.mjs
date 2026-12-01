import {HttpError} from "./auth.mjs";
import {withActorTransaction,lockTournament} from "./tournament-admin.mjs";

const eligibleSql="SELECT p.id,p.name,p.jersey_number,p.position,t.name AS team_name,t.id AS team_id FROM players p JOIN teams t ON t.tournament_id=p.tournament_id AND t.id=p.team_id WHERE p.tournament_id=$1 AND t.status='approved' ORDER BY t.name,p.jersey_number,p.id";
const goalSql="SELECT e.player_id AS id,SUM(e.quantity)::int AS goals FROM match_events e JOIN matches m ON m.tournament_id=e.tournament_id AND m.id=e.match_id JOIN players p ON p.tournament_id=e.tournament_id AND p.team_id=e.team_id AND p.id=e.player_id JOIN teams t ON t.tournament_id=p.tournament_id AND t.id=p.team_id WHERE e.tournament_id=$1 AND m.status='finished' AND e.event_kind='goal' AND t.status='approved' GROUP BY e.player_id ORDER BY goals DESC,e.player_id";
export function awardLeaders(players,goals,review){
 if(review||!goals.length)return [];
 const ids=new Set(players.map(p=>p.id)),valid=goals.filter(g=>ids.has(g.id)&&Number.isSafeInteger(g.goals)&&g.goals>0);
 if(!valid.length)return [];
 const max=Math.max(...valid.map(g=>g.goals));
 return valid.filter(g=>g.goals===max).map(g=>({id:g.id,goals:g.goals}));
}
export function validateAwards(body,players,leaders){
 const byId=new Map(players.map(p=>[p.id,p]));
 function optional(value,label){
  if(value===null||value==="")return null;
  if(typeof value!=="string"||!byId.has(value))throw new HttpError(400,label+" phải thuộc danh sách cầu thủ đã duyệt của giải.");
  return value;
 }
 const mvpPlayerId=optional(body.mvpPlayerId,"Cầu thủ xuất sắc");
 const goalkeeperPlayerId=optional(body.goalkeeperPlayerId,"Thủ môn xuất sắc");
 if(goalkeeperPlayerId&&byId.get(goalkeeperPlayerId).position!=="Thủ môn")throw new HttpError(400,"Giải thủ môn chỉ dành cho cầu thủ có vị trí Thủ môn.");
 if(typeof body.confirmTopScorers!=="boolean")throw new HttpError(400,"Trạng thái xác nhận vua phá lưới không hợp lệ.");
 if(body.confirmTopScorers&&!leaders.length)throw new HttpError(409,"Chưa đủ biên bản hợp lệ để xác nhận vua phá lưới.");
 if(body.confirmTopScorers&&leaders.length>50)throw new HttpError(409,"Có quá nhiều cầu thủ đồng hạng; hãy xác minh lại biên bản.");
 return {mvpPlayerId,goalkeeperPlayerId,topScorerIds:body.confirmTopScorers?leaders.map(g=>g.id):[]};
}
async function snapshot(client,id,tournament){
 const {rows:[meta]}=await client.query("SELECT to_jsonb(t)->'season_awards' AS awards FROM tournaments t WHERE id=$1",[id]);
 const {rows:players}=await client.query(eligibleSql,[id]);
 const {rows:goals}=await client.query(goalSql,[id]);
 // A missing player reference or incomplete match makes an official scorer ranking unsafe.
 const {rows:[flag]}=await client.query("SELECT EXISTS(SELECT 1 FROM matches m WHERE m.tournament_id=$1 AND m.status='finished' AND (m.needs_review OR (m.home_score IS DISTINCT FROM (SELECT COALESCE(SUM(e.quantity),0) FROM match_events e WHERE e.tournament_id=m.tournament_id AND e.match_id=m.id AND ((e.event_kind='goal' AND e.team_id=m.home_team_id) OR (e.event_kind='own_goal' AND e.team_id=m.away_team_id))) OR m.away_score IS DISTINCT FROM (SELECT COALESCE(SUM(e.quantity),0) FROM match_events e WHERE e.tournament_id=m.tournament_id AND e.match_id=m.id AND ((e.event_kind='goal' AND e.team_id=m.away_team_id) OR (e.event_kind='own_goal' AND e.team_id=m.home_team_id)))))) OR EXISTS(SELECT 1 FROM match_events e JOIN matches m ON m.tournament_id=e.tournament_id AND m.id=e.match_id WHERE e.tournament_id=$1 AND m.status='finished' AND e.event_kind='goal' AND (e.player_id IS NULL OR NOT EXISTS(SELECT 1 FROM players p JOIN teams t ON t.tournament_id=p.tournament_id AND t.id=p.team_id WHERE p.tournament_id=e.tournament_id AND p.id=e.player_id AND p.team_id=e.team_id AND t.status='approved'))) AS review",[id]);
 return {tournamentId:id,status:tournament.status,schemaReady:meta?.awards!=null,awards:meta?.awards||{},players:players.map(p=>({id:p.id,name:p.name,number:p.jersey_number,position:p.position,team:p.team_name,teamId:p.team_id})),leaders:awardLeaders(players,goals,flag?.review!==false),review:flag?.review!==false};
}
export async function getSeasonAwards(pool,actor,id){
 return withActorTransaction(pool,actor,async client=>{
  const t=await lockTournament(client,actor,id);
  return snapshot(client,id,t);
 });
}
export async function saveSeasonAwards(pool,actor,body){
 const id=body.tournamentId;
 return withActorTransaction(pool,actor,async client=>{
  const t=await lockTournament(client,actor,id);
  if(t.status!=="completed"||!t.champion_team_id)throw new HttpError(409,"Chỉ xác nhận giải thưởng sau khi giải kết thúc và có nhà vô địch.");
  const state=await snapshot(client,id,t);
  if(!state.schemaReady)throw new HttpError(409,"Cần chạy npm run db:setup để cập nhật cấu trúc giải thưởng.");
  const awards=validateAwards(body,state.players,state.leaders);
  await client.query("UPDATE tournaments SET season_awards=$2::jsonb WHERE id=$1",[id,JSON.stringify(awards)]);
  await client.query("INSERT INTO audit_logs(user_id,tournament_id,action,entity_id,details) VALUES($1,$2,'awards.confirm',$2,$3::jsonb)",[actor.id,id,JSON.stringify(awards)]);
  return {awards};
 });
}
