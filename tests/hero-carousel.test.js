import test from "node:test";
import assert from "node:assert/strict";
import {heroSlides,nextHeroIndex,swipeDirection} from "../src/utils/hero-carousel.js";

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
