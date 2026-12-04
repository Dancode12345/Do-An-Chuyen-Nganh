import test from "node:test";
import assert from "node:assert/strict";
import {scoreRailEntries,editorialStories,portalHighlights} from "../src/utils/portal-home.js";
const m=(id,extra={})=>({id,...extra});
test("Dải tỷ số ưu tiên live, có lịch mới và kết quả, không lặp trận",()=>{
 const data={live:[m("live")],upcoming:[m("u1"),m("u2"),m("u3"),m("u4"),m("u5")],recent:[m("r1"),m("r2"),m("r3"),m("r4")],pending:[m("p")]};
 const result=scoreRailEntries(data);
 assert.deepEqual(result.map(x=>x.match.id),["live","u1","u2","u3","u4","r1","r2","r3"]);
 assert.equal(result[0].kind,"live");
 assert.equal(scoreRailEntries({live:[],upcoming:[],recent:[],pending:[m("p")]} )[0].kind,"pending");
 assert.equal(scoreRailEntries({live:[m("x")],upcoming:[m("x")],recent:[],pending:[]}).length,1);
});
test("Bản tin xếp theo ngày, không sửa dữ liệu nguồn và không tự tạo bài",()=>{
 const news=[m("a",{createdAt:"2026-01-01"}),m("b",{createdAt:"2026-02-01"})];
 assert.deepEqual(editorialStories(news).map(x=>x.id),["b","a"]);
 assert.equal(news[0].id,"a");assert.deepEqual(editorialStories([]),[]);
});
test("Highlights chỉ từ trận kết thúc có video nội bộ hoặc HTTPS hợp lệ",()=>{
 const fixtures=[m("a",{status:"finished",highlightVideo:"/players/a.mp4",kickoff:"2026-01-01T00:00:00Z"}),m("b",{status:"finished",highlightVideo:"https://example.org/b.mp4",kickoff:"2026-02-01T00:00:00Z"}),m("c",{status:"live",highlightVideo:"/players/c.mp4"}),m("d",{status:"finished",highlightVideo:"javascript:alert(1)"}),m("e",{status:"finished"})];
 assert.deepEqual(portalHighlights(fixtures).map(x=>x.id),["b","a"]);
});
