import test from "node:test";
import assert from "node:assert/strict";
import { homeMatchBuckets,homeHighlight,homeSummary,homeStandingsGroups,homeKickoffLabel } from "../src/utils/home.js";
const now=Date.parse("2027-01-01T07:00:00Z");
const fixtures=[
 {id:"past",status:"scheduled",kickoff:"2026-12-31T07:00:00Z"},
 {id:"next2",status:"scheduled",kickoff:"2027-01-03T07:00:00Z"},
 {id:"next1",status:"scheduled",kickoff:"2027-01-02T07:00:00Z"},
 {id:"missing",status:"scheduled",kickoff:null},
 {id:"old",status:"finished",kickoff:"2026-12-29T07:00:00Z",homeScore:2,awayScore:1},
 {id:"new",status:"finished",kickoff:"2026-12-30T07:00:00Z",homeScore:1,awayScore:1},
 {id:"live",status:"live",kickoff:"2027-01-01T06:00:00Z",homeScore:2,awayScore:0}
];
test("Trang chủ tách trận sắp tới khỏi trận quá giờ hoặc chưa có lịch",()=>{
 const b=homeMatchBuckets(fixtures,now);
 assert.deepEqual(b.upcoming.map(m=>m.id),["next1","next2"]);
 assert.deepEqual(b.pending.map(m=>m.id),["past","missing"]);
 assert.deepEqual(b.recent.map(m=>m.id),["new","old"]);
 assert.deepEqual(b.live.map(m=>m.id),["live"]);
 assert.equal(fixtures[0].id,"past");
});
test("Trận nổi bật ưu tiên đang đá, rồi sắp tới và kết quả",()=>{
 const b=homeMatchBuckets(fixtures,now);
 assert.equal(homeHighlight(b,{status:"in_progress"}).match.id,"live");
 assert.equal(homeHighlight({...b,live:[]},{status:"in_progress"}).match.id,"next1");
 assert.equal(homeHighlight({...b,live:[],upcoming:[]},{status:"in_progress"}).kind,"recent");
 assert.equal(homeHighlight({...b,live:[],upcoming:[],recent:[]},{status:"in_progress"}).kind,"pending");
 assert.equal(homeHighlight({live:[],upcoming:[],recent:[],pending:[]},{status:"draft"}),null);
});
test("Giải kết thúc ưu tiên kết quả chung kết khi không có trận đang đá hoặc sắp tới",()=>{
 const final={id:"final",stage:"knockout",round:"Chung kết"};
 const b={live:[],upcoming:[],recent:[{id:"other"},final],pending:[]};
 assert.equal(homeHighlight(b,{status:"completed"}).match.id,"final");
});
test("Tổng quan chỉ tính bàn của trận hoàn tất có tỷ số hợp lệ, không tính luân lưu",()=>{
 const d={teams:[{status:"approved"},{status:"withdrawn"}],matches:[...fixtures,{id:"bad",status:"finished",homeScore:null,awayScore:1},{id:"pen",status:"finished",homeScore:1,awayScore:1,homePenalties:5,awayPenalties:4}]};
 const s=homeSummary(d);
 assert.equal(s.teams,1);assert.equal(s.withdrawn,1);assert.equal(s.matches,9);
 assert.equal(s.finished,4);assert.equal(s.goals,7);assert.equal(s.validResults,3);assert.equal(s.progress,44);
 assert.equal(homeSummary({teams:[],matches:[]}).progress,0);
});
test("Bảng điểm trang chủ dùng nhóm thực tế và không áp dụng cho loại trực tiếp",()=>{
 const rows=[{id:"a",group:"A"},{id:"b",group:"B"}];
 const d={tournament:{format:"group_knockout"},groups:[{code:"A",name:"Bảng A"},{code:"B",name:"Bảng B"},{code:"C",name:"Bảng C"}]};
 assert.deepEqual(homeStandingsGroups(d,rows).map(g=>g.rows.length),[1,1,0]);
 assert.equal(homeStandingsGroups({...d,tournament:{format:"knockout"}},rows).length,0);
 assert.equal(homeStandingsGroups({...d,tournament:{format:"round_robin"}},rows)[0].rows.length,2);
});
test("Giờ trận đấu sử dụng múi giờ Việt Nam, xử lý ngày bị thiếu",()=>{
 const result=homeKickoffLabel({kickoff:"2027-01-01T18:00:00Z"});
 assert.equal(result.date,"02/01/2027");assert.equal(result.time,"01:00");
 assert.equal(homeKickoffLabel({kickoff:null}).time,"—");
});
