import test from "node:test";
import assert from "node:assert/strict";
import { parseTournamentFields,nextTournamentState,createTournament,updateTournament } from "../server/tournament-admin.mjs";

const fields={name:" Giải thử nghiệm ",season:"2027",organizer:"BTC",venue:"Sân A",format:"group_knockout",startsOn:"2027-06-01",endsOn:"2027-06-30"};
test("Tạo giải kiểm tra tên, thể thức và thời gian hợp lệ",()=>{
 assert.equal(parseTournamentFields(fields).name,"Giải thử nghiệm");
 assert.throws(()=>parseTournamentFields({...fields,name:" "}),{status:400});
 assert.throws(()=>parseTournamentFields({...fields,format:"invalid"}),{status:400});
 assert.throws(()=>parseTournamentFields({...fields,startsOn:"2027-02-30"}),{status:400});
 assert.throws(()=>parseTournamentFields({...fields,endsOn:"2027-05-01"}),{status:400});
});
test("Không công bố giải nháp và không bắt đầu giải khi chưa có lịch",()=>{
 const draft={status:"draft",is_published:false};
 assert.throws(()=>nextTournamentState(draft,"publish"),{status:409});
 const open=nextTournamentState(draft,"open_registration");
 assert.equal(open.status,"registration");
 assert.equal(nextTournamentState(open,"publish").is_published,true);
 assert.throws(()=>nextTournamentState(open,"start",0),{status:409});
 assert.equal(nextTournamentState(open,"start",1).status,"in_progress");
 assert.equal(nextTournamentState({...open,is_published:true},"unpublish").is_published,false);
});
const actor={id:"11111111-1111-4111-8111-111111111111",role:"btc"};
function fakePool(handler){
 const calls=[];
 const client={async query(sql,args=[]){calls.push({sql,args});if(sql.startsWith("SELECT id,role,")&&sql.includes("FROM users WHERE id=$1 AND is_active=true FOR UPDATE"))return {rows:[actor]};return handler(sql,args);},release(){calls.push({sql:"release"});}};
 return {calls,pool:{connect:async()=>client}};
}
test("BTC tạo giải nháp và được gán quyền trong cùng giao dịch",async()=>{
 const {pool,calls}=fakePool(sql=>sql.startsWith("INSERT INTO tournaments")?{rows:[{id:"new-id",name:"Giải thử nghiệm",status:"draft",is_published:false}]}:{rows:[]});
 const result=await createTournament(pool,actor,{...fields,status:"completed",isPublished:true});
 assert.equal(result.status,"draft");assert.equal(result.isPublished,false);
 assert.ok(calls.some(c=>c.sql.startsWith("INSERT INTO tournament_memberships")&&c.args[0]==="new-id"&&c.args[1]===actor.id));
 assert.ok(calls.some(c=>c.sql.startsWith("INSERT INTO audit_logs")));
 assert.ok(calls.some(c=>c.sql==="COMMIT"));
});
test("BTC không được sửa giải ngoài phạm vi và giao dịch rollback",async()=>{
 const {pool,calls}=fakePool(()=>({rows:[]}));
 await assert.rejects(updateTournament(pool,actor,{...fields,action:"edit",tournamentId:"other"}),{status:403});
 assert.ok(calls.some(c=>c.sql==="ROLLBACK"));
 assert.ok(!calls.some(c=>c.sql.startsWith("UPDATE tournaments")));
});
test("Không thay đổi thể thức sau khi đã có đội hoặc bảng",async()=>{
 const {pool,calls}=fakePool(sql=>sql.includes("FOR UPDATE OF t")?{rows:[{id:"own",format:"round_robin",status:"registration"}]}:sql.includes("AS total")?{rows:[{total:2}]}:{rows:[]});
 await assert.rejects(updateTournament(pool,actor,{...fields,action:"edit",tournamentId:"own"}),{status:409});
 assert.ok(!calls.some(c=>c.sql.startsWith("UPDATE tournaments")));
});

const cup={id:"cup",name:"Mùa Xuân",season:"2027",status:"registration"};
const remove={action:"delete",tournamentId:cup.id,confirmName:cup.name,confirmSeason:cup.season,confirmStatus:cup.status};
test("Xóa đúng giải trong phạm vi BTC và lưu nhật ký trước khi xóa",async()=>{
 const {pool,calls}=fakePool(sql=>sql.includes("FOR UPDATE OF t")?{rows:[cup]}:{rowCount:1});
 assert.deepEqual(await updateTournament(pool,actor,remove),{id:cup.id,deleted:true});
 const audit=calls.findIndex(c=>c.args?.[2]==="tournament.delete");
 const deletion=calls.findIndex(c=>c.sql.startsWith("DELETE FROM tournaments WHERE id=$1"));
 assert.ok(audit>=0&&deletion>audit);
 assert.deepEqual(calls[deletion].args,[cup.id]);
 assert.ok(calls.some(c=>c.sql==="COMMIT"));
});
test("Chặn xóa ngoài quyền, sai tên, sai mùa hoặc giải vừa chuyển trạng thái",async()=>{
 for(const change of [null,{confirmName:""},{confirmName:"Khác"},{confirmSeason:"2026"},{confirmStatus:"draft"}]){
   const {pool,calls}=fakePool(()=>({rows:change?[cup]:[]}));
   await assert.rejects(updateTournament(pool,actor,{...remove,...change}),{status:change?409:403});
   assert.ok(!calls.some(c=>c.sql.startsWith("DELETE")));
   assert.ok(calls.some(c=>c.sql==="ROLLBACK"));
 }
});
test("Hoàn tác nhật ký khi không xóa được giải",async()=>{
 const {pool,calls}=fakePool(sql=>sql.includes("FOR UPDATE OF t")?{rows:[cup]}:{rowCount:0});
 await assert.rejects(updateTournament(pool,actor,remove),{status:409});
 assert.ok(calls.some(c=>c.sql==="ROLLBACK"));
});
