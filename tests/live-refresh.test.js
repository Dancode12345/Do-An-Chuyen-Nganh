import test from "node:test";
import assert from "node:assert/strict";
import {liveRefreshDelay,isLiveRefreshRoute,createLiveRefreshLoop} from "../src/utils/live-refresh.js";

const data=(status,matches=[])=>({tournament:{status},matches});
test("Tự đồng bộ 15s khi đang đá, 30s trong giải, 60s khi đăng ký; không poll giải kết thúc",()=>{
 assert.equal(liveRefreshDelay(data("in_progress",[{status:"live"}])),15000);
 assert.equal(liveRefreshDelay(data("in_progress")),30000);
 assert.equal(liveRefreshDelay(data("registration")),60000);
 assert.equal(liveRefreshDelay(data("in_progress"),true),60000);
 assert.equal(liveRefreshDelay(data("completed",[{status:"live"}])),null);
 assert.equal(liveRefreshDelay(data("draft")),null);
 assert.equal(liveRefreshDelay(null),null);
});
test("Không đồng bộ tự động tại đăng nhập, quản trị, đăng ký đội hoặc route lạ",()=>{
 for(const route of ["#/","#/teams","#/teams/a","#/players/p1","#/match-center","#/match-center/standings","#/match-center/bracket","#/match-center/scorers","#/match-center/upcoming","#/match-center/live","#/match-center/recent","#/match-center/pending","#/match/1","#/news","#/news/1","#/regulations","#/stats",""])assert.equal(isLiveRefreshRoute(route),true,route);
 for(const route of ["#/login","#/admin","#/register-team","#/unknown","#/match-center/bad"])assert.equal(isLiveRefreshRoute(route),false,route);
});
test("Vòng đồng bộ không chồng request; dừng hẹn giờ khi khuất và tải ngay khi quay lại",async()=>{
 const jobs=new Map();let sequence=0,visible=true,ms=15000,calls=[],finish;
 const loop=createLiveRefreshLoop({
  load:async initial=>{calls.push(initial);if(!initial)await new Promise(resolve=>{finish=resolve;});},
  enabled:()=>visible,delay:()=>ms,
  setTimer:(fn,delay)=>{assert.equal(delay,ms);jobs.set(++sequence,fn);return sequence;},
  clearTimer:id=>jobs.delete(id)
 });
 await loop.start();assert.deepEqual(calls,[true]);assert.equal(jobs.size,1);
 const [id,fn]=jobs.entries().next().value;jobs.delete(id);const pending=fn();
 assert.equal(jobs.size,0);assert.deepEqual(calls,[true,false]);
 await loop.sync(true);assert.deepEqual(calls,[true,false]);
 finish();await pending;assert.equal(jobs.size,1);
 visible=false;loop.sync();assert.equal(jobs.size,0);
 visible=true;const returning=loop.sync(true);assert.deepEqual(calls,[true,false,false]);assert.equal(jobs.size,0);
 ms=null;finish();await returning;assert.equal(jobs.size,0);
 loop.stop();await loop.sync(true);assert.equal(jobs.size,0);
});
test("Dọn timer và không hẹn tiếp sau khi hủy vòng đang tải",async()=>{
 const jobs=new Map();let finish,calls=0;
 const loop=createLiveRefreshLoop({load:async()=>{calls++;await new Promise(resolve=>{finish=resolve;});},enabled:()=>true,delay:()=>15000,setTimer:fn=>{jobs.set(1,fn);return 1;},clearTimer:id=>jobs.delete(id)});
 const pending=loop.start();loop.stop();finish();await pending;
 assert.equal(calls,1);assert.equal(jobs.size,0);await loop.sync(true);assert.equal(calls,1);
});
