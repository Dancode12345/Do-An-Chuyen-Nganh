// Local-only fixture helper. Never run automatically on deployment.
import {createPool} from "../server/db.mjs";
import {readCompetitionProfile} from "../src/utils/competition-profile.js";

const entries=[
 {name:"FC Hậu Sanh",short:"HS",coach:"hlv01",color:"#dc2626"},
 {name:"FC Sinh Viên",short:"SV",coach:"hlv02",color:"#2563eb"},
 {name:"FC Thanh Niên",short:"TN",coach:"hlv03",color:"#15803d"},
 {name:"FC Đoàn Kết",short:"DK",coach:"hlv04",color:"#d97706"},
 {name:"FC Học Sinh",short:"HSS",coach:"hlv05",color:"#7c3aed"},
 {name:"FC Sức Trẻ",short:"ST",coach:"hlv06",color:"#334155"}
];
const positions=[[1,"Thủ môn"],[4,"Hậu vệ"],[6,"Hậu vệ"],[8,"Tiền vệ"],[9,"Tiền đạo"]];
const norm=s=>String(s).trim().normalize("NFC").toLowerCase();
const args=process.argv.slice(2);
const tid=args[0];
const apply=args.includes("--apply");
if(!tid||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tid)||args.slice(1).some(a=>a!=="--apply")||args.length>2){
 console.error("Cách dùng: npm run db:mini6 -- <mã giải UUID> [--apply]");
 process.exit(1);
}
const pool=createPool();
let client;
try{
 client=await pool.connect();
 await client.query("BEGIN ISOLATION LEVEL SERIALIZABLE");
 const {rows:[t]}=await client.query("SELECT id,name,status,is_demo,format,competition_profile FROM tournaments WHERE id=$1 FOR UPDATE",[tid]);
 if(!t)throw Error("Không tìm thấy giải. Kiểm tra mã giải và DATABASE_URL.");
 const profile=readCompetitionProfile(t.competition_profile);
 if(t.is_demo||t.status!=="registration"||t.format!=="group_knockout"||profile?.type!=="football_5"||profile.playersPerSide!==5||profile.rosterLimit<5)throw Error("Chỉ hỗ trợ giải sân 5, vòng bảng + loại trực tiếp, đang mở đăng ký và không phải giải minh họa.");
 if((await client.query("SELECT 1 FROM matches WHERE tournament_id=$1 LIMIT 1",[tid])).rowCount)throw Error("Giải đã lập lịch. Không được thêm đội.");
 const {rows:existing}=await client.query("SELECT t.id,t.name,t.short_name,t.status,(SELECT count(*)::int FROM players p WHERE p.tournament_id=t.tournament_id AND p.team_id=t.id) AS players FROM teams t WHERE t.tournament_id=$1",[tid]);
 for(const row of existing){
  const match=entries.find(e=>norm(e.name)===norm(row.name)&&norm(e.short)===norm(row.short_name));
  if(!match||!["pending","approved"].includes(row.status))throw Error("Có đội ngoài bộ dữ liệu hoặc không còn tham dự: "+row.name+". Dừng để bảo vệ dữ liệu.");
 }
 const found=new Map();
 for(const e of entries){
  const hits=existing.filter(r=>norm(r.name)===norm(e.name)||norm(r.short_name)===norm(e.short));
  if(hits.length>1||hits.some(r=>norm(r.name)!==norm(e.name)||norm(r.short_name)!==norm(e.short)))throw Error("Tên đội hoặc tên viết tắt bị trùng không khớp: "+e.name);
  if(hits.length)found.set(e.short,hits[0]);
 }
 const hs=found.get("HS");
 if(!hs||hs.players<5||hs.players>profile.rosterLimit)throw Error("Cần có FC Hậu Sanh đã đăng ký với số cầu thủ hợp lệ. Không tạo hay sửa đội này.");
 console.log("Giải đích: "+t.name+" ("+tid+")");
 console.log(apply?"CHẾ ĐỘ GHI: chỉ thêm đội còn thiếu.":"XEM TRƯỚC: không ghi dữ liệu; thêm --apply để tạo.");
 const plans=[];
 for(const e of entries.slice(1)){
  if(found.has(e.short)){console.log("GIỮ NGUYÊN: "+e.name+" ("+found.get(e.short).players+" cầu thủ)");continue;}
  const {rows:[u]}=await client.query("SELECT u.id,u.role,u.is_active,EXISTS(SELECT 1 FROM tournament_memberships tm WHERE tm.tournament_id=$1 AND tm.user_id=u.id) AS in_scope,EXISTS(SELECT 1 FROM coach_assignments ca WHERE ca.tournament_id=$1 AND ca.user_id=u.id) AS already_assigned FROM users u WHERE lower(u.username)=$2",[tid,e.coach]);
  const uid=u?.role==="coach"&&u.is_active&&u.in_scope&&!u.already_assigned?u.id:null;
  if(!uid)console.warn("CHƯA GẮN HLV: "+e.coach+" — thiếu tài khoản, sai vai trò, không thuộc giải hoặc đã có đội. BTC có thể phân công sau; không tự sửa quyền.");
  plans.push({e,uid});
 }
 let created=0;
 for(const {e,uid} of plans){
  console.log((apply?"THÊM: ":"DỰ KIẾN: ")+e.name+" / 5 cầu thủ / "+(uid?e.coach:"chưa có HLV"));
  if(!apply)continue;
  const {rows:[team]}=await client.query("INSERT INTO teams(tournament_id,name,short_name,logo,color,representative_name,affiliation,status) VALUES($1,$2,$3,$4,$5,$6,$7,'pending') RETURNING id",[tid,e.name,e.short,"/logodoi/BTT.jpg",e.color,"HLV "+e.name.slice(3),"Đội kiểm thử"]);
  for(const [number,position] of positions)await client.query("INSERT INTO players(tournament_id,team_id,name,jersey_number,position) VALUES($1,$2,$3,$4,$5)",[tid,team.id,e.short+" "+String(number).padStart(2,"0"),number,position]);
  if(uid)await client.query("INSERT INTO coach_assignments(tournament_id,team_id,user_id) VALUES($1,$2,$3)",[tid,team.id,uid]);
  await client.query("INSERT INTO audit_logs(tournament_id,action,entity_id,details) VALUES($1,'test.mini6_seed',$2,$3::jsonb)",[tid,team.id,JSON.stringify({players:5,coachAssigned:!!uid,source:"local test fixture"})]);
  created++;
 }
 if(apply){
  await client.query("COMMIT");
  console.log("THÀNH CÔNG: thêm "+created+" đội, "+created*5+" cầu thủ. Các đội mới chờ BTC duyệt.");
 }else{
  await client.query("ROLLBACK");
  console.log("DỰ KIẾN: "+plans.length+" đội, "+plans.length*5+" cầu thủ. Chưa thay đổi dữ liệu.");
 }
 console.log("Tiếp theo: BTC vào Đội & cầu thủ, tải lại, duyệt hồ sơ và chia bảng A/B.");
}catch(e){
 if(client)await client.query("ROLLBACK").catch(()=>{});
 console.error("Dừng thao tác, không lưu thay đổi: "+(e.code||e.message));
 process.exitCode=1;
}finally{
 client?.release();
 await pool.end();
}
