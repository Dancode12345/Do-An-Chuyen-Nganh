import test from "node:test";
import assert from "node:assert/strict";
import {identity} from "../src/utils/player-event-identity.js";
import {calculateScorers} from "../src/utils/standings.js";
import {assistRows} from "../src/utils/professional.js";
const team={id:"a",name:"A",players:[{id:"p",name:"An mới",number:19}]};
test("Mã cầu thủ, số áo hiện tại và biên bản lịch sử",()=>{
 const e={playerId:"p",name:"An",number:9};
 assert.equal(identity(team,e,0).number,19);
 assert.equal(e.number,9);
 assert.equal(identity(team,e,0).name,"An mới");
 assert.equal(identity(team,{playerId:"x",name:"An"},0).playerId,null);
 assert.notEqual(identity(team,e,0).id,identity({...team,id:"b"},e,0).id);
});
test("Không gộp nhầm người trùng tên khác áo; thiếu áo không suy đoán",()=>{
 const entries=[{name:"An",number:7},{name:"An",number:8},{name:"An",number:7},{name:"An"},{name:"An"}].map(e=>({...e,teamId:"a",goals:1,quantity:1}));
 const match={status:"finished",homeTeamId:"a",awayTeamId:"b",scorers:entries,assists:entries};
 for(const [rows,field] of [[calculateScorers([team],[match]),"goals"],[assistRows([team],[match]),"assists"]]){
  assert.equal(rows.length,4);
  assert.equal(rows.reduce((sum,p)=>sum+p[field],0),5);
  assert.equal(rows.find(p=>p.number===7)[field],2);
  assert.ok(rows.every(p=>p.playerId===null));
 }
});
