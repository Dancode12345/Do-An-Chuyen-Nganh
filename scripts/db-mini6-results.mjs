// Explicit local test-fixture utility; no automatic invocation in dev or deploy.
import {randomUUID} from "node:crypto";
import {createPool} from "../server/db.mjs";
import {readCompetitionProfile} from "../src/utils/competition-profile.js";
import {advancePairs,schedulePairs,dayAfter,vnDate,parseResult,validateEvents} from "../server/competition-rules.mjs";
import {writeMatchResult} from "../server/competition.mjs";
import {mini6Fixtures,mini6Note,pairMatches,orientScores} from "./fixtures/mini6-results.mjs";

const args=process.argv.slice(2),tid=args[0],flags=args.slice(1),apply=flags.includes("--apply"),extend=flags.includes("--extend-end");
if(!tid||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tid)||flags.some(x=>!["--apply","--extend-end"].includes(x))||new Set(flags).size!==flags.length){
 console.error("Cách dùng: npm run db:mini6:results -- <mã giải UUID> [--extend-end] [--apply]");
 process.exit(1);
}
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const pool=createPool();
let c;
try{
 c=await pool.connect();
 await c.query("BEGIN ISOLATION LEVEL SERIALIZABLE "+(apply?"READ WRITE":"READ ONLY"));
 const query=async(sql,params=[tid])=>(await c.query(sql,params)).rows;
 const [t]=await query("SELECT id,name,status,is_demo,format,competition_profile,starts_on::text,ends_on::text,venue FROM tournaments WHERE id=$1"+(apply?" FOR UPDATE":""));
 assert(t,"Không tìm thấy giải.");
 const profile=readCompetitionProfile(t.competition_profile);
 assert(!t.is_demo&&t.format==="group_knockout"&&profile?.type==="football_5"&&profile.playersPerSide===5,"Chỉ dùng cho giải sân 5 kiểm thử, 2 bảng.");
 const teams=await query("SELECT id,name,short_name,group_code,status FROM teams WHERE tournament_id=$1");
 const groups=await query("SELECT code,name FROM tournament_groups WHERE tournament_id=$1 ORDER BY code");
 const players=await query("SELECT id,team_id,name,jersey_number FROM players WHERE tournament_id=$1");
 const matches=await query("SELECT * FROM matches WHERE tournament_id=$1 ORDER BY kickoff,id"+(apply?" FOR UPDATE":""));
 const reports=await query("SELECT match_id,status,payload FROM match_reports WHERE tournament_id=$1");
 const eventMatches=new Set((await query("SELECT DISTINCT match_id FROM match_events WHERE tournament_id=$1")).map(x=>x.match_id));
 const staff=await query("SELECT u.id,u.username,u.role FROM users u JOIN tournament_memberships tm ON tm.user_id=u.id WHERE tm.tournament_id=$1 AND u.is_active AND u.role IN ('btc','referee')");
 const assignments=await query("SELECT match_id,user_id FROM referee_assignments WHERE tournament_id=$1");
 const byCode=new Map(teams.map(x=>[x.short_name,x])),byId=new Map(teams.map(x=>[x.id,x]));
 assert(teams.length===6&&groups.map(g=>g.code).join(",")==="A,B"&&teams.every(x=>x.status==="approved"),"Cần đúng 6 đội đã duyệt và bảng A/B.");
 for(const [code,group] of [["HS","A"],["SV","A"],["TN","A"],["DK","B"],["HSS","B"],["ST","B"]]){
  assert(byCode.get(code)?.group_code===group,"Bảng hoặc mã đội không đúng: "+code);
  assert([1,4,6,8,9].every(n=>players.filter(p=>p.team_id===byCode.get(code).id&&p.jersey_number===n).length===1),"Thiếu hoặc trùng số áo mẫu: "+code);
 }
 console.log("Giải: "+t.name+" ("+tid+")");
 if(matches.length===9){
  console.log("Giải đã có 9 trận. Không ghi đè hoặc tạo trùng. Kiểm tra bảng dưới đây.");
  console.table(matches.map(m=>({round:m.round_name,home:byId.get(m.home_team_id)?.short_name,away:byId.get(m.away_team_id)?.short_name,score:m.status==="finished"?m.home_score+"-"+m.away_score:"—",report:reports.find(r=>r.match_id===m.id)?.status||"—"})));
  await c.query("ROLLBACK");
 }else{
  assert(t.status==="in_progress"&&matches.length===6&&matches.every(m=>m.stage==="group"),"Cần giải đang thi đấu, đúng 6 trận vòng bảng, chưa sinh bán kết.");
  const first=matches.find(m=>[byId.get(m.home_team_id)?.short_name,byId.get(m.away_team_id)?.short_name].sort().join(",")==="SV,TN");
  const original=first&&reports.find(r=>r.match_id===first.id);
  assert(first?.status==="finished"&&original?.status==="approved"&&reports.length===1&&eventMatches.size===1&&eventMatches.has(first.id)&&matches.filter(m=>m.status==="finished").length===1,"Cần duyệt đúng trận SV–TN trước, không được có biên bản khác.");
  assert((byId.get(first.home_team_id).short_name==="SV"?first.home_score===1&&first.away_score===0:first.home_score===0&&first.away_score===1),"Trận SV–TN cần giữ kết quả Sinh Viên thắng 1–0.");
  const btc=staff.filter(u=>u.role==="btc");assert(btc.length===1,"Cần đúng một BTC hoạt động được cấp quyền giải để mô phỏng xét duyệt.");
  const refs=new Map(staff.filter(u=>u.role==="referee").map(u=>[u.username,u.id]));
  assert(refs.has("trongtai01")&&refs.has("trongtai02"),"Thiếu trọng tài mẫu hoặc chưa được cấp quyền giải.");
  const simulated=matches.map(m=>({...m})),plan=[];
  function prepare(m,f,isNew){
   const home=byId.get(m.home_team_id).short_name,away=byId.get(m.away_team_id).short_name;
   const refId=refs.get(f.referee);
   if(!isNew)assert(m.status==="scheduled"&&assignments.some(a=>a.match_id===m.id&&a.user_id===refId)&&!eventMatches.has(m.id)&&!reports.some(r=>r.match_id===m.id),"Trận đã có dữ liệu hoặc sai phân công: "+home+"–"+away);
   const events=f.events.map(e=>{
    const p=players.find(p=>p.team_id===byCode.get(e.team)?.id&&p.jersey_number===e.number);
    assert(p,"Không tìm thấy cầu thủ "+e.team+" "+e.number);
    return {playerId:p.id,kind:e.kind,minute:e.minute};
   });
   const payload={status:"finished",...orientScores(f,home,away),events,notes:mini6Note};
   const result=parseResult(m,payload),checked=validateEvents(m,result,events,players);
   assert(!checked.needsReview,"Sự kiện bàn thắng không khớp tỷ số.");
   plan.push({match:{...m},payload,refId,referee:f.referee,isNew,pending:!!f.pending});
   if(!f.pending)Object.assign(m,{status:result.status,home_score:result.homeScore,away_score:result.awayScore,winner_team_id:result.winnerTeamId,home_penalties:result.homePenalties,away_penalties:result.awayPenalties});
  }
  for(const m of simulated.filter(m=>m.id!==first.id)){
   const f=mini6Fixtures.find(f=>f.stage==="group"&&pairMatches(f,byId.get(m.home_team_id)?.short_name,byId.get(m.away_team_id)?.short_name));
   assert(f,"Cặp vòng bảng không khớp bộ mẫu.");
   prepare(m,f,false);
  }
  assert(plan.length===5,"Cần đủ năm trận vòng bảng còn lại.");
  const lastDay=simulated.map(m=>vnDate(m.kickoff)).sort().at(-1),semiDay=dayAfter(lastDay),finalDay=dayAfter(semiDay);
  const newEnd=t.ends_on&&t.ends_on<finalDay?finalDay:t.ends_on;
  if(newEnd!==t.ends_on)assert(extend,"Ngày chung kết vượt ngày kết thúc giải. Thêm --extend-end để cho phép kéo dài đúng đến "+finalDay+".");
  const scheduling={...t,ends_on:newEnd};
  for(const [round,day,times] of [["Bán kết",semiDay,["14:00","16:00"]],["Chung kết",finalDay,["16:00"]]]){
   const pairs=schedulePairs(advancePairs(scheduling,teams,groups,simulated,{}),scheduling,{firstDate:day,firstTime:times[0],secondTime:times[1],venue:t.venue},day);
   assert(pairs.length===(round==="Bán kết"?2:1),"Số trận vòng tiếp theo không đúng.");
   for(const p of pairs){
    assert(p.round===round,"Vòng tiếp theo không đúng.");
    const m={id:randomUUID(),tournament_id:tid,stage:p.stage,group_code:p.group,round_name:p.round,leg:p.leg,home_team_id:p.homeTeamId,away_team_id:p.awayTeamId,kickoff:p.kickoff,venue:p.venue,status:"scheduled"};
    const f=mini6Fixtures.find(f=>f.round===round&&pairMatches(f,byId.get(m.home_team_id)?.short_name,byId.get(m.away_team_id)?.short_name));
    assert(f,"Cặp loại trực tiếp không khớp bộ mẫu.");
    prepare(m,f,true);simulated.push(m);
   }
  }
  assert(plan.length===8&&plan.filter(p=>p.pending).length===1,"Bộ kiểm thử cần đúng tám biên bản, chung kết chờ duyệt.");
  console.table(plan.map(p=>({round:p.match.round_name,home:byId.get(p.match.home_team_id).short_name,away:byId.get(p.match.away_team_id).short_name,score:p.payload.homeScore+"-"+p.payload.awayScore,referee:p.referee,status:p.pending?"pending":"approved"})));
  if(!apply){await c.query("ROLLBACK");console.log("XEM TRƯỚC: chưa ghi dữ liệu. Thêm --apply để thực hiện trên giải kiểm thử.");}
  else{
   const audit=(action,entity,details)=>c.query("INSERT INTO audit_logs(tournament_id,action,entity_id,details) VALUES($1,$2,$3,$4::jsonb)",[tid,"test."+action,entity,JSON.stringify({simulation:true,...details})]);
   if(newEnd!==t.ends_on){await c.query("UPDATE tournaments SET ends_on=$2 WHERE id=$1",[tid,newEnd]);await audit("extend_schedule",tid,{oldEnd:t.ends_on,newEnd});}
   for(const p of plan){
    const m=p.match;
    if(p.isNew){
     await c.query("INSERT INTO matches(tournament_id,id,stage,group_code,round_name,leg,home_team_id,away_team_id,kickoff,venue) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",[tid,m.id,m.stage,m.group_code,m.round_name,m.leg,m.home_team_id,m.away_team_id,m.kickoff,m.venue]);
     await c.query("INSERT INTO referee_assignments(tournament_id,match_id,user_id) VALUES($1,$2,$3)",[tid,m.id,p.refId]);
     await audit("fixture_schedule",m.id,{round:m.round_name,referee:p.referee});
    }
    if(!p.pending){
     await writeMatchResult(c,tid,m,p.payload,players);
     await c.query("UPDATE match_events SET source_note=$3 WHERE tournament_id=$1 AND match_id=$2",[tid,m.id,mini6Note]);
    }
    await c.query("INSERT INTO match_reports(tournament_id,match_id,submitted_by,payload,status,needs_review,reviewed_by,reviewed_at) VALUES($1,$2,$3,$4::jsonb,$5,false,$6,CASE WHEN $5='approved' THEN now() ELSE NULL END)",[tid,m.id,p.refId,JSON.stringify(p.payload),p.pending?"pending":"approved",p.pending?null:btc[0].id]);
    await audit("fixture_report",m.id,{referee:p.referee,status:p.pending?"pending":"approved",homeScore:p.payload.homeScore,awayScore:p.payload.awayScore,eventCount:p.payload.events.length});
   }
   const [summary]=await query("SELECT (SELECT count(*)::int FROM matches WHERE tournament_id=$1) AS matches,(SELECT count(*)::int FROM matches WHERE tournament_id=$1 AND status='finished') AS finished,(SELECT count(*)::int FROM match_reports WHERE tournament_id=$1 AND status='pending') AS pending");
   assert(summary.matches===9&&summary.finished===8&&summary.pending===1,"Kiểm tra cuối không đạt.");
   await c.query("COMMIT");console.log("THÀNH CÔNG: 9 trận, 8 đã kết thúc, chung kết chờ BTC duyệt. Không kết thúc giải tự động.");
  }
 }
}catch(e){if(c)await c.query("ROLLBACK").catch(()=>{});console.error("Dừng, không lưu thay đổi: "+(e.code||e.message));process.exitCode=1;}
finally{c?.release();await pool.end();}
