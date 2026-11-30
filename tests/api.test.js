import test from "node:test";
import assert from "node:assert/strict";
import { buildTournamentPayload } from "../server/tournament-payload.mjs";
import { createApiHandler } from "../server/http.mjs";

const fixture={
  tournament:{id:"demo",name:"Giải mẫu",is_demo:true},
  teams:[{id:"a",name:"Đội A",short_name:"A",group_code:"A"}],
  players:[{id:"p",team_id:"a",name:"Cầu thủ",jersey_number:10}],
  matches:[{id:"m",status:"finished",home_team_id:"a",away_team_id:"b",home_score:1,away_score:0}],
  events:[
    {id:"e1",match_id:"m",team_id:"a",player_id:"p",recorded_name:"Cầu thủ",event_kind:"goal",quantity:1},
    {id:"e2",match_id:"m",team_id:"a",player_id:"p",recorded_name:"Cầu thủ",event_kind:"own_goal",quantity:1},
    {id:"e3",match_id:"m",team_id:"a",recorded_name:"Cầu thủ",event_kind:"yellow",quantity:1},
    {id:"e4",match_id:"hidden",team_id:"a",player_id:"p",event_kind:"goal",quantity:10}
  ]
};
test("API chuyển dữ liệu SQL sang cấu trúc giao diện, bỏ OG và trận ẩn khỏi tổng bàn",()=>{
  const d=buildTournamentPayload(fixture);
  assert.equal(d.teams[0].players[0].goals,1);
  assert.equal(d.matches[0].scorers.length,2);
  assert.equal(d.matches[0].scorers[1].goalType,"OG");
  assert.equal(d.matches[0].cards[0].type,"yellow");
  assert.equal(d.tournament.isDemo,true);
});
async function invoke(endpoint,url,method="GET",deps={}){
  let response;
  const headers={};
  const res={statusCode:0,setHeader(k,v){headers[k]=v;},end(body){response=JSON.parse(body);}};
  const handler=createApiHandler(endpoint,{pool:()=>({query:async()=>({rows:[]})}),list:async()=>[],load:async(_,id)=>id==="demo"?buildTournamentPayload(fixture):null,...deps});
  await handler({method,url},res);
  return {status:res.statusCode,body:response,headers};
}
test("API trạng thái trả 200 và không lộ chuỗi kết nối",async()=>{
  const r=await invoke("status","/api/status");
  assert.equal(r.status,200);
  assert.equal(r.body.databaseConnected,true);
  assert.equal(r.headers["Cache-Control"],"no-store");
});
test("API công khai từ chối phương thức ghi",async()=>{
  const r=await invoke("tournaments","/api/tournaments","POST");
  assert.equal(r.status,405);
  assert.equal(r.headers.Allow,"GET");
});
test("API chi tiết kiểm tra id, trả 404 khi không tìm thấy và 200 khi tồn tại",async()=>{
  assert.equal((await invoke("tournament","/api/tournament")).status,400);
  assert.equal((await invoke("tournament","/api/tournament?id=bad%20id")).status,400);
  assert.equal((await invoke("tournament","/api/tournament?id=unknown")).status,404);
  const r=await invoke("tournament","/api/tournament?id=demo");
  assert.equal(r.status,200);
  assert.equal(r.body.data.tournament.id,"demo");
});
test("API không tiết lộ lỗi kết nối nội bộ",async()=>{
  const r=await invoke("status","/api/status","GET",{pool:()=>{throw Error("secret test string");}});
  assert.equal(r.status,503);
  assert.equal(r.body.databaseConnected,false);
  assert.ok(!JSON.stringify(r.body).includes("secret test string"));
});
