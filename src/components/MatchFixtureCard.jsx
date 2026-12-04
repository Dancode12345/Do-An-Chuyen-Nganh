import { CalendarDays,Clock3,MapPin,ChevronRight,Trophy,CheckCircle2 } from "lucide-react";
import {TeamMark} from "./HomeMatch";
import {homeKickoffLabel} from "../utils/home";
import {knockoutRoundIndex,recordedWinner} from "../utils/match-center";
const labels={live:"Đang thi đấu",recent:"Đã kết thúc",upcoming:"Sắp diễn ra",pending:"Chờ cập nhật"};

function FixtureTeam({team,side,winner}){
 return <div className="fixture-team">
   <TeamMark team={team} size="large"/>
   <strong>{team?.name||side}</strong>
   {team?.shortName&&team.shortName!==team.name&&<span className="fixture-team-short">{team.shortName}</span>}
   {winner&&<span className="fixture-winner"><CheckCircle2 size={12} aria-hidden="true"/> Đội thắng</span>}
 </div>;
}
export default function MatchFixtureCard({match,teams,kind}){
 const home=teams.get(match.homeTeamId),away=teams.get(match.awayTeamId),{date,time}=homeKickoffLabel(match);
 const final=match.stage==="knockout"&&knockoutRoundIndex(match.round)===4;
 const scheduled=match.status==="scheduled";
 const scoreKnown=Number.isSafeInteger(match.homeScore)&&Number.isSafeInteger(match.awayScore);
 const winner=recordedWinner(match)||(match.status==="finished"&&match.stage!=="knockout"&&scoreKnown&&match.homeScore!==match.awayScore?(match.homeScore>match.awayScore?match.homeTeamId:match.awayTeamId):null);
 const penalties=match.homePenalties!=null&&match.awayPenalties!=null;
 return <a href={"#/match/"+encodeURIComponent(match.id)} className="fixture-card" data-kind={kind} data-final={final?"true":undefined} aria-label={"Chi tiết trận "+(home?.name||"Đội nhà")+" gặp "+(away?.name||"Đội khách")}>
  <div className="fixture-card-heading">
    <span className="fixture-round">{final?<Trophy size={17} aria-hidden="true"/>:<CalendarDays size={15} aria-hidden="true"/>}{match.round||"Trận đấu"}</span>
    <span className="match-state" data-kind={kind}>{kind==="live"&&<span className="live-pulse match-live-dot" aria-hidden="true"/>}{labels[kind]||"Trận đấu"}</span>
  </div>
  <div className="fixture-card-body">
    <FixtureTeam team={home} side="Đội nhà" winner={winner===match.homeTeamId}/>
    <div className="fixture-score-center">
      <span className="fixture-score" data-scheduled={scheduled?"true":undefined}>{scheduled?time:scoreKnown?match.homeScore+" : "+match.awayScore:"— : —"}</span>
      {penalties&&<span className="fixture-penalties">Luân lưu {match.homePenalties} : {match.awayPenalties}</span>}
      <span className="fixture-time"><Clock3 size={12} aria-hidden="true"/>{date}{!scheduled&&time!=="—"?" · "+time:""}</span>
    </div>
    <FixtureTeam team={away} side="Đội khách" winner={winner===match.awayTeamId}/>
  </div>
  <div className="fixture-card-footer">
    <span className="fixture-venue" title={match.venue||""}><MapPin size={14} aria-hidden="true"/><span>{match.venue||"Chưa cập nhật sân"}</span></span>
    <span className="fixture-detail-link">Chi tiết <ChevronRight size={16} aria-hidden="true"/></span>
  </div>
 </a>;
}
