import test from "node:test";
import assert from "node:assert/strict";
import {findPlayer,playerHref,playerHistory,eventOverview,cardRows} from "../src/utils/player-profile.js";
import {activeSection,routeTitle} from "../src/utils/navigation.js";
const data={"teams":[{"id":"a","name":"A","players":[{"id":"p","name":"An","number":19}]},{"id":"b","name":"B","players":[{"id":"q","name":"An","number":19}]}]};
const m={"id":"m","status":"finished","homeTeamId":"a","awayTeamId":"b","homeScore":2,"awayScore":1,"scorers":[{"id":"e","playerId":"p","teamId":"a","name":"An","number":9,"minute":7,"goals":2,"quantity":2},{"id":"og","playerId":"p","teamId":"a","name":"An","number":9,"minute":7,"goals":1,"quantity":2,"goalType":"OG"}],"assists":[{"id":"e","playerId":"p","teamId":"a","name":"An","number":9,"minute":7,"goals":2,"quantity":1}],"cards":[{"id":"e","playerId":"p","teamId":"a","name":"An","number":9,"minute":7,"goals":2,"quantity":2,"type":"yellow"},{"id":"e","playerId":"p","teamId":"a","name":"An","number":9,"minute":7,"goals":2,"quantity":1,"type":"red"},{"id":"e","playerId":"q","teamId":"b","name":"An","number":9,"minute":7,"goals":2,"quantity":1,"type":"yellow"}]};

test("Hồ sơ và đường dẫn theo mã cầu thủ",()=>{
 assert.equal(findPlayer(data,"p").team.id,"a");
 assert.equal(findPlayer(data,"missing"),null);
 assert.equal(playerHref("x/y"),"#/players/x%2Fy");
 assert.equal(activeSection("/players/p"),"/teams");
 assert.equal(routeTitle("/players/p"),"Hồ sơ cầu thủ");
 assert.equal(activeSection("/players/"),null);
});
test("Chỉ sự kiện của cầu thủ đúng đội trong trận kết thúc",()=>{
 const p=playerHistory([m,{...m,status:"live"}],"a","p");
 assert.deepEqual([p.goals,p.ownGoals,p.assists,p.yellow,p.red,p.recordedMatches],[2,1,1,2,1,1]);
 assert.equal(p.history[0].events[0].number,9);
 assert.equal(playerHistory([m],"b","p").goals,0);
 assert.equal(playerHistory([m],"a","missing").history.length,0);
});
test("Thống kê từng đội và thẻ đúng định danh",()=>{
 const o=eventOverview([m]),cards=cardRows(data.teams,[m]);
 assert.deepEqual([o.goals,o.ownGoals,o.assists,o.yellow,o.red,o.review],[2,1,1,3,1,0]);
 assert.equal(eventOverview([{...m,homeScore:1,awayScore:2}]).review,1);
 assert.equal(cards.length,2);
 assert.equal(cards.find(x=>x.playerId==="p").number,19);
});
