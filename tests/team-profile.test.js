import test from "node:test";
import assert from "node:assert/strict";
import {teamProfile,filterTeams,eventTimeline,csvText,teamAccent} from "../src/utils/team-profile.js";
test("Thành tích tính thắng luân lưu nhưng không cộng bàn luân lưu",()=>{
 const m={id:"m",stage:"knockout",status:"finished",homeTeamId:"a",awayTeamId:"b",homeScore:1,awayScore:1,homePenalties:4,awayPenalties:3,winnerTeamId:"a"};
 const p=teamProfile({id:"a",players:[]},[m]);
 assert.equal(p.won,1);assert.equal(p.goalsFor,1);assert.equal(p.goalsAgainst,1);
 assert.equal(teamProfile({id:"b"},[m]).lost,1);
});
test("Tìm đội không dấu, theo bảng và trạng thái",()=>{
 const teams=[{id:"a",name:"Đội Sư phạm",group:"A",status:"approved"},{id:"b",name:"Đội Sư phạm",group:"B",status:"withdrawn"}];
 assert.deepEqual(filterTeams(teams,{search:"doi su pham",group:"A",status:"approved"}).map(t=>t.id),["a"]);
});
test("Timeline giữ phút chưa rõ, thẻ và phản lưới, loại sự kiện ngoài cặp đấu",()=>{
 const m={homeTeamId:"a",awayTeamId:"b",scorers:[{id:"g",teamId:"a",goalType:"OG",goals:1,minute:null},{id:"x",teamId:"c",goals:1}],cards:[{id:"y",teamId:"b",type:"yellow",minute:5,quantity:2}]};
 const e=eventTimeline(m);assert.deepEqual(e.map(x=>x.kind),["yellow","own_goal"]);assert.equal(e[0].count,2);
});
test("CSV có BOM, escape dấu nháy và ngăn công thức Excel",()=>{
 const csv=csvText([["Tên","Dữ liệu"],['A "B"',"=1+1"],["C","@SUM(1)"]]);
 assert.ok(csv.startsWith("\uFEFF"));assert.ok(csv.includes('"A ""B"""'));assert.ok(csv.includes("\"'=1+1\""));assert.ok(csv.includes("\"'@SUM(1)\""));
});

test("Màu đội chỉ chấp nhận mã HEX hợp lệ và có màu dự phòng",()=>{
 assert.equal(teamAccent("#AABBCC"),"#AABBCC");
 assert.equal(teamAccent("#123456"),"#123456");
 for(const color of [null,undefined,12,"red","#fff","#1234567","url(test)","#123456; color:red"])assert.equal(teamAccent(color),"#0b5d3a");
});
