import { kickoffMs } from "./home.js";
import { isScore } from "./standings.js";

const ROUND_NAMES=["Vòng 32 đội","Vòng 16 đội","Tứ kết","Bán kết","Chung kết"];

export function normalizeSearch(value){
 return String(value??"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/đ/g,"d").trim().replace(/\s+/g," ");
}

export function fixtureDate(match){
 const ms=kickoffMs(match);
 return ms===null?null:new Date(ms+7*3600000).toISOString().slice(0,10);
}

export function fixtureKind(match,now=Date.now()){
 if(match.status==="live")return "live";
 if(match.status==="finished")return "recent";
 const ms=kickoffMs(match);
 return match.status==="scheduled"&&ms!==null&&ms>=now?"upcoming":"pending";
}

export function fixtureOptions(matches){
 const dates=[...new Set(matches.map(fixtureDate).filter(Boolean))].sort();
 if(matches.some(m=>fixtureDate(m)===null))dates.push("unknown");
 const rounds=[...new Set(matches.map(m=>m.round||"Chưa đặt tên vòng"))].sort((a,b)=>a.localeCompare(b,"vi",{numeric:true}));
 return {dates,rounds};
}

export function filterFixtures(matches,teams,filter={},now=Date.now()){
 const byId=new Map(teams.map(t=>[t.id,t]));
 const tokens=normalizeSearch(filter.search).split(" ").filter(Boolean);
 const selected=matches.filter(m=>{
  if(filter.kind&&filter.kind!=="all"&&fixtureKind(m,now)!==filter.kind)return false;
  if(filter.date&&filter.date!=="all"&&(fixtureDate(m)||"unknown")!==filter.date)return false;
  if(filter.round&&filter.round!=="all"&&(m.round||"Chưa đặt tên vòng")!==filter.round)return false;
  if(filter.team&&filter.team!=="all"&&![m.homeTeamId,m.awayTeamId].includes(filter.team))return false;
  const home=byId.get(m.homeTeamId),away=byId.get(m.awayTeamId);
  const text=normalizeSearch([home?.name,home?.shortName,away?.name,away?.shortName,m.venue,m.round].filter(Boolean).join(" "));
  return tokens.every(token=>text.includes(token));
 });
 return selected.sort((a,b)=>{
   const da=fixtureDate(a),db=fixtureDate(b);
   if(da!==db){if(da===null)return 1;if(db===null)return -1;return filter.order==="desc"?db.localeCompare(da):da.localeCompare(db);}
   const ta=kickoffMs(a),tb=kickoffMs(b);
   return (ta??0)-(tb??0)||String(a.id).localeCompare(String(b.id),"vi",{numeric:true});
 });
}

export function groupFixturesByDate(matches){
 const groups=new Map();
 for(const m of matches){const date=fixtureDate(m)||"unknown";if(!groups.has(date))groups.set(date,[]);groups.get(date).push(m);}
 return [...groups].map(([date,matches])=>({date,matches}));
}

export function knockoutRoundIndex(round){
 const s=normalizeSearch(round);
 if(/^vong 32 doi(?:\b|$)/.test(s))return 0;
 if(/^vong 16 doi(?:\b|$)/.test(s))return 1;
 if(/^tu ket(?:\b|$)/.test(s))return 2;
 if(/^ban ket(?:\b|$)/.test(s))return 3;
 if(/^chung ket(?:\b|$)/.test(s))return 4;
 return -1;
}

export function recordedWinner(match){
 return match.status==="finished"&&match.winnerTeamId&&[match.homeTeamId,match.awayTeamId].includes(match.winnerTeamId)?match.winnerTeamId:null;
}

export function buildKnockoutRounds(tournament,matches){
 const knockout=matches.filter(m=>m.stage==="knockout");
 const sortMatches=(a,b)=>(kickoffMs(a)??Infinity)-(kickoffMs(b)??Infinity)||String(a.id).localeCompare(String(b.id),"vi",{numeric:true});
 const mapped=ROUND_NAMES.map((name,index)=>({index,name,matches:knockout.filter(m=>knockoutRoundIndex(m.round)===index).sort(sortMatches)}));
 const actual=mapped.filter(r=>r.matches.length);
 const start=tournament.format==="group_knockout"?Math.min(3,actual[0]?.index??3):actual[0]?.index;
 const rounds=start===undefined?[]:mapped.slice(start).map(r=>({...r,matches:r.matches.map((m,i)=>({...m,bracketLabel:r.matches.length>1?r.name+" "+(i+1):r.name}))}));
 return {rounds,other:knockout.filter(m=>knockoutRoundIndex(m.round)<0).sort(sortMatches)};
}

export function previousWinnerLabel(previous,teamId){
 if(!previous||!teamId)return null;
 const found=previous.matches.filter(m=>recordedWinner(m)===teamId);
 return found.length===1?found[0].bracketLabel:null;
}

export function rankStandings(rows){
 const same=(a,b)=>a&&b&&a.points===b.points&&a.goalDifference===b.goalDifference&&a.goalsFor===b.goalsFor&&a.headToHeadPoints===b.headToHeadPoints;
 let rank=0;
 return rows.map((r,i)=>{
  if(!same(r,rows[i-1]))rank=i+1;
  return {...r,rank,joint:!!(same(r,rows[i-1])||same(r,rows[i+1]))};
 });
}

export function recentForm(row,matches,teams){
 const byId=new Map(teams.map(t=>[t.id,t]));
 const ownGroup=row.group||null;
 return matches.filter(m=>{
   if(m.status!=="finished"||![m.homeTeamId,m.awayTeamId].includes(row.id)||m.homeTeamId===m.awayTeamId||!isScore(m.homeScore)||!isScore(m.awayScore))return false;
   if(!ownGroup)return m.stage==="league"&&byId.has(m.homeTeamId)&&byId.has(m.awayTeamId);
   return m.stage==="group"&&byId.get(m.homeTeamId)?.group===ownGroup&&byId.get(m.awayTeamId)?.group===ownGroup;
 }).sort((a,b)=>(kickoffMs(a)??-Infinity)-(kickoffMs(b)??-Infinity)||String(a.id).localeCompare(String(b.id),"vi",{numeric:true})).slice(-5).map(m=>{
  const home=m.homeTeamId===row.id, own=home?m.homeScore:m.awayScore,other=home?m.awayScore:m.homeScore;
  return {id:m.id,result:own>other?"T":own===other?"H":"B"};
 });
}

export function bracketMatchKey(round,match){return round.index+":"+match.id;}

export function buildBracketLinks(rounds,championId=null){
 const links=[];
 for(let i=0;i<rounds.length-1;i++){
  const prev=rounds[i],next=rounds[i+1];
  if(next.index!==prev.index+1)continue;
  for(const source of prev.matches){
   const winner=recordedWinner(source);
   if(!winner||source.homeTeamId===source.awayTeamId||prev.matches.filter(m=>recordedWinner(m)===winner).length!==1)continue;
   const targets=next.matches.filter(m=>m.homeTeamId!==m.awayTeamId&&[m.homeTeamId,m.awayTeamId].includes(winner));
   if(targets.length===1)links.push({from:bracketMatchKey(prev,source),to:bracketMatchKey(next,targets[0]),kind:"advance"});
  }
 }
 const finals=rounds.filter(r=>r.index===4).flatMap(r=>r.matches.map(m=>({r,m})));
 if(championId&&finals.length===1&&finals[0].m.homeTeamId!==finals[0].m.awayTeamId&&recordedWinner(finals[0].m)===championId)links.push({from:bracketMatchKey(finals[0].r,finals[0].m),to:"champion",kind:"champion"});
 return links;
}

export function bracketConnectorPath(from,to){
 if(!from||!to||![from.x,from.y,to.x,to.y].every(Number.isFinite)||to.x<=from.x)return null;
 const mid=(from.x+to.x)/2;
 return "M "+from.x+" "+from.y+" H "+mid+" V "+to.y+" H "+to.x;
}
