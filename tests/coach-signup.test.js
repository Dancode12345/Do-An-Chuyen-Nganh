import test from "node:test";
import assert from "node:assert/strict";
import {mutateWorkspace} from "../server/staff.mjs";

const coach={id:"hlv",role:"coach"};
const body={action:"team_register",tournamentId:"cup",name:"FC UED",shortName:"UED",
  representative:"HLV",phone:"0901234567",confirm:true,playerConsent:true,players:[{name:"An",number:9}]};

function fixture({active=7,scheduled=false,assigned=false,...overrides}={}){
  const calls=[];
  const tournament={id:"cup",status:"registration",registration_online:true,is_published:true,max_teams:8,...overrides};
  const client={release(){},async query(sql,args){
    calls.push({sql,args});
    if(sql.startsWith("SELECT id,role,"))return {rows:[coach]};
    if(sql.includes("to_regclass"))return {rows:[{ready:true}]};
    if(sql.includes("FROM tournaments WHERE id=$1 FOR UPDATE"))return {rows:[tournament]};
    if(sql.includes("FROM matches"))return {rows:[{found:scheduled}]};
    if(sql.startsWith("SELECT 1 FROM coach_assignments"))return {rowCount:Number(assigned)};
    if(sql.includes("AS active,"))return {rows:[{active,total:active}]};
    if(sql.startsWith("INSERT INTO teams"))return {rows:[{id:"team"}]};
    return {rows:[],rowCount:0};
  }};
  return {calls,run:()=>mutateWorkspace({connect:async()=>client},coach,body)};
}

test("HLV chưa có phân công được đăng ký, liên kết đúng đội trong cùng giao dịch",async()=>{
  const f=fixture();
  assert.deepEqual(await f.run(),{id:"team",status:"pending"});
  assert.deepEqual(f.calls.find(q=>q.sql.startsWith("INSERT INTO tournament_memberships")).args,["cup","hlv"]);
  assert.deepEqual(f.calls.find(q=>q.sql.startsWith("INSERT INTO coach_assignments")).args,["cup","team","hlv"]);
  assert.equal(f.calls.at(-1).sql,"COMMIT");
});

test("Không tạo đội hoặc cấp quyền nếu giải không nhận hồ sơ, đủ suất hoặc HLV đã có đội",async()=>{
  for(const options of [{active:8},{assigned:true},{scheduled:true},{is_published:false},{registration_online:false},{is_demo:true},{status:"draft"}]){
    const f=fixture(options);
    await assert.rejects(f.run(),{status:409});
    assert.equal(f.calls.at(-1).sql,"ROLLBACK");
    assert.equal(f.calls.some(q=>q.sql.startsWith("INSERT")),false);
  }
});
