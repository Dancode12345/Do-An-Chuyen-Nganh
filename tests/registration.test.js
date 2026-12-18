import test from "node:test";
import assert from "node:assert/strict";
import {parsePublicRegistration,registerTeam,createRegistrationHandler} from "../server/registration.mjs";
const body={tournamentId:"demo",name:" Đội A ",shortName:" A ",representative:" Đại diện A ",phone:"090 123 4567",confirm:true};
function pool(overrides={}){
 const calls=[];
 const client={async query(sql,args=[]){
  calls.push({sql,args});
  if(sql.startsWith("SELECT id,status"))return {rows:[{id:"demo",status:"registration",is_published:true,is_demo:false,registration_online:true,...overrides.tournament}]};
  if(sql.startsWith("SELECT EXISTS"))return {rows:[{found:!!overrides.schedule}]};
  if(sql.startsWith("SELECT (SELECT"))return {rows:[{active:2,total:3,recent:0,...overrides.limits}]};
  if(sql.startsWith("SELECT id FROM teams"))return {rowCount:overrides.duplicate?1:0,rows:[]};
  if(sql.startsWith("SELECT id FROM tournament_media"))return {rows:overrides.oldImage?[{id:overrides.oldImage}]:[]};
  if(sql.startsWith("SELECT count(*)::int AS total FROM tournament_media"))return {rows:[{total:overrides.imageCount??0}]};
  if(sql.startsWith("INSERT INTO tournament_media"))return {rows:[{id:"11111111-1111-4111-8111-111111111111"}]};
  if(sql.startsWith("INSERT INTO players")&&overrides.failPlayer)throw Error("player insert failed");
  if(sql.startsWith("INSERT INTO teams"))return {rows:[{id:"new-team"}]};
  return {rows:[]};
 },release(){}};
 return {calls,connect:async()=>client};
}
test("Đăng ký nhận hồ sơ nhưng không nhận quyền, nhóm hoặc URL logo tùy ý",()=>{
 assert.deepEqual(parsePublicRegistration({...body,status:"approved",group:"A",logo:"https://bad.test"}),{tournamentId:"demo",name:"Đội A",shortName:"A",color:"#17A964",representative:"Đại diện A",phone:"0901234567",email:"",affiliation:"",players:[],image:null});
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

test("Chặn liên hệ không hợp lệ, trùng số áo, thiếu xác nhận hoặc ảnh sai định dạng",()=>{
 for(const extra of [{phone:"abc"},{representative:""},{email:"x@"},{logoImage:"PHN2Zz4="},{players:[{name:"An",number:1}],playerConsent:false},{players:[{name:"An",number:1},{name:"B",number:"01"}],playerConsent:true},{players:new Array(33).fill({name:"A",number:1}),playerConsent:true}]){
  assert.throws(()=>parsePublicRegistration({...body,...extra}),{status:400});
 }
});
const jpeg=Buffer.from([255,216,255,192,0,8,8,0,1,0,1,1,255,217]).toString("base64");
const complete={...body,color:"#123456",logoImage:jpeg,players:[{name:"An",number:9,position:"Tiền đạo"}],playerConsent:true};
test("Logo, liên hệ và cầu thủ cùng giao dịch với đội pending, không ghi PII vào audit",async()=>{
 const p=pool();
 await registerTeam(p,complete);
 const team=p.calls.find(c=>c.sql.startsWith("INSERT INTO teams"));
 assert.equal(team.args[3],"/api/media?id=11111111-1111-4111-8111-111111111111");
 assert.equal(team.args[4],"#123456");assert.equal(team.args[6],"0901234567");
 assert.deepEqual(p.calls.find(c=>c.sql.startsWith("INSERT INTO players")).args,["demo","new-team","An",9,"Tiền đạo"]);
 assert.deepEqual(p.calls.find(c=>c.sql.startsWith("INSERT INTO audit_logs")).args,["demo","new-team"]);
 assert.ok(p.calls.some(c=>c.sql==="COMMIT"));
});
test("Ảnh chỉ được ghi sau kiểm tra giới hạn; lỗi cầu thủ rollback toàn bộ",async()=>{
 const denied=pool({duplicate:true});await assert.rejects(registerTeam(denied,complete),{status:409});assert.ok(!denied.calls.some(c=>c.sql.startsWith("INSERT INTO tournament_media")));
 const full=pool({imageCount:1200});await assert.rejects(registerTeam(full,complete),{status:409});assert.ok(!full.calls.some(c=>c.sql.startsWith("INSERT INTO teams")));
 const failed=pool({failPlayer:true});await assert.rejects(registerTeam(failed,complete),/player insert failed/);assert.ok(failed.calls.some(c=>c.sql==="ROLLBACK"));assert.ok(!failed.calls.some(c=>c.sql==="COMMIT"));
});

test("Ảnh từng cầu thủ được lưu cùng hồ sơ pending và không tin avatarUrl từ client",async()=>{
 const p=pool();
 await registerTeam(p,{...body,players:[{name:"An",number:9,position:"Tiền đạo",avatarImage:jpeg,avatarUrl:"https://bad.test"},{name:"Bình",number:4,position:"Hậu vệ"}],playerConsent:true});
 const inserts=p.calls.filter(c=>c.sql.startsWith("INSERT INTO players"));
 assert.deepEqual(inserts[0].args,["demo","new-team","An",9,"Tiền đạo","/api/media?id=11111111-1111-4111-8111-111111111111"]);
 assert.deepEqual(inserts[1].args,["demo","new-team","Bình",4,"Hậu vệ"]);
 assert.ok(p.calls.some(c=>c.sql==="COMMIT"));
});
test("Ảnh cầu thủ phải hợp lệ và có xác nhận đồng ý",()=>{
 const f={...body,players:[{name:"An",number:9,avatarImage:jpeg}]};
 assert.throws(()=>parsePublicRegistration(f),{status:400});
 assert.throws(()=>parsePublicRegistration({...f,playerConsent:true,players:[{...f.players[0],avatarImage:"A".repeat(81924)}]}),{status:400});
 assert.throws(()=>parsePublicRegistration({...f,playerConsent:true,players:[{...f.players[0],avatarImage:"PHN2Zz4="}]}),{status:400});
 assert.ok(Buffer.isBuffer(parsePublicRegistration({...f,playerConsent:true}).players[0].avatarImage));
});
test("Lỗi lưu cầu thủ có ảnh rollback toàn bộ hồ sơ",async()=>{
 const p=pool({failPlayer:true});
 await assert.rejects(registerTeam(p,{...body,players:[{name:"An",number:9,avatarImage:jpeg}],playerConsent:true}),/player insert failed/);
 assert.ok(p.calls.some(c=>c.sql.startsWith("INSERT INTO tournament_media")));
 assert.ok(p.calls.some(c=>c.sql==="ROLLBACK"));
 assert.ok(!p.calls.some(c=>c.sql==="COMMIT"));
});

test("Đăng ký công khai kiểm tra giới hạn riêng của giải",async()=>{
 const db=pool({tournament:{max_teams:2},limits:{active:2}});
 await assert.rejects(registerTeam(db,body),{status:409});
});
