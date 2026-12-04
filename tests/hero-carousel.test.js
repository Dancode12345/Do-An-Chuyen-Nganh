import test from "node:test";
import assert from "node:assert/strict";
import {heroSlides,nextHeroIndex,swipeDirection,canAutoAdvance,HERO_AUTOPLAY_MS,scheduleHeroAdvance,heroMotionMode} from "../src/utils/hero-carousel.js";

test("Trang chủ có đúng ba slide, ưu tiên nhà vô địch chỉ khi đã xác định",()=>{
 assert.deepEqual(heroSlides(true,true).map(s=>s.id),["champion","overview","story"]);
 assert.deepEqual(heroSlides(false,true).map(s=>s.id),["overview","match","story"]);
 assert.equal(heroSlides(false,false)[2].label,"Thống kê mùa giải");
});
test("Điều hướng lặp vòng từ slide cuối về đầu và ngược lại",()=>{
 assert.equal(nextHeroIndex(2,1,3),0);
 assert.equal(nextHeroIndex(0,-1,3),2);
 assert.equal(nextHeroIndex(1,1,3),2);
 assert.equal(nextHeroIndex(0,1,0),0);
});
test("Vuốt ngang chuyển slide, thao tác nhấn hay cuộn dọc không chuyển",()=>{
 const start={x:100,y:100};
 assert.equal(swipeDirection(start,{x:20,y:112}),1);
 assert.equal(swipeDirection(start,{x:180,y:110}),-1);
 assert.equal(swipeDirection(start,{x:98,y:250}),0);
 assert.equal(swipeDirection(start,{x:85,y:100}),0);
 assert.equal(swipeDirection(start,{x:20,y:180}),0);
 assert.equal(swipeDirection(null,{x:0,y:0}),0);
});

test("Autoplay mỗi 5 giây, không dừng khi chuột nằm trên banner",()=>{
 assert.equal(HERO_AUTOPLAY_MS,5000);
 assert.equal(canAutoAdvance(),true);
 assert.equal(canAutoAdvance({hovered:true}),true);
 assert.equal(canAutoAdvance({intersecting:false}),true);
 for(const flags of [{visible:false},{focused:true},{touching:true},{paused:true},{reducedMotion:true},{count:1}])assert.equal(canAutoAdvance(flags),false);
});
test("Bộ hẹn giờ chạy đủ 3 slide rồi quay về đầu, hủy timer khi đổi slide",()=>{
 const ids=["champion","overview","story"],seen=[],jobs=new Map();
 let sequence=0;
 const setTimer=(callback,ms)=>{assert.equal(ms,5000);jobs.set(++sequence,callback);return sequence;};
 const clearTimer=id=>jobs.delete(id);
 let index=0;
 for(let i=0;i<4;i++){
  const cancel=scheduleHeroAdvance({auto:true,ids,index,onAdvance:id=>{seen.push(id);index=ids.indexOf(id);},setTimer,clearTimer});
  assert.equal(jobs.size,1);
  const [id,callback]=jobs.entries().next().value;jobs.delete(id);callback();cancel();
 }
 assert.deepEqual(seen,["overview","story","champion","overview"]);
 const cancel=scheduleHeroAdvance({auto:true,ids,index,onAdvance:()=>assert.fail("timer must be cleared"),setTimer,clearTimer});
 cancel();assert.equal(jobs.size,0);
 scheduleHeroAdvance({auto:false,ids,index,onAdvance:()=>assert.fail("paused"),setTimer,clearTimer});
 assert.equal(jobs.size,0);
});

test("Tôn trọng giảm chuyển động thiết bị và cho phép bật riêng bằng opt-in",()=>{
 assert.equal(heroMotionMode(false),"full");
 assert.equal(heroMotionMode(true),"reduced");
 assert.equal(heroMotionMode(true,true),"full");
 assert.equal(heroMotionMode(true,false),"reduced");
 assert.equal(canAutoAdvance({reducedMotion:heroMotionMode(true,true)==="reduced"}),true);
});
