import {useState} from "react";
import {ArrowRight,CalendarDays,Shield,Trophy,Star,Target} from "lucide-react";
import {championSummary} from "../utils/champion";
import {homeDateLabel,homeFormatLabel} from "../utils/home";
import {competitionProfileText} from "../utils/competition-profile";
import {safeMediaUrl} from "../utils/professional";

const trophy="/brand-logo-transparent.webp";
const trophyHD="/brand-trophy-hd.webp";

function TrophyArt({compact=false}){
 const [failed,setFailed]=useState("");
 const [fallbackFailed,setFallbackFailed]=useState(false);
 const source=compact||failed===trophyHD?trophy:trophyHD;
 return <span className={compact?"champion-cup-small":"champion-cup"} aria-hidden="true">
  {fallbackFailed?<Trophy className="champion-cup-fallback" strokeWidth={1.3}/>:<img src={source} alt="" decoding="async" onError={()=>{if(source===trophyHD)setFailed(trophyHD);else setFallbackFailed(true);}}/>}
 </span>;
}
function Crest({team}){
 const src=safeMediaUrl(team?.logo),[failed,setFailed]=useState("");
 return <span className="champion-crest" aria-hidden="true">{src&&failed!==src?<img src={src} alt="" onError={()=>setFailed(src)} decoding="async"/>:<Shield size={33} strokeWidth={1.6}/>}</span>;
}
export function ChampionBadge({name,logo,season,isDemo}){
 if(!name)return null;
 return <div className="champion-badge"><TrophyArt compact/><div className="min-w-0 flex-1"><p className="champion-kicker">NHÀ VÔ ĐỊCH{isDemo?" · MINH HỌA":""}</p><p className="champion-badge-name">{name}</p>{season&&<p className="champion-muted text-xs">{season}</p>}</div>{logo&&<Crest team={{logo}}/>}</div>;
}
export default function ChampionHero({tournament,teams=[],matches=[],admin=false,primary=false}){
 const info=championSummary(tournament,teams,matches);
 if(!info)return null;
 const {champion,stats,final,opponent,leaders,needsReview}=info;
 const Heading=primary?"h1":"h2";
 const dates=[homeDateLabel(tournament.startsOn),homeDateLabel(tournament.endsOn)].filter(Boolean).join(" – ");
 const leader=leaders[0];
 const showFinal=final&&opponent;
 const score=showFinal?(final.homeTeamId===champion.id?[final.homeScore,final.awayScore]:[final.awayScore,final.homeScore]):null;
 const penalties=showFinal&&Number.isSafeInteger(final.homePenalties)&&Number.isSafeInteger(final.awayPenalties)?(final.homeTeamId===champion.id?[final.homePenalties,final.awayPenalties]:[final.awayPenalties,final.homePenalties]):null;
 return <section className={"champion-hero "+(admin?"champion-hero-admin":"")} aria-label={"Nhà vô địch "+champion.name}>
  <div className="champion-hero-grid">
   <div className="champion-stage">
    <span className="champion-halo" aria-hidden="true"/>
    <span className="champion-orbit" aria-hidden="true"/>
    <TrophyArt/>
    <span className="champion-pedestal" aria-hidden="true"/>
    <span className="champion-season">{tournament.season||"MÙA GIẢI"}</span>
   </div>
   <div className="champion-copy">
    <div className="champion-kicker-row"><span className="champion-kicker"><Trophy size={16} aria-hidden="true"/>NHÀ VÔ ĐỊCH MÙA GIẢI</span><span className="champion-status">Đã kết thúc</span>{tournament.isDemo&&<span className="champion-status">Minh họa</span>}</div>
    <p className="champion-tournament">{tournament.name}</p>
    <div className="champion-identity"><Crest team={champion}/><div className="min-w-0"><Heading className="champion-name">{champion.name}</Heading>{champion.shortName&&champion.shortName!==champion.name&&<p className="champion-muted text-sm">{champion.shortName}</p>}</div></div>
    <p className="champion-muted text-sm leading-6">{[competitionProfileText(tournament.competitionProfile),homeFormatLabel(tournament.format)].filter(Boolean).join(" · ")}{dates?" · "+dates:""}{tournament.venue?" · "+tournament.venue:""}</p>
    <dl className="champion-metrics">{[[stats.played,"Trận đã đấu"],[stats.won,"Chiến thắng"],[stats.goalsFor,"Bàn thắng"],[stats.goalsAgainst,"Bàn thua"]].map(([n,label])=><div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
    {showFinal&&<div className="champion-final"><div className="min-w-0"><p className="champion-kicker">KẾT QUẢ CHUNG KẾT</p><p className="mt-1 break-words text-sm font-semibold">Gặp {opponent.name}</p></div><div className="text-right"><strong className="champion-final-score">{score.join(" : ")}</strong>{penalties&&<p className="champion-muted text-xs">Luân lưu {penalties.join(" : ")}</p>}</div>{!admin&&<a className="champion-final-link" href={"#/match/"+encodeURIComponent(final.id)} aria-label="Chi tiết trận chung kết"><ArrowRight size={19}/></a>}</div>}
    {!admin&&<div className="champion-actions"><a className="champion-primary" href={"#/teams/"+encodeURIComponent(champion.id)}><Shield size={17} aria-hidden="true"/> Hồ sơ nhà vô địch <ArrowRight size={16} aria-hidden="true"/></a><a className="champion-secondary" href="#/match-center"><CalendarDays size={17} aria-hidden="true"/> Lịch & kết quả</a></div>}
   </div>
  </div>
  {(leader||final?.starPlayer?.name)&&<div className="champion-awards">
   {leader&&<div className="champion-award"><Target size={24} aria-hidden="true"/><div className="min-w-0"><p className="champion-kicker">DẪN ĐẦU GHI BÀN{leaders.length>1?" · ĐỒNG HẠNG":""}</p><p className="mt-1 break-words font-bold">{leaders.map(p=>p.name).join(", ")}</p><p className="champion-muted text-xs">{leader.goals} bàn mỗi cầu thủ{leaders.length===1?" · "+leader.team:" · "+leaders.length+" cầu thủ"}</p></div></div>}
   {final?.starPlayer?.name&&<div className="champion-award"><Star size={24} aria-hidden="true"/><div className="min-w-0"><p className="champion-kicker">CẦU THỦ XUẤT SẮC CHUNG KẾT</p><p className="mt-1 break-words font-bold">{final.starPlayer.name}</p>{final.starPlayer.team&&<p className="champion-muted text-xs">{final.starPlayer.team}</p>}</div></div>}
  </div>}
  {needsReview&&<p className="champion-note">Một số biên bản cần đối chiếu; thống kê cá nhân theo sự kiện đã ghi nhận, chưa phải giải thưởng chính thức.</p>}
 </section>;
}
