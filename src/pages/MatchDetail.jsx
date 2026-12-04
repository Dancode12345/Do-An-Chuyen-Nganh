import { useState } from "react";
import PlayerLink from "../components/PlayerLink";
import { ArrowLeft,CalendarDays,MapPin,Clock3,AlertTriangle,Trophy,Play,Shield,BarChart3,ArrowUpRight } from "lucide-react";
import { useTournament } from "../context/TournamentContext";
import { TeamMark } from "../components/HomeMatch";
import { Football,GoalBalls,EventSymbol,ShirtNumber } from "../components/MatchEventSymbols";
import { homeKickoffLabel } from "../utils/home";
import { fixtureKind,recordedWinner } from "../utils/match-center";
import { eventTimeline } from "../utils/team-profile";
import { goalSummaries,eventMinuteLabel,matchEventMatches,matchEventQuantity } from "../utils/match-events";
import { safeMediaUrl } from "../utils/professional";

const labels={goal:"Bàn thắng",own_goal:"Phản lưới nhà",assist:"Kiến tạo",yellow:"Thẻ vàng",red:"Thẻ đỏ"};
const status={live:"Đang thi đấu",recent:"Đã kết thúc",upcoming:"Sắp diễn ra",pending:"Chờ cập nhật"};
const filters=[["all","Tất cả"],["goal","Bàn thắng"],["card","Thẻ phạt"],["assist","Kiến tạo"]];
function SafeImage({src,alt}){
 const url=safeMediaUrl(src),[failed,setFailed]=useState("");
 return url&&url!==failed?<img src={url} alt={alt} loading="lazy" onError={()=>setFailed(url)} className="match-star-image"/>:null;
}
function Team({team,side,winner}){
 return <a href={team?"#/teams/"+encodeURIComponent(team.id):"#/teams"} className="match-hero-team">
   <TeamMark team={team} size="large"/><span className="break-words text-sm font-extrabold sm:text-lg">{team?.name||side}</span>
   {team?.shortName&&team.shortName!==team.name&&<span className="text-xs text-slate-300">{team.shortName}</span>}
   {winner&&<span className="match-hero-winner"><Trophy size={13} aria-hidden="true"/> Đội thắng</span>}
 </a>;
}
function GoalSummary({groups,team,side,teams}){
 return <div className="match-scorer-team" data-side={side}>
   <header><TeamMark team={team} size="small"/><strong>{team?.name||(side==="home"?"Đội nhà":"Đội khách")}</strong></header>
   {groups.length?<div className="match-scorer-list">{groups.map(g=><article className="match-scorer-row" key={g.key}>
     <ShirtNumber number={g.number}/>
     <div className="min-w-0 flex-1">
       <div className="match-scorer-name"><strong>{g.name}</strong><span className="match-scorer-total">{g.total} {g.kind==="own_goal"?"phản lưới":"bàn"}</span></div>
       {g.kind==="own_goal"&&<p className="mt-1 text-xs text-red-700">Phản lưới nhà · {teams.get(g.teamId)?.name||"Đối phương"}</p>}
       <div className="match-scorer-goals">{g.goals.map((goal,i)=><span key={goal.key+"-"+i} className="match-goal-minute"><GoalBalls count={goal.count} own={g.kind==="own_goal"}/><span title={goal.minute==null?"Chưa rõ phút":undefined}>{eventMinuteLabel(goal.minute)}</span></span>)}</div>
     </div>
   </article>)}</div>:<p className="match-scorer-empty">Chưa ghi nhận bàn thắng.</p>}
 </div>;
}
function Timeline({events,filter,setFilter,teams,match}){
 const visible=events.filter(e=>matchEventMatches(e,filter));
 return <section className="match-detail-panel site-surface p-4 sm:p-6">
  <div className="match-section-heading"><span className="match-section-icon"><Clock3 size={21} aria-hidden="true"/></span><div><h2>Diễn biến trận đấu</h2><p>Sự kiện theo biên bản · thứ tự phút thi đấu</p></div></div>
  <div className="match-event-filters mt-4 flex flex-wrap gap-2" aria-label="Lọc sự kiện">
   {filters.map(([k,l])=><button key={k} type="button" aria-pressed={filter===k} onClick={()=>setFilter(k)} className={"home-filter "+(filter===k?"home-filter-active":"")}>{l}<span className="ml-1 opacity-75 tabular-nums">{events.filter(e=>matchEventMatches(e,k)).length}</span></button>)}
  </div>
  {visible.length?<ol className="match-timeline mt-5">{visible.map(e=>{
    const team=teams.get(e.teamId),beneficiary=e.kind==="own_goal"?teams.get(e.teamId===match.homeTeamId?match.awayTeamId:match.homeTeamId):null;
    return <li key={e.key} className="match-timeline-row" data-kind={e.kind} data-side={e.teamId===match.homeTeamId?"home":"away"}>
     <span className="match-event-minute" title={e.minute==null?"Chưa rõ phút":undefined}>{eventMinuteLabel(e.minute)}</span>
     <EventSymbol kind={e.kind}/>
     <div className="match-event-info">
       <div className="match-event-person"><ShirtNumber number={e.number}/><strong><PlayerLink id={team?.players?.some(p=>p.id===e.playerId)?e.playerId:null} name={e.name||"Chưa rõ cầu thủ"} avatarUrl={team?.players?.find(p=>p.id===e.playerId)?.avatarUrl} portrait/></strong></div>
       <div className="match-event-team"><TeamMark team={team} size="small"/><span>{team?.shortName||team?.name||"Chưa rõ đội"}</span></div>
     </div>
     <div className="match-event-type">
       <span className="match-event-label" data-kind={e.kind}>{labels[e.kind]||"Sự kiện"}{e.count>1&&!["goal","own_goal"].includes(e.kind)?" ×"+e.count:""}</span>
       {["goal","own_goal"].includes(e.kind)&&<GoalBalls count={matchEventQuantity(e)} own={e.kind==="own_goal"}/>}
       {beneficiary&&<span className="match-beneficiary">Cho {beneficiary.shortName||beneficiary.name}</span>}
     </div>
    </li>;
  })}</ol>:<p className="match-event-empty">{events.length?"Không có sự kiện thuộc bộ lọc này.":"Chưa có sự kiện được ghi nhận."}</p>}
  <p className="mt-4 text-xs leading-5 text-slate-500">Dấu —: chưa ghi nhận phút hoặc số áo. Bàn phản lưới được giữ đúng theo biên bản, không tính vào số bàn cá nhân.</p>
 </section>;
}

export default function MatchDetail({matchId}){
 const {data}=useTournament();const [filter,setFilter]=useState("all");
 const m=data.matches.find(x=>x.id===matchId);
 if(!m)return <main className="site-container py-12"><p>Không tìm thấy trận đấu.</p><a href="#/match-center" className="site-button site-button-secondary mt-4">Về lịch thi đấu</a></main>;
 const teams=new Map(data.teams.map(t=>[t.id,t])),h=teams.get(m.homeTeamId),a=teams.get(m.awayTeamId),kind=fixtureKind(m),date=homeKickoffLabel(m),events=eventTimeline(m),winner=teams.get(recordedWinner(m));
 const goals=goalSummaries(events,m);
 const counts=(id,k)=>events.filter(e=>e.teamId===id&&e.kind===k).reduce((n,e)=>n+matchEventQuantity(e),0);
 const stats=[["Bàn thắng",m.homeScore,m.awayScore,"goals"],["Kiến tạo ghi nhận",counts(m.homeTeamId,"assist"),counts(m.awayTeamId,"assist"),"assist"],["Thẻ vàng ghi nhận",counts(m.homeTeamId,"yellow"),counts(m.awayTeamId,"yellow"),"yellow"],["Thẻ đỏ ghi nhận",counts(m.homeTeamId,"red"),counts(m.awayTeamId,"red"),"red"]];
 const video=safeMediaUrl(m.highlightVideo),poster=safeMediaUrl(m.highlightPoster);
 return <main className="match-detail-page site-container py-6 sm:py-9">
  <a href="#/match-center" className="match-back inline-flex items-center gap-2 text-sm font-bold text-pitch"><ArrowLeft size={16} aria-hidden="true"/> Trung tâm giải đấu</a>
  <section className="match-detail-hero home-hero relative isolate mt-4 overflow-hidden rounded-2xl p-5 text-white sm:p-8">
   <div className="home-field-lines" aria-hidden="true"/>
   <div className="relative">
    <div className="text-center"><p className="text-xs font-bold uppercase tracking-widest text-limeflash">{m.round||"Trận đấu"}</p><h1 className="mt-2 text-xl font-extrabold sm:text-2xl">Chi tiết trận đấu</h1><span className="match-state mt-3" data-kind={kind}>{kind==="live"&&<i className="live-pulse match-live-dot" aria-hidden="true"/>}{status[kind]}</span></div>
    <div className="match-hero-grid mx-auto mt-6 grid max-w-4xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
     <Team team={h} side="Đội nhà" winner={winner?.id===m.homeTeamId}/>
     <div className="text-center"><div className="match-hero-score">{m.status==="scheduled"?date.time:(m.homeScore??"—")+" : "+(m.awayScore??"—")}</div>{m.homePenalties!=null&&m.awayPenalties!=null&&<p className="mt-2 text-xs font-bold text-limeflash">Luân lưu {m.homePenalties} : {m.awayPenalties}</p>}</div>
     <Team team={a} side="Đội khách" winner={winner?.id===m.awayTeamId}/>
    </div>
    <div className="match-hero-meta mt-6"><span><CalendarDays size={16} aria-hidden="true"/>{date.date} · {date.time}</span><span><MapPin size={16} aria-hidden="true"/>{m.venue||"Chưa cập nhật sân"}</span></div>
   </div>
  </section>
  {m.needsReview&&<p className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><AlertTriangle size={18} className="shrink-0" aria-hidden="true"/>Biên bản chưa đầy đủ hoặc cần đối chiếu. Thống kê sự kiện có thể chưa phản ánh toàn bộ trận đấu.</p>}
  {m.status!=="scheduled"&&<section className="match-detail-panel site-surface mt-5 p-4 sm:p-6">
   <div className="match-section-heading"><span className="match-section-icon"><Football size={23}/></span><div><h2>Cầu thủ ghi bàn</h2><p>Từng biểu tượng bóng tương ứng với một bàn được ghi nhận.</p></div></div>
   <div className="mt-4 grid gap-3 md:grid-cols-2">
    <GoalSummary groups={goals.filter(g=>g.beneficiaryTeamId===m.homeTeamId)} team={h} side="home" teams={teams}/>
    <GoalSummary groups={goals.filter(g=>g.beneficiaryTeamId===m.awayTeamId)} team={a} side="away" teams={teams}/>
   </div>
  </section>}
  <div className="mt-5 grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
   <Timeline events={events} filter={filter} setFilter={setFilter} teams={teams} match={m}/>
   <div className="min-w-0 space-y-5">
    <section className="match-detail-panel site-surface p-4 sm:p-6">
     <div className="match-section-heading"><span className="match-section-icon"><BarChart3 size={21} aria-hidden="true"/></span><div><h2>Thống kê trận đấu</h2><p>Theo tỷ số và sự kiện đã lưu</p></div></div>
     <div className="match-stat-teams mt-4"><span><TeamMark team={h} size="small"/>{h?.shortName||h?.name||"Đội nhà"}</span><span>{a?.shortName||a?.name||"Đội khách"}<TeamMark team={a} size="small"/></span></div>
     <div className="match-stat-list">{stats.map(([label,x,y,tone])=><div className="match-stat-row" key={label} data-tone={tone}><div className="match-stat-values"><strong>{x??"—"}</strong><span>{tone==="goals"?<Football size={14}/>:tone==="yellow"||tone==="red"?<i className={"match-card-symbol "+tone} aria-hidden="true"/>:<ArrowUpRight size={14} aria-hidden="true"/>}{label}</span><strong>{y??"—"}</strong></div>
     <div className="match-stat-track" aria-hidden="true">{x!=null&&y!=null&&x+y>0&&<><span style={{width:100*x/(x+y)+"%"}}/><span style={{width:100*y/(x+y)+"%"}}/></>}</div></div>)}</div>
     <p className="mt-4 text-xs leading-5 text-slate-500">Không suy đoán số cú sút, kiểm soát bóng hoặc sự kiện chưa được ghi.</p>
    </section>
    <section className="match-star-panel site-surface p-4 sm:p-6">
     <div className="match-section-heading"><span className="match-section-icon gold"><Trophy size={22} aria-hidden="true"/></span><div><h2>Cầu thủ xuất sắc</h2><p>Danh hiệu của trận đấu</p></div></div>
     {m.starPlayer?<div className="match-star-content mt-4"><SafeImage key={m.starPlayer.image} src={m.starPlayer.image} alt={m.starPlayer.name}/><div className="match-star-identity"><span className="match-star-label"><Trophy size={13} aria-hidden="true"/> Cầu thủ xuất sắc trận</span><p className="mt-2 break-words font-extrabold text-navypro">{m.starPlayer.name}</p><p className="text-sm text-slate-600">{m.starPlayer.team}</p></div></div>:<p className="mt-4 text-sm text-slate-500">Chưa được công bố.</p>}
    </section>
    <section className="match-detail-panel site-surface p-4 sm:p-6">
     <div className="match-section-heading"><span className="match-section-icon"><Play size={21} aria-hidden="true"/></span><div><h2>Video nổi bật</h2><p>Khoảnh khắc của trận đấu</p></div></div>
     {video?<video className="mt-4 w-full rounded-xl bg-black" controls preload="none" playsInline src={video} poster={poster||undefined}/>:<div className="match-video-empty mt-4"><Play size={26} aria-hidden="true"/><p>Chưa có video.</p></div>}
    </section>
   </div>
  </div>
 </main>;
}
