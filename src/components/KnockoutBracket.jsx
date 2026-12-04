import {useLayoutEffect,useRef,useState} from "react";
import {ArrowRight,CalendarDays,CheckCircle2,ChevronRight,GitBranch,Trophy} from "lucide-react";
import {TeamMark} from "./HomeMatch";
import {buildKnockoutRounds,previousWinnerLabel,recordedWinner,fixtureKind,bracketMatchKey,buildBracketLinks,bracketConnectorPath} from "../utils/match-center";
import {homeKickoffLabel} from "../utils/home";
import "../knockout-bracket.css";

const labels={live:"Đang thi đấu",recent:"Đã kết thúc",upcoming:"Sắp diễn ra",pending:"Chờ cập nhật"};

function BracketMatch({match,teams,previous,now,isFinal=false}){
 const kind=fixtureKind(match,now),winner=recordedWinner(match),kickoff=homeKickoffLabel(match);
 const home=teams.get(match.homeTeamId),away=teams.get(match.awayTeamId);
 return <a href={"#/match/"+encodeURIComponent(match.id)} className="kb-match" data-final={isFinal?"true":undefined} aria-label={"Xem "+match.bracketLabel+": "+(home?.name||"Đội nhà")+" gặp "+(away?.name||"Đội khách")}>
  <div className="kb-match-head"><span>{isFinal?<Trophy size={15} aria-hidden="true"/>:<GitBranch size={14} aria-hidden="true"/>}{match.bracketLabel}</span><span className="kb-status" data-kind={kind}>{kind==="live"&&<i aria-hidden="true"/>}{labels[kind]}</span></div>
  {[[ "home",match.homeTeamId],[ "away",match.awayTeamId]].map(([side,id])=>{
   const team=teams.get(id),won=!!winner&&winner===id,score=side==="home"?match.homeScore:match.awayScore,source=previousWinnerLabel(previous,id);
   return <div key={side} className="kb-team" data-winner={won?"true":undefined}>
    <TeamMark team={team} size="small"/>
    <div className="kb-team-copy"><strong title={team?.name}>{team?.shortName||team?.name||(side==="home"?"Đội nhà":"Đội khách")}</strong>{source&&<span>Thắng {source.toLocaleLowerCase("vi")}</span>}</div>
    {won&&<CheckCircle2 className="kb-winner-check" size={14} aria-label="Đội thắng"/>}
    <span className="kb-score">{Number.isInteger(score)&&match.status!=="scheduled"?score:"—"}</span>
   </div>;
  })}
  {match.homePenalties!=null&&match.awayPenalties!=null&&<div className="kb-penalties">Luân lưu <strong>{match.homePenalties} : {match.awayPenalties}</strong></div>}
  <div className="kb-match-foot"><span><CalendarDays size={13} aria-hidden="true"/>{kickoff.date}{kickoff.time!=="—"?" · "+kickoff.time:""}</span><ChevronRight size={16} aria-hidden="true"/></div>
 </a>;
}

function EmptyRound(){
 return <div className="kb-empty-round"><GitBranch size={25} aria-hidden="true"/><strong>Chưa lập cặp đấu</strong><span>Chờ BTC công bố lịch.</span></div>;
}

function ChampionCard({champion}){
 if(!champion)return <div className="kb-champion kb-champion-pending"><span className="kb-trophy"><Trophy size={37} strokeWidth={1.5} aria-hidden="true"/></span><strong>Chờ công bố</strong><p>Nhà vô địch sẽ được xác nhận sau khi giải kết thúc.</p></div>;
 return <a href={"#/teams/"+encodeURIComponent(champion.id)} className="kb-champion" aria-label={"Hồ sơ nhà vô địch "+champion.name}>
  <div className="kb-trophy"><Trophy size={43} strokeWidth={1.65} aria-hidden="true"/></div>
  <span className="kb-champion-kicker">NHÀ VÔ ĐỊCH</span>
  <TeamMark team={champion} size="large"/>
  <strong>{champion.name}</strong>
  {champion.shortName&&champion.shortName!==champion.name&&<span className="kb-champion-short">{champion.shortName}</span>}
  <span className="kb-champion-link">Xem hồ sơ đội <ArrowRight size={15} aria-hidden="true"/></span>
 </a>;
}

function BracketBoard({rounds,champion,teams,now}){
 const boardRef=useRef(null),[paths,setPaths]=useState([]);
 const links=buildBracketLinks(rounds,champion?.id),columns=rounds.length+1;
 // Measure stationary node wrappers, not the cards' animated transforms.
 // Only draw edges supported by stored winners and the actual next-round lineup.
 useLayoutEffect(()=>{
  const board=boardRef.current;if(!board)return;
  let frame=0;
  const measure=()=>{
   const rect=board.getBoundingClientRect(),nodes=new Map(Array.from(board.querySelectorAll("[data-kb-node]"),el=>[el.dataset.kbNode,el.getBoundingClientRect()]));
   const next=links.flatMap(link=>{
    const a=nodes.get(link.from),z=nodes.get(link.to);
    if(!a||!z)return [];
    const d=bracketConnectorPath({x:Math.round(a.right-rect.left),y:Math.round(a.top+a.height/2-rect.top)},{x:Math.round(z.left-rect.left),y:Math.round(z.top+z.height/2-rect.top)});
    return d?[{...link,d}]:[];
   });
   setPaths(old=>JSON.stringify(old)===JSON.stringify(next)?old:next);
  };
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);};
  measure();
  const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(schedule):null;
  observer?.observe(board);
  board.querySelectorAll("[data-kb-node]").forEach(el=>observer?.observe(el));
  window.addEventListener("resize",schedule);
  return()=>{cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener("resize",schedule);};
 },[rounds,champion,links.map(l=>JSON.stringify(l)).join("|")]);
 return <div className="kb-scroll" role="region" tabIndex={0} aria-label="Sơ đồ thi đấu, có thể cuộn ngang">
  <div ref={boardRef} className="kb-board" style={{"--kb-columns":columns,minWidth:columns*220+(columns-1)*44}}>
   <svg className="kb-connectors" width="100%" height="100%" aria-hidden="true">{paths.map(p=><path key={p.from+"-"+p.to} d={p.d} data-kind={p.kind} fill="none"/>)}</svg>
   {rounds.map((round,i)=><section key={round.index} className="kb-column" aria-label={round.name}>
    <div className="kb-round-heading" data-final={round.index===4?"true":undefined}><div>{round.index===4?<Trophy size={17} aria-hidden="true"/>:<GitBranch size={16} aria-hidden="true"/>}<h3>{round.name}</h3></div><span>{round.matches.length?round.matches.filter(m=>m.status==="finished").length+"/"+round.matches.length+" trận hoàn tất":"Chưa lập lịch"}</span></div>
    <div className="kb-round-matches">{round.matches.length?round.matches.map(m=><div key={m.id} data-kb-node={bracketMatchKey(round,m)} className="kb-node"><BracketMatch match={m} teams={teams} previous={i>0?rounds[i-1]:null} now={now} isFinal={round.index===4}/></div>):<EmptyRound/>}</div>
   </section>)}
   <section className="kb-column kb-champion-column" aria-label="Nhà vô địch">
    <div className="kb-round-heading kb-gold-heading"><div><Trophy size={17} aria-hidden="true"/><h3>Vô địch</h3></div><span>{champion?"Đã xác nhận":"Chờ kết quả"}</span></div>
    <div className="kb-round-matches"><div className="kb-node" data-kb-node="champion"><ChampionCard champion={champion}/></div></div>
   </section>
  </div>
 </div>;
}

export default function KnockoutBracket({data,teams,now}){
 const {rounds,other}=buildKnockoutRounds(data.tournament,data.matches);
 const champion=data.tournament.status==="completed"&&data.tournament.championTeamId?teams.get(data.tournament.championTeamId):null;
 const supported=["group_knockout","knockout"].includes(data.tournament.format);
 if(!supported)return <section className="site-surface p-8 text-center"><GitBranch className="mx-auto text-slate-400" size={34}/><h2 className="mt-3 font-extrabold text-navypro">Không có vòng loại trực tiếp</h2><p className="mt-2 text-sm text-slate-500">Giải vòng tròn xác định thành tích theo bảng điểm.</p><a href="#/match-center/standings" className="site-button site-button-primary mt-4">Xem bảng xếp hạng <ArrowRight size={16}/></a></section>;
 const total=rounds.reduce((n,r)=>n+r.matches.length,0),finished=rounds.reduce((n,r)=>n+r.matches.filter(m=>m.status==="finished").length,0);
 return <div className="kb-section space-y-5">
  <section className="site-surface kb-panel p-4 sm:p-6">
   <header className="kb-heading"><div className="kb-heading-main"><span className="kb-heading-icon"><GitBranch size={25} aria-hidden="true"/></span><div><p className="kb-kicker">VÒNG LOẠI TRỰC TIẾP</p><h2>Đường đến chức vô địch</h2><p className="kb-description">Theo dõi các cặp đấu và đội đi tiếp qua từng vòng.</p></div></div>{total>0&&<div className="kb-progress"><strong>{finished}/{total}</strong><span>Trận hoàn tất</span><div aria-hidden="true"><i style={{width:100*finished/total+"%"}}/></div></div>}</header>
   {!rounds.length?<div className="kb-empty-round mt-5"><GitBranch size={25} aria-hidden="true"/><strong>Chưa có sơ đồ thi đấu</strong><span>Chờ BTC công bố các cặp vòng loại trực tiếp.</span></div>:<>
    <div className="kb-legend"><span><CheckCircle2 size={15} aria-hidden="true"/> Đội thắng đã xác nhận</span><span><i className="kb-legend-line" aria-hidden="true"/> Đường đi tiếp</span><span><Trophy size={15} aria-hidden="true"/> Nhà vô địch</span></div>
    <BracketBoard rounds={rounds} champion={champion} teams={teams} now={now}/>
    <p className="kb-note">Chọn trận để xem biên bản. Cuộn ngang nếu sơ đồ rộng hơn màn hình. Đường nối chỉ hiển thị khi đội thắng và cặp đấu kế tiếp đã được xác nhận trong dữ liệu.</p>
   </>}
  </section>
  {!!other.length&&<section className="site-surface kb-panel p-4 sm:p-5"><h3 className="font-extrabold text-navypro">Các trận loại trực tiếp khác</h3><p className="mt-1 text-xs text-slate-500">Hiển thị nguyên tên vòng đã lưu, không tự gán vào nhánh.</p><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{other.map(m=><BracketMatch key={m.id} match={{...m,bracketLabel:m.round||"Loại trực tiếp"}} teams={teams} now={now}/>)}</div></section>}
 </div>;
}
