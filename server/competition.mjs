import { HttpError } from "./auth.mjs";
import { withActorTransaction,lockTournament,mapManagedTournament } from "./tournament-admin.mjs";
import { initialPairs,schedulePairs,advancePairs,parseResult,validateEvents,dayAfter,vnDate,makeKickoff,validateDay,resolveRank,parseTime } from "./competition-rules.mjs";
import { calculateStandings } from "../src/utils/standings.js";
import { buildTournamentPayload } from "./tournament-payload.mjs";

async function readCompetition(client,tid){
  const {rows:groups}=await client.query("SELECT code,name FROM tournament_groups WHERE tournament_id=$1 ORDER BY code",[tid]);
  const {rows:teams}=await client.query("SELECT id,name,short_name,logo,color,group_code,status FROM teams WHERE tournament_id=$1 ORDER BY group_code NULLS LAST,created_at,id",[tid]);
  const {rows:players}=await client.query("SELECT id,team_id,name,jersey_number,position FROM players WHERE tournament_id=$1 ORDER BY team_id,jersey_number",[tid]);
  const {rows:matches}=await client.query("SELECT * FROM matches WHERE tournament_id=$1 ORDER BY kickoff NULLS LAST,id",[tid]);
  const {rows:events}=await client.query("SELECT * FROM match_events WHERE tournament_id=$1 ORDER BY created_at,id",[tid]);
  return {groups,teams,players,matches,events};
}
export async function getCompetition(pool,actor,tid){
  return withActorTransaction(pool,actor,async client=>{
    const tournament=await lockTournament(client,actor,tid);
    const d=await readCompetition(client,tid);
    const result=buildTournamentPayload({tournament,...d});
    return {...result,tournament:mapManagedTournament(tournament),events:d.events.map(e=>({id:e.id,matchId:e.match_id,playerId:e.player_id,kind:e.event_kind,minute:e.minute,name:e.recorded_name,teamId:e.team_id}))};
  });
}
async function audit(client,actor,tid,action,entity,details){
  await client.query("INSERT INTO audit_logs(user_id,tournament_id,action,entity_id,details) VALUES($1,$2,$3,$4,$5::jsonb)",[actor.id,tid,"competition."+action,entity,JSON.stringify(details)]);
}
async function insertPairs(client,tid,pairs){
  for(const p of pairs)await client.query("INSERT INTO matches(tournament_id,stage,group_code,round_name,leg,home_team_id,away_team_id,kickoff,venue) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",[tid,p.stage,p.group,p.round,p.leg,p.homeTeamId,p.awayTeamId,p.kickoff,p.venue]);
}
function leagueRows(d){
  return calculateStandings(d.teams.filter(t=>t.status==="approved").map(t=>({id:t.id,name:t.name,group:null})),d.matches.map(m=>({stage:m.stage,status:m.status,homeTeamId:m.home_team_id,awayTeamId:m.away_team_id,homeScore:m.home_score,awayScore:m.away_score})));
}
export function checkNotLaterRound(match,matches){
  if(match.stage==="group"&&matches.some(m=>m.stage==="knockout"))throw new HttpError(409,"Vòng loại trực tiếp đã được lập. Không sửa kết quả vòng bảng.");
  const order=["Vòng 32 đội","Vòng 16 đội","Tứ kết","Bán kết","Chung kết"];
  if(match.stage==="knockout"&&matches.some(m=>m.stage==="knockout"&&order.indexOf(m.round_name)>order.indexOf(match.round_name)))throw new HttpError(409,"Đã lập vòng tiếp theo. Không sửa kết quả vòng trước.");
}
export async function mutateCompetition(pool,actor,body){
  const tid=body.tournamentId;
  try{
    return await withActorTransaction(pool,actor,async client=>{
      const tournament=await lockTournament(client,actor,tid);
      if(tournament.is_demo)throw new HttpError(409,"Giải dữ liệu lịch sử minh họa chỉ đọc kết quả để bảo toàn dữ liệu gốc.");
      if(tournament.status==="completed")throw new HttpError(409,"Giải đã kết thúc.");
      const d=await readCompetition(client,tid);
      const {matches,teams,groups,players,events}=d;
      const action=body.action;
      let details={},entity=tid;
      if(action==="generate"){
        if(tournament.status!=="registration"||matches.length)throw new HttpError(409,"Mở đăng ký và chưa có lịch trước khi sinh lịch.");
        const pairs=schedulePairs(initialPairs(tournament,teams,groups),tournament,body);
        await insertPairs(client,tid,pairs);
        await client.query("UPDATE tournaments SET registration_online=false WHERE id=$1",[tid]);
        details={count:pairs.length};
      }else if(action==="reset"){
        if(tournament.status!=="registration"||!matches.length||matches.some(m=>m.status!=="scheduled")||events.length)throw new HttpError(409,"Chỉ xóa lịch chưa thi đấu, trước khi bắt đầu giải.");
        await client.query("DELETE FROM matches WHERE tournament_id=$1",[tid]);
        details={count:matches.length};
      }else if(action==="advance"){
        if(tournament.status!=="in_progress")throw new HttpError(409,"Giải chưa bắt đầu.");
        const pairs=advancePairs(tournament,teams,groups,matches,body);
        const lastDate=matches.map(m=>vnDate(m.kickoff)).sort().at(-1);
        const scheduled=schedulePairs(pairs,tournament,body,dayAfter(lastDate));
        await insertPairs(client,tid,scheduled);
        details={count:scheduled.length,round:scheduled[0].round,reason:typeof body.reason==="string"?body.reason.slice(0,300):"",rankChoices:body.rankChoices||{},runnerGroups:body.runnerGroups||[]};
      }else if(action==="reschedule"){
        if(!["registration","in_progress"].includes(tournament.status))throw new HttpError(409,"Giải chưa mở đăng ký.");
        const m=matches.find(m=>m.id===body.matchId);
        if(!m||m.status!=="scheduled")throw new HttpError(409,"Chỉ đổi lịch trận chưa thi đấu trong giải.");
        const date=body.date,time=body.time,kickoff=makeKickoff(date,time);
        validateDay(date,tournament);
        if(parseTime(time)>22*60)throw new HttpError(400,"Giờ bắt đầu không muộn hơn 22:00.");
        const venue=typeof body.venue==="string"?body.venue.trim():"";
        if(!venue||venue.length>180)throw new HttpError(400,"Địa điểm không hợp lệ.");
        const previous=matches.filter(x=>x.id!==m.id&&(m.stage==="knockout"&&(x.stage==="group"||["Vòng 32 đội","Vòng 16 đội","Tứ kết","Bán kết","Chung kết"].indexOf(x.round_name)>=0&&["Vòng 32 đội","Vòng 16 đội","Tứ kết","Bán kết","Chung kết"].indexOf(x.round_name)<["Vòng 32 đội","Vòng 16 đội","Tứ kết","Bán kết","Chung kết"].indexOf(m.round_name))));
        if(previous.some(x=>vnDate(x.kickoff)>=date))throw new HttpError(409,"Vòng sau phải diễn ra sau vòng trước.");
        if(matches.some(x=>x.id!==m.id&&x.kickoff&&((vnDate(x.kickoff)===date&&[x.home_team_id,x.away_team_id].some(t=>[m.home_team_id,m.away_team_id].includes(t)))||(x.venue.trim().toLowerCase()===venue.toLowerCase()&&Math.abs(new Date(x.kickoff)-new Date(kickoff))<120*60000))))throw new HttpError(409,"Lịch trùng đội trong ngày hoặc trùng sân trong 120 phút.");
        await client.query("UPDATE matches SET kickoff=$3,venue=$4 WHERE tournament_id=$1 AND id=$2",[tid,m.id,kickoff,venue]);
        entity=m.id;details={kickoff,venue};
      }else if(action==="result"){
        if(tournament.status!=="in_progress")throw new HttpError(409,"Bắt đầu giải trước khi cập nhật kết quả.");
        const m=matches.find(m=>m.id===body.matchId);
        if(!m)throw new HttpError(404,"Không tìm thấy trận trong giải.");
        checkNotLaterRound(m,matches);
        const {rows:[schema]}=await client.query("SELECT to_regclass('match_reports') IS NOT NULL AS ready");
        if(schema.ready){
          const {rows:[report]}=await client.query("SELECT status FROM match_reports WHERE tournament_id=$1 AND match_id=$2",[tid,m.id]);
          if(report&&report.status!=="rejected")throw new HttpError(409,"Trận có biên bản trọng tài. Hãy xử lý ở Nhân sự & phân công.");
          const assigned=(await client.query("SELECT 1 FROM referee_assignments WHERE tournament_id=$1 AND match_id=$2",[tid,m.id])).rowCount;
          if(assigned&&body.status==="finished")throw new HttpError(409,"Trận đã phân công trọng tài. Cần trọng tài gửi biên bản hoặc thu hồi phân công trước khi nhập kết quả trực tiếp.");
        }
        details=await writeMatchResult(client,tid,m,body,players);
        entity=m.id;
      }else if(action==="complete"){
        if(tournament.status!=="in_progress"||!matches.length||matches.some(m=>m.status!=="finished"))throw new HttpError(409,"Cần hoàn tất tất cả trận đấu.");
        let champion;
        if(["round_robin","double_round_robin"].includes(tournament.format)){
          champion=resolveRank(leagueRows(d),1,body.championTeamId?[body.championTeamId]:undefined,body.reason)[0];
        }else{
          const final=matches.filter(m=>m.stage==="knockout"&&m.round_name==="Chung kết");
          if(final.length!==1||!final[0].winner_team_id)throw new HttpError(409,"Chưa có kết quả chung kết hợp lệ.");
          champion=final[0].winner_team_id;
        }
        await client.query("UPDATE tournaments SET status='completed',champion_team_id=$2 WHERE id=$1",[tid,champion]);
        details={championTeamId:champion,reason:typeof body.reason==="string"?body.reason.slice(0,300):""};
      }else throw new HttpError(400,"Thao tác thi đấu không hợp lệ.");
      await audit(client,actor,tid,action,entity,details);
      return details;
    });
  }catch(error){
    if(["23505","23503","23514"].includes(error.code))throw new HttpError(409,"Dữ liệu thi đấu bị trùng hoặc vi phạm ràng buộc. Hãy tải lại và kiểm tra.");
    throw error;
  }
}

export async function writeMatchResult(client,tid,m,body,players){
  const result=parseResult(m,body);
  const validated=validateEvents(m,result,body.events,players);
  await client.query("UPDATE matches SET status=$3,home_score=$4,away_score=$5,winner_team_id=$6,home_penalties=$7,away_penalties=$8,needs_review=$9 WHERE tournament_id=$1 AND id=$2",[tid,m.id,result.status,result.homeScore,result.awayScore,result.winnerTeamId,result.homePenalties,result.awayPenalties,validated.needsReview]);
  await client.query("DELETE FROM match_events WHERE tournament_id=$1 AND match_id=$2",[tid,m.id]);
  for(const e of validated.rows)await client.query("INSERT INTO match_events(tournament_id,match_id,team_id,player_id,recorded_name,jersey_number,minute,event_kind,quantity) VALUES($1,$2,$3,$4,$5,$6,$7,$8,1)",[tid,m.id,e.teamId,e.playerId,e.name,e.number,e.minute,e.kind]);
  return {...result,eventCount:validated.rows.length,needsReview:validated.needsReview};
}
