import {makeDemo14,validateDemo14} from "./demo14-data.mjs";
import {planDemoJerseys} from "./demo14-jerseys.mjs";
import {createPool} from "../server/db.mjs";

const original=makeDemo14({originalNumbers:true}),target=makeDemo14();
validateDemo14(original);validateDemo14(target);
const id=target.tournament.id,apply=process.argv.includes("--apply");
const pool=createPool();let client;
try{
 client=await pool.connect();
 await client.query(apply?"BEGIN":"BEGIN READ ONLY");
 const {rows:[t]}=await client.query("SELECT id,is_demo,status FROM tournaments WHERE id=$1"+(apply?" FOR UPDATE":""),[id]);
 if(!t||!t.is_demo||t.status!=="completed")throw Error("Không tìm thấy đúng giải demo 14 đội đã kết thúc. Không sửa giải thật hoặc giải khác.");
 const {rows:players}=await client.query("SELECT id,team_id,name,position,jersey_number FROM players WHERE tournament_id=$1 ORDER BY team_id,id"+(apply?" FOR UPDATE":""),[id]);
 const {rows:events}=await client.query("SELECT player_id,team_id,recorded_name,jersey_number,source FROM match_events WHERE tournament_id=$1"+(apply?" FOR UPDATE":""),[id]);
 const changes=planDemoJerseys(original,target,players,events);
 console.table(changes.map(x=>({doi:x.team_id,cau_thu:x.name,so_cu:x.old_number,so_moi:x.new_number})));
 if(!apply){
  console.log("Xem trước: "+changes.length+" cầu thủ cần đổi số áo. Chưa ghi dữ liệu.");
  console.log("Để áp dụng: npm run db:demo14:jerseys -- --apply");
 }else if(changes.length){
  // Move changed rows to unused 80–93 first to avoid transient UNIQUE collisions.
  const rows=JSON.stringify(changes);
  const temp=await client.query("UPDATE players p SET jersey_number=x.temp_number FROM jsonb_to_recordset($2::jsonb) AS x(id text,team_id text,temp_number int) WHERE p.tournament_id=$1 AND p.id=x.id AND p.team_id=x.team_id",[id,rows]);
  if(temp.rowCount!==changes.length)throw Error("Số hồ sơ cập nhật không khớp.");
  const final=await client.query("UPDATE players p SET jersey_number=x.new_number FROM jsonb_to_recordset($2::jsonb) AS x(id text,team_id text,new_number int) WHERE p.tournament_id=$1 AND p.id=x.id AND p.team_id=x.team_id",[id,rows]);
  if(final.rowCount!==changes.length)throw Error("Số hồ sơ cập nhật không khớp.");
  const updated=await client.query("UPDATE match_events e SET jersey_number=p.jersey_number FROM players p WHERE e.tournament_id=$1 AND p.tournament_id=e.tournament_id AND p.id=e.player_id AND p.team_id=e.team_id AND e.source='legacy_demo' AND e.jersey_number IS DISTINCT FROM p.jersey_number",[id]);
  await client.query("INSERT INTO audit_logs(tournament_id,action,entity_id,details) VALUES($1,'demo.renumber_jerseys',$1,$2::jsonb)",[id,JSON.stringify({players:changes.length,events:updated.rowCount,changes:changes.map(({id,team_id,old_number,new_number})=>({id,team_id,old_number,new_number}))})]);
  console.log("Đã cập nhật "+changes.length+" số áo và đồng bộ "+updated.rowCount+" sự kiện demo trong giao dịch.");
 }else console.log("Giải demo đã có số áo mới, không cần thay đổi.");
 await client.query("COMMIT");
 if(apply)console.log("Hoàn tất. Không xóa, thêm hoặc sửa ID cầu thủ, tỷ số, bàn thắng, kiến tạo hay thẻ phạt.");
}catch(error){
 await client?.query("ROLLBACK").catch(()=>{});
 console.error("Không cập nhật số áo: "+error.message);process.exitCode=1;
}finally{client?.release();await pool.end();}
