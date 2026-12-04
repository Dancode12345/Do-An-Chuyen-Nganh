import { createHash } from "node:crypto";
import {PLAYER_PHOTO_MAX_BASE64,TOURNAMENT_IMAGE_LIMIT} from "../src/utils/player-photo-limits.js";
import { HttpError,readJson,requireUser,getSessionUser } from "./auth.mjs";
import { getPool } from "./db.mjs";
import { json } from "./http.mjs";
import { withActorTransaction,lockTournament } from "./tournament-admin.mjs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function mediaId(path){
 const id=typeof path==="string"&&path.startsWith("/api/media?id=")?path.slice(14):"";
 return uuid.test(id)?id:null;
}
export async function assertMediaAccess(client,tid,path){
 const id=mediaId(path);if(!id)return;
 const result=await client.query("SELECT id FROM tournament_media WHERE tournament_id=$1 AND id=$2::uuid",[tid,id]);
 if(!result.rowCount)throw new HttpError(400,"Ảnh không thuộc giải đấu này.");
}
export function decodeImage(encoded){
 if(typeof encoded!=="string"||encoded.length>245760||encoded.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw new HttpError(400,"Ảnh JPEG không hợp lệ hoặc vượt 180 KB.");
 const b=Buffer.from(encoded,"base64");
 if(b.length<12||b.length>184320||b.toString("base64")!==encoded||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217)throw new HttpError(400,"Ảnh JPEG không hợp lệ.");
 let p=2;
 while(p+3<b.length){
  if(b[p++]!==255)break;
  while(b[p]===255)p++;
  const marker=b[p++];
  if(marker===218||marker===217||p+2>b.length)break;
  const len=b.readUInt16BE(p);
  if(len<2||p+len>b.length)break;
  if([192,193,194].includes(marker)&&len>=8){
   const h=b.readUInt16BE(p+3),w=b.readUInt16BE(p+5);
   if(h>0&&w>0&&h<=960&&w<=960)return b;
   break;
  }
  p+=len;
 }
 throw new HttpError(400,"Không tìm thấy khung JPEG hợp lệ tối đa 960 px.");
}
export function decodePlayerImage(encoded){
 if(encoded==null||encoded==="")return null;
 if(typeof encoded!=="string"||encoded.length>PLAYER_PHOTO_MAX_BASE64)throw new HttpError(400,"Ảnh cầu thủ sau khi nén không được vượt 60 KB.");
 return decodeImage(encoded);
}
// Caller must hold the tournament row lock and an open transaction.
export async function storeTournamentImage(client,tid,bytes){
 const hash=createHash("sha256").update(bytes).digest("hex");
  const {rows:[old]}=await client.query("SELECT id FROM tournament_media WHERE tournament_id=$1 AND sha256=$2",[tid,hash]);
  if(old)return {url:"/api/media?id="+old.id};
  const {rows:[count]}=await client.query("SELECT count(*)::int AS total FROM tournament_media WHERE tournament_id=$1",[tid]);
  if(count.total>=TOURNAMENT_IMAGE_LIMIT)throw new HttpError(409,"Đã đạt giới hạn "+TOURNAMENT_IMAGE_LIMIT+" ảnh/giải. Liên hệ BTC.");
  const {rows:[row]}=await client.query("INSERT INTO tournament_media(tournament_id,sha256,image_bytes) VALUES($1,$2,$3) RETURNING id",[tid,hash,bytes]);
  return {url:"/api/media?id="+row.id};
}
export async function uploadImage(pool,user,body){
 const bytes=decodeImage(body.image),tid=body.tournamentId;
 return withActorTransaction(pool,user,async client=>{
  await lockTournament(client,user,tid);
  const result=await storeTournamentImage(client,tid,bytes);
  await client.query("INSERT INTO audit_logs(user_id,tournament_id,action,entity_id) VALUES($1,$2,'media.upload',$3)",[user.id,tid,mediaId(result.url)]);
  return result;
 });
}
export function createMediaHandler(poolFactory=getPool){
 return async(req,res)=>{
  if(!["GET","POST"].includes(req.method)){res.setHeader("Allow","GET, POST");return json(res,405,{ok:false,error:"Phương thức không hợp lệ."});}
  try{
   const pool=poolFactory();
   if(req.method==="POST"){
    const user=await requireUser(pool,req),body=await readJson(req,256*1024);
    return json(res,201,{ok:true,data:await uploadImage(pool,user,body)});
   }
   const id=new URL(req.url||"/","http://localhost").searchParams.get("id");
   if(!id||!uuid.test(id))throw new HttpError(404,"Không tìm thấy ảnh.");
   const user=await getSessionUser(pool,req);
   const path="/api/media?id="+id;
   let {rows:[image]}=await pool.query("SELECT m.image_bytes FROM tournament_media m JOIN tournaments t ON t.id=m.tournament_id WHERE m.id=$1::uuid AND (($3::text='admin' OR ($3::text='btc' AND EXISTS(SELECT 1 FROM tournament_memberships a WHERE a.tournament_id=t.id AND a.user_id=$4::uuid))) OR (t.is_published AND (EXISTS(SELECT 1 FROM teams x WHERE x.tournament_id=t.id AND x.logo=$2 AND x.status IN ('approved','withdrawn')) OR EXISTS(SELECT 1 FROM players p JOIN teams x ON x.tournament_id=p.tournament_id AND x.id=p.team_id WHERE p.tournament_id=t.id AND to_jsonb(p)->>'avatar_url'=$2 AND x.status IN ('approved','withdrawn')) OR EXISTS(SELECT 1 FROM news n WHERE n.tournament_id=t.id AND n.image_url=$2 AND n.is_published))))",[id,path,user?.mustChangePassword?"":user?.role||"",user?.mustChangePassword?null:user?.id||null]);
   if(!image&&user?.role==="coach"&&!user.mustChangePassword){
    ({rows:[image]}=await pool.query("SELECT m.image_bytes FROM tournament_media m WHERE m.id=$1::uuid AND EXISTS(SELECT 1 FROM coach_assignments ca JOIN teams x ON x.tournament_id=ca.tournament_id AND x.id=ca.team_id WHERE ca.tournament_id=m.tournament_id AND ca.user_id=$3::uuid AND (x.logo=$2 OR EXISTS(SELECT 1 FROM players p WHERE p.tournament_id=x.tournament_id AND p.team_id=x.id AND p.avatar_url=$2)))",[id,path,user.id]));
   }
   if(!image)throw new HttpError(404,"Không tìm thấy ảnh.");
   res.statusCode=200;res.setHeader("Content-Type","image/jpeg");res.setHeader("Content-Length",String(image.image_bytes.length));res.setHeader("Cache-Control","private, no-store");res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Content-Security-Policy","default-src 'none'; sandbox");res.end(image.image_bytes);
  }catch(e){if(e instanceof HttpError)return json(res,e.status,{ok:false,error:e.message});console.error("Media unavailable:",e?.code||e?.name);return json(res,503,{ok:false,error:"Chưa thể xử lý ảnh."});}
 };
}
