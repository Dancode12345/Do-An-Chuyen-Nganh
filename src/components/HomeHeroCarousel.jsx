import {useEffect,useRef,useState} from "react";
import {ArrowRight,CalendarDays,Newspaper,Target,Trophy,Users} from "lucide-react";
import HomeMatch from "./HomeMatch";
import {homeDateLabel} from "../utils/home";
import {safeMediaUrl} from "../utils/professional";
import {heroSlides,nextHeroIndex,swipeDirection,canAutoAdvance,scheduleHeroAdvance,heroMotionMode} from "../utils/hero-carousel";

export default function HomeHeroCarousel({champion,overview,match,story,hasNews=false}){
 const slides=heroSlides(!!champion,hasNews);
 const [selected,setSelected]=useState(()=>slides[0].id);
 const index=Math.max(0,slides.findIndex(s=>s.id===selected));
 const [visible,setVisible]=useState(()=>document.visibilityState==="visible");
 const [focused,setFocused]=useState(false),[touching,setTouching]=useState(false),[paused,setPaused]=useState(false);
 const [systemReduced,setSystemReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
 const motionMode=heroMotionMode(systemReduced,new URLSearchParams(window.location.search).get("motion")==="on");
 const reducedMotion=motionMode==="reduced";
 const start=useRef(null),suppressClick=useRef(0);
 const content={champion,overview,match,story};
 const slideIds=slides.map(s=>s.id).join("|");
 const auto=canAutoAdvance({visible,focused,touching,paused,reducedMotion,count:slides.length});
 useEffect(()=>{
  const onVisibility=()=>setVisible(document.visibilityState==="visible");
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  const onMotion=e=>setSystemReduced(e.matches);
  document.addEventListener("visibilitychange",onVisibility);
  if(media.addEventListener)media.addEventListener("change",onMotion);else media.addListener(onMotion);
  onVisibility();setSystemReduced(media.matches);
  return()=>{document.removeEventListener("visibilitychange",onVisibility);if(media.removeEventListener)media.removeEventListener("change",onMotion);else media.removeListener(onMotion);};
 },[]);
 // One timer per active slide; cleanup on selection, pause, or unmount.
 useEffect(()=>scheduleHeroAdvance({auto,ids:slideIds.split("|"),index,onAdvance:setSelected}),[auto,index,slideIds]);
 function move(delta){setPaused(false);setSelected(slides[nextHeroIndex(index,delta,slides.length)].id);}
 function choose(i){
  if(i===index){if(!reducedMotion)setPaused(p=>!p);return;}
  setPaused(false);
  setSelected(slides[i].id);
 }
 function pointerDown(e){
  suppressClick.current=0;
  // A pointer click must not leave a stale keyboard-focus pause.
  setFocused(false);
  start.current=e.isPrimary&&(e.pointerType==="touch"||e.pointerType==="pen")?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
  setTouching(!!start.current);
 }
 function pointerUp(e){
  const point=start.current;start.current=null;setTouching(false);
  if(!point||point.id!==e.pointerId)return;
  const direction=swipeDirection(point,{x:e.clientX,y:e.clientY});
  if(direction){suppressClick.current=Date.now()+500;move(direction);}
 }
 function preventSwipeClick(e){
  if(Date.now()<suppressClick.current){e.preventDefault();e.stopPropagation();suppressClick.current=0;}
 }
 function keyDown(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  if(e.target!==e.currentTarget&&!e.target.closest?.(".hero-carousel-controls"))return;
  if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);}
  else if(e.key==="Home"||e.key==="End"){e.preventDefault();setSelected(slides[e.key==="Home"?0:slides.length-1].id);}
 }
 return <section className="hero-carousel mt-5" data-motion={motionMode} data-autoplay={auto?"running":reducedMotion?"reduced":paused?"paused":focused?"keyboard-focus":touching?"touch":"hidden"} data-active-slide={slides[index].id} data-carousel-version="motion-v2" aria-label="Nội dung nổi bật của giải đấu" aria-roledescription="băng chuyền" tabIndex={0} onKeyDown={keyDown}
  onFocusCapture={e=>setFocused(e.target.matches?.(":focus-visible")===true&&!e.target.closest?.(".hero-carousel-controls"))} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}}>
  <div className="hero-carousel-viewport" onPointerDown={pointerDown} onPointerUp={pointerUp} onPointerCancel={()=>{start.current=null;setTouching(false);}} onLostPointerCapture={()=>{start.current=null;setTouching(false);}} onClickCapture={preventSwipeClick}>
   {slides.map((s,i)=><div key={s.id} className={"hero-carousel-slide "+(i===index?"is-active":"")} role="group" aria-roledescription="slide" aria-label={(i+1)+"/"+slides.length+" — "+s.label} aria-hidden={i!==index} inert={i!==index}>
    {content[s.id]}
   </div>)}
   <div className="hero-carousel-controls">
    <div className="hero-carousel-dots" aria-label="Chọn slide; nhấn lại chấm đang chọn để dừng hoặc tiếp tục tự chuyển">
     {slides.map((s,i)=><button type="button" key={s.id} aria-label={"Slide "+(i+1)+": "+s.label+(i===index&&!reducedMotion?(paused?" — tiếp tục tự chuyển":" — dừng tự chuyển"):"")} title={i===index&&!reducedMotion?(paused?"Tiếp tục tự chuyển":"Dừng tự chuyển"):s.label} aria-current={i===index?"true":undefined} className={"hero-carousel-dot "+(i===index?"is-active":"")} onClick={()=>choose(i)}><span aria-hidden="true"/></button>)}
    </div>
   </div>
  </div>
 </section>;
}

export function HeroMatchSpotlight({tournament,highlight,teams,title}){
 return <section className="portal-hero hero-feature-panel hero-match-spotlight text-white">
  <div className="portal-hero-light" aria-hidden="true"/>
  <div className="hero-feature-copy"><p className="hero-feature-kicker"><CalendarDays size={17}/> TRUNG TÂM TRẬN ĐẤU</p><h2 className="hero-feature-title">{title||"Sẵn sàng cho mùa giải"}</h2><p className="hero-feature-description">{tournament.name} · {tournament.season}</p><p className="hero-feature-description">{highlight?"Theo dõi thời gian, tỷ số và biên bản trận đấu được ban tổ chức cập nhật.":"Lịch thi đấu sẽ xuất hiện khi ban tổ chức công bố."}</p><a href="#/match-center" className="hero-feature-link">Xem lịch & kết quả <ArrowRight size={17}/></a></div>
  <div className="hero-feature-media hero-match-panel">{highlight?<HomeMatch match={highlight.match} teams={teams} kind={highlight.kind} featured/>:<div className="rounded-xl border border-white/20 bg-white/10 p-6 text-center"><CalendarDays size={40} className="mx-auto text-limeflash"/><p className="mt-3 font-semibold">Chưa có lịch thi đấu</p></div>}</div>
 </section>;
}

export function HeroSeasonStory({tournament,article,summary}){
 const url=safeMediaUrl(article?.imageUrl),[failed,setFailed]=useState("");
 const stats=[[summary.teams,"Đội tham dự",Users],[summary.matches,"Trận đã lập",CalendarDays],[summary.finished,"Trận kết thúc",Trophy],[summary.goals,"Bàn thắng",Target]];
 return <section className="portal-hero hero-feature-panel hero-story-panel text-white">
  <div className="portal-hero-light" aria-hidden="true"/>
  <div className="hero-feature-copy">
   <p className="hero-feature-kicker"><Newspaper size={17}/> {article?"BẢN TIN MÙA GIẢI":"DẤU ẤN MÙA GIẢI"}</p>
   {article?<><p className="hero-feature-description">{[article.category,homeDateLabel(article.createdAt)].filter(Boolean).join(" · ")}</p><h2 className="hero-feature-title">{article.title}</h2><p className="hero-feature-description hero-story-excerpt">{article.content}</p><a href={"#/news/"+encodeURIComponent(article.id)} className="hero-feature-link">Đọc bài viết <ArrowRight size={17}/></a></>:<><h2 className="hero-feature-title">Những con số của mùa giải</h2><p className="hero-feature-description">{tournament.name} · {tournament.season}</p><p className="hero-feature-description">Khám phá các chỉ số được tổng hợp từ dữ liệu đã công bố của giải đấu.</p><a href="#/stats" className="hero-feature-link">Xem thống kê <ArrowRight size={17}/></a></>}
  </div>
  <div className="hero-feature-media">
   {article&&url&&url!==failed?<a className="hero-story-image" href={"#/news/"+encodeURIComponent(article.id)} aria-label={"Đọc "+article.title}><img src={url} alt="" loading="lazy" decoding="async" onError={()=>setFailed(url)}/><span><Newspaper size={16}/> Tin nổi bật <ArrowRight size={16}/></span></a>:<dl className="hero-story-stats">{stats.map(([value,label,Icon])=><div key={label}><Icon size={23} aria-hidden="true"/><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
  </div>
 </section>;
}
