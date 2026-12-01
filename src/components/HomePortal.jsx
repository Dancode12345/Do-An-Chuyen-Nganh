import {useEffect,useRef,useState} from "react";
import {ArrowRight,BarChart3,BookOpen,CalendarDays,ChevronLeft,ChevronRight,GitBranch,Newspaper,Pause,Play,Radio,Shield,Trophy,Users} from "lucide-react";
import {TeamMark} from "./HomeMatch";
import {homeDateLabel,homeKickoffLabel} from "../utils/home";
import {safeMediaUrl} from "../utils/professional";
import {scoreRailEntries,editorialStories,portalHighlights} from "../utils/portal-home";
import {advanceScoreRail,SCORE_RAIL_SPEED,SCORE_RAIL_EDGE_HOLD_MS} from "../utils/score-rail-motion";

const kindLabels={live:"Đang đá",upcoming:"Sắp tới",recent:"Kết thúc",pending:"Chờ cập nhật"};
function ScoreTile({match,kind,teams}){
 const home=teams.get(match.homeTeamId),away=teams.get(match.awayTeamId);
 const when=homeKickoffLabel(match);
 const scored=match.status!=="scheduled"&&Number.isSafeInteger(match.homeScore)&&Number.isSafeInteger(match.awayScore);
 return <a className="portal-score-tile" href={"#/match/"+encodeURIComponent(match.id)} aria-label={"Chi tiết "+(home?.name||"Đội nhà")+" gặp "+(away?.name||"Đội khách")}>
  <div className="portal-score-meta"><span className="truncate" title={match.round||"Trận đấu"}>{match.round||"Trận đấu"}</span><span className={"portal-score-status "+(kind==="live"?"portal-score-live":"")}>{kind==="live"&&<span className="portal-live-dot live-pulse" aria-hidden="true"/>}{kindLabels[kind]}</span></div>
  <div className="portal-score-team"><TeamMark team={home} size="small"/><span title={home?.name}>{home?.shortName||home?.name||"Đội nhà"}</span>{scored&&<b>{match.homeScore}</b>}</div>
  <div className="portal-score-team"><TeamMark team={away} size="small"/><span title={away?.name}>{away?.shortName||away?.name||"Đội khách"}</span>{scored&&<b>{match.awayScore}</b>}</div>
  <div className="portal-score-foot"><span>{when.date}{!scored&&when.time!=="—"?" · "+when.time:""}</span>{match.homePenalties!=null&&match.awayPenalties!=null?<span>LL {match.homePenalties}:{match.awayPenalties}</span>:<ChevronRight size={14} aria-hidden="true"/>}</div>
 </a>;
}
// Both homepage rails share the same motion and independent pause controls.
function usePortalRailMotion(listKey,count){
 const rail=useRef(null);
 const [edges,setEdges]=useState({left:false,right:false});
 const [systemReduced,setSystemReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
 const [autoPreference,setAutoPreference]=useState(null);
 const autoplay=autoPreference??(!systemReduced||new URLSearchParams(window.location.search).get("motion")==="on");
 const direction=useRef(1),holdUntil=useRef(0),hovered=useRef(false),pressed=useRef(false),keyboardFocus=useRef(false);
 function measure(){
  const el=rail.current;if(!el)return;
  const left=el.scrollLeft>2,right=el.scrollLeft+el.clientWidth<el.scrollWidth-2;
  setEdges(previous=>previous.left===left&&previous.right===right?previous:{left,right});
 }
 function deferMotion(ms=1800){holdUntil.current=Math.max(holdUntil.current,performance.now()+ms);}
 useEffect(()=>{
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  const change=e=>setSystemReduced(e.matches);
  if(media.addEventListener)media.addEventListener("change",change);else media.addListener(change);
  return()=>{if(media.removeEventListener)media.removeEventListener("change",change);else media.removeListener(change);};
 },[]);
 useEffect(()=>{
  const el=rail.current;if(!el){setEdges({left:false,right:false});return;}
  measure();
  const observer=typeof ResizeObserver==="function"?new ResizeObserver(measure):null;
  observer?.observe(el);
  window.addEventListener("resize",measure);
  const release=()=>{if(pressed.current){pressed.current=false;deferMotion();}};
  window.addEventListener("pointerup",release);window.addEventListener("pointercancel",release);window.addEventListener("blur",release);
  return()=>{observer?.disconnect();window.removeEventListener("resize",measure);window.removeEventListener("pointerup",release);window.removeEventListener("pointercancel",release);window.removeEventListener("blur",release);pressed.current=false;};
 },[listKey]);
 useEffect(()=>{
  const el=rail.current;
  if(!el||!autoplay||count<2)return;
  let frame=0,lastTime=null,position=el.scrollLeft,lastWritten=el.scrollLeft;
  const tick=now=>{
   const elapsed=lastTime==null?0:Math.min(50,Math.max(0,now-lastTime));lastTime=now;
   const actual=el.scrollLeft,max=Math.max(0,el.scrollWidth-el.clientWidth);
   // Keep fractional progress even in browsers that round scrollLeft to integers.
   if(actual!==lastWritten)position=actual;
   lastWritten=actual;
   const waiting=document.visibilityState!=="visible"||hovered.current||pressed.current||keyboardFocus.current||now<holdUntil.current;
   if(!waiting&&max>2&&elapsed>0){
    const next=advanceScoreRail(position,max,direction.current,SCORE_RAIL_SPEED*elapsed/1000);
    position=next.position;direction.current=next.direction;
    el.scrollLeft=position;lastWritten=el.scrollLeft;
    if(next.hitEdge)holdUntil.current=now+SCORE_RAIL_EDGE_HOLD_MS;
   }
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
  return()=>cancelAnimationFrame(frame);
 },[autoplay,listKey,count]);
 function move(delta){
  const el=rail.current;if(!el)return;
  direction.current=delta;deferMotion();
  el.scrollBy({left:delta*Math.max(220,Math.floor(el.clientWidth*.8)),behavior:systemReduced?"auto":"smooth"});
 }
 return {rail,edges,autoplay,move,toggle:()=>setAutoPreference(!autoplay),railProps:{
  onScroll:measure,
  "data-autoplay":autoplay?"on":"off",
  onPointerEnter:e=>{if(e.pointerType==="mouse")hovered.current=true;},
  onPointerLeave:()=>{hovered.current=false;},
  onPointerDown:()=>{pressed.current=true;deferMotion();},
  onWheel:()=>deferMotion(),
  onKeyDown:()=>deferMotion(),
  onFocusCapture:e=>{keyboardFocus.current=e.target.matches?.(":focus-visible")===true;},
  onBlurCapture:e=>{if(!e.currentTarget.contains(e.relatedTarget))keyboardFocus.current=false;}
 }};
}

function RailControls({motion,subject,previous,next,hideWhenFits=false}){
 const {edges,autoplay,move,toggle}=motion;
 if(hideWhenFits&&!edges.left&&!edges.right)return null;
 return <>
  {(edges.left||edges.right)&&<button type="button" className="portal-arrow portal-score-toggle" aria-label={(autoplay?"Tạm dừng tự cuộn ":"Bật tự cuộn ")+subject} title={autoplay?"Tạm dừng tự cuộn":"Bật tự cuộn"} onClick={toggle}>{autoplay?<Pause size={15} aria-hidden="true"/>:<Play size={15} aria-hidden="true"/>}</button>}
  <button type="button" className="portal-arrow" aria-label={previous} disabled={!edges.left} onClick={()=>move(-1)}><ChevronLeft size={19} aria-hidden="true"/></button>
  <button type="button" className="portal-arrow" aria-label={next} disabled={!edges.right} onClick={()=>move(1)}><ChevronRight size={19} aria-hidden="true"/></button>
 </>;
}

export function ScoreRail({buckets,teams}){
 // Preserve the existing priority order, but include every distinct match.
 const list=scoreRailEntries(buckets,Infinity);
 const motion=usePortalRailMotion(list.map(x=>x.match.id).join("|"),list.length);
 return <section className="portal-scoreboard" aria-label="Dải tỷ số và lịch thi đấu">
  <div className="portal-scoreboard-head"><div className="flex min-w-0 items-center gap-2"><Radio size={18} className="shrink-0 text-pitch" aria-hidden="true"/><h2 className="text-sm font-extrabold text-navypro">Tỷ số & lịch thi đấu</h2>{buckets.live.length>0&&<span className="portal-live-label"><span className="portal-live-dot live-pulse" aria-hidden="true"/>{buckets.live.length} LIVE</span>}</div><div className="flex items-center gap-2"><a href="#/match-center" className="text-xs font-bold text-pitch hover:underline">Xem tất cả</a>{list.length>0&&<RailControls motion={motion} subject="tỷ số" previous="Các trận phía trước" next="Các trận tiếp theo"/>}</div></div>
  {list.length?<div ref={motion.rail} {...motion.railProps} className="portal-score-rail" tabIndex={0} role="region" aria-label="Danh sách trận có thể cuộn ngang">
   {list.map(({match,kind})=><ScoreTile key={match.id} match={match} kind={kind} teams={teams}/>)}</div>:<p className="px-4 pb-4 text-sm text-slate-500">Chưa có lịch thi đấu được công bố.</p>}
 </section>;
}
export function PortalShortcuts({tournament}){
 const items=[["Lịch thi đấu","Lịch & kết quả","#/match-center",CalendarDays],["Bảng xếp hạng","Theo dõi thành tích","#/match-center/standings",BarChart3],["Đội bóng","Hồ sơ & cầu thủ","#/teams",Users],["Thống kê","Các chỉ số thi đấu","#/stats",Trophy],["Điều lệ","Văn bản chính thức","#/regulations",BookOpen]];
 if(tournament.format==="knockout")items[1]=["Sơ đồ đấu","Các vòng loại trực tiếp","#/match-center/bracket",GitBranch];
 if(tournament.registrationOnline)items.push(["Đăng ký đội","Gửi yêu cầu tham dự","#/register-team",Shield]);
 return <nav aria-label="Truy cập nhanh" className="portal-shortcuts">{items.map(([title,detail,href,Icon])=><a href={href} key={href} className="portal-shortcut"><span className="portal-shortcut-icon"><Icon size={21} aria-hidden="true"/></span><span className="min-w-0 flex-1"><strong className="block break-words text-sm text-navypro">{title}</strong><span className="mt-0.5 block text-xs text-slate-500">{detail}</span></span><ChevronRight size={16} className="portal-shortcut-arrow" aria-hidden="true"/></a>)}</nav>;
}
function MediaThumb({src,Icon=Newspaper,priority=false}){
 const url=safeMediaUrl(src),[failed,setFailed]=useState("");
 return <span className="portal-media" aria-hidden="true">{url&&url!==failed?<img src={url} alt="" loading={priority?"eager":"lazy"} decoding="async" onError={()=>setFailed(url)}/>:<Icon size={42} strokeWidth={1.2} className="text-white/60"/>}</span>;
}
function SectionHeading({title,kicker,href,label="Xem tất cả",controls}){
 return <div className="portal-section-heading"><div><p className="portal-kicker">{kicker}</p><h2 className="mt-1 text-xl font-extrabold tracking-tight text-navypro sm:text-2xl">{title}</h2></div><div className="portal-section-actions"><a href={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-pitch hover:underline">{label}<ArrowRight size={16} aria-hidden="true"/></a>{controls}</div></div>;
}
export function PortalEditorial({news}){
 const [lead,...other]=editorialStories(news);
 return <section className="portal-section">
  <SectionHeading title="Tin tức nổi bật" kicker="Bản tin giải đấu" href="#/news"/>
  {lead?<div className={"portal-editorial "+(other.length?"portal-editorial-split":"")}>
   <a className="portal-lead" href={"#/news/"+encodeURIComponent(lead.id)}>
    <MediaThumb src={lead.imageUrl} priority/>
    <span className="portal-lead-shade" aria-hidden="true"/>
    <div className="portal-lead-copy"><div className="flex flex-wrap items-center gap-2 text-xs"><span className="portal-category">{lead.category||"Tin tức"}</span><span className="text-slate-200">{homeDateLabel(lead.createdAt)}</span></div><h3 className="mt-3 break-words text-xl font-extrabold leading-tight sm:text-3xl">{lead.title}</h3><p className="mt-2 line-clamp-2 break-words text-sm leading-6 text-slate-200">{lead.content}</p><span className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-limeflash">Đọc bài viết <ArrowRight size={15}/></span></div>
   </a>
   {other.length>0&&<div className="portal-news-list"><div className="portal-list-head"><span className="h-2 w-2 rounded-full bg-pitch" aria-hidden="true"/>Mới cập nhật</div>{other.map(a=><a href={"#/news/"+encodeURIComponent(a.id)} className="portal-news-row" key={a.id}><span className="portal-news-thumb"><MediaThumb src={a.imageUrl}/></span><span className="min-w-0 flex-1"><span className="block text-[11px] font-bold text-pitch">{a.category||"Tin tức"}</span><span className="mt-1 block line-clamp-2 break-words text-sm font-extrabold leading-snug text-navypro">{a.title}</span><span className="mt-1 block text-xs text-slate-500">{homeDateLabel(a.createdAt)}</span></span><ChevronRight size={16} className="shrink-0 text-slate-400" aria-hidden="true"/></a>)}</div>}
  </div>:<div className="portal-editorial-empty"><Newspaper size={30} className="text-pitch" aria-hidden="true"/><div><h3 className="font-extrabold text-navypro">Chưa có bản tin được công bố</h3><p className="mt-1 text-sm text-slate-600">Thông báo và tin tức chính thức của giải sẽ xuất hiện tại đây khi BTC đăng bài.</p></div><a href="#/regulations" className="site-button site-button-secondary">Xem điều lệ <ArrowRight size={15}/></a></div>}
 </section>;
}
export function PortalClubs({teams}){
 const motion=usePortalRailMotion(teams.map(t=>t.id).join("|"),teams.length);
 return <section className="portal-section"><SectionHeading title="Các đội bóng tham dự" kicker="Cộng đồng bóng đá" href="#/teams" controls={<RailControls motion={motion} subject="đội bóng" previous="Các đội phía trước" next="Các đội tiếp theo" hideWhenFits/>}/>
 {teams.length?<div ref={motion.rail} {...motion.railProps} className="portal-club-rail" role="region" tabIndex={0} aria-label="Danh sách đội bóng có thể cuộn ngang">{teams.map(t=><a className="portal-club" key={t.id} href={"#/teams/"+encodeURIComponent(t.id)}><TeamMark team={t} size="large"/><strong title={t.name} className="line-clamp-2 break-words text-sm text-navypro">{t.shortName||t.name}</strong><span className="text-[11px] text-slate-500">{t.status==="withdrawn"?"Đã rút lui":t.group?"Bảng "+t.group:"Đã duyệt"}</span></a>)}</div>:<div className="portal-editorial-empty"><Users size={28} className="text-pitch"/><p className="text-sm text-slate-600">Chưa có đội bóng được công bố.</p></div>}
 </section>;
}
export function PortalVideos({matches,teams}){
 const highlights=portalHighlights(matches);
 if(!highlights.length)return null;
 return <section className="portal-section"><SectionHeading title="Highlights & khoảnh khắc" kicker="Góc sân cỏ" href="#/match-center/recent" label="Kết quả thi đấu"/>
 <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{highlights.map(m=><a className="portal-video" key={m.id} href={"#/match/"+encodeURIComponent(m.id)}><div className="portal-video-cover"><MediaThumb src={m.highlightPoster} Icon={Play}/><span className="portal-video-play"><Play size={23} fill="currentColor" aria-hidden="true"/></span></div><div className="p-4"><span className="portal-kicker">{m.round||"Highlights"}</span><h3 className="mt-2 break-words text-base font-extrabold text-navypro">{teams.get(m.homeTeamId)?.shortName||teams.get(m.homeTeamId)?.name||"Đội nhà"} – {teams.get(m.awayTeamId)?.shortName||teams.get(m.awayTeamId)?.name||"Đội khách"}</h3><p className="mt-2 text-xs text-slate-500">{homeKickoffLabel(m).date} · Xem video trong chi tiết trận</p></div></a>)}</div>
 </section>;
}
