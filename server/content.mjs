import { HttpError } from "./auth.mjs";
import { mediaId,assertMediaAccess } from "./media.mjs";
import { withActorTransaction,lockTournament,mapManagedTournament } from "./tournament-admin.mjs";

function text(value,max,label){
 if(typeof value!=="string"||!value.trim()||value.trim().length>max)throw new HttpError(400,label+" không hợp lệ (tối đa "+max+" ký tự).");
 return value.trim();
}
export function mediaUrl(value){
 if(value==null||value==="")return null;
 if(typeof value!=="string"||value.length>1000)throw new HttpError(400,"Link media không hợp lệ.");
 const v=value.trim();
 if(!v)return null;
 if(/^\/(?:gallery|players|logodoi)\/[^/\\?#\x00-\x1f]+$/u.test(v)&&!v.includes("..")&&!v.includes("%"))return v;
 try{const u=new URL(v);if(u.protocol==="https:"&&!u.username&&!u.password)return u.href;}catch{}
 throw new HttpError(400,"Chỉ dùng URL HTTPS hoặc tệp trong gallery, players, logodoi.");
}
export function parseNews(b){
 return {title:text(b.title,160,"Tiêu đề"),content:text(b.content,3000,"Nội dung"),category:text(b.category,60,"Chuyên mục"),imageUrl:mediaId(b.imageUrl)?b.imageUrl:mediaUrl(b.imageUrl),videoUrl:mediaUrl(b.videoUrl)};
}
export function parseRule(b){
 const order=typeof b.sortOrder==="number"?b.sortOrder:typeof b.sortOrder==="string"&&/^\d{1,3}$/.test(b.sortOrder)?Number(b.sortOrder):NaN;
 if(!Number.isInteger(order)||order<0||order>999)throw new HttpError(400,"Thứ tự phải từ 0 đến 999.");
 return {title:text(b.title,160,"Tiêu đề"),content:text(b.content,3000,"Nội dung"),sortOrder:order};
}
export function requireEditableRules(status){
 if(!["draft","registration"].includes(status))throw new HttpError(409,"Điều lệ đã khóa khi giải bắt đầu.");
}
export async function getContent(pool,actor,tid){
 return withActorTransaction(pool,actor,async client=>{
   const t=await lockTournament(client,actor,tid);
   const {rows:news}=await client.query("SELECT id,title,category,content,image_url,video_url,is_published,to_char(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh','YYYY-MM-DD') AS created_date FROM news WHERE tournament_id=$1 ORDER BY created_at DESC,id",[tid]);
   const {rows:regulations}=await client.query("SELECT id,title,content,sort_order FROM regulations WHERE tournament_id=$1 ORDER BY sort_order,id",[tid]);
   return {tournament:mapManagedTournament(t),news:news.map(n=>({id:n.id,title:n.title,category:n.category,content:n.content,imageUrl:n.image_url,videoUrl:n.video_url,isPublished:n.is_published,createdAt:n.created_date})),regulations:regulations.map(r=>({id:r.id,title:r.title,content:r.content,sortOrder:r.sort_order}))};
 });
}
export async function mutateContent(pool,actor,b){
 const tid=b.tournamentId,action=b.action;
 if(!["news_create","news_edit","news_publish","news_unpublish","news_remove","rule_create","rule_edit","rule_remove"].includes(action))throw new HttpError(400,"Thao tác không hợp lệ.");
 return withActorTransaction(pool,actor,async client=>{
   const t=await lockTournament(client,actor,tid);
   if(action.startsWith("rule_"))requireEditableRules(t.status);
   let id=b.id;
   if(action==="news_create"){
     const n=parseNews(b);
       await assertMediaAccess(client,tid,n.imageUrl);
     const {rows:[r]}=await client.query("INSERT INTO news(tournament_id,title,category,content,image_url,video_url,is_published) VALUES($1,$2,$3,$4,$5,$6,false) RETURNING id",[tid,n.title,n.category,n.content,n.imageUrl,n.videoUrl]);id=r.id;
   }else if(action==="rule_create"){
     const r=parseRule(b);
     const {rows:[row]}=await client.query("INSERT INTO regulations(tournament_id,title,content,sort_order) VALUES($1,$2,$3,$4) RETURNING id",[tid,r.title,r.content,r.sortOrder]);id=row.id;
   }else{
     if(typeof id!=="string"||!/^[-A-Za-z0-9_]{1,100}$/.test(id))throw new HttpError(400,"Mã nội dung không hợp lệ.");
     const sql=action.startsWith("news_")?"SELECT id,is_published FROM news WHERE tournament_id=$1 AND id=$2 FOR UPDATE":"SELECT id FROM regulations WHERE tournament_id=$1 AND id=$2 FOR UPDATE";
     const {rows:[old]}=await client.query(sql,[tid,id]);
     if(!old)throw new HttpError(404,"Không tìm thấy nội dung trong giải.");
     if(action==="news_edit"){
       const n=parseNews(b);
       await assertMediaAccess(client,tid,n.imageUrl);
       await client.query("UPDATE news SET title=$3,category=$4,content=$5,image_url=$6,video_url=$7 WHERE tournament_id=$1 AND id=$2",[tid,id,n.title,n.category,n.content,n.imageUrl,n.videoUrl]);
     }else if(action==="news_publish"||action==="news_unpublish"){
       await client.query("UPDATE news SET is_published=$3 WHERE tournament_id=$1 AND id=$2",[tid,id,action==="news_publish"]);
     }else if(action==="news_remove"){
       if(old.is_published)throw new HttpError(409,"Ẩn bài trước khi xóa.");
       await client.query("DELETE FROM news WHERE tournament_id=$1 AND id=$2",[tid,id]);
     }else if(action==="rule_edit"){
       const r=parseRule(b);
       await client.query("UPDATE regulations SET title=$3,content=$4,sort_order=$5 WHERE tournament_id=$1 AND id=$2",[tid,id,r.title,r.content,r.sortOrder]);
     }else await client.query("DELETE FROM regulations WHERE tournament_id=$1 AND id=$2",[tid,id]);
   }
   await client.query("INSERT INTO audit_logs(user_id,tournament_id,action,entity_id) VALUES($1,$2,$3,$4)",[actor.id,tid,"content."+action,id]);
   return {id};
 });
}
