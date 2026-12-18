import {useMemo,useState} from "react";
import {ArrowRight,Users,Trophy,Shield,SlidersHorizontal,RotateCcw} from "lucide-react";
import {TeamMark} from "../components/HomeMatch";
import {SearchField,PortalEmpty} from "../components/PortalSection";
import {useTournament} from "../context/TournamentContext";
import {filterTeams,teamProfile,teamAccent} from "../utils/team-profile";

function ClubCard({team,profile,champion}){
 const withdrawn=team.status==="withdrawn";
 return <a href={"#/teams/"+encodeURIComponent(team.id)} className="club-card" data-champion={champion?"true":undefined} style={{"--club-accent":teamAccent(team.color)}}>
   <div className="club-card-cover">
     <div className="club-card-field" aria-hidden="true"/>
     <div className="club-card-meta">
       <span className="club-group-label">{team.group?"Bảng "+team.group:"Không phân bảng"}</span>
       {champion?<span className="club-champion"><Trophy size={14} aria-hidden="true"/> Vô địch</span>:<Shield size={18} className="club-cover-shield" aria-hidden="true"/>}
     </div>
     <div className="club-card-logo"><TeamMark team={team} size="large"/></div>
   </div>
   <div className="club-card-body">
     <div className="club-card-identity">
       <h2 className="club-card-name">{team.name}</h2>
       <p className="club-card-subtitle">{team.shortName&&<><span>{team.shortName}</span><span aria-hidden="true"> · </span></>}<span className={withdrawn?"text-amber-800":"text-slate-600"}>{withdrawn?"Đã rút lui":"Đã duyệt"}</span></p>
     </div>
     <div className="club-card-stats" aria-label="Thành tích đội bóng">
       {[[profile.played,"Trận"],[profile.won,"Thắng"],[profile.players,"Cầu thủ"]].map(([n,label])=><div key={label}><strong>{n}</strong><span>{label}</span></div>)}
     </div>
     <span className="club-card-action">Xem hồ sơ đội bóng <span className="club-card-arrow"><ArrowRight size={17} aria-hidden="true"/></span></span>
   </div>
 </a>;
}

export default function Teams(){
 const {data}=useTournament();
 const [search,setSearch]=useState(""),[group,setGroup]=useState("all"),[status,setStatus]=useState("all");
 const teams=useMemo(()=>filterTeams(data.teams,{search,group,status}),[data.teams,search,group,status]);
 const profiles=useMemo(()=>new Map(data.teams.map(t=>[t.id,teamProfile(t,data.matches)])),[data.teams,data.matches]);
 const totalPlayers=data.teams.reduce((n,t)=>n+(t.players||[]).length,0);
 const filtered=!!search.trim()||group!=="all"||status!=="all";
 const reset=()=>{setSearch("");setGroup("all");setStatus("all");};
 const tournament=data.tournament;
 return <main className="club-directory site-container py-6 sm:py-9">
  <section className="club-directory-hero home-hero relative isolate overflow-hidden rounded-2xl p-5 text-white sm:p-7">
    <div className="home-field-lines" aria-hidden="true"/>
    <div className="relative flex flex-wrap items-center justify-between gap-5">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-limeflash"><Shield size={16} aria-hidden="true"/> Trung tâm đội bóng</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Đội bóng</h1>
        <p className="mt-2 break-words text-sm leading-6 text-slate-200">{tournament.name} · {tournament.season}</p>
        {tournament.status==="registration"&&tournament.maxTeams&&<p className="mt-3 font-bold">{tournament.registeredTeams}/{tournament.maxTeams} đội đăng ký · {tournament.registeredTeams>=tournament.maxTeams?"Đã đủ đội":"Còn "+(tournament.maxTeams-tournament.registeredTeams)+" suất"}</p>}
        {tournament.registrationOnline&&<a href="#/register-team" className="site-button mt-4 bg-limeflash text-navypro hover:bg-lime-300">Đăng ký đội <ArrowRight size={16} aria-hidden="true"/></a>}
      </div>
      <div className="club-directory-totals" aria-label="Tổng quan danh sách công khai">
        <div><Shield size={19} aria-hidden="true"/><strong>{data.teams.length}</strong><span>Đội công bố</span></div>
        <div><Users size={19} aria-hidden="true"/><strong>{totalPlayers}</strong><span>Cầu thủ</span></div>
      </div>
    </div>
  </section>
  <section className="club-filter-panel site-surface mt-5 p-4 sm:p-5" aria-label="Tìm kiếm và lọc đội bóng">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-sm font-extrabold text-navypro"><SlidersHorizontal size={17} className="text-pitch" aria-hidden="true"/> Tìm đội bóng</h2>
      {filtered&&<button type="button" onClick={reset} className="club-reset"><RotateCcw size={14} aria-hidden="true"/> Xóa bộ lọc</button>}
    </div>
    <div className="mt-3 grid gap-3 sm:grid-cols-3">
      <SearchField label="Tên đội bóng" value={search} onChange={setSearch} placeholder="Tên đội, tên viết tắt"/>
      <label className="text-xs font-bold text-slate-600">Bảng đấu<select className="site-select mt-1.5 w-full" value={group} onChange={e=>setGroup(e.target.value)}><option value="all">Tất cả bảng</option>{data.groups.map(g=><option key={g.code} value={g.code}>{g.name}</option>)}<option value="none">Không phân bảng</option></select></label>
      <label className="text-xs font-bold text-slate-600">Trạng thái<select className="site-select mt-1.5 w-full" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Tất cả</option><option value="approved">Đã duyệt</option><option value="withdrawn">Đã rút lui</option></select></label>
    </div>
    <p className="mt-3 text-xs text-slate-500" role="status">Hiển thị <strong className="text-pitch">{teams.length}</strong>/{data.teams.length} đội</p>
  </section>
  {teams.length>0?<div className="club-directory-grid mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{teams.map(t=><ClubCard key={t.id} team={t} profile={profiles.get(t.id)} champion={tournament.status==="completed"&&tournament.championTeamId===t.id}/>)}</div>:<div className="mt-5"><PortalEmpty Icon={Shield} title={filtered?"Không tìm thấy đội phù hợp":"Chưa có đội bóng được công bố"} action={filtered?<button type="button" onClick={reset} className="site-button site-button-secondary">Xóa bộ lọc</button>:null}>{filtered?"Hãy thử tên đội hoặc điều chỉnh bộ lọc.":"Danh sách sẽ xuất hiện khi ban tổ chức công bố đội."}</PortalEmpty></div>}
 </main>;
}
