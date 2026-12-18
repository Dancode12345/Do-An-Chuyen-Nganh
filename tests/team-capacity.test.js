import test from "node:test";
import assert from "node:assert/strict";
import {parseMaxTeams, checkTransition} from "../server/team-capacity.mjs";
import {buildTournamentPayload} from "../server/tournament-payload.mjs";

test("Giới hạn nguyên 2–32, giữ mặc định của giải cũ",()=>{
  assert.equal(parseMaxTeams(),32);
  for(const n of [2,7,8,32])assert.equal(parseMaxTeams(n),n);
  for(const n of [null,0,1,8.1,33,"8"])assert.throws(()=>parseMaxTeams(n),{status:400});
});

test("Đủ suất vẫn duyệt, sửa hoặc từ chối được, không nhận lại đội vượt giới hạn",async()=>{
  const db={query:async()=>({rows:[{used:8}]})};
  const t={id:"cup",max_teams:8};
  for(const from of [null,"withdrawn","rejected"])
    await assert.rejects(checkTransition(db,t,from,"pending"),{status:409});
  for(const [a,b] of [["pending","approved"],["approved","pending"],["pending","rejected"]])
    await checkTransition(db,t,a,b);
});

test("Trang công khai đóng và mở lại theo số hồ sơ giữ suất",()=>{
  const tournament={status:"registration",registration_online:true,max_teams:8};
  for(const n of [7,8,9]){
    const result=buildTournamentPayload({tournament:{...tournament,registered_teams:n}});
    assert.equal(result.tournament.registrationOnline,n<8);
  }
});
