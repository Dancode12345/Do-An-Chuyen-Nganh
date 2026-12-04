import test from "node:test";
import assert from "node:assert/strict";
import {buildBracketLinks,bracketConnectorPath,buildKnockoutRounds} from "../src/utils/match-center.js";

const match=(id,round,homeTeamId,awayTeamId,winnerTeamId,status="finished")=>({id,stage:"knockout",round,homeTeamId,awayTeamId,winnerTeamId,status});
const semi1=match("s1","Bán kết","a","b","a"),semi2=match("s2","Bán kết","c","d","c"),final=match("f","Chung kết","a","c","a");
const rounds=matches=>buildKnockoutRounds({format:"group_knockout"},matches).rounds;
test("Nối hai bán kết vào chung kết và nối đến nhà vô địch đã xác nhận",()=>{
 const links=buildBracketLinks(rounds([semi1,semi2,final]),"a");
 assert.deepEqual(links,[{from:"3:s1",to:"4:f",kind:"advance"},{from:"3:s2",to:"4:f",kind:"advance"},{from:"4:f",to:"champion",kind:"champion"}]);
});
test("Không suy đoán lịch tương lai, kết quả chưa xác nhận hoặc nhà vô địch không khớp",()=>{
 assert.deepEqual(buildBracketLinks(rounds([semi1,semi2]),"a"),[]);
 assert.deepEqual(buildBracketLinks(rounds([{...semi1,status:"live"},{...semi2,winnerTeamId:null},final]),"b"),[]);
 assert.equal(buildBracketLinks(rounds([semi1,semi2,{...final,status:"scheduled"}]),"a").length,2);
 assert.equal(buildBracketLinks(rounds([semi1,semi2,final]),null).length,2);
});
test("Từ chối liên kết khi đội thắng bị trùng hoặc cặp kế tiếp mơ hồ",()=>{
 const duplicate={...semi1,id:"s3",awayTeamId:"e"};
 assert.equal(buildBracketLinks(rounds([semi1,duplicate,final]),null).length,0);
 const secondFinal={...final,id:"f2",awayTeamId:"e"};
 assert.deepEqual(buildBracketLinks(rounds([semi1,final,secondFinal]),"a"),[]);
});
test("Đường nối vuông góc đúng điểm đầu cuối, bỏ tọa độ lỗi",()=>{
 assert.equal(bracketConnectorPath({x:100,y:40},{x:140,y:100}),"M 100 40 H 120 V 100 H 140");
 assert.equal(bracketConnectorPath({x:140,y:40},{x:100,y:100}),null);
 assert.equal(bracketConnectorPath({x:NaN,y:40},{x:100,y:100}),null);
});
