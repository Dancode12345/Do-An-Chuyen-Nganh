
import test from "node:test";
import assert from "node:assert/strict";
import {requireManager,requireTournamentAccess,requireUser} from "../server/auth.mjs";
import {requireStaff,staffRole,validateLineup,validateReport} from "../server/staff.mjs";
import {createAuthHandler} from "../server/auth-http.mjs";
const users=["coach","referee"].map(role=>({id:"11111111-1111-4111-8111-111111111111",role}));
test("Staff cannot enter manager scope; managers cannot enter staff scope",async()=>{
 for(const user of users){assert.throws(()=>requireManager(user),{status:403});await assert.rejects(requireTournamentAccess({},user,"t"),{status:403});assert.doesNotThrow(()=>requireStaff(user));}
 for(const role of ["admin","btc"]){assert.doesNotThrow(()=>requireManager({role}));assert.throws(()=>requireStaff({role}),{status:403});assert.throws(()=>staffRole(role),{status:400});}
});
test("Temporary password blocks protected resources",async()=>{
 const pool={query:async()=>({rows:[{id:users[0].id,role:"coach",must_change_password:true}]})};
 await assert.rejects(requireUser(pool,{headers:{cookie:"football_session="+"a".repeat(43)}}),{status:403});
});
test("Lineup requires exact starters, unique members and valid configuration",()=>{
 const players=[{id:"a"},{id:"b"},{id:"c"}];
 assert.equal(validateLineup(["a","b"],["c"],players,2).length,3);
 assert.throws(()=>validateLineup(["a","a"],[],players,2),{status:400});
 assert.throws(()=>validateLineup(["a","x"],[],players,2),{status:400});
 assert.throws(()=>validateLineup(["a"],[],players,2),{status:400});
 assert.throws(()=>validateLineup(["a","b"],[],players,undefined),{status:409});
});
test("Referee report checks team and score and is never a live result",()=>{
 const match={status:"scheduled",stage:"league",home_team_id:"a",away_team_id:"b"};
 const players=[{id:"p",team_id:"a",name:"P",jersey_number:9},{id:"q",team_id:"c",name:"Q",jersey_number:1}];
 const b={homeScore:1,awayScore:0,events:[{playerId:"p",kind:"goal",minute:10}]};
 assert.equal(validateReport(match,b,players).needsReview,false);
 assert.throws(()=>validateReport(match,{...b,events:[{playerId:"q",kind:"goal"}]},players),{status:400});
 assert.throws(()=>validateReport({...match,status:"finished"},b,players),{status:409});
});
test("Existing management endpoints reject all non-manager roles",async()=>{
 for(const user of users)for(const resource of ["overview","users","tournaments","roster","competition","content","dashboard","awards","staff"]){
  const pool={query:async()=>({rows:[user]})};
  const res={setHeader(){},end(){}};
  await createAuthHandler("manage",()=>pool)({method:"GET",url:"/api/manage?resource="+resource,headers:{cookie:"football_session="+"a".repeat(43)}},res);
  assert.equal(res.statusCode,403,resource+" "+user.role);
 }
});
