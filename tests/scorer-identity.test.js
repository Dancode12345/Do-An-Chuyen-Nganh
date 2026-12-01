import test from "node:test";
import assert from "node:assert/strict";
import {calculateScorers} from "../src/utils/standings.js";
import {assistRows,rankMetric} from "../src/utils/professional.js";
test("Current shirt number in rankings, historical event kept, no cross-team merge",()=>{
 const teams=[{id:"a",name:"A",players:[{id:"p",name:"A player",number:25}]},{id:"b",name:"B",players:[{id:"p",name:"B player",number:7}]}];
 const e={playerId:"p",name:"Old",number:9,teamId:"a",goals:2,quantity:2};
 const m={status:"finished",homeTeamId:"a",awayTeamId:"b",scorers:[e,{...e,teamId:"b",goals:1},{...e,goalType:"OG",goals:4}],assists:[e]};
 const rows=calculateScorers(teams,[m,{...m,status:"live"}]);
 assert.deepEqual(rows.map(p=>[p.name,p.number,p.goals]),[["A player",25,2],["B player",7,1]]);
 assert.equal(assistRows(teams,[m])[0].number,25);assert.equal(e.number,9);
 assert.equal(rankMetric([{id:"a",name:"A",goals:2},{id:"b",name:"B",goals:2}],"goals")[1].rank,1);
});
