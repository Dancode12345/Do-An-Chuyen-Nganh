import {useState} from "react";
import {ArrowLeft,UserRound,Trophy,CalendarDays,ArrowUpRight,AlertTriangle} from "lucide-react";
import {useTournament} from "../context/TournamentContext";
import {findPlayer,playerHistory} from "../utils/player-profile";
import {PlayerPortrait} from "../components/PlayerLink";
import {TeamMark} from "../components/HomeMatch";
import {Football,GoalBalls,EventSymbol,ShirtNumber} from "../components/MatchEventSymbols";
import {eventMinuteLabel} from "../utils/match-events";
import {homeKickoffLabel} from "../utils/home";
import {PortalEmpty} from "../components/PortalSection";
import ExportButton from "../components/ExportButton";
import "../player-profile.css";
const eventNames={goal:"Bàn thắng",assist:"Kiến tạo",own_goal:"Phản lưới nhà",yellow:"Thẻ vàng",red:"Thẻ đỏ"};
export default function PlayerDetail({encodedId}){
 const {data}=useTournament(),[filter,setFilter]=useState("all"),[limit,setLimit]=useState(10);
 let id;try{id=decodeURIComponent(encodedId)}catch{id=null}
 const found=id?findPlayer(data,id):null;
 if(!found)return <main className="site-container py-12"><PortalEmpty Icon={UserRound} title="Không tìm thấy cầu thủ" action={<a href="#/teams" className="site-button site-button-secondary">Về danh sách đội bóng</a>}>Hồ sơ không thuộc giải đang chọn hoặc chưa được công bố.</PortalEmpty></main>;
 const {team,player}=found,p=playerHistory(data.matches,team.id,player.id),teams=new Map(data.teams.map(t=>[t.id,t]));
 const awards=data.tournament.status==="completed"?data.tournament.seasonAwards||{}:{};
 const honors=[...(awards.topScorerIds?.includes(player.id)?["Vua phá lưới"]:[]),...(awards.mvpPlayerId===player.id?["Cầu thủ xuất sắc toàn giải"]:[]),...(awards.goalkeeperPlayerId===player.id?["Thủ môn xuất sắc"]:[])];
 const history=p.history.map(row=>({...row,events:row.events.filter(e=>filter==="all"||filter==="card"&&["yellow","red"].includes(e.kind)||filter===e.kind)})).filter(row=>row.events.length);
 const review=data.matches.some(m=>m.status==="finished"&&m.needsReview&&[m.homeTeamId,m.awayTeamId].includes(team.id));
 const consistent=p.goals===(player.goals??0)&&p.assists===(player.assists??0)&&p.yellow===(player.yellowCards??0)&&p.red===(player.redCards??0);
 return <main className="pp-page site-container py-6 sm:py-9">
  <nav className="pp-back"><a href={"#/teams/"+encodeURIComponent(team.id)}><ArrowLeft size={16}/> Hồ sơ đội bóng</a><a href="#/stats">Thống kê</a></nav>
  <section className="pp-hero home-hero relative isolate overflow-hidden rounded-2xl text-white">
   <div className="home-field-lines" aria-hidden="true"/>
   <div className="pp-hero-inner"><div className="pp-hero-portrait"><PlayerPortrait player={player} large/><span>{player.number}</span></div>
    <div className="min-w-0 flex-1"><p className="pp-kicker">HỒ SƠ CẦU THỦ</p><h1>{player.name}</h1><a className="pp-hero-team" href={"#/teams/"+encodeURIComponent(team.id)}><TeamMark team={team} size="small"/>{team.name}</a><p className="mt-2 text-sm text-slate-200">{player.position||"Chưa cập nhật vị trí"} · Số áo {player.number} · {data.tournament.season}</p>
    {!!honors.length&&<div className="pp-honors">{honors.map(h=><span key={h}><Trophy size={14}/>{h}</span>)}</div>}</div>
   </div>
  </section>
  <div className="pp-profile-metrics mt-4">{[["Bàn thắng",p.goals,"goal"],["Kiến tạo",p.assists,"assist"],["Thẻ vàng",p.yellow,"yellow"],["Thẻ đỏ",p.red,"red"]].map(([label,value,kind])=><div className="site-surface pp-stat-card" key={label}><EventSymbol kind={kind}/><strong>{value}</strong><span>{label}</span></div>)}</div>
  {(review||!consistent)&&<p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><AlertTriangle size={18} className="shrink-0"/> Biên bản hoặc thống kê cần đối chiếu. Chỉ hiển thị số liệu ghi nhận được, chưa xác nhận đầy đủ.</p>}
  <div className="pp-layout mt-5">
   <section className="site-surface min-w-0 p-4 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="pp-section-kicker">BIÊN BẢN THI ĐẤU</p><h2 className="text-xl font-extrabold text-navypro">Lịch sử sự kiện</h2></div><ExportButton name={"cau-thu-"+player.id} rows={[["Trận","Ngày","Sự kiện","Phút","Số lượng","Số áo lịch sử"],...history.flatMap(({match,events})=>events.map(e=>[match.round,homeKickoffLabel(match).date,eventNames[e.kind],e.minute,e.count,e.number]))]}/></div>
   <div className="pp-metric-tabs mt-4">{[["all","Tất cả"],["goal","Bàn thắng"],["assist","Kiến tạo"],["card","Thẻ phạt"],["own_goal","Phản lưới"]].map(([k,l])=><button type="button" key={k} aria-pressed={filter===k} onClick={()=>{setFilter(k);setLimit(10);}}>{l}</button>)}</div>
   <div className="mt-4 space-y-3">{history.slice(0,limit).map(({match,events})=><article key={match.id} className="pp-history"><a className="pp-history-head" href={"#/match/"+encodeURIComponent(match.id)}><span className="min-w-0"><small>{match.round} · {homeKickoffLabel(match).date}</small><strong>{teams.get(match.homeTeamId)?.shortName||"Đội nhà"} {match.homeScore??"—"} : {match.awayScore??"—"} {teams.get(match.awayTeamId)?.shortName||"Đội khách"}</strong></span><ArrowUpRight size={17}/></a>
    <div className="pp-history-events">{events.map((e,i)=><div key={e.id||i}><EventSymbol kind={e.kind}/><span className="pp-event-minute">{eventMinuteLabel(e.minute)}</span><span className="min-w-0 flex-1">{eventNames[e.kind]}{e.number!=null&&e.number!==player.number&&<small className="block text-slate-500">Số áo tại trận: {e.number}</small>}</span>{["goal","own_goal"].includes(e.kind)?<GoalBalls count={e.count} own={e.kind==="own_goal"}/>:<strong>×{e.count}</strong>}</div>)}</div></article>)}
    {!history.length&&<PortalEmpty Icon={CalendarDays} title="Chưa có sự kiện phù hợp">Chỉ hiển thị biên bản trận đã kết thúc có mã cầu thủ xác định.</PortalEmpty>}</div>
   {history.length>limit&&<button className="site-button site-button-secondary mt-4" type="button" onClick={()=>setLimit(n=>n+10)}>Xem thêm trận</button>}
   </section>
   <aside className="space-y-4 min-w-0"><section className="site-surface p-4 sm:p-5"><h2 className="font-extrabold text-navypro">Thông tin mùa giải</h2><dl className="pp-facts"><div><dt>Đội bóng</dt><dd>{team.name}</dd></div><div><dt>Vị trí</dt><dd>{player.position||"Chưa cập nhật"}</dd></div><div><dt>Số áo hiện tại</dt><dd><ShirtNumber number={player.number}/></dd></div><div><dt>Trận có sự kiện</dt><dd>{p.recordedMatches}</dd></div><div><dt>Số lần ra sân</dt><dd>Chưa ghi nhận</dd></div><div><dt>Phản lưới nhà</dt><dd>{p.ownGoals}</dd></div></dl><p className="text-xs leading-5 text-slate-500">Trận có sự kiện không đồng nghĩa số lần ra sân. Hệ thống chưa lưu danh sách ra sân và thời lượng thi đấu.</p></section>
   <section className="site-surface pp-awards p-4 sm:p-5"><h2 className="flex items-center gap-2 font-extrabold text-navypro"><Trophy size={20}/> Danh hiệu đã công bố</h2>{honors.length?honors.map(h=><p className="mt-3 font-bold text-sm" key={h}>{h}</p>):<p className="mt-3 text-sm text-slate-500">Chưa có danh hiệu cá nhân được xác nhận.</p>}</section></aside>
  </div>
 </main>;
}
