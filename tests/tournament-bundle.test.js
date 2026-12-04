import test from "node:test";
import assert from "node:assert/strict";
import {loadTournamentBundle,loadTournament,tournamentBundleSql} from "../server/tournaments.mjs";
import {fetchTournamentBundle,isTournamentBundle} from "../src/utils/api.js";
import {createApiHandler} from "../server/http.mjs";
const a={id:"a",name:"Giải A",is_demo:false,status:"completed"};
const b={id:"b",name:"Giải B",is_demo:false,status:"registration"};
function row(t){return {tournaments:[a,b],tournament:t,groups:[],teams:[],players:[],matches:[],events:[],news:[],regulations:[]};}
test("Bundle công khai chỉ dùng một truy vấn, tham số ưu tiên và chế độ chính xác",async()=>{
 const calls=[];const pool={query:async(sql,args)=>{calls.push({sql,args});return {rows:[row(b)]};}};
 const result=await loadTournamentBundle(pool,"b");
 assert.equal(calls.length,1);
 assert.deepEqual(calls[0].args,["b",false]);
 assert.equal(result.data.tournament.id,"b");assert.equal(result.selectedId,"b");
 assert.equal(isTournamentBundle(result),true);
 await loadTournament(pool,"b");
 assert.deepEqual(calls[1].args,["b",true]);assert.equal(calls.length,2);
});
test("SQL chỉ lấy giải công bố, đội đã duyệt/rút lui, tin công bố và trận/sự kiện cùng giải",()=>{
 assert.match(tournamentBundleSql,/FROM tournaments WHERE is_published=true/);
 assert.match(tournamentBundleSql,/t.status IN \('approved','withdrawn'\)/);
 assert.match(tournamentBundleSql,/JOIN public_teams h ON h.tournament_id=m.tournament_id AND h.id=m.home_team_id/);
 assert.match(tournamentBundleSql,/JOIN public_teams a ON a.tournament_id=m.tournament_id AND a.id=m.away_team_id/);
 assert.match(tournamentBundleSql,/JOIN public_matches m ON m.tournament_id=e.tournament_id AND m.id=e.match_id/);
 assert.match(tournamentBundleSql,/WHERE n.is_published=true/);
 assert.doesNotMatch(tournamentBundleSql,/contact_phone|contact_email|representative_name|password_hash|user_sessions/);
});
test("Không có giải và giải chi tiết chưa công bố không trả payload",async()=>{
 const pool={query:async()=>({rows:[{...row(null),tournaments:[]}]})};
 assert.deepEqual(await loadTournamentBundle(pool),{tournaments:[],selectedId:null,data:null});
 assert.equal(await loadTournament(pool,"hidden"),null);
});
test("Client gọi đúng một HTTP request, từ chối payload sai giải",async()=>{
 const data=await loadTournamentBundle({query:async()=>({rows:[row(b)]})},"b");
 let calls=0;
 const result=await fetchTournamentBundle("b",{fetcher:async(path)=>{calls++;assert.equal(path,"/api/tournaments?include=detail&preferred=b");return {ok:true,json:async()=>({ok:true,data})};}});
 assert.equal(calls,1);assert.equal(result.selectedId,"b");
 assert.equal(isTournamentBundle({...data,selectedId:"a"}),false);
 assert.equal(isTournamentBundle({tournaments:[a],selectedId:"a",data:null}),false);
 assert.equal(isTournamentBundle({tournaments:[],selectedId:null,data:null}),true);
});
test("API bundle vẫn trả no-store, Server-Timing và giữ API danh sách cũ",async()=>{
 const pool={};let preferred,called=0;
 const handler=createApiHandler("tournaments",{pool:()=>pool,list:async()=>[a],bundle:async(p,id)=>{assert.equal(p,pool);preferred=id;called++;return {tournaments:[],selectedId:null,data:null};}});
 async function invoke(url){let body;const headers={};const res={statusCode:0,setHeader:(k,v)=>headers[k]=v,end:s=>body=JSON.parse(s)};await handler({method:"GET",url},res);return {status:res.statusCode,body,headers};}
 const result=await invoke("/api/tournaments?include=detail&preferred=b");
 assert.equal(result.status,200);assert.equal(preferred,"b");assert.equal(called,1);
 assert.equal(result.headers["Cache-Control"],"no-store");assert.match(result.headers["Server-Timing"],/^db;dur=\d+\.\d$/);
 assert.deepEqual((await invoke("/api/tournaments")).body.data,[a]);
 await invoke("/api/tournaments?include=detail&preferred=bad%20id");assert.equal(preferred,null);
});
