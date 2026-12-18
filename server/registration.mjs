import { requireFreeSlot } from "./team-capacity.mjs";
import { HttpError,readJson } from "./auth.mjs";
import { getPool } from "./db.mjs";
import { json } from "./http.mjs";
import { parseTeam,parsePlayer } from "./roster.mjs";
import {parseContact} from "./team-contact.mjs";
import {decodeImage,decodePlayerImage,storeTournamentImage} from "./media.mjs";
import {REGISTRATION_BODY_LIMIT} from "../src/utils/player-photo-limits.js";
import {rosterLimitFor} from "../src/utils/competition-profile.js";

export function parsePublicRegistration(body){
 const tournamentId=body?.tournamentId;
 if(typeof tournamentId!=="string"||!/^[-A-Za-z0-9_]{1,100}$/.test(tournamentId)||body.confirm!==true)throw new HttpError(400,"Chọn giải và xác nhận thông tin đăng ký.");
 const {name,shortName,color}=parseTeam({name:body.name,shortName:body.shortName,color:body.color},"round_robin");
 if(/[\x00-\x1f\x7f]/.test(name+shortName))throw new HttpError(400,"Tên đội không hợp lệ.");
 const contact=parseContact(body,{required:true});
 const rawPlayers=body.players===undefined?[]:body.players;
 if(!Array.isArray(rawPlayers)||rawPlayers.length>32)throw new HttpError(400,"Danh sách cầu thủ tối đa 32 người.");
 const numbers=new Set();
 const players=rawPlayers.map((p,i)=>{
  if(!p||typeof p!=="object"||Array.isArray(p))throw new HttpError(400,"Hồ sơ cầu thủ không hợp lệ.");
  const row=parsePlayer(p);
  if(/[\x00-\x1f\x7f]/.test(row.name))throw new HttpError(400,"Tên cầu thủ không hợp lệ.");
  if(numbers.has(row.number))throw new HttpError(400,"Trùng số áo "+row.number+" trong danh sách cầu thủ.");
  numbers.add(row.number);
  const avatarImage=decodePlayerImage(p.avatarImage);
  return avatarImage?{...row,avatarImage}:row;
 });
 if(players.length&&body.playerConsent!==true)throw new HttpError(400,"Xác nhận quyền cung cấp hồ sơ cầu thủ.");
 const image=body.logoImage==null||body.logoImage===""?null:decodeImage(body.logoImage);
 return {tournamentId,name,shortName,color,...contact,players,image};
}
// Shared by anonymous and coach registration; caller holds tournament lock.
export async function insertRegisteredPlayer(client,tid,teamId,p){
 if(p.avatarImage){
  const avatar=(await storeTournamentImage(client,tid,p.avatarImage)).url;
  return client.query("INSERT INTO players(tournament_id,team_id,name,jersey_number,position,avatar_url) VALUES($1,$2,$3,$4,$5,$6) RETURNING id",[tid,teamId,p.name,p.number,p.position,avatar]);
 }
 return client.query("INSERT INTO players(tournament_id,team_id,name,jersey_number,position) VALUES($1,$2,$3,$4,$5) RETURNING id",[tid,teamId,p.name,p.number,p.position]);
}
export async function registerTeam(pool,body){
 const f=parsePublicRegistration(body),tid=f.tournamentId;
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  const {rows:[t]}=await client.query("SELECT id,status,is_published,is_demo,registration_online,COALESCE((to_jsonb(tournaments)->>'max_teams')::int,32) AS max_teams,to_jsonb(tournaments)->'competition_profile' AS competition_profile FROM tournaments WHERE id=$1 FOR UPDATE",[tid]);
  if(!t||t.status!=="registration"||!t.is_published||t.is_demo||!t.registration_online)throw new HttpError(409,"Giải chưa mở hoặc đã đóng đăng ký trực tuyến.");
  const maxPlayers=rosterLimitFor(t.competition_profile);
  if(f.players.length>maxPlayers)throw new HttpError(400,"Giải này chỉ nhận tối đa "+maxPlayers+" cầu thủ mỗi đội.");
  const {rows:[schedule]}=await client.query("SELECT EXISTS(SELECT 1 FROM matches WHERE tournament_id=$1) AS found",[tid]);
  if(schedule.found)throw new HttpError(409,"Giải đã lập lịch, không nhận thêm đội.");
  const {rows:[limits]}=await client.query("SELECT (SELECT count(*)::int FROM teams WHERE tournament_id=$1 AND status IN ('pending','approved')) AS active,(SELECT count(*)::int FROM teams WHERE tournament_id=$1) AS total,(SELECT count(*)::int FROM audit_logs WHERE tournament_id=$1 AND action='roster.public_register' AND created_at>now()-interval '10 minutes') AS recent",[tid]);
  requireFreeSlot(t,limits.active);
  if(limits.total>=128)throw new HttpError(409,"Đã đạt giới hạn đăng ký. Vui lòng liên hệ BTC.");
  if(limits.recent>=4)throw new HttpError(429,"Giải đang nhận nhiều yêu cầu. Vui lòng thử lại sau 10 phút.");
  const existing=await client.query("SELECT id FROM teams WHERE tournament_id=$1 AND (lower(btrim(name))=lower($2) OR lower(btrim(short_name))=lower($3))",[tid,f.name,f.shortName]);
  if(existing.rowCount)throw new HttpError(409,"Tên đội hoặc tên viết tắt đã được đăng ký. Vui lòng liên hệ BTC.");
  // Store only after eligibility, quota and duplicate checks. All writes roll back together.
  const logo=f.image?(await storeTournamentImage(client,tid,f.image)).url:"/logodoi/BTT.jpg";
  const {rows:[row]}=await client.query("INSERT INTO teams(tournament_id,name,short_name,logo,color,representative_name,contact_phone,contact_email,affiliation,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending') RETURNING id",[tid,f.name,f.shortName,logo,f.color,f.representative,f.phone,f.email,f.affiliation]);
  for(const p of f.players)await insertRegisteredPlayer(client,tid,row.id,p);
  await client.query("INSERT INTO audit_logs(tournament_id,action,entity_id) VALUES($1,'roster.public_register',$2)",[tid,row.id]);
  await client.query("COMMIT");
  return {id:row.id,status:"pending"};
 }catch(e){
  await client.query("ROLLBACK").catch(()=>{});
  if(e.code==="23505")throw new HttpError(409,"Tên viết tắt đã được đăng ký.");
  throw e;
 }finally{client.release();}
}
export function createRegistrationHandler(poolFactory=getPool){
 return async(req,res)=>{
  if(req.method!=="POST"){res.setHeader("Allow","POST");return json(res,405,{ok:false,error:"Chỉ hỗ trợ POST."});}
  try{const body=await readJson(req,REGISTRATION_BODY_LIMIT);return json(res,201,{ok:true,data:await registerTeam(poolFactory(),body)});}
  catch(e){if(e instanceof HttpError){if(e.status===429)res.setHeader("Retry-After","600");return json(res,e.status,{ok:false,error:e.message});}console.error("Registration unavailable:",e?.code||e?.name);return json(res,503,{ok:false,error:"Chưa thể gửi đăng ký."});}
 };
}
