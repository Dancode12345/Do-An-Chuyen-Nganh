import test from "node:test";
import assert from "node:assert/strict";
import {balancedGroupDraw} from "../server/roster.mjs";
import {initialPairs,advancePairs} from "../server/competition-rules.mjs";
import {groupPlan,compareRunners} from "../src/utils/group-format.js";

const tour={format:"group_knockout"};
function setup(n,k){
  const groups=Array.from({length:k},(_,i)=>({code:String.fromCharCode(65+i)}));
  const teams=Array.from({length:n},(_,i)=>({id:String(i+100),name:"Team "+i,status:"approved"}));
  const draw=balancedGroupDraw(teams,groups,m=>m-1);
  teams.forEach((t,i)=>t.group_code=draw[i].group);
  const matches=initialPairs(tour,teams,groups).map(p=>({
    stage:"group",status:"finished",home_team_id:p.homeTeamId,away_team_id:p.awayTeamId,
    home_score:p.homeTeamId<p.awayTeamId?1:0,away_score:p.homeTeamId<p.awayTeamId?0:1
  }));
  return {groups,teams,matches};
}

test("Mọi cấu hình 4–32 đội có số đội chênh tối đa 1, gặp nhau đúng một lần trong bảng",()=>{
  for(let n=4;n<=32;n++)for(let k=2;k<=Math.floor(n/2);k++){
    const {groups,teams,matches}=setup(n,k);
    const plan=groupPlan(k,n);
    assert.deepEqual(groups.map(g=>teams.filter(t=>t.group_code===g.code).length),plan.sizes);
    assert.equal(matches.length,plan.matches);
    const seen=new Set(),code=id=>teams.find(t=>t.id===id).group_code;
    for(const m of matches){
      assert.equal(code(m.home_team_id),code(m.away_team_id));
      seen.add([m.home_team_id,m.away_team_id].sort().join("-"));
    }
    assert.equal(seen.size,matches.length);
  }
});

test("2–16 bảng đi tiếp đúng số đội, không gặp lại cùng bảng ở lượt đầu",()=>{
  for(let k=2;k<=16;k++){
    const {groups,teams,matches}=setup(2*k,k);
    const expected=2**(Math.floor(Math.log2(k))+1);
    const runnerGroups=groups.slice(0,expected-k).map(g=>g.code);
    const pairs=advancePairs(tour,teams,groups,matches,{runnerGroups,reason:"Bốc thăm theo điều lệ"});
    assert.equal(pairs.length,expected/2);
    const ids=new Set(pairs.flatMap(p=>[p.homeTeamId,p.awayTeamId]));
    assert.equal(ids.size,expected);
    for(const t of teams.slice(0,k))assert.ok(ids.has(t.id));
    const code=id=>teams.find(t=>t.id===id).group_code;
    for(const pair of pairs)assert.notEqual(code(pair.homeTeamId),code(pair.awayTeamId));
  }
});

test("12 đội 3 bảng, BTC phải xử lý hòa ở suất nhì cuối cùng",()=>{
  const {teams,groups,matches}=setup(12,3);
  assert.equal(matches.length,18);
  for(const body of [{},{runnerGroups:["B"]},{runnerGroups:["X"],reason:"Sai bảng"}])
    assert.throws(()=>advancePairs(tour,teams,groups,matches,body),{status:409});
  const semi=advancePairs(tour,teams,groups,matches,{runnerGroups:["B"],reason:"Bốc thăm"});
  assert.equal(semi[0].round,"Bán kết");
  assert.ok(semi.some(p=>p.awayTeamId===teams[4].id));
});

test("So sánh đội nhì dùng trung bình mỗi trận",()=>{
  assert.ok(compareRunners({points:4,played:2},{points:5,played:3})<0);
  assert.ok(compareRunners({points:6,played:3,goalDifference:1},{points:4,played:2,goalDifference:1})>0);
  assert.throws(()=>setup(7,4),{status:409});
});
