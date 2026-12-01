import ScorerTable from "../components/ScorerTable";
import {cardRows,eventOverview} from "../utils/player-profile";
import "../player-profile.css";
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
 const matching=rows.filter(p=>matchesText(query,p.name,p.team,p.number));
 const [limit,setLimit]=useState(20);
 const cutoff=matching[Math.min(limit,matching.length)-1]?.rank;
 const visible=matching.filter(p=>p.rank<=cutoff);
 return <section className="site-surface min-w-0 p-4 sm:p-5">
 <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-extrabold text-navypro">{title}</h2><ExportButton name={"thong-ke-"+field} label="Xuất CSV" rows={[["Hạng","Cầu thủ","Đội","Số áo",title],...visible.map(p=>[p.rank,p.name,p.team,p.number,p[field]])]}/></div>
 <p className="mt-2 text-xs text-slate-500">Hiển thị {visible.length}/{matching.length} kết quả phù hợp; giữ đầy đủ cầu thủ đồng hạng.</p>
 {visible.length?<ScorerTable rows={visible} field={field} maximum={rows[0]?.[field]}/>:<div className="mt-3"><PortalEmpty Icon={Target} title="Chưa có kết quả phù hợp">Chỉ thống kê sự kiện hợp lệ trong các trận đã kết thúc.</PortalEmpty></div>}
 {visible.length<matching.length&&<button type="button" className="site-button site-button-secondary mt-4" onClick={()=>setLimit(n=>n+20)}>Xem thêm cầu thủ</button>}
 </section>;
}
export default function Stats(){
 const {data}=useTournament(),[tab,setTab]=useState("players"),[teamId,setTeamId]=useState(""),[query,setQuery]=useState("");
 const summary=useMemo(()=>homeSummary(data),[data]);
 const selected=useMemo(()=>teamId?data.teams.filter(t=>t.id===teamId):data.teams,[data.teams,teamId]);
 const scorers=useMemo(()=>rankMetric(calculateScorers(data.teams,data.matches),"goals").filter(p=>!teamId||p.teamId===teamId),[data.teams,data.matches,teamId]);
 const assists=useMemo(()=>rankMetric(assistRows(data.teams,data.matches),"assists").filter(p=>!teamId||p.teamId===teamId),[data.teams,data.matches,teamId]);
 const cards=useMemo(()=>cardRows(data.teams,data.matches),[data.teams,data.matches]);
 const [metric,setMetric]=useState("goals");
 const overview=useMemo(()=>eventOverview(data.matches),[data.matches]);
 const cardLeaders=useMemo(()=>rankMetric(cards,metric==="red"?"red":"yellow").filter(p=>!teamId||p.teamId===teamId),[cards,metric,teamId]);
 const discipline=useMemo(()=>new Map(teamDiscipline(selected,data.matches).map(t=>[t.id,t])),[selected,data.matches]);
 const teamRows=useMemo(()=>selected.map(t=>({team:t,...teamProfile(t,data.matches),...discipline.get(t.id)})).filter(r=>matchesText(query,r.team.name,r.team.shortName)).sort((a,b)=>b.goalsFor-a.goalsFor||a.team.name.localeCompare(b.team.name,"vi")),[selected,data.matches,discipline,query]);
 const review=overview.review;
 return <main className="pp-stats site-container py-5 sm:py-8">
 <PortalHeader eyebrow="Trung tâm thống kê" title="Thống kê giải đấu" description={data.tournament.name+" · "+data.tournament.season}/>
 <div className="pp-metric-grid mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
 <Metric Icon={Users} label="Đội tham dự" value={summary.teams} detail="Đội đã duyệt"/>
 <Metric Icon={CalendarDays} label="Trận kết thúc" value={summary.finished} detail={summary.matches+" trận đã lập"}/>
 <Metric Icon={Target} label="Bàn thắng" value={summary.goals} detail="Không tính luân lưu"/>
 <Metric Icon={Activity} label="Bàn / trận" value={summary.validResults?(summary.goals/summary.validResults).toLocaleString("vi-VN",{maximumFractionDigits:2}):"—"} detail={summary.validResults+" trận có tỷ số hợp lệ"}/>
 </div>
 <section className="site-surface pp-overview mt-4 p-4 sm:p-5"><h2 className="text-lg font-extrabold text-navypro">Tổng hợp sự kiện</h2><div className="pp-event-grid mt-3">{[["Bàn cá nhân",overview.goals],["Phản lưới",overview.ownGoals],["Kiến tạo",overview.assists],["Thẻ vàng",overview.yellow],["Thẻ đỏ",overview.red]].map(([label,n])=><div key={label}><strong>{n}</strong><span>{label}</span></div>)}</div><p className="mt-3 text-xs text-slate-500">Tổng tỷ số và tổng sự kiện được đối chiếu riêng. {overview.unlinked>0?overview.unlinked+" sự kiện chưa gắn mã cầu thủ.":""}</p></section>
 {review>0&&<p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900">{review} trận có biên bản cần đối chiếu. Thống kê sự kiện có thể chưa đầy đủ; không dùng để tự xác nhận giải thưởng cá nhân.</p>}
 <section className="site-surface mt-5 p-4 sm:p-5">
 <div className="flex flex-wrap gap-2" aria-label="Loại thống kê">{[["players","Cầu thủ",Trophy],["teams","Đội bóng",Flag]].map(([id,label,Icon])=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setQuery("");}} className={"home-filter inline-flex items-center gap-2 "+(tab===id?"home-filter-active":"")}><Icon size={16}/>{label}</button>)}</div>
 <div className="mt-4 grid gap-3 sm:grid-cols-2"><SearchField label={tab==="players"?"Tìm cầu thủ":"Tìm đội bóng"} value={query} onChange={setQuery} placeholder={tab==="players"?"Tên cầu thủ, đội, số áo":"Tên đội bóng"}/><label className="text-xs font-bold text-slate-600">Lọc đội<select className="site-select mt-1.5 w-full" value={teamId} onChange={e=>setTeamId(e.target.value)}><option value="">Tất cả đội</option>{data.teams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label></div>
 </section>
 {tab==="players"?<div className="mt-5 space-y-4"><div className="pp-metric-tabs" aria-label="Chỉ số cầu thủ">{[["goals","Ghi bàn"],["assists","Kiến tạo"],["yellow","Thẻ vàng"],["red","Thẻ đỏ"]].map(([id,label])=><button key={id} type="button" aria-pressed={metric===id} onClick={()=>setMetric(id)}>{label}</button>)}</div><Leaders key={metric+":"+teamId+":"+query} title={{goals:"Ghi bàn nhiều nhất",assists:"Kiến tạo nhiều nhất",yellow:"Thẻ vàng ghi nhận",red:"Thẻ đỏ ghi nhận"}[metric]} rows={metric==="goals"?scorers:metric==="assists"?assists:cardLeaders} field={metric} query={query}/></div>:<section className="site-surface mt-5 min-w-0 p-4 sm:p-5">
 <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-extrabold text-navypro">So sánh thành tích đội bóng</h2><ExportButton name="thong-ke-doi" rows={[["Đội","Trận","Thắng","Hòa","Thua","BT","BB","Thẻ vàng","Thẻ đỏ"],...teamRows.map(r=>[r.team.name,r.played,r.won,r.drawn,r.lost,r.goalsFor,r.goalsAgainst,r.yellow,r.red])]} /></div>
 <p className="mt-2 text-xs leading-5 text-slate-500">Sắp xếp theo số bàn thắng, không phải bảng xếp hạng. Tính tất cả trận đã kết thúc có tỷ số hợp lệ, thắng luân lưu theo đội thắng đã lưu. Thẻ phạt theo sự kiện ghi nhận.</p>
 <div role="region" aria-label="So sánh đội bóng, cuộn ngang" tabIndex={0} className="mt-4 overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[620px] text-sm"><thead className="bg-slate-50 text-xs text-slate-600"><tr><th scope="col" className="p-3 text-left">Đội bóng</th>{["ST","T","H","B","BT","BB","TV","TĐ"].map(h=><th scope="col" key={h} className="p-2 text-center">{h}</th>)}</tr></thead><tbody>{teamRows.map(r=><tr className="border-t border-slate-100" key={r.team.id}><td className="p-3"><a className="flex items-center gap-2 font-bold text-navypro hover:text-pitch" href={"#/teams/"+encodeURIComponent(r.team.id)}><TeamMark team={r.team} size="small"/>{r.team.name}</a></td>{[r.played,r.won,r.drawn,r.lost,r.goalsFor,r.goalsAgainst,r.yellow,r.red].map((n,i)=><td key={i} className="p-2 text-center tabular-nums">{n}</td>)}</tr>)}{!teamRows.length&&<tr><td colSpan={9} className="p-6 text-center text-slate-500">Không có đội phù hợp.</td></tr>}</tbody></table></div>
 <p className="mt-3 text-xs text-slate-500">ST: số trận · T/H/B: thắng/hòa/bại · BT/BB: bàn thắng/bàn bại · TV/TĐ: thẻ vàng/thẻ đỏ.</p></section>}
 <p className="mt-4 text-xs leading-5 text-slate-500">Chỉ số tổng quan áp dụng toàn giải. Bộ lọc áp dụng bảng chi tiết. Bàn phản lưới và luân lưu không tính vào thành tích ghi bàn cá nhân.</p>
 </main>;
}
