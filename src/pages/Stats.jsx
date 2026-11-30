import { useMemo,useState } from "react";
import { Activity,CalendarDays,Target,Users,Trophy,Flag } from "lucide-react";
import { useTournament } from "../context/TournamentContext";
import { calculateScorers } from "../utils/standings";
import { homeSummary } from "../utils/home";
import { teamProfile } from "../utils/team-profile";
import { assistRows,rankMetric,teamDiscipline,matchesText } from "../utils/professional";
import { PortalHeader,PortalEmpty,SearchField } from "../components/PortalSection";
import ExportButton from "../components/ExportButton";
import { TeamMark } from "../components/HomeMatch";
function Metric({label,value,Icon,detail}){return <div className="site-surface min-w-0 p-4"><Icon className="text-pitch" size={21}/><p className="mt-2 text-2xl font-extrabold tabular-nums text-navypro">{value}</p><p className="mt-1 text-sm font-bold">{label}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div>;}
function Leaders({title,rows,field,suffix,query}){
 const visible=rows.filter(p=>matchesText(query,p.name,p.team,p.number)).slice(0,20);
 return <section className="site-surface min-w-0 p-4 sm:p-5">
 <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-extrabold text-navypro">{title}</h2><ExportButton name={"thong-ke-"+field} label="Xuất CSV" rows={[["Hạng","Cầu thủ","Đội","Số áo",title],...visible.map(p=>[p.rank,p.name,p.team,p.number,p[field]])]}/></div>
 <p className="mt-2 text-xs text-slate-500">Hiển thị tối đa 20 kết quả phù hợp; bằng chỉ số được xếp đồng hạng.</p>
 {visible.length?<div className="mt-3 divide-y divide-slate-100">{visible.map(p=><div key={p.id} className="flex min-w-0 items-center gap-3 py-3"><span className={"grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-extrabold "+(p.rank===1?"bg-emerald-50 text-pitch":"bg-slate-100 text-slate-600")}>{p.rank}</span><div className="min-w-0 flex-1"><p className="break-words text-sm font-bold text-navypro">{p.name}</p><p className="break-words text-xs text-slate-500">{p.team}{p.number!=null?" · #"+p.number:""}</p><div className="mt-2 h-1.5 max-w-[260px] overflow-hidden rounded-full bg-slate-100" aria-hidden="true"><div className="h-full rounded-full bg-turf" style={{width:100*p[field]/rows[0][field]+"%"}}/></div></div><b className="shrink-0 text-sm tabular-nums text-pitch">{p[field]} {suffix}</b></div>)}</div>:<div className="mt-3"><PortalEmpty Icon={Target} title="Chưa có kết quả phù hợp">Chỉ thống kê sự kiện hợp lệ trong các trận đã kết thúc.</PortalEmpty></div>}
 </section>;
}
export default function Stats(){
 const {data}=useTournament(),[tab,setTab]=useState("players"),[teamId,setTeamId]=useState(""),[query,setQuery]=useState("");
 const summary=useMemo(()=>homeSummary(data),[data]);
 const selected=useMemo(()=>teamId?data.teams.filter(t=>t.id===teamId):data.teams,[data.teams,teamId]);
 const scorers=useMemo(()=>rankMetric(calculateScorers(selected,data.matches),"goals"),[selected,data.matches]);
 const assists=useMemo(()=>rankMetric(assistRows(selected,data.matches),"assists"),[selected,data.matches]);
 const discipline=useMemo(()=>new Map(teamDiscipline(selected,data.matches).map(t=>[t.id,t])),[selected,data.matches]);
 const teamRows=useMemo(()=>selected.map(t=>({team:t,...teamProfile(t,data.matches),...discipline.get(t.id)})).filter(r=>matchesText(query,r.team.name,r.team.shortName)).sort((a,b)=>b.goalsFor-a.goalsFor||a.team.name.localeCompare(b.team.name,"vi")),[selected,data.matches,discipline,query]);
 const review=data.matches.filter(m=>m.status==="finished"&&m.needsReview).length;
 return <main className="site-container py-5 sm:py-8">
 <PortalHeader eyebrow="Trung tâm thống kê" title="Thống kê giải đấu" description={data.tournament.name+" · "+data.tournament.season}/>
 <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
 <Metric Icon={Users} label="Đội tham dự" value={summary.teams} detail="Đội đã duyệt"/>
 <Metric Icon={CalendarDays} label="Trận kết thúc" value={summary.finished} detail={summary.matches+" trận đã lập"}/>
 <Metric Icon={Target} label="Bàn thắng" value={summary.goals} detail="Không tính luân lưu"/>
 <Metric Icon={Activity} label="Bàn / trận" value={summary.validResults?(summary.goals/summary.validResults).toLocaleString("vi-VN",{maximumFractionDigits:2}):"—"} detail={summary.validResults+" trận có tỷ số hợp lệ"}/>
 </div>
 {review>0&&<p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900">{review} trận có biên bản cần đối chiếu. Thống kê sự kiện có thể chưa đầy đủ; không dùng để tự xác nhận giải thưởng cá nhân.</p>}
 <section className="site-surface mt-5 p-4 sm:p-5">
 <div className="flex flex-wrap gap-2" aria-label="Loại thống kê">{[["players","Cầu thủ",Trophy],["teams","Đội bóng",Flag]].map(([id,label,Icon])=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setQuery("");}} className={"home-filter inline-flex items-center gap-2 "+(tab===id?"home-filter-active":"")}><Icon size={16}/>{label}</button>)}</div>
 <div className="mt-4 grid gap-3 sm:grid-cols-2"><SearchField label={tab==="players"?"Tìm cầu thủ":"Tìm đội bóng"} value={query} onChange={setQuery} placeholder={tab==="players"?"Tên cầu thủ, đội, số áo":"Tên đội bóng"}/><label className="text-xs font-bold text-slate-600">Lọc đội<select className="site-select mt-1.5 w-full" value={teamId} onChange={e=>setTeamId(e.target.value)}><option value="">Tất cả đội</option>{data.teams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label></div>
 </section>
 {tab==="players"?<div className="mt-5 grid items-start gap-5 lg:grid-cols-2"><Leaders title="Ghi bàn nhiều nhất" rows={scorers} field="goals" suffix="bàn" query={query}/><Leaders title="Kiến tạo nhiều nhất" rows={assists} field="assists" suffix="KT" query={query}/></div>:<section className="site-surface mt-5 min-w-0 p-4 sm:p-5">
 <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-extrabold text-navypro">So sánh thành tích đội bóng</h2><ExportButton name="thong-ke-doi" rows={[["Đội","Trận","Thắng","Hòa","Thua","BT","BB","Thẻ vàng","Thẻ đỏ"],...teamRows.map(r=>[r.team.name,r.played,r.won,r.drawn,r.lost,r.goalsFor,r.goalsAgainst,r.yellow,r.red])]} /></div>
 <p className="mt-2 text-xs leading-5 text-slate-500">Sắp xếp theo số bàn thắng, không phải bảng xếp hạng. Tính tất cả trận đã kết thúc có tỷ số hợp lệ, thắng luân lưu theo đội thắng đã lưu. Thẻ phạt theo sự kiện ghi nhận.</p>
 <div role="region" aria-label="So sánh đội bóng, cuộn ngang" tabIndex={0} className="mt-4 overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[620px] text-sm"><thead className="bg-slate-50 text-xs text-slate-600"><tr><th scope="col" className="p-3 text-left">Đội bóng</th>{["ST","T","H","B","BT","BB","TV","TĐ"].map(h=><th scope="col" key={h} className="p-2 text-center">{h}</th>)}</tr></thead><tbody>{teamRows.map(r=><tr className="border-t border-slate-100" key={r.team.id}><td className="p-3"><a className="flex items-center gap-2 font-bold text-navypro hover:text-pitch" href={"#/teams/"+encodeURIComponent(r.team.id)}><TeamMark team={r.team} size="small"/>{r.team.name}</a></td>{[r.played,r.won,r.drawn,r.lost,r.goalsFor,r.goalsAgainst,r.yellow,r.red].map((n,i)=><td key={i} className="p-2 text-center tabular-nums">{n}</td>)}</tr>)}{!teamRows.length&&<tr><td colSpan={9} className="p-6 text-center text-slate-500">Không có đội phù hợp.</td></tr>}</tbody></table></div>
 <p className="mt-3 text-xs text-slate-500">ST: số trận · T/H/B: thắng/hòa/bại · BT/BB: bàn thắng/bàn bại · TV/TĐ: thẻ vàng/thẻ đỏ.</p></section>}
 <p className="mt-4 text-xs leading-5 text-slate-500">Chỉ số tổng quan áp dụng toàn giải. Bộ lọc áp dụng bảng chi tiết. Bàn phản lưới và luân lưu không tính vào thành tích ghi bàn cá nhân.</p>
 </main>;
}
