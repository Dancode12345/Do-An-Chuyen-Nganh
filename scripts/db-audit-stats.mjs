import {createPool} from "../server/db.mjs";
import {auditTournamentIntegrity} from "../server/data-integrity.mjs";
import {calculateStandings} from "../src/utils/standings.js";
let pool,client;
try{
 const args=process.argv.slice(2),flag=args.indexOf("--tournament"),selected=flag<0?null:args[flag+1];
 if(flag>=0&&(!selected||selected.startsWith("--")))throw Error("Thiếu ID giải đấu.");
 pool=createPool();client=await pool.connect();
 await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
 const {rows:tournaments}=await client.query("SELECT id,is_demo,status,format,champion_team_id,to_jsonb(t)->'season_awards' AS season_awards FROM tournaments t WHERE ($1::text IS NULL OR id=$1) ORDER BY id",[selected]);
 if(selected&&!tournaments.length)throw Error("Không tìm thấy giải.");
 const reports=[];
 for(const tournament of tournaments){
  const v=[tournament.id];
  const {rows:teams}=await client.query("SELECT tournament_id,id,name,status,group_code FROM teams WHERE tournament_id=$1",v);
  const {rows:players}=await client.query("SELECT tournament_id,id,team_id,name,jersey_number,position FROM players WHERE tournament_id=$1",v);
  const {rows:matches}=await client.query("SELECT tournament_id,id,stage,group_code,round_name,leg,home_team_id,away_team_id,kickoff,venue,status,home_score,away_score,winner_team_id,home_penalties,away_penalties,needs_review FROM matches WHERE tournament_id=$1",v);
  const {rows:events}=await client.query("SELECT tournament_id,id,match_id,team_id,player_id,recorded_name,jersey_number,minute,event_kind,quantity FROM match_events WHERE tournament_id=$1",v);
  const report=auditTournamentIntegrity({tournament,teams,players,matches,events});
  if(tournament.status==="completed"&&["round_robin","double_round_robin"].includes(tournament.format)){
   const rows=calculateStandings(teams.filter(t=>t.status==="approved").map(t=>({id:t.id,name:t.name,group:null})),matches.map(m=>({stage:m.stage,status:m.status,homeTeamId:m.home_team_id,awayTeamId:m.away_team_id,homeScore:m.home_score,awayScore:m.away_score})));
   const first=rows[0],champion=rows.find(r=>r.id===tournament.champion_team_id);
   // Accept a manually resolved tie only when all existing sporting criteria match.
   if(!first||!champion||["points","goalDifference","goalsFor","headToHeadPoints"].some(k=>champion[k]!==first[k])){
    report.issues.push({severity:"error",code:"league_champion_mismatch"});report.errors++;
   }
  }
  reports.push(report);
 }
 await client.query("COMMIT");
 if(args.includes("--json"))console.log(JSON.stringify(reports,null,2));
 else{
  console.log("Kiểm tra chỉ đọc:",reports.length,"giải đấu");
  console.table(reports.map(r=>({tournament:r.tournamentId,demo:r.isDemo,...r.counts,errors:r.errors,warnings:r.warnings})));
  for(const r of reports)if(r.issues.length){console.log(r.tournamentId);console.table(r.issues.map(i=>({...i,score:i.score?.join(":"),events:i.events?.join(":")})));}
  console.log("Lỗi:",reports.reduce((n,r)=>n+r.errors,0),"· Cảnh báo:",reports.reduce((n,r)=>n+r.warnings,0));
 }
 if(reports.some(r=>r.errors||(args.includes("--strict")&&r.warnings)))process.exitCode=1;
}catch(e){await client?.query("ROLLBACK").catch(()=>{});console.error("Kiểm tra thất bại:",e.code||e.message);process.exitCode=1;}finally{client?.release();if(pool)await pool.end();}
