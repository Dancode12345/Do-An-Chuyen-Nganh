import { useState } from "react";
import { ChevronRight, Shield } from "lucide-react";
import { homeKickoffLabel } from "../utils/home";

export function TeamMark({team,size="medium"}){
  const src=team?.logo||"";
  const [failed,setFailed]=useState("");
  const large=size==="large",small=size==="small";
  const box=large?"h-16 w-16 sm:h-[76px] sm:w-[76px]":small?"h-8 w-8":"h-10 w-10";
  return <span className={box+" home-team-mark flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-400"} aria-hidden="true">
    {src&&failed!==src?<img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" onError={()=>setFailed(src)}/>:<Shield size={small?17:large?32:22} strokeWidth={1.7}/>}
  </span>;
}
function MatchTeam({team,side,large}){
  return <div className="flex min-w-0 flex-col items-center gap-2 text-center">
    <TeamMark team={team} size={large?"large":"medium"}/>
    <span title={team?.name} className={"w-full break-words font-bold leading-tight text-navypro "+(large?"text-sm sm:text-base":"text-xs sm:text-sm")}>{team?.shortName||team?.name||side}</span>
  </div>;
}
const kindLabels={live:"Đang thi đấu",upcoming:"Sắp diễn ra",recent:"Đã kết thúc",pending:"Chờ cập nhật"};
const kindColors={live:"bg-red-50 text-red-700",upcoming:"bg-emerald-50 text-pitch",recent:"bg-slate-100 text-slate-600",pending:"bg-amber-50 text-amber-900"};
export default function HomeMatch({match,teams,kind,featured=false}){
  const home=teams.get(match.homeTeamId),away=teams.get(match.awayTeamId);
  const {date,time}=homeKickoffLabel(match);
  const scheduled=match.status==="scheduled";
  const scores=Number.isSafeInteger(match.homeScore)&&Number.isSafeInteger(match.awayScore);
  const penalty=match.homePenalties!=null&&match.awayPenalties!=null;
  return <a href={"#/match/"+encodeURIComponent(match.id)} data-kind={kind} className={"home-match-card group block min-w-0 rounded-xl border border-slate-200 bg-white "+(featured?"p-4 sm:p-5":"p-3 sm:p-4")} aria-label={"Chi tiết trận "+(home?.name||"Đội nhà")+" gặp "+(away?.name||"Đội khách")}>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
      <span className="home-match-round font-semibold text-slate-500">{match.round||"Trận đấu"}</span>
      <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold "+(kindColors[kind]||kindColors.recent)}>{kind==="live"&&<span className="h-2 w-2 rounded-full bg-red-600 live-pulse" aria-hidden="true"/>}{kindLabels[kind]||"Trận đấu"}</span>
    </div>
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
      <MatchTeam team={home} side="Đội nhà" large={featured}/>
      <div className="min-w-[66px] text-center sm:min-w-[88px]">
        {scheduled?<span className={"home-match-time block rounded-lg bg-slate-100 px-2 py-2 font-extrabold tabular-nums text-navypro "+(featured?"text-xl":"text-base")}>{time}</span>:
          <span className={"home-match-score block rounded-lg px-2 py-2 font-extrabold tabular-nums "+(kind==="live"?"bg-red-600 text-white ":"bg-navypro text-white ")+(featured?"text-2xl":"text-lg")}>{scores?match.homeScore+" : "+match.awayScore:"— : —"}</span>}
        {penalty&&<span className="mt-1.5 block text-[10px] font-bold text-slate-600">Luân lưu {match.homePenalties} : {match.awayPenalties}</span>}
        <span className="mt-1.5 block text-[10px] font-medium text-slate-500 sm:text-xs">{date}</span>
      </div>
      <MatchTeam team={away} side="Đội khách" large={featured}/>
    </div>
    <div className="mt-3 flex min-w-0 items-center justify-between gap-3 border-t border-slate-100 pt-2.5">
      <span className="min-w-0 truncate text-xs text-slate-500" title={match.venue||""}>{match.venue||"Chưa cập nhật sân"}</span>
      <span className="home-match-detail inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-pitch">Chi tiết <ChevronRight size={15} aria-hidden="true"/></span>
    </div>
  </a>;
}
