import test from "node:test";
import assert from "node:assert/strict";
import {awardLeaders,validateAwards,saveSeasonAwards} from "../server/awards.mjs";
import {parsePlayerAvatar} from "../server/roster.mjs";
import {buildTournamentPayload} from "../server/tournament-payload.mjs";
const players=[{id:"p",position:"Tiền đạo"},{id:"g",position:"Thủ môn"},{id:"q",position:"Tiền vệ"}];
test("Vua phá lưới chỉ xác nhận đồng dẫn đầu khi đủ biên bản",()=>{
 const goals=[{id:"p",goals:5},{id:"q",goals:5},{id:"g",goals:1},{id:"other",goals:100}];
 const leaders=awardLeaders(players,goals,false);
 assert.deepEqual(leaders.map(x=>x.id),["p","q"]);
 assert.deepEqual(awardLeaders(players,goals,true),[]);
 assert.deepEqual(validateAwards({mvpPlayerId:"p",goalkeeperPlayerId:"g",confirmTopScorers:true},players,leaders),{mvpPlayerId:"p",goalkeeperPlayerId:"g",topScorerIds:["p","q"]});
 assert.throws(()=>validateAwards({mvpPlayerId:"other",goalkeeperPlayerId:"g",confirmTopScorers:false},players,leaders),{status:400});
 assert.throws(()=>validateAwards({mvpPlayerId:"",goalkeeperPlayerId:"q",confirmTopScorers:false},players,leaders),{status:400});
 assert.throws(()=>validateAwards({mvpPlayerId:"",goalkeeperPlayerId:"",confirmTopScorers:true},players,[]),{status:409});
});
test("Ảnh cầu thủ chỉ dùng media nội bộ hoặc null",()=>{
 const url="/api/media?id=12345678-1234-1234-1234-123456789abc";
 assert.equal(parsePlayerAvatar(url),url);
 assert.equal(parsePlayerAvatar(""),null);
 assert.throws(()=>parsePlayerAvatar("https://example.com/photo.jpg"),{status:400});
});
test("Payload chỉ công bố danh hiệu của cầu thủ thuộc dữ liệu giải đã kết thúc",()=>{
 const fixture={tournament:{id:"t",status:"completed",season_awards:{mvpPlayerId:"p",goalkeeperPlayerId:"hidden",topScorerIds:["p","hidden","p"],privateKey:"secret"}},teams:[{id:"a"}],players:[{id:"p",team_id:"a",avatar_url:"/api/media?id=12345678-1234-1234-1234-123456789abc"}]};
 const d=buildTournamentPayload(fixture);
 assert.deepEqual(d.tournament.seasonAwards,{mvpPlayerId:"p",goalkeeperPlayerId:null,topScorerIds:["p"]});
 assert.equal(d.teams[0].players[0].avatarUrl,fixture.players[0].avatar_url);
 assert.equal(buildTournamentPayload({...fixture,tournament:{...fixture.tournament,status:"registration"}}).tournament.seasonAwards.mvpPlayerId,null);
});
test("Không được ghi giải thưởng vào giải ngoài quyền hoặc giải chưa kết thúc",async()=>{
 const actor={id:"00000000-0000-0000-0000-000000000001",role:"btc"};
 for(const row of [null,{id:"t",status:"registration"}]){
  const calls=[];
  const client={query:async(sql)=>{calls.push(sql);return {rows:sql.startsWith("SELECT id,role")?[actor]:sql.includes("FOR UPDATE OF t")?row?[row]:[]:[]};},release(){}};
  await assert.rejects(saveSeasonAwards({connect:async()=>client},actor,{tournamentId:"t"}),{status:row?409:403});
  assert.equal(calls.some(s=>s.startsWith("UPDATE tournaments")),false);assert.ok(calls.includes("ROLLBACK"));
 }
});
