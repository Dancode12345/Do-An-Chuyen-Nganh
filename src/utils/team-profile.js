import { kickoffMs } from "./home.js";
import { isScore } from "./standings.js";
import { normalizeSearch } from "./match-center.js";
export function teamProfile(team,matches){
 const all=matches.filter(m=>m.homeTeamId===team.id||m.awayTeamId===team.id);
 const finished=all.filter(m=>m.status==="finished"&&isScore(m.homeScore)&&isScore(m.awayScore));
 const stats={played:finished.length,won:0,drawn:0,lost:0,goalsFor:0,goalsAgainst:0};
 const form=finished.slice().sort((a,b)=>(kickoffMs(a)??-Infinity)-(kickoffMs(b)??-Infinity)||a.id.localeCompare(b.id)).map(m=>{
  const home=m.homeTeamId===team.id,own=home?m.homeScore:m.awayScore,other=home?m.awayScore:m.homeScore;
  stats.goalsFor+=own;stats.goalsAgainst+=other;
  const result=m.stage==="knockout"&&[m.homeTeamId,m.awayTeamId].includes(m.winnerTeamId)?(m.winnerTeamId===team.id?"T":"B"):own>other?"T":own<other?"B":"H";
  stats[result==="T"?"won":result==="B"?"lost":"drawn"]++;
  return {id:m.id,result};
 });
 return {...stats,form:form.slice(-5),matches:all,players:(team.players||[]).length};
}
export function filterTeams(teams,{search="",group="all",status="all"}={}){
 const q=normalizeSearch(search);
 return teams.filter(t=>(group==="all"||(t.group||"none")===group)&&(status==="all"||t.status===status)&&normalizeSearch(t.name+" "+(t.shortName||"")).includes(q)).sort((a,b)=>a.name.localeCompare(b.name,"vi",{numeric:true}));
}
export function eventTimeline(match){
 const participants=[match.homeTeamId,match.awayTeamId];
 const rows=[...(match.scorers||[]).map(e=>({...e,kind:String(e.goalType).toLowerCase()==="og"?"own_goal":"goal",count:e.goals??1})),...(match.cards||[]).map(e=>({...e,kind:e.type,count:e.quantity??1})),...(match.assists||[]).map(e=>({...e,kind:"assist",count:e.quantity??1}))];
 return rows.filter(e=>participants.includes(e.teamId)).map((e,i)=>({...e,key:(e.id||"event")+"-"+i})).sort((a,b)=>(Number.isInteger(a.minute)?a.minute:Infinity)-(Number.isInteger(b.minute)?b.minute:Infinity));
}
export function csvText(rows){
 return "\uFEFF"+rows.map(row=>row.map(value=>{
   let s=String(value??"");
   if(/^[\s\u0000-\u001f]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
   return '"'+s.replaceAll('"','""')+'"';
 }).join(",")).join("\r\n");
}

export function teamAccent(color){return typeof color==="string"&&/^#[0-9a-f]{6}$/i.test(color)?color:"#0b5d3a";}
