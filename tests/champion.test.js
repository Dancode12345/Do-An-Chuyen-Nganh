import test from "node:test";
import assert from "node:assert/strict";
import {championSummary} from "../src/utils/champion.js";
const teams=[{id:"a",name:"LQ10-11"},{id:"b",name:"FC Thanh Niên"}];
const tournament={status:"completed",championTeamId:"a"};
const final={id:"f",status:"finished",stage:"knockout",round:"Chung kết",homeTeamId:"b",awayTeamId:"a",homeScore:1,awayScore:1,homePenalties:3,awayPenalties:4,winnerTeamId:"a",starPlayer:{name:"Huy",team:"LQ10-11"},scorers:[{teamId:"a",name:"Huy",goals:1},{teamId:"b",name:"An",goals:1}]};
test("Chỉ hiện đội vô địch đã xác nhận từ dữ liệu đúng giải",()=>{
 assert.equal(championSummary({...tournament,status:"in_progress"},teams,[final]),null);
 assert.equal(championSummary({...tournament,championTeamId:null},teams,[final]),null);
 assert.equal(championSummary(tournament,[teams[1]],[final]),null);
 assert.equal(championSummary(tournament,teams,[final]).champion.id,"a");
});
test("Thành tích và chung kết tính đúng đội khách thắng luân lưu, không cộng bàn luân lưu",()=>{
 const result=championSummary(tournament,teams,[final]);
 assert.equal(result.stats.played,1);assert.equal(result.stats.won,1);
 assert.equal(result.stats.goalsFor,1);assert.equal(result.opponent.id,"b");
 assert.equal(result.final.starPlayer.name,"Huy");assert.equal(result.leaders.length,2);
});
test("Giải vòng tròn không giả lập chung kết; loại chung kết không thuộc đội vô địch",()=>{
 const league={...final,stage:"league",round:"Vòng 1",winnerTeamId:null,homeScore:0,awayScore:1};
 assert.equal(championSummary(tournament,teams,[league]).final,null);
 assert.equal(championSummary(tournament,teams,[{...final,winnerTeamId:"b"}]).final,null);
});
test("Không chọn tùy tiện một chung kết trùng; cảnh báo biên bản cần đối chiếu",()=>{
 const result=championSummary(tournament,teams,[final,{...final,id:"f2",needsReview:true}]);
 assert.equal(result.final,null);assert.equal(result.needsReview,true);
});
