import { useEffect,useMemo,useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, Flag, MapPin, Newspaper, Shield, Target, Trophy, Users } from "lucide-react";
import Countdown from "../components/Countdown";
import HomeMatch,{TeamMark} from "../components/HomeMatch";
import { useTournament } from "../context/TournamentContext";
import { calculateScorers } from "../utils/standings";
import { statusText } from "../utils/navigation";
import { homeMatchBuckets,homeHighlight,homeSummary,homeStandingsGroups,homeDateLabel,homeFormatLabel } from "../utils/home";

const tabs=[
  {id:"upcoming",label:"Sắp tới",empty:"Chưa có trận sắp diễn ra."},
  {id:"live",label:"Đang đá",empty:"Không có trận đang diễn ra."},
  {id:"recent",label:"Kết quả",empty:"Chưa có kết quả thi đấu."},
  {id:"pending",label:"Chờ cập nhật",empty:"Không có trận nào cần cập nhật lịch hoặc kết quả."}
];
const featuredTitles={live:"Trận đang diễn ra",upcoming:"Trận sắp diễn ra",recent:"Kết quả nổi bật",pending:"Trận chờ cập nhật"};
function SectionTitle({eyebrow,title,href,link}){
  return <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
    <div className="min-w-0"><p className="site-eyebrow text-pitch">{eyebrow}</p><h2 className="mt-1 text-xl font-extrabold tracking-tight text-navypro sm:text-2xl">{title}</h2></div>
    {href&&<a href={href} className="inline-flex items-center gap-1 text-sm font-bold text-pitch hover:underline">{link||"Xem tất cả"} <ArrowRight size={16} aria-hidden="true"/></a>}
  </div>;
}
function Empty({Icon=CalendarDays,children,href,label}){
  return <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
    <Icon size={26} strokeWidth={1.6} className="mb-2 text-slate-400" aria-hidden="true"/>
    <p className="text-sm leading-6 text-slate-600">{children}</p>
    {href&&<a href={href} className="mt-3 text-sm font-bold text-pitch hover:underline">{label}</a>}
  </div>;
}
function Metric({Icon,value,label,detail,href}){
  return <a href={href} className="site-surface home-metric flex min-w-0 flex-col gap-2 p-3 sm:p-4">
    <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-pitch" aria-hidden="true"><Icon size={19}/></span>
    <span className="text-2xl font-extrabold leading-none tracking-tight tabular-nums text-navypro sm:text-3xl">{value}</span>
    <div><p className="text-sm font-bold text-navypro">{label}</p><p className="mt-1 break-words text-[11px] leading-4 text-slate-500 sm:text-xs">{detail}</p></div>
  </a>;
}
function StandingsPreview({data,standings,teams}){
  const groups=homeStandingsGroups(data,standings);
  const [chosen,setChosen]=useState(null);
  const selected=groups.find(g=>g.code===chosen)||groups[0];
  return <section className="site-surface min-w-0 p-4 sm:p-5">
    <SectionTitle eyebrow="Thành tích" title="Bảng xếp hạng" href="#/match-center/standings" link="Xem đầy đủ"/>
    {data.tournament.format==="knockout"?<Empty Icon={Trophy} href="#/match-center/bracket" label="Theo dõi các vòng đấu">Giải loại trực tiếp không sử dụng bảng điểm.</Empty>:!selected?<Empty Icon={Flag}>Chưa có bảng đấu.</Empty>:<>
      {groups.length>1&&<div className="mb-3 flex flex-wrap gap-1.5" aria-label="Chọn bảng xếp hạng">{groups.map(g=><button key={g.code} type="button" aria-pressed={selected.code===g.code} onClick={()=>setChosen(g.code)} className={"home-filter "+(selected.code===g.code?"home-filter-active":"")}>{g.name}</button>)}</div>}
      {groups.length===1&&<p className="mb-3 text-xs font-bold text-slate-500">{selected.name}</p>}
      {!selected.rows.length?<Empty Icon={Users}>Chưa có đội bóng trong bảng.</Empty>:<div className="overflow-x-auto">
        <table className="w-full min-w-[260px] text-sm" aria-label={selected.name}>
          <thead className="border-b border-slate-200 text-xs font-semibold text-slate-500"><tr><th scope="col" className="w-7 py-2 text-left">#</th><th scope="col" className="py-2 text-left">Đội</th><th scope="col" className="px-1 py-2 text-center">ST</th><th scope="col" className="px-1 py-2 text-center">HS</th><th scope="col" className="pl-2 py-2 text-right">Điểm</th></tr></thead>
          <tbody>{selected.rows.slice(0,6).map((r,i)=><tr key={r.id} className="border-b border-slate-100 last:border-0">
            <td className="py-2.5 font-bold tabular-nums text-slate-500">{i+1}</td>
            <td className="py-2.5 pr-1"><a href={"#/teams/"+encodeURIComponent(r.id)} className="flex min-w-0 items-center gap-2 font-bold leading-tight text-navypro hover:text-pitch"><TeamMark team={teams.get(r.id)} size="small"/><span className="break-words">{r.shortName||r.name}</span></a></td>
            <td className="px-1 text-center tabular-nums text-slate-600">{r.played}</td>
            <td className="px-1 text-center tabular-nums text-slate-600">{r.goalDifference>0?"+":""}{r.goalDifference}</td>
            <td className="pl-2 text-right font-extrabold tabular-nums text-navypro">{r.points}</td>
          </tr>)}</tbody>
        </table>
      </div>}
      <p className="mt-3 text-xs leading-5 text-slate-500">Thứ hạng theo điểm, hiệu số, bàn thắng và đối đầu. Các trường hợp đồng hạng cuối cùng cần BTC xác nhận.</p>
    </>}
  </section>;
}
function NewsPreview({article}){
  const [failed,setFailed]=useState("");
  const src=article.imageUrl||"";
  return <article className="site-surface home-news overflow-hidden">
    <a href={"#/news/"+encodeURIComponent(article.id)} className="flex h-full flex-col">
      <div className="home-news-image relative flex aspect-[16/9] items-center justify-center overflow-hidden">
        {src&&failed!==src?<img src={src} alt="" loading="lazy" decoding="async" onError={()=>setFailed(src)} className="absolute inset-0 h-full w-full object-cover"/>:<Newspaper size={44} strokeWidth={1.3} className="text-white/60" aria-hidden="true"/>}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><span className="font-bold text-pitch">{article.category||"Tin tức"}</span><span className="text-slate-500">{homeDateLabel(article.createdAt)}</span></div>
        <h3 className="mt-2 break-words text-base font-extrabold leading-snug text-navypro line-clamp-2">{article.title}</h3>
        <p className="mt-2 break-words text-sm leading-6 text-slate-600 line-clamp-3">{article.content}</p>
        <span className="mt-auto pt-4 inline-flex items-center gap-1 text-xs font-bold text-pitch">Đọc bài viết <ArrowRight size={14} aria-hidden="true"/></span>
      </div>
    </a>
  </article>;
}
export default function Home(){
  const {data,standings}=useTournament();
  const [now,setNow]=useState(()=>Date.now());
  const [filter,setFilter]=useState(null);
  useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),15000);return()=>window.clearInterval(timer);},[]);
  const teams=useMemo(()=>new Map(data.teams.map(t=>[t.id,t])),[data.teams]);
  const buckets=useMemo(()=>homeMatchBuckets(data.matches,now),[data.matches,now]);
  const summary=useMemo(()=>homeSummary(data),[data]);
  const scorers=useMemo(()=>calculateScorers(data.teams,data.matches).slice(0,3),[data.teams,data.matches]);
  const t=data.tournament;
  const highlight=homeHighlight(buckets,t);
  const active=filter||highlight?.kind||"upcoming";
  const selectedTab=tabs.find(x=>x.id===active)||tabs[0];
  const champion=t.status==="completed"&&t.championTeamId?teams.get(t.championTeamId):null;
  const dateRange=[homeDateLabel(t.startsOn),homeDateLabel(t.endsOn)].filter(Boolean).join(" – ");
  const incomplete=data.matches.some(m=>m.status==="finished"&&m.needsReview);
  return <main className="min-w-0 pb-10 sm:pb-14">
    <div className="site-container pt-5 sm:pt-7">
      <section className="home-hero relative isolate overflow-hidden rounded-2xl text-white">
        <div aria-hidden="true" className="home-field-lines"/>
        <div className="relative grid items-center gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:gap-10 lg:p-10">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold"><span className="inline-flex items-center gap-1.5 rounded-full bg-limeflash px-3 py-1.5 text-navypro"><Trophy size={15} aria-hidden="true"/>{t.season}</span><span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-white">{statusText(t.status)}</span></div>
            <p className="mt-5 text-xs font-bold uppercase tracking-[.16em] text-limeflash">Trung tâm giải đấu</p>
            <h1 className="mt-2 break-words text-[clamp(1.65rem,4vw,2.85rem)] font-extrabold leading-[1.13] tracking-tight">{t.name}</h1>
            <p className="mt-3 text-sm leading-6 text-slate-200 sm:text-base">{homeFormatLabel(t.format)}{t.organizer?" · "+t.organizer:""}</p>
            <div className="mt-4 space-y-2 text-sm leading-5 text-slate-200">
              {dateRange&&<p className="flex items-start gap-2"><CalendarDays size={17} className="mt-0.5 shrink-0 text-limeflash" aria-hidden="true"/>{dateRange}</p>}
              {t.venue&&<p className="flex items-start gap-2 break-words"><MapPin size={17} className="mt-0.5 shrink-0 text-limeflash" aria-hidden="true"/>{t.venue}</p>}
            </div>
            {champion&&<a href={"#/teams/"+encodeURIComponent(champion.id)} className="mt-5 flex max-w-md items-center gap-3 rounded-xl border border-limeflash/40 bg-navypro/60 p-3"><Trophy size={25} className="shrink-0 text-limeflash" aria-hidden="true"/><div className="min-w-0 flex-1"><p className="text-xs font-bold text-limeflash">NHÀ VÔ ĐỊCH</p><p className="mt-0.5 break-words text-lg font-extrabold">{champion.name}</p></div><TeamMark team={champion}/></a>}
            <div className="mt-6 flex flex-wrap gap-2"><a href="#/match-center" className="site-button bg-limeflash text-navypro hover:bg-lime-300"><CalendarDays size={17} aria-hidden="true"/> Lịch &amp; kết quả <ArrowRight size={16} aria-hidden="true"/></a><a href="#/teams" className="site-button border-white/30 bg-white/10 text-white hover:bg-white/20"><Users size={17} aria-hidden="true"/> Đội bóng</a></div>
          </div>
          <div className="min-w-0 rounded-2xl border border-white/15 bg-navypro/45 p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-sm font-bold text-white">{highlight?featuredTitles[highlight.kind]:"Thông tin thi đấu"}</h2><span className="text-xs font-medium text-limeflash">{highlight?.match.stage==="knockout"?"Loại trực tiếp":t.season}</span></div>
            {highlight?<HomeMatch match={highlight.match} teams={teams} kind={highlight.kind} featured/>:<div className="rounded-xl bg-white p-5 text-center"><CalendarDays size={28} className="mx-auto text-pitch" aria-hidden="true"/><p className="mt-2 text-sm font-semibold text-slate-600">Chưa có lịch được công bố.</p></div>}
            {highlight?.kind==="upcoming"&&<div className="mt-3"><p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-200"><Clock3 size={15} aria-hidden="true"/> Đếm ngược đến giờ thi đấu</p><div className="home-countdown"><Countdown key={highlight.match.id} target={highlight.match.kickoff}/></div></div>}
            {highlight?.kind==="pending"&&<p className="mt-3 text-xs leading-5 text-slate-200">Giờ thi đấu chưa xác định hoặc đã qua nhưng chưa có kết quả từ BTC.</p>}
          </div>
        </div>
      </section>
      <section aria-label="Tổng quan giải đấu" className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric Icon={Users} value={summary.teams} label="Đội tham dự" detail={summary.withdrawn?summary.withdrawn+" đội đã rút lui":"Đội được duyệt"} href="#/teams"/>
        <Metric Icon={CalendarDays} value={summary.matches} label="Trận đã lập" detail={buckets.upcoming.length+" trận sắp tới"} href="#/match-center"/>
        <Metric Icon={CheckCircle2} value={summary.finished} label="Đã kết thúc" detail={summary.matches?"Hoàn thành "+summary.progress+"% lịch đã lập":"Chưa có lịch"} href="#/match-center/recent"/>
        <Metric Icon={Target} value={summary.goals} label="Bàn thắng" detail={summary.validResults+" trận có tỷ số hợp lệ"} href="#/stats"/>
      </section>
      <div className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-6">
        <section className="site-surface min-w-0 p-4 sm:p-5">
          <SectionTitle eyebrow="Trung tâm trận đấu" title="Lịch thi đấu & kết quả" href="#/match-center" link="Toàn bộ lịch"/>
          <div className="mb-4 flex flex-wrap gap-1.5" aria-label="Lọc trận đấu">{tabs.map(tab=><button key={tab.id} type="button" aria-pressed={selectedTab.id===tab.id} onClick={()=>setFilter(tab.id)} className={"home-filter "+(selectedTab.id===tab.id?"home-filter-active":"")}>{tab.label}<span className="ml-1 tabular-nums opacity-75">{buckets[tab.id].length}</span></button>)}</div>
          <p className="mb-3 text-xs leading-5 text-slate-500">Giờ Việt Nam (GMT+7) · Trạng thái theo dữ liệu BTC cập nhật.</p>
          <div className="grid gap-3">{buckets[selectedTab.id].slice(0,4).map(m=><HomeMatch key={m.id} match={m} kind={selectedTab.id} teams={teams}/>)}</div>
          {!buckets[selectedTab.id].length&&<Empty>{selectedTab.empty}</Empty>}
          {buckets[selectedTab.id].length>4&&<a href={"#/match-center/"+selectedTab.id} className="mt-4 block text-center text-sm font-bold text-pitch hover:underline">Xem toàn bộ {buckets[selectedTab.id].length} trận</a>}
          {selectedTab.id==="pending"&&buckets.pending.length>0&&<p className="mt-3 text-xs text-amber-800">Các trận chưa rõ giờ hoặc đã qua giờ dự kiến nhưng chưa có kết quả được công bố.</p>}
        </section>
        <div className="min-w-0 space-y-5 lg:space-y-6">
          <StandingsPreview data={data} standings={standings} teams={teams}/>
          <section className="site-surface min-w-0 p-4 sm:p-5">
            <SectionTitle eyebrow="Thống kê cá nhân" title="Ghi bàn nổi bật" href="#/stats" link="Thống kê"/>
            {scorers.length?<div className="divide-y divide-slate-100">{scorers.map((p,i)=><div key={p.id} className="flex min-w-0 items-center gap-3 py-3"><span className="w-5 shrink-0 text-sm font-bold text-slate-500">{i+1}</span><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-pitch"><Target size={18} aria-hidden="true"/></span><div className="min-w-0 flex-1"><p className="break-words text-sm font-bold text-navypro">{p.name}</p><p className="break-words text-xs text-slate-500">{p.team}</p></div><span className="shrink-0 text-sm font-extrabold tabular-nums text-navypro">{p.goals} bàn</span></div>)}</div>:<Empty Icon={Target}>Chưa có sự kiện ghi bàn được xác nhận để thống kê cầu thủ.</Empty>}
            <p className="mt-3 text-xs leading-5 text-slate-500">Theo sự kiện các trận đã kết thúc, không tính bàn phản lưới.{incomplete?" Một số trận còn thiếu chi tiết biên bản.":""}</p>
          </section>
        </div>
      </div>
      <section className="mt-8 sm:mt-10">
        <SectionTitle eyebrow="Thông tin từ ban tổ chức" title="Tin tức mới nhất" href="#/news" link="Tất cả tin tức"/>
        {data.news.length?<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.news.slice(0,3).map(article=><NewsPreview key={article.id} article={article}/>)}</div>:<Empty Icon={Newspaper}>Chưa có bài viết được công bố cho giải này.</Empty>}
      </section>
      <section className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-pitch"><Shield size={22} aria-hidden="true"/></span><div className="min-w-0"><h2 className="font-bold text-navypro">Điều lệ giải đấu</h2><p className="mt-1 text-sm text-slate-500">Thể thức, quy định và thông tin chính thức từ ban tổ chức.</p></div></div><a href="#/regulations" className="site-button site-button-secondary">Xem điều lệ <ArrowRight size={16} aria-hidden="true"/></a></section>
    </div>
  </main>;
}
