import test from "node:test";
import assert from "node:assert/strict";
import {advanceScoreRail} from "../src/utils/score-rail-motion.js";
import {scoreRailEntries} from "../src/utils/portal-home.js";

test("Cuộn ngang đều, chạm cuối đổi chiều và quay lại đầu",()=>{
 assert.deepEqual(advanceScoreRail(10,100,1,2),{position:12,direction:1,hitEdge:false});
 assert.deepEqual(advanceScoreRail(99,100,1,2),{position:100,direction:-1,hitEdge:true});
 assert.deepEqual(advanceScoreRail(100,100,-1,2),{position:98,direction:-1,hitEdge:false});
 assert.deepEqual(advanceScoreRail(1,100,-1,2),{position:0,direction:1,hitEdge:true});
 assert.deepEqual(advanceScoreRail(0,0,1,2),{position:0,direction:1,hitEdge:false});
});
test("Dải điểm có thể lấy tất cả 45 trận, không lặp ID",()=>{
 const recent=Array.from({length:45},(_,i)=>({id:"m"+i}));
 const buckets={live:[],upcoming:[],recent,pending:[recent[0]]};
 assert.equal(scoreRailEntries(buckets).length,8);
 assert.equal(scoreRailEntries(buckets,Infinity).length,45);
 assert.deepEqual(scoreRailEntries(buckets,Infinity).map(x=>x.match.id),recent.map(x=>x.id));
});
test("Tiến độ liên tục đến cả hai đầu, không vượt giới hạn",()=>{
 let position=0,direction=1,edges=[];
 for(let i=0;i<2000;i++){
  const next=advanceScoreRail(position,437,direction,1.17);
  position=next.position;direction=next.direction;
  assert.ok(position>=0&&position<=437);
  if(next.hitEdge)edges.push(position);
 }
 assert.ok(edges.length>=4);
 assert.deepEqual(edges.slice(0,4),[437,0,437,0]);
});
