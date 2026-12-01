import test from "node:test";
import assert from "node:assert/strict";
import {goalSummaries,eventMinuteLabel,matchEventMatches,matchEventQuantity} from "../src/utils/match-events.js";
import {eventTimeline} from "../src/utils/team-profile.js";

const match={homeTeamId:"a",awayTeamId:"b",scorers:[
 {id:"g2",playerId:"p",teamId:"a",name:"Minh",number:9,goals:1,minute:21},
 {id:"g1",playerId:"p",teamId:"a",name:"Minh",number:9,goals:1,minute:7},
 {id:"g3",playerId:"q",teamId:"b",name:"Minh",number:9,goals:2,minute:null},
 {id:"og",playerId:"p",teamId:"a",name:"Minh",number:9,goals:1,goalType:"OG",minute:31},
 {id:"outside",playerId:"p",teamId:"c",name:"Minh",number:9,goals:1,minute:1}
],cards:[{id:"y",playerId:"p",teamId:"a",name:"Minh",type:"yellow",quantity:1,minute:26}],assists:[{id:"as",playerId:"r",teamId:"a",name:"Huy",quantity:1,minute:7}]};
test("Gộp đúng người ghi bàn trong một trận và giữ từng phút ghi nhận",()=>{
 const groups=goalSummaries(eventTimeline(match),match);
 const home=groups.find(g=>g.kind==="goal"&&g.teamId==="a");
 assert.equal(home.total,2);assert.deepEqual(home.goals.map(g=>g.minute),[7,21]);assert.equal(home.number,9);
 const away=groups.find(g=>g.kind==="goal"&&g.teamId==="b");
 assert.equal(away.total,2);assert.deepEqual(away.goals.map(g=>g.minute),[null]);assert.equal(away.goals[0].count,2);
 assert.equal(groups.length,3);
});
test("Phản lưới thuộc bảng đội hưởng bàn, không nhập vào bàn cá nhân",()=>{
 const own=goalSummaries(eventTimeline(match),match).find(g=>g.kind==="own_goal");
 assert.equal(own.teamId,"a");assert.equal(own.beneficiaryTeamId,"b");assert.equal(own.total,1);
});
test("Lọc sự kiện và không tự đặt phút hoặc số lượng",()=>{
 const events=eventTimeline(match);
 assert.equal(events.filter(e=>matchEventMatches(e,"goal")).length,4);
 assert.equal(events.filter(e=>matchEventMatches(e,"card")).length,1);
 assert.equal(events.filter(e=>matchEventMatches(e,"assist")).length,1);
 assert.equal(eventMinuteLabel(null),"—");assert.equal(eventMinuteLabel(0),"0'");
 assert.equal(matchEventQuantity({count:0}),0);assert.equal(matchEventQuantity({count:1.5}),0);
});
test("Không gộp cầu thủ lịch sử khi không đủ căn cứ nhận diện",()=>{
 const a={id:"1",key:"1",teamId:"a",kind:"goal",name:"Cầu thủ",count:1,minute:null};
 assert.equal(goalSummaries([a,{...a,key:"2"}],match).length,2);
 assert.equal(goalSummaries([{...a,number:7},{...a,key:"2",number:7}],match).length,1);
 assert.equal(goalSummaries([{...a,count:-1}],match).length,0);
});
