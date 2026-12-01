import { useEffect,useMemo,useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, GitBranch, ListFilter, Search, Target, Trophy, Users, X } from "lucide-react";
import MatchFixtureCard from "../components/MatchFixtureCard";
import StandingsGroups from "../components/StandingsGroups";
import KnockoutBracket from "../components/KnockoutBracket";
import ChampionHero from "../components/ChampionHero";
import { useTournament } from "../context/TournamentContext";
import { calculateScorers } from "../utils/standings";
import { homeDateLabel,homeFormatLabel,homeSummary } from "../utils/home";
import { statusText,matchCenterView } from "../utils/navigation";
import {competitionProfileText} from "../utils/competition-profile";
import { fixtureKind,fixtureOptions,filterFixtures,groupFixturesByDate } from "../utils/match-center";

const tabs=[
 {id:"matches",label:"Lịch & kết quả",path:"#/match-center",Icon:CalendarDays},
 {id:"standings",label:"Bảng xếp hạng",path:"#/match-center/standings",Icon:ListFilter},
 {id:"bracket",label:"Sơ đồ thi đấu",path:"#/match-center/bracket",Icon:GitBranch},
 {id:"scorers",label:"Ghi bàn",path:"#/match-center/scorers",Icon:Target}
];
const statuses=[["all","Tất cả"],["upcoming","Sắp tới"],["live","Đang đá"],["recent","Kết quả"],["pending","Chờ cập nhật"]];
const inputClass="block min-h-[42px] w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navypro";
const initialFilters=(kind,order)=>({kind,search:"",date:"all",round:"all",team:"all",order});
function Empty({title,detail,onReset}){
 return <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center"><CalendarDays size={31} className="mx-auto text-slate-400" aria-hidden="true"/><h3 className="mt-3 font-bold text-navypro">{title}</h3><p className="mt-2 text-sm text-slate-500">{detail}</p>{onReset&&<button type="button" onClick={onReset} className="site-button site-button-secondary mt-4">Xóa bộ lọc</button>}</div>;
}
function Fixtures({data,teams,now,initialKind}){
 const defaultOrder=initialKind==="recent"||data.tournament.status==="completed"||!data.matches.some(m=>fixtureKind(m,now)==="upcoming")?"desc":"asc";
 const [filters,setFilters]=useState(()=>initialFilters(initialKind,defaultOrder));
 const [limit,setLimit]=useState(12);
 const options=useMemo(()=>fixtureOptions(data.matches),[data.matches]);
 const counts=useMemo(()=>{const c={all:data.matches.length,upcoming:0,live:0,recent:0,pending:0};for(const m of data.matches)c[fixtureKind(m,now)]++;return c;},[data.matches,now]);
 const visible=useMemo(()=>filterFixtures(data.matches,data.teams,filters,now),[data.matches,data.teams,filters,now]);
 const groups=groupFixturesByDate(visible.slice(0,limit));
 const active=filters.kind!=="all"||filters.search||filters.date!=="all"||filters.round!=="all"||filters.team!=="all";
 function set(key,value){setFilters(f=>({...f,[key]:value}));setLimit(12);}
 function reset(){setFilters(initialFilters("all",defaultOrder));setLimit(12);}
 return <section className="fixture-panel site-surface min-w-0 p-4 sm:p-6">
   <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold text-navypro">Lịch thi đấu & kết quả</h2><p className="mt-1 text-sm text-slate-500">Tất cả thời gian theo giờ Việt Nam (GMT+7).</p></div>{active&&<button className="site-button site-button-secondary" type="button" onClick={reset}><X size={15}/> Xóa bộ lọc</button>}</div>
   <div className="fixture-filters mt-4 flex flex-wrap gap-2" aria-label="Lọc trạng thái">{statuses.map(([id,label])=><button key={id} type="button" aria-pressed={filters.kind===id} onClick={()=>set("kind",id)} className={"home-filter "+(filters.kind===id?"home-filter-active":"")}>{label}<span className="ml-1 tabular-nums opacity-75">{counts[id]}</span></button>)}</div>
   <div className="fixture-search-panel mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-4">
     <label className="min-w-0 text-xs font-bold text-slate-600 sm:col-span-2 lg:col-span-2">Tìm đội, sân hoặc vòng đấu<span className="relative mt-1.5 block"><Search size={16} className="pointer-events-none absolute left-3 top-3.5 text-slate-400" aria-hidden="true"/><input value={filters.search} onChange={e=>set("search",e.target.value)} className={inputClass+" pl-9"} placeholder="Ví dụ: 24CNTT1, bán kết..."/></span></label>
     <label className="min-w-0 text-xs font-bold text-slate-600">Ngày thi đấu<select value={filters.date} onChange={e=>set("date",e.target.value)} className={inputClass+" mt-1.5"}><option value="all">Tất cả ngày</option>{options.dates.map(d=><option key={d} value={d}>{d==="unknown"?"Chưa xác định":homeDateLabel(d)}</option>)}</select></label>
     <label className="min-w-0 text-xs font-bold text-slate-600">Vòng đấu<select value={filters.round} onChange={e=>set("round",e.target.value)} className={inputClass+" mt-1.5"}><option value="all">Tất cả vòng</option>{options.rounds.map(r=><option value={r} key={r}>{r}</option>)}</select></label>
     <label className="min-w-0 text-xs font-bold text-slate-600 sm:col-span-1 lg:col-span-2">Đội bóng<select value={filters.team} onChange={e=>set("team",e.target.value)} className={inputClass+" mt-1.5"}><option value="all">Tất cả đội</option>{[...data.teams].sort((a,b)=>a.name.localeCompare(b.name,"vi",{numeric:true})).map(t=><option value={t.id} key={t.id}>{t.name}</option>)}</select></label>
     <label className="min-w-0 text-xs font-bold text-slate-600 lg:col-span-2">Sắp xếp ngày<select value={filters.order} onChange={e=>set("order",e.target.value)} className={inputClass+" mt-1.5"}><option value="asc">Ngày sớm đến muộn</option><option value="desc">Ngày muộn đến sớm</option></select></label>
   </div>
   <p role="status" className="my-4 text-xs font-semibold text-slate-500">Hiển thị {Math.min(limit,visible.length)}/{visible.length} trận phù hợp</p>
   {!visible.length?<Empty title={data.matches.length?"Không tìm thấy trận phù hợp":"Chưa có lịch thi đấu"} detail={data.matches.length?"Thử đổi ngày, tên đội hoặc trạng thái.":"Ban tổ chức chưa công bố lịch cho giải này."} onReset={active?reset:undefined}/>:<div className="space-y-6">
     {groups.map(g=><section key={g.date} className="fixture-date-group"><div className="fixture-date-heading"><h3><CalendarDays size={17} aria-hidden="true"/>{g.date==="unknown"?"Chưa xác định ngày":homeDateLabel(g.date)}</h3><span>{g.matches.length} trận đang hiển thị</span></div><div className="fixture-date-grid" data-single={g.matches.length===1?"true":undefined}>{g.matches.map(m=><MatchFixtureCard key={m.id} match={m} teams={teams} kind={fixtureKind(m,now)}/>)}</div></section>)}
   </div>}
   {visible.length>limit&&<div className="mt-6 text-center"><button type="button" className="site-button site-button-secondary" onClick={()=>setLimit(n=>n+12)}>Xem thêm {Math.min(12,visible.length-limit)} trận <ArrowRight size={16}/></button></div>}
   {filters.kind==="pending"&&counts.pending>0&&<p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">Các trận quá giờ dự kiến hoặc chưa rõ giờ, nhưng chưa có kết quả được công bố. Đây không phải xác nhận rằng trận đã bị hủy.</p>}
 </section>;
}
function Scorers({data}){
 const rows=calculateScorers(data.teams,data.matches).slice(0,10);
 const [search,setSearch]=useState("");
 let rank=0;
 const ranked=rows.map((p,i)=>{if(i===0||p.goals!==rows[i-1].goals)rank=i+1;return {...p,rank};});
 const q=search.trim().toLocaleLowerCase("vi");
 const visible=ranked.filter(p=>(p.name+" "+p.team).toLocaleLowerCase("vi").includes(q));
 const incomplete=data.matches.some(m=>m.status==="finished"&&m.needsReview);
 return <section className="site-surface p-4 sm:p-6">
   <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-extrabold text-navypro">Cầu thủ ghi bàn nổi bật</h2><p className="mt-1 text-sm text-slate-500">Top 10 theo dữ liệu sự kiện đã ghi nhận.</p></div><label className="w-full max-w-xs text-xs font-bold text-slate-600">Tìm trong top 10<input value={search} onChange={e=>setSearch(e.target.value)} className={inputClass+" mt-1.5"} placeholder="Tên cầu thủ hoặc đội"/></label></div>
   {visible.length?<div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200">{visible.map(p=><div key={p.id} className="flex min-w-0 items-center gap-3 p-3 sm:p-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-sm font-extrabold text-navypro">{p.rank}</span><div className="min-w-0 flex-1"><p className="break-words font-bold text-navypro">{p.name}{p.number!=null?" · #"+p.number:""}</p><p className="break-words text-xs text-slate-500">{p.team}</p><div className="mt-2 max-w-[360px] overflow-hidden rounded-full bg-slate-100" aria-hidden="true"><div className="h-1.5 rounded-full bg-turf" style={{width:100*p.goals/Math.max(1,rows[0].goals)+"%"}}/></div></div><span className="shrink-0 font-extrabold tabular-nums text-pitch">{p.goals} bàn</span></div>)}</div>:<div className="mt-5 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">{rows.length?"Không tìm thấy cầu thủ phù hợp.":"Chưa có sự kiện ghi bàn được ghi nhận."}</div>}
   <p className="mt-4 text-xs leading-5 text-slate-500">Chỉ tính bàn thắng của trận đã kết thúc, không tính phản lưới nhà hoặc luân lưu. Đồng hạng nếu bằng số bàn; đây chưa phải quyết định trao giải cá nhân.{incomplete?" Một số trận còn thiếu chi tiết biên bản.":""}</p>
   <a href="#/stats" className="site-button site-button-secondary mt-4">Thống kê cá nhân <ArrowRight size={16}/></a>
 </section>;
}
export default function MatchCenter({route="/match-center"}){
 const {data}=useTournament();
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),15000);return()=>window.clearInterval(timer);},[]);
 const {tab,kind}=matchCenterView(route);
 const teams=useMemo(()=>new Map(data.teams.map(t=>[t.id,t])),[data.teams]);
 const summary=useMemo(()=>homeSummary(data),[data]);
 const t=data.tournament;
 const stats=[{Icon:Users,n:summary.teams,label:"Đội tham dự"},{Icon:CalendarDays,n:summary.matches,label:"Trận đã lập"},{Icon:CheckCircle2,n:summary.finished,label:"Đã kết thúc"},{Icon:Clock3,n:summary.matches-summary.finished,label:"Chưa kết thúc"}];
 return <main className="site-container min-w-0 py-5 sm:py-8">
   {t.status==="completed"&&teams.has(t.championTeamId)?<ChampionHero tournament={t} teams={data.teams} matches={data.matches} primary/>:<section className="home-hero relative isolate overflow-hidden rounded-2xl p-5 text-white sm:p-7">
     <div className="home-field-lines" aria-hidden="true"/>
     <div className="relative flex flex-wrap items-end justify-between gap-4"><div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-widest text-limeflash">Trung tâm giải đấu</p><h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight sm:text-3xl">{t.name}</h1><p className="mt-2 text-sm text-slate-200">{[t.season,competitionProfileText(t.competitionProfile),homeFormatLabel(t.format)].filter(Boolean).join(" · ")}</p></div><span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white">{statusText(t.status)}</span></div>
     <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">{stats.map(({Icon,n,label})=><div key={label} className="min-w-0 rounded-xl border border-white/15 bg-navypro/35 p-3"><Icon size={18} className="text-limeflash" aria-hidden="true"/><p className="mt-2 text-2xl font-extrabold tabular-nums">{n}</p><p className="text-xs text-slate-200">{label}</p></div>)}</div>
   </section>}
   <nav aria-label="Chuyên mục giải đấu" className="center-tabs mt-5 flex min-w-0 flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1.5 sm:gap-2">{tabs.filter(item=>item.id!=="bracket"||["group_knockout","knockout"].includes(t.format)).map(({id,label,path,Icon})=><a key={id} href={path} aria-current={tab===id?"page":undefined} className={"center-tab flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-bold "+(tab===id?"center-tab-active":"")}><Icon size={17} aria-hidden="true"/>{label}</a>)}</nav>
   <div className="mt-5 min-w-0">
     {tab==="matches"&&<Fixtures key={route} data={data} teams={teams} now={now} initialKind={kind}/>}
     {tab==="standings"&&<StandingsGroups/>}
     {tab==="bracket"&&<KnockoutBracket data={data} teams={teams} now={now}/>}
     {tab==="scorers"&&<Scorers data={data}/>}
   </div>
 </main>;
}
