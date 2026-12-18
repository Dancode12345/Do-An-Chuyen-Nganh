import test from "node:test";
import assert from "node:assert/strict";
import { parseGroup,parseTeam,parsePlayer,assertRosterEditable,nextTeamStatus,mutateRoster,getRoster,balancedGroupDraw } from "../server/roster.mjs";

const actor={id:"11111111-1111-4111-8111-111111111111",role:"btc"};
const tour={id:"demo",status:"registration",format:"group_knockout"};
function fakePool(handler,current=tour){
  const calls=[];
  const client={async query(sql,args=[]){calls.push({sql,args});if(sql.startsWith("SELECT id,role,")&&sql.includes("FROM users WHERE id=$1 AND is_active=true FOR UPDATE"))return {rows:[actor]};if(sql.includes("FOR UPDATE OF t"))return {rows:current?[current]:[]};if(sql.includes("AS used FROM teams"))return {rows:[{used:0}]};return handler(sql,args);},release(){calls.push({sql:"release"});}};
  return {calls,pool:{connect:async()=>client}};
}
const team={name:" Đội A ",shortName:"A",logo:"",color:"#17A964",group:""};
test("Chuẩn hóa bảng đấu và kiểm tra thể thức, tên, màu, logo",()=>{
 assert.deepEqual(parseGroup({code:" a ",name:" Bảng A "}),{code:"A",name:"Bảng A"});
 assert.throws(()=>parseGroup({code:"a b",name:"A"}),{status:400});
 assert.equal(parseTeam(team,"group_knockout").name,"Đội A");
 assert.throws(()=>parseTeam({...team,group:"A"},"round_robin"),{status:400});
 assert.throws(()=>parseTeam({...team,logo:"javascript:alert(1)"},"group_knockout"),{status:400});
 assert.throws(()=>parseTeam({...team,color:"blue"},"group_knockout"),{status:400});
});
test("Số áo và vị trí hợp lệ, không chấp nhận số âm hoặc lẻ",()=>{
 assert.deepEqual(parsePlayer({name:" Cầu thủ A ",number:"09",position:"Tiền đạo"}),{name:"Cầu thủ A",number:9,position:"Tiền đạo"});
 for(const number of ["",0,100,-1,1.5,"1e1"])assert.throws(()=>parsePlayer({name:"A",number}),{status:400});
 assert.throws(()=>parsePlayer({name:"A",number:1,position:"invalid"}),{status:400});
});
test("Không sửa đăng ký khi đã bắt đầu, không đổi trạng thái đội có lịch",()=>{
 assert.doesNotThrow(()=>assertRosterEditable("draft"));
 assert.throws(()=>assertRosterEditable("in_progress"),{status:409});
 assert.throws(()=>assertRosterEditable("completed"),{status:409});
 assert.throws(()=>nextTeamStatus("approved","withdrawn",true),{status:409});
 assert.equal(nextTeamStatus("pending","approved",false),"approved");
});
test("Đội mới chờ duyệt, có transaction và audit đúng phạm vi",async()=>{
 const {pool,calls}=fakePool(sql=>sql.startsWith("INSERT INTO teams")?{rows:[{id:"team1"}]}:{rows:[],rowCount:0});
 assert.deepEqual(await mutateRoster(pool,actor,{...team,tournamentId:"demo",action:"team_create",status:"approved"}),{id:"team1"});
 const insert=calls.find(c=>c.sql.startsWith("INSERT INTO teams"));
 assert.match(insert.sql,/'pending'/);assert.equal(insert.args[0],"demo");
 assert.ok(calls.some(c=>c.sql.startsWith("INSERT INTO audit_logs")&&c.args[1]==="demo"));
 assert.ok(calls.some(c=>c.sql==="COMMIT"));
});
test("Trùng tên đội và trùng số áo được từ chối",async()=>{
 const a=fakePool(sql=>sql.startsWith("SELECT id FROM teams")?{rowCount:1,rows:[{id:"x"}]}:{rowCount:0,rows:[]});
 await assert.rejects(mutateRoster(a.pool,actor,{...team,tournamentId:"demo",action:"team_create"}),{status:409});
 const b=fakePool(sql=>{if(sql.startsWith("SELECT id,name,short_name"))return {rows:[{id:"t",status:"approved"}]};if(sql.startsWith("INSERT INTO players"))throw Object.assign(new Error("duplicate"),{code:"23505"});return {rows:[]};});
 await assert.rejects(mutateRoster(b.pool,actor,{tournamentId:"demo",action:"player_create",teamId:"t",name:"A",number:9,position:""}),{status:409});
 assert.ok(b.calls.some(c=>c.sql==="ROLLBACK"));
});
test("Từ chối truy cập giải ngoài quyền và không ghi dữ liệu",async()=>{
 const {pool,calls}=fakePool(()=>({rows:[]}),null);
 await assert.rejects(getRoster(pool,actor,"other"),{status:403});
 await assert.rejects(mutateRoster(pool,actor,{...team,tournamentId:"other",action:"team_create"}),{status:403});
 assert.ok(!calls.some(c=>c.sql.startsWith("INSERT INTO teams")));
});
test("Không sửa/xóa cầu thủ từ đội hoặc giải khác",async()=>{
 const {pool,calls}=fakePool(sql=>sql.startsWith("SELECT id,name,short_name")?{rows:[{id:"t",status:"approved"}]}:{rows:[]});
 await assert.rejects(mutateRoster(pool,actor,{tournamentId:"demo",teamId:"t",playerId:"other",action:"player_remove"}),{status:404});
 assert.ok(!calls.some(c=>c.sql.startsWith("DELETE FROM players")));
});
test("Không sửa danh sách giải đang thi đấu",async()=>{
 const {pool,calls}=fakePool(()=>({rows:[]}),{...tour,status:"in_progress"});
 await assert.rejects(mutateRoster(pool,actor,{...team,tournamentId:"demo",action:"team_create"}),{status:409});
 assert.ok(!calls.some(c=>c.sql.startsWith("INSERT INTO teams")));
});

test("Bốc thăm cân bằng và không ghi đè bảng đã lập",()=>{
 const teams=Array.from({length:7},(_,i)=>({id:String(i),status:"approved",group_code:null}));
 const groups=[{code:"A"},{code:"B"}],draw=balancedGroupDraw(teams,groups,n=>n-1);
 assert.equal(draw.filter(t=>t.group==="A").length,4);
 assert.equal(draw.filter(t=>t.group==="B").length,3);
 assert.equal(new Set(draw.map(t=>t.id)).size,7);
 assert.throws(()=>balancedGroupDraw([{...teams[0],group_code:"A"},...teams.slice(1)],groups),{status:409});
 assert.throws(()=>balancedGroupDraw([...teams,{id:"pending",status:"pending"}],groups),{status:409});
 assert.throws(()=>balancedGroupDraw(teams.slice(0,3),groups),{status:409});
});
