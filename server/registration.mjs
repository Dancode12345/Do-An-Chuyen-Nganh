import { HttpError,readJson } from "./auth.mjs";
import { getPool } from "./db.mjs";
import { json } from "./http.mjs";
import { parseTeam } from "./roster.mjs";

export function parsePublicRegistration(body){
 const tournamentId=body?.tournamentId;
 if(typeof tournamentId!=="string"||!/^[-A-Za-z0-9_]{1,100}$/.test(tournamentId)||body.confirm!==true)throw new HttpError(400,"Chọn giải và xác nhận thông tin đăng ký.");
 const {name,shortName}=parseTeam({name:body.name,shortName:body.shortName},"round_robin");
 if(/[\x00-\x1f\x7f]/.test(name+shortName))throw new HttpError(400,"Tên đội không hợp lệ.");
 return {tournamentId,name,shortName};
}
export async function registerTeam(pool,body){
 const f=parsePublicRegistration(body),tid=f.tournamentId;
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  const {rows:[t]}=await client.query("SELECT id,status,is_published,is_demo,registration_online FROM tournaments WHERE id=$1 FOR UPDATE",[tid]);
  if(!t||t.status!=="registration"||!t.is_published||t.is_demo||!t.registration_online)throw new HttpError(409,"Giải chưa mở hoặc đã đóng đăng ký trực tuyến.");
  const {rows:[schedule]}=await client.query("SELECT EXISTS(SELECT 1 FROM matches WHERE tournament_id=$1) AS found",[tid]);
  if(schedule.found)throw new HttpError(409,"Giải đã lập lịch, không nhận thêm đội.");
  const {rows:[limits]}=await client.query("SELECT (SELECT count(*)::int FROM teams WHERE tournament_id=$1 AND status IN ('pending','approved')) AS active,(SELECT count(*)::int FROM teams WHERE tournament_id=$1) AS total,(SELECT count(*)::int FROM audit_logs WHERE tournament_id=$1 AND action='roster.public_register' AND created_at>now()-interval '10 minutes') AS recent",[tid]);
  if(limits.active>=32||limits.total>=128)throw new HttpError(409,"Đã đạt giới hạn đăng ký. Vui lòng liên hệ BTC.");
  if(limits.recent>=4)throw new HttpError(429,"Giải đang nhận nhiều yêu cầu. Vui lòng thử lại sau 10 phút.");
  const existing=await client.query("SELECT id FROM teams WHERE tournament_id=$1 AND (lower(btrim(name))=lower($2) OR lower(btrim(short_name))=lower($3))",[tid,f.name,f.shortName]);
  if(existing.rowCount)throw new HttpError(409,"Tên đội hoặc tên viết tắt đã được đăng ký. Vui lòng liên hệ BTC.");
  const {rows:[row]}=await client.query("INSERT INTO teams(tournament_id,name,short_name,status) VALUES($1,$2,$3,'pending') RETURNING id",[tid,f.name,f.shortName]);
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
  try{const body=await readJson(req);return json(res,201,{ok:true,data:await registerTeam(poolFactory(),body)});}
  catch(e){if(e instanceof HttpError){if(e.status===429)res.setHeader("Retry-After","600");return json(res,e.status,{ok:false,error:e.message});}console.error("Registration unavailable:",e?.code||e?.name);return json(res,503,{ok:false,error:"Chưa thể gửi đăng ký."});}
 };
}
