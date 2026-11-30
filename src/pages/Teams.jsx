import { useMemo,useState } from "react";
import { ArrowRight, Users, Trophy, Shield } from "lucide-react";
import { TeamMark } from "../components/HomeMatch";
import { SearchField } from "../components/PortalSection";
import { useTournament } from "../context/TournamentContext";
import { filterTeams,teamProfile } from "../utils/team-profile";
export default function Teams(){
 const {data}=useTournament();
 const [search,setSearch]=useState(""),[group,setGroup]=useState("all"),[status,setStatus]=useState("all");
 const teams=useMemo(()=>filterTeams(data.teams,{search,group,status}),[data.teams,search,group,status]);
 const input="site-select w-full";
 return <main className="site-container py-6 sm:py-9">
 <section className="home-hero rounded-2xl p-6 text-white sm:p-8"><p className="text-xs font-bold uppercase tracking-widest text-limeflash">Danh sách tham dự</p><h1 className="mt-2 text-3xl font-extrabold">Đội bóng</h1><p className="mt-2 text-sm text-slate-200">{data.tournament.name} · {data.teams.length} đội được công bố</p>{data.tournament.registrationOnline&&<a href="#/register-team" className="site-button mt-4 bg-limeflash text-navypro">Đăng ký đội <ArrowRight size={16}/></a>}</section>
 <section className="site-surface mt-5 p-4 sm:p-5"><div className="grid gap-3 sm:grid-cols-3"><SearchField label="Tìm đội bóng" value={search} onChange={setSearch} placeholder="Tên đội, tên viết tắt"/><label className="text-xs font-bold text-slate-600">Bảng đấu<select className={input+" mt-1"} value={group} onChange={e=>setGroup(e.target.value)}><option value="all">Tất cả bảng</option>{data.groups.map(g=><option key={g.code} value={g.code}>{g.name}</option>)}<option value="none">Không phân bảng</option></select></label><label className="text-xs font-bold text-slate-600">Trạng thái<select className={input+" mt-1"} value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Tất cả</option><option value="approved">Đã duyệt</option><option value="withdrawn">Đã rút lui</option></select></label></div><p className="mt-3 text-xs text-slate-500">Hiển thị {teams.length}/{data.teams.length} đội</p></section>
 <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{teams.map(t=>{
 const p=teamProfile(t,data.matches),champion=data.tournament.status==="completed"&&data.tournament.championTeamId===t.id;
 return <a key={t.id} href={"#/teams/"+encodeURIComponent(t.id)} className="site-surface home-metric min-w-0 overflow-hidden"><div className="h-1.5" style={{backgroundColor:/^#[0-9a-f]{6}$/i.test(t.color||"")?t.color:"#0b5d3a"}}/><div className="p-4"><div className="flex items-start justify-between gap-2"><TeamMark team={t} size="large"/><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">{t.group?"Bảng "+t.group:"Không phân bảng"}</span></div><h2 className="mt-4 break-words text-lg font-extrabold text-navypro">{t.name}</h2><p className="mt-1 text-xs text-slate-500">{t.shortName} · {t.status==="withdrawn"?"Đã rút lui":"Đã duyệt"}</p>{champion&&<p className="mt-2 flex items-center gap-1 text-xs font-bold text-pitch"><Trophy size={15}/> Nhà vô địch</p>}<div className="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-slate-50 p-2 text-center">{[[p.played,"Trận"],[p.won,"Thắng"],[p.players,"Cầu thủ"]].map(([n,l])=><div key={l}><p className="font-extrabold text-navypro">{n}</p><p className="text-xs text-slate-500">{l}</p></div>)}</div><p className="mt-4 flex items-center justify-between text-sm font-bold text-pitch">Xem hồ sơ <ArrowRight size={16}/></p></div></a>;
 })}</div>{!teams.length&&<div className="site-surface mt-5 p-8 text-center text-sm text-slate-500"><Shield className="mx-auto mb-3"/>Không có đội phù hợp.</div>}
 </main>;
}
