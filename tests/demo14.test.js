import test from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {makeDemo14,validateDemo14} from "../scripts/demo14-data.mjs";
import {calculateStandings,calculateScorers} from "../src/utils/standings.js";
import {buildTournamentPayload} from "../server/tournament-payload.mjs";
const d=makeDemo14();
test("Demo 14 đội có 196 cầu thủ, 45 trận và sự kiện khớp tỷ số",()=>{
 assert.equal(validateDemo14(d).matches,45);
 assert.equal(d.summary.players,196);
 assert.equal(d.tournament.isDemo,true);
 assert.deepEqual(makeDemo14(),d);
});
test("Bảng xếp hạng thật của giao diện khớp cặp bán kết và chung kết",()=>{
 const rows=calculateStandings(d.teams,d.matches);
 assert.deepEqual(rows.filter(r=>r.group==="A").slice(0,2).map(r=>r.id),["lq10-11","k24"]);
 assert.deepEqual(rows.filter(r=>r.group==="B").slice(0,2).map(r=>r.id),["ftn","fqd"]);
 assert.equal(d.matches.at(-1).winnerTeamId,"lq10-11");
});
test("API chuyển sự kiện thành thống kê vua phá lưới, kiến tạo và cầu thủ xuất sắc",()=>{
 const payload=buildTournamentPayload({
 tournament:{id:d.tournament.id,status:"completed",is_demo:true,champion_team_id:d.tournament.championTeamId},
 teams:d.teams.map(t=>({id:t.id,name:t.name,short_name:t.shortName,logo:t.logo,color:t.color,group_code:t.group,status:t.status})),
 players:d.players.map(p=>({id:p.id,team_id:p.teamId,name:p.name,jersey_number:p.number,position:p.position})),
 matches:d.matches.map(m=>({id:m.id,stage:m.stage,group_code:m.group,round_name:m.round,home_team_id:m.homeTeamId,away_team_id:m.awayTeamId,status:m.status,home_score:m.homeScore,away_score:m.awayScore,winner_team_id:m.winnerTeamId,home_penalties:m.homePenalties,away_penalties:m.awayPenalties,star_name:m.starName,star_team:m.starTeam,star_image:m.starImage})),
 events:d.events.map(e=>({id:e.id,match_id:e.matchId,team_id:e.teamId,player_id:e.playerId,recorded_name:e.name,jersey_number:e.number,minute:e.minute,event_kind:e.kind,quantity:e.quantity}))
 });
 const top=calculateScorers(payload.teams,payload.matches)[0];
 assert.equal(top.name,d.summary.goldenBoot.name);assert.equal(top.goals,d.summary.goldenBoot.goals);
 assert.equal(payload.matches.at(-1).starPlayer.name,d.summary.mvp.name);
 assert.equal(payload.teams.flatMap(t=>t.players).reduce((sum,p)=>sum+p.goals,0),d.summary.goals);
 assert.equal(payload.teams.flatMap(t=>t.players).reduce((sum,p)=>sum+p.assists,0),d.summary.assists);
});
test("Logo, ảnh tin và minh họa cầu thủ đều có trong public",()=>{
 for(const path of [...d.teams.map(t=>t.logo),...d.news.map(n=>n.imageUrl),...d.matches.map(m=>m.starImage)])assert.ok(existsSync(new URL("../public"+path,import.meta.url)),path);
});


test("Số áo demo đa dạng, hợp lệ, không trùng và không làm thay đổi thành tích",()=>{
 const before=makeDemo14({originalNumbers:true});
 assert.deepEqual(d.matches,before.matches);
 assert.deepEqual(d.players.map(({number,...p})=>p),before.players.map(({number,...p})=>p));
 assert.deepEqual(d.events.map(({number,...e})=>e),before.events.map(({number,...e})=>e));
 assert.deepEqual(d.news,before.news);
 assert.deepEqual(d.summary,before.summary);
 for(const team of d.teams){
  const numbers=d.players.filter(p=>p.teamId===team.id).map(p=>p.number);
  assert.equal(new Set(numbers).size,14);
  assert.ok(numbers.some(n=>n>14));
  assert.ok(numbers.every(n=>Number.isInteger(n)&&n>=1&&n<=99));
 }
 assert.equal(d.players.find(p=>p.id==="lq10-11-p09").number,9);
 assert.equal(d.players.find(p=>p.id==="lq10-11-p10").number,10);
});

test("Kế hoạch đổi số áo chỉ chấp nhận dữ liệu mẫu, chạy lại không đổi, từ chối hồ sơ đã bị sửa",async()=>{
 const {planDemoJerseys}=await import("../scripts/demo14-jerseys.mjs");
 const before=makeDemo14({originalNumbers:true});
 const rows=data=>data.players.map(p=>({id:p.id,team_id:p.teamId,name:p.name,position:p.position,jersey_number:p.number}));
 const events=data=>data.events.map(e=>({player_id:e.playerId,team_id:e.teamId,recorded_name:e.name,jersey_number:e.number,source:"legacy_demo"}));
 const changes=planDemoJerseys(before,d,rows(before),events(before));
 assert.ok(changes.length>100);
 assert.equal(new Set(changes.map(c=>c.team_id+"|"+c.temp_number)).size,changes.length);
 assert.ok(changes.every(c=>c.temp_number>=80&&c.temp_number<=93));
 assert.deepEqual(planDemoJerseys(before,d,rows(d),events(d)),[]);
 const altered=rows(before);altered[0]={...altered[0],name:"Đã sửa"};
 assert.throws(()=>planDemoJerseys(before,d,altered,events(before)));
 assert.throws(()=>planDemoJerseys(before,d,rows(before),[{...events(before)[0],source:"manual"}]));
});
