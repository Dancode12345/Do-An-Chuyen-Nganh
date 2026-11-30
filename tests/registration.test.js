import test from "node:test";
import assert from "node:assert/strict";
import {parsePublicRegistration,registerTeam,createRegistrationHandler} from "../server/registration.mjs";
const body={tournamentId:"demo",name:" Đội A ",shortName:" A ",confirm:true};
function pool(overrides={}){
 const calls=[];
 const client={async query(sql,args=[]){
  calls.push({sql,args});
  if(sql.startsWith("SELECT id,status"))return {rows:[{id:"demo",status:"registration",is_published:true,is_demo:false,registration_online:true,...overrides.tournament}]};
  if(sql.startsWith("SELECT EXISTS"))return {rows:[{found:!!overrides.schedule}]};
  if(sql.startsWith("SELECT (SELECT"))return {rows:[{active:2,total:3,recent:0,...overrides.limits}]};
  if(sql.startsWith("SELECT id FROM teams"))return {rowCount:overrides.duplicate?1:0,rows:[]};
  if(sql.startsWith("INSERT INTO teams"))return {rows:[{id:"new-team"}]};
  return {rows:[]};
 },release(){}};
 return {calls,connect:async()=>client};
}
test("Đăng ký online chỉ nhận tên đội, không nhận quyền hoặc nhóm từ khách",()=>{
 assert.deepEqual(parsePublicRegistration({...body,status:"approved",group:"A",logo:"https://bad.test"}),{tournamentId:"demo",name:"Đội A",shortName:"A"});
 assert.throws(()=>parsePublicRegistration({...body,confirm:false}),{status:400});
 assert.throws(()=>parsePublicRegistration({...body,name:" "}),{status:400});
});
test("Đội đăng ký luôn chờ duyệt và ghi audit",async()=>{
 const p=pool();
 assert.deepEqual(await registerTeam(p,{...body,status:"approved"}),{id:"new-team",status:"pending"});
 assert.match(p.calls.find(c=>c.sql.startsWith("INSERT INTO teams")).sql,/'pending'/);
 assert.ok(p.calls.some(c=>c.sql.startsWith("INSERT INTO audit_logs")));
 assert.ok(p.calls.some(c=>c.sql==="COMMIT"));
});
test("Chặn giải đóng, ẩn, minh họa hoặc đã có lịch",async()=>{
 for(const override of [{tournament:{registration_online:false}},{tournament:{is_published:false}},{tournament:{is_demo:true}},{schedule:true},{tournament:{status:"in_progress"}}]){
  const p=pool(override);
  await assert.rejects(registerTeam(p,body),{status:409});
  assert.ok(p.calls.some(c=>c.sql==="ROLLBACK"));
  assert.ok(!p.calls.some(c=>c.sql.startsWith("INSERT INTO teams")));
 }
});
test("Giới hạn đăng ký và chặn đội trùng",async()=>{
 await assert.rejects(registerTeam(pool({limits:{recent:4}}),body),{status:429});
 await assert.rejects(registerTeam(pool({limits:{active:32}}),body),{status:409});
 await assert.rejects(registerTeam(pool({duplicate:true}),body),{status:409});
});
test("API đăng ký từ chối GET mà không truy cập DB",async()=>{
 const res={setHeader(){},end(s){this.body=JSON.parse(s)}};
 await createRegistrationHandler(()=>{throw Error("must not connect")})({method:"GET"},res);
 assert.equal(res.statusCode,405);
});
