import test from "node:test";
import assert from "node:assert/strict";
import { fixtureDate,fixtureKind,fixtureOptions,filterFixtures,groupFixturesByDate,buildKnockoutRounds,knockoutRoundIndex,recordedWinner,previousWinnerLabel,rankStandings,recentForm } from "../src/utils/match-center.js";
import { activeSection,matchCenterView,isMatchCenterRoute } from "../src/utils/navigation.js";
const now=Date.parse("2027-01-01T07:00:00Z");
const teams=[{id:"a",name:"Đội Sư phạm",shortName:"SP",group:"A"},{id:"b",name:"Công nghệ thông tin",shortName:"CNTT",group:"A"},{id:"c",name:"Đội C",group:"B"},{id:"d",name:"Đội D",group:"B"}];
const matches=[
 {id:"late",status:"scheduled",kickoff:"2026-12-31T18:00:00Z",homeTeamId:"a",awayTeamId:"b",round:"Vòng 1"},
 {id:"future",status:"scheduled",kickoff:"2027-01-01T18:00:00Z",homeTeamId:"a",awayTeamId:"b",round:"Vòng 2"},
 {id:"unknown",status:"scheduled",kickoff:null,homeTeamId:"c",awayTeamId:"d",round:"Vòng 2"},
 {id:"done",status:"finished",kickoff:"2026-12-30T07:00:00Z",homeTeamId:"a",awayTeamId:"b",round:"Vòng 1",stage:"group",homeScore:2,awayScore:1},
 {id:"live",status:"live",kickoff:"2027-01-01T06:00:00Z",homeTeamId:"c",awayTeamId:"d",round:"Vòng 2"}
];
test("Lịch theo ngày Việt Nam và trạng thái không gộp trận quá giờ vào sắp tới",()=>{
 assert.equal(fixtureDate(matches[0]),"2027-01-01");
 assert.equal(fixtureKind(matches[0],now),"pending");
 assert.equal(fixtureKind(matches[1],now),"upcoming");
 assert.equal(fixtureKind(matches[2],now),"pending");
 assert.equal(fixtureKind(matches[3],now),"recent");
 assert.equal(fixtureKind(matches[4],now),"live");
});
test("Tìm không dấu, tên viết tắt, ngày, vòng, đội và trạng thái cùng lúc",()=>{
 assert.deepEqual(filterFixtures(matches,teams,{search:"doi su pham cntt",date:"2027-01-02",round:"Vòng 2",team:"b",kind:"upcoming"},now).map(m=>m.id),["future"]);
 assert.deepEqual(filterFixtures(matches,teams,{search:"DOI C",kind:"live"},now).map(m=>m.id),["live"]);
 assert.equal(filterFixtures(matches,teams,{search:"sai"},now).length,0);
});
test("Sắp xếp lịch theo ngày, trong ngày theo giờ và ngày thiếu ở cuối",()=>{
 const sorted=filterFixtures(matches,teams,{order:"desc"},now);
 assert.deepEqual(sorted.map(m=>m.id),["future","late","live","done","unknown"]);
 assert.deepEqual(groupFixturesByDate(sorted).map(g=>g.date),["2027-01-02","2027-01-01","2026-12-30","unknown"]);
 assert.deepEqual(fixtureOptions(matches).dates,["2026-12-30","2027-01-01","2027-01-02","unknown"]);
 assert.equal(matches[0].id,"late");
});
test("Nhận diện vòng loại trực tiếp của dữ liệu mới và lịch sử",()=>{
 assert.equal(knockoutRoundIndex("Bán Kết 1 - Ngày 23 (Thứ Năm)"),3);
 assert.equal(knockoutRoundIndex("Chung kết"),4);
 assert.equal(knockoutRoundIndex("Tranh hạng ba"),-1);
 assert.equal(knockoutRoundIndex("Vòng 16 đội"),1);
});
test("Sơ đồ hiện đúng bán kết/chung kết chưa lập, không biến trận vòng bảng thành nhánh",()=>{
 const b=buildKnockoutRounds({format:"group_knockout"},[...matches,{id:"semi",stage:"knockout",round:"Bán kết",kickoff:null}]);
 assert.deepEqual(b.rounds.map(r=>[r.name,r.matches.length]),[["Bán kết",1],["Chung kết",0]]);
 assert.deepEqual(buildKnockoutRounds({format:"knockout"},[]).rounds,[]);
});
test("Chỉ liên kết đội thắng được ghi nhận ở vòng trước",()=>{
 const source={matches:[{id:"s1",bracketLabel:"Bán kết 1",status:"finished",homeTeamId:"a",awayTeamId:"b",winnerTeamId:"a"},{id:"s2",bracketLabel:"Bán kết 2",status:"finished",homeTeamId:"c",awayTeamId:"d",winnerTeamId:"d"}]};
 assert.equal(previousWinnerLabel(source,"a"),"Bán kết 1");
 assert.equal(previousWinnerLabel(source,"b"),null);
 assert.equal(recordedWinner({...source.matches[0],status:"live"}),null);
 assert.equal(recordedWinner({...source.matches[0],winnerTeamId:"z"}),null);
 assert.equal(previousWinnerLabel({matches:[source.matches[0],{...source.matches[0],id:"duplicate"}]},"a"),null);
});
test("Đồng hạng chưa phân định có cùng hạng thay vì tự xác định đội đi tiếp",()=>{
 const a={id:"a",points:3,goalDifference:1,goalsFor:2,headToHeadPoints:0};
 const ranked=rankStandings([a,{...a,id:"b"},{...a,id:"c",points:1}]);
 assert.deepEqual(ranked.map(r=>[r.rank,r.joint]),[[1,true],[1,true],[3,false]]);
});
test("Phong độ chỉ lấy trận hợp lệ đúng thể thức, không tính loại trực tiếp",()=>{
 const d=matches.find(m=>m.id==="done");
 assert.deepEqual(recentForm({id:"a",group:"A"},[...matches,{...d,id:"ko",stage:"knockout"},{...d,id:"bad",homeScore:null},{...d,id:"cross",awayTeamId:"c"}],teams),[{id:"done",result:"T"}]);
 assert.deepEqual(recentForm({id:"b",group:"A"},matches,teams),[{id:"done",result:"B"}]);
});
test("Liên kết chuyên mục trực tiếp vẫn giữ trạng thái menu Giải đấu",()=>{
 assert.equal(activeSection("/match-center/bracket"),"/match-center");
 assert.deepEqual(matchCenterView("/match-center/recent"),{tab:"matches",kind:"recent"});
 assert.deepEqual(matchCenterView("/match-center/standings"),{tab:"standings",kind:"all"});
 assert.equal(isMatchCenterRoute("/match-center/invalid"),false);
 assert.equal(activeSection("/match-center/invalid"),null);
});
