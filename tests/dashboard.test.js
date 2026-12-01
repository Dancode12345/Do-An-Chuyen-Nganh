import test from "node:test";
import assert from "node:assert/strict";
import {getTournamentDashboard,dashboardSql} from "../server/dashboard.mjs";
import {dashboardTasks,dashboardProgress,activityLabel} from "../src/utils/dashboard.js";
const actor={id:"11111111-1111-4111-8111-111111111111",role:"btc"};
const base={status:"registration",format:"group_knockout",isPublished:true,isDemo:false,counts:{pending:1,approved:3,withoutPlayers:2,ungrouped:1,matches:0,finished:0,live:0,overdue:0,undated:0,needsReview:0,draftNews:1,regulations:0}};
test("Dashboard queries only one permitted tournament with a currently active account",async()=>{
 const calls=[];
 const result=await getTournamentDashboard({query:async(sql,args)=>{calls.push({sql,args});return {rows:[{tournamentId:"demo",activity:[{id:"1",action:"roster.team_create",actor:"BTC",createdAt:"2027-01-01",sequence:1,details:{secret:"ignored"}}]}]};}},actor,"demo");
 assert.deepEqual(calls[0].args,["demo",actor.id,"btc"]);
 assert.equal(calls.length,1);
 assert.match(dashboardSql,/u\.is_active=true/);assert.match(dashboardSql,/tm\.tournament_id=t\.id AND tm\.user_id=u\.id/);
 assert.match(dashboardSql,/WHERE l\.tournament_id=t\.id/);
 assert.doesNotMatch(dashboardSql,/\b(?:INSERT|UPDATE|DELETE)\b/i);
 assert.equal(result.activity[0].details,undefined);assert.equal(result.activity[0].sequence,undefined);
});
test("Dashboard rejects invalid ids before SQL and denied access",async()=>{
 await assert.rejects(getTournamentDashboard({query:()=>{throw Error("must not query");}},actor,"bad id"),{status:400});
 await assert.rejects(getTournamentDashboard({query:async()=>({rows:[]})},actor,"other"),{status:403});
});
test("Registration dashboard highlights pending, missing rosters, groups and fixtures",()=>{
 const tasks=dashboardTasks(base);
 assert.deepEqual(tasks.map(t=>t.id),["pending","roster","group","schedule","news","rules"]);
 assert.equal(tasks[0].count,1);
});
test("Completed tournament does not recommend registration or scheduling mutations",()=>{
 const tasks=dashboardTasks({...base,status:"completed",counts:{...base.counts,matches:3,finished:3,needsReview:1}});
 assert.deepEqual(tasks.map(t=>t.id),["review","news"]);
 assert.match(tasks[0].detail,/đã khóa/);
});
test("In progress dashboard differentiates overdue and live matches and next-round review",()=>{
 const running={...base,status:"in_progress",counts:{...base.counts,matches:3,finished:1,overdue:1,live:1}};
 assert.deepEqual(dashboardTasks(running).map(t=>t.id),["overdue","live","news","rules"]);
 assert.ok(dashboardTasks({...running,counts:{...running.counts,finished:3,overdue:0,live:0}}).some(t=>t.id==="advance"));
});
test("Progress describes only scheduled fixture inventory, handles empty and invalid counts",()=>{
 assert.equal(dashboardProgress({matches:15,finished:12}),80);
 assert.equal(dashboardProgress({matches:0,finished:0}),0);
 assert.equal(dashboardProgress({matches:2,finished:3}),0);
 assert.equal(activityLabel("roster.public_register"),"Gửi đăng ký trực tuyến");
 assert.equal(activityLabel("__proto__"),"Cập nhật hệ thống");
});

test("Dashboard highlights staff work and short rosters",()=>{const tasks=dashboardTasks({...base,counts:{...base.counts,understrength:2,pendingReports:1,unassignedMatches:3}});assert.equal(tasks.find(t=>t.id==="roster").count,2);assert.equal(tasks.find(t=>t.id==="reports").panel,"staff");assert.equal(tasks.find(t=>t.id==="referee").count,3);});
