import { ArrowRight, ChevronRight, GitBranch, Trophy } from "lucide-react";
import { TeamMark } from "./HomeMatch";
import { buildKnockoutRounds,previousWinnerLabel,recordedWinner,fixtureKind } from "../utils/match-center";
import { homeKickoffLabel } from "../utils/home";
const labels={live:"Đang đá",recent:"Đã kết thúc",upcoming:"Sắp diễn ra",pending:"Chờ cập nhật"};
function BracketMatch({match,teams,previous,now}){
 const kind=fixtureKind(match,now),winner=recordedWinner(match),kickoff=homeKickoffLabel(match);
 return <a href={"#/match/"+encodeURIComponent(match.id)} className="bracket-match block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm" aria-label={"Xem "+match.bracketLabel}>
   <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-3 py-2"><span className="text-xs font-bold text-slate-600">{match.bracketLabel}</span><span className={"text-[10px] font-bold "+(kind==="live"?"text-red-700":kind==="pending"?"text-amber-800":"text-slate-500")}>{labels[kind]}</span></div>
   {[["home",match.homeTeamId],["away",match.awayTeamId]].map(([side,id])=>{
     const team=teams.get(id),isWinner=winner===id,score=side==="home"?match.homeScore:match.awayScore,source=previousWinnerLabel(previous,id);
     return <div key={side} className={"flex min-w-0 items-center gap-2 border-b border-slate-100 px-3 py-2.5 "+(isWinner?"bg-emerald-50":"")}>
       <TeamMark team={team} size="small"/>
       <div className="min-w-0 flex-1"><p className={"break-words text-sm font-bold "+(isWinner?"text-pitch":"text-navypro")}>{team?.shortName||team?.name||(side==="home"?"Đội nhà":"Đội khách")}</p>{source&&<p className="mt-0.5 text-[10px] leading-tight text-slate-500">Thắng {source.toLocaleLowerCase("vi")}</p>}</div>
       <span className="shrink-0 text-base font-extrabold tabular-nums text-navypro">{Number.isInteger(score)&&match.status!=="scheduled"?score:"—"}</span>
     </div>;
   })}
   {match.homePenalties!=null&&match.awayPenalties!=null&&<p className="border-b border-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">Luân lưu {match.homePenalties} : {match.awayPenalties}</p>}
   <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-slate-500"><span>{kickoff.date}{kickoff.time!=="—"?" · "+kickoff.time:""}</span><ChevronRight size={14} className="shrink-0 text-pitch" aria-hidden="true"/></div>
 </a>;
}
export default function KnockoutBracket({data,teams,now}){
 const {rounds,other}=buildKnockoutRounds(data.tournament,data.matches);
 const champion=data.tournament.status==="completed"&&data.tournament.championTeamId?teams.get(data.tournament.championTeamId):null;
 const supported=["group_knockout","knockout"].includes(data.tournament.format);
 if(!supported)return <section className="site-surface p-8 text-center"><GitBranch className="mx-auto text-slate-400" size={34}/><h2 className="mt-3 font-extrabold text-navypro">Không có vòng loại trực tiếp</h2><p className="mt-2 text-sm text-slate-500">Giải vòng tròn xác định thành tích theo bảng điểm.</p><a href="#/match-center/standings" className="site-button site-button-primary mt-4">Xem bảng xếp hạng <ArrowRight size={16}/></a></section>;
 return <div className="space-y-5">
   <section className="site-surface p-4 sm:p-6">
     <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold text-navypro">Sơ đồ vòng loại trực tiếp</h2><p className="mt-1 text-sm leading-6 text-slate-500">Theo các vòng và kết quả đã được ban tổ chức lưu.</p></div>{champion&&<a href={"#/teams/"+encodeURIComponent(champion.id)} className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3"><Trophy size={23} className="text-pitch"/><div><p className="text-xs font-bold text-pitch">NHÀ VÔ ĐỊCH</p><p className="font-extrabold text-navypro">{champion.name}</p></div><TeamMark team={champion}/></a>}</div>
     {!rounds.length?<div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">Chưa có vòng loại trực tiếp được lập.</div>:<>
       <p className="mt-4 text-xs text-slate-500">Vuốt hoặc cuộn ngang để xem các vòng. Ô xanh là đội thắng đã xác nhận; các cặp chưa lập không phải lịch chính thức.</p>
       <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4" role="region" tabIndex={0} aria-label="Sơ đồ vòng loại trực tiếp, cuộn ngang">
         <div className="bracket-grid flex min-w-max items-stretch gap-5">
           {rounds.map((r,i)=><section key={r.index} className="bracket-column relative flex w-[256px] shrink-0 flex-col sm:w-[278px]">
             <h3 className="rounded-lg bg-navypro px-3 py-3 text-center text-sm font-bold text-white">{r.name}<span className="ml-1 text-xs font-normal text-slate-300">· {r.matches.length} trận</span></h3>
             <div className="flex flex-1 flex-col justify-around gap-4 py-4">{r.matches.length?r.matches.map(m=><BracketMatch key={m.id} match={m} teams={teams} previous={i>0?rounds[i-1]:null} now={now}/>):<div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center"><GitBranch size={22} className="mx-auto text-slate-400"/><p className="mt-2 text-sm font-bold text-slate-600">Chưa lập cặp đấu</p><p className="mt-1 text-xs text-slate-500">Chờ BTC xác nhận vòng trước.</p></div>}</div>
             {i<rounds.length-1&&<ArrowRight size={16} className="absolute -right-[18px] top-1/2 text-slate-400" aria-hidden="true"/>}
           </section>)}
         </div>
       </div>
       <p className="mt-3 text-xs leading-5 text-slate-500">Nhãn “Thắng…” chỉ hiện khi tìm được đúng một trận vòng liền trước có đội thắng được lưu trùng với đội của cặp đấu hiện tại. Hệ thống không dự đoán đội đi tiếp từ tỷ số chưa xác nhận.</p>
     </>}
   </section>
   {other.length>0&&<section className="site-surface p-4 sm:p-5"><h3 className="font-extrabold text-navypro">Các trận loại trực tiếp khác</h3><p className="mt-1 text-xs text-slate-500">Hiển thị nguyên tên vòng đã lưu; không tự gán vào nhánh.</p><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{other.map(m=><BracketMatch key={m.id} match={{...m,bracketLabel:m.round||"Loại trực tiếp"}} teams={teams} now={now}/>)}</div></section>}
 </div>;
}
