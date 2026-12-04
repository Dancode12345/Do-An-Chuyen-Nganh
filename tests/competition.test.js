import test from "node:test";
import assert from "node:assert/strict";
import { rrPairs,knockoutPairs,initialPairs,schedulePairs,vnDate,parseResult,validateEvents,resolveRank,advancePairs } from "../server/competition-rules.mjs";
const teams=["a","b","c","d","e","f","g","h"].map((id,i)=>({id,name:id,group_code:i<4?"A":"B",status:"approved"}));
const groups=[{code:"A"},{code:"B"}];
const tour={format:"group_knockout",starts_on:"2026-12-28",ends_on:"2027-01-05",venue:"Sân"};
const times={firstDate:"2026-12-28",firstTime:"14:00",secondTime:"16:00",venue:"Sân"};
test("Hai bảng bốn đội sinh đúng 12 cặp, không trùng",()=>{
 const p=initialPairs(tour,teams,groups);assert.equal(p.length,12);
 assert.equal(new Set(p.map(x=>[x.homeTeamId,x.awayTeamId].sort().join("-"))).size,12);
});
test("Vòng tròn đội lẻ và lượt về đảo sân",()=>{
 const p=rrPairs(["a","b","c"],null,true);assert.equal(p.length,6);
 assert.deepEqual(p.slice(3).map(x=>[x.homeTeamId,x.awayTeamId]),p.slice(0,3).map(x=>[x.awayTeamId,x.homeTeamId]));
});
test("Loại trực tiếp hỗ trợ lũy thừa hai, từ chối đội lẻ",()=>{
 assert.equal(knockoutPairs(["a","b","c","d"])[0].round,"Bán kết");
 assert.throws(()=>knockoutPairs(["a","b","c"]),{status:409});
});
test("Lịch 12 trận đúng giờ VN, không trùng đội trong ngày",()=>{
 const p=schedulePairs(initialPairs(tour,teams,groups),tour,times);assert.equal(p.length,12);
 const keys=p.flatMap(m=>[m.homeTeamId,m.awayTeamId].map(t=>vnDate(m.kickoff)+t));
 assert.equal(new Set(keys).size,keys.length);assert.equal(vnDate(p.at(-1).kickoff),"2027-01-02");
 assert.throws(()=>schedulePairs(p,{...tour,ends_on:"2026-12-29"},times),{status:409});
 assert.throws(()=>schedulePairs(p,tour,{...times,secondTime:"15:00"}),{status:400});
});
test("Không sinh lịch khi còn đội chờ duyệt hoặc chưa chia bảng",()=>{
 assert.throws(()=>initialPairs(tour,[...teams,{id:"x",status:"pending"}],groups),{status:409});
 assert.throws(()=>initialPairs(tour,teams.map((t,i)=>i===0?{...t,group_code:null}:t),groups),{status:409});
});
const m={stage:"knockout",status:"scheduled",home_team_id:"a",away_team_id:"b"};
test("Tỷ số luân lưu bắt buộc nếu loại trực tiếp hòa",()=>{
 assert.throws(()=>parseResult(m,{status:"finished",homeScore:1,awayScore:1,homePenalties:4,awayPenalties:4}),{status:400});
 const result=parseResult(m,{status:"finished",homeScore:1,awayScore:1,homePenalties:"4",awayPenalties:"3"});
 assert.equal(result.winnerTeamId,"a");
 assert.throws(()=>parseResult(m,{status:"finished",homeScore:"",awayScore:0}),{status:400});
});
test("Sự kiện đúng cầu thủ, phản lưới tính cho đối thủ, thiếu chi tiết được đánh dấu",()=>{
 const players=[{id:"p",team_id:"a",name:"A",jersey_number:9}];
 const result={homeScore:0,awayScore:1};
 const e={playerId:"p",kind:"own_goal",minute:12};
 assert.equal(validateEvents(m,result,[e],players).needsReview,false);
 assert.equal(validateEvents(m,result,[],players).needsReview,true);
 assert.throws(()=>validateEvents(m,result,[{...e,kind:"goal"}],players),{status:409});
 assert.throws(()=>validateEvents(m,result,[{...e,playerId:"wrong"}],players),{status:400});
});
test("Đồng hạng cần xác nhận, không đổi đội có thứ hạng khác",()=>{
 const rows=[{id:"a",points:4,goalDifference:1,goalsFor:2,headToHeadPoints:1},{id:"b",points:4,goalDifference:1,goalsFor:2,headToHeadPoints:1},{id:"c",points:0,goalDifference:0,goalsFor:0,headToHeadPoints:0}];
 assert.throws(()=>resolveRank(rows,1),{status:409});assert.deepEqual(resolveRank(rows,1,["b"],"Theo điều lệ"),["b"]);
 assert.throws(()=>resolveRank(rows,1,["c"],"Theo điều lệ"),{status:409});
});
test("Vòng bảng hoàn tất sinh bán kết chéo, hai đội thắng sinh chung kết",()=>{
 const pairs=initialPairs(tour,teams,groups);
 const matches=pairs.map((p,i)=>({id:String(i),stage:p.stage,round_name:p.round,home_team_id:p.homeTeamId,away_team_id:p.awayTeamId,status:"finished",home_score:p.homeTeamId<p.awayTeamId?2:0,away_score:p.homeTeamId<p.awayTeamId?0:2}));
 const semi=advancePairs(tour,teams,groups,matches,{});
 assert.deepEqual(semi.map(p=>[p.homeTeamId,p.awayTeamId]),[["a","f"],["e","b"]]);
 const semis=semi.map((p,i)=>({id:"s"+i,stage:"knockout",round_name:p.round,status:"finished",winner_team_id:p.homeTeamId,kickoff:"2027-01-03T07:00:00Z"}));
 assert.equal(advancePairs(tour,teams,groups,[...matches,...semis],{})[0].round,"Chung kết");
 assert.throws(()=>advancePairs(tour,teams,groups,[...matches,{...semis[0],status:"scheduled"}],{}),{status:409});
});

test("Hai bảng ba đội: sáu trận trong ba ngày với hai khung giờ",()=>{
 const six=teams.filter(t=>!["d","h"].includes(t.id));
 const pairs=initialPairs(tour,six,groups);
 assert.deepEqual(pairs.map(p=>p.group),["A","B","A","B","A","B"]);
 const scheduled=schedulePairs(pairs,tour,times);
 assert.equal(vnDate(scheduled.at(-1).kickoff),"2026-12-30");
 assert.equal(new Set(scheduled.flatMap(m=>[m.homeTeamId,m.awayTeamId].map(t=>vnDate(m.kickoff)+t))).size,12);
});
