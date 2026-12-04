import test from "node:test";
import assert from "node:assert/strict";
import {mini6Fixtures,orientScores} from "../scripts/fixtures/mini6-results.mjs";

test("Mini6 has eight reports after the manually approved first match",()=>{
 assert.equal(mini6Fixtures.length,8);
 assert.equal(mini6Fixtures.filter(x=>x.stage==="group").length,5);
 assert.equal(mini6Fixtures.filter(x=>x.round==="Bán kết").length,2);
 assert.equal(mini6Fixtures.filter(x=>x.pending).length,1);
 for(const f of mini6Fixtures){
  assert.equal(f.events.filter(e=>e.kind==="goal"&&e.team===f.home).length,f.homeScore);
  assert.equal(f.events.filter(e=>e.kind==="goal"&&e.team===f.away).length,f.awayScore);
  assert.ok(f.events.every(e=>[f.home,f.away].includes(e.team)&&e.minute>=0&&e.minute<=40));
 }
});
test("Mini6 orientation preserves scores and penalty winner when schedule reverses home/away",()=>{
 const f=mini6Fixtures.at(-1);
 assert.deepEqual(orientScores(f,"HS","DK"),{homeScore:1,awayScore:1,homePenalties:3,awayPenalties:2});
 assert.deepEqual(orientScores(f,"DK","HS"),{homeScore:1,awayScore:1,homePenalties:2,awayPenalties:3});
 assert.throws(()=>orientScores(f,"HS","SV"));
});
