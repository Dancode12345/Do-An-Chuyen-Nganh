export function kickoffMs(match){
  const value=match?.kickoff;
  if(typeof value!=="string"||!value.trim())return null;
  const timestamp=Date.parse(value);
  return Number.isFinite(timestamp)?timestamp:null;
}

export function homeMatchBuckets(matches,now=Date.now()){
  const time=now instanceof Date?now.getTime():now;
  const byAscending=(a,b)=>(kickoffMs(a)??Infinity)-(kickoffMs(b)??Infinity)||String(a.id).localeCompare(String(b.id));
  const byDescending=(a,b)=>(kickoffMs(b)??-Infinity)-(kickoffMs(a)??-Infinity)||String(a.id).localeCompare(String(b.id));
  return {
    live:matches.filter(m=>m.status==="live").sort(byAscending),
    upcoming:matches.filter(m=>m.status==="scheduled"&&kickoffMs(m)!==null&&kickoffMs(m)>=time).sort(byAscending),
    recent:matches.filter(m=>m.status==="finished").sort(byDescending),
    pending:matches.filter(m=>m.status==="scheduled"&&(kickoffMs(m)===null||kickoffMs(m)<time)).sort(byAscending)
  };
}

export function homeHighlight(buckets,tournament){
  if(buckets.live.length)return {match:buckets.live[0],kind:"live"};
  if(buckets.upcoming.length)return {match:buckets.upcoming[0],kind:"upcoming"};
  if(buckets.recent.length){
    const final=tournament.status==="completed"&&buckets.recent.find(m=>m.stage==="knockout"&&m.round==="Chung kết");
    return {match:final||buckets.recent[0],kind:"recent"};
  }
  if(buckets.pending.length)return {match:buckets.pending[0],kind:"pending"};
  return null;
}

export function homeSummary(data){
  const completed=data.matches.filter(m=>m.status==="finished");
  const valid=completed.filter(m=>Number.isSafeInteger(m.homeScore)&&m.homeScore>=0&&Number.isSafeInteger(m.awayScore)&&m.awayScore>=0);
  const goals=valid.reduce((n,m)=>n+m.homeScore+m.awayScore,0);
  return {
    teams:data.teams.filter(t=>t.status==="approved").length,
    withdrawn:data.teams.filter(t=>t.status==="withdrawn").length,
    matches:data.matches.length,finished:completed.length,
    goals,validResults:valid.length,
    progress:data.matches.length?Math.round(100*completed.length/data.matches.length):0
  };
}

export function homeStandingsGroups(data,standings){
  if(data.tournament.format==="knockout")return [];
  if(data.tournament.format!=="group_knockout")return [{code:null,name:"Bảng xếp hạng chung",rows:standings}];
  const codes=[...new Set([...data.groups.map(g=>g.code),...standings.map(r=>r.group).filter(Boolean)])];
  return codes.map(code=>({code,name:data.groups.find(g=>g.code===code)?.name||"Bảng "+code,rows:standings.filter(r=>r.group===code)}));
}

export function homeKickoffLabel(match){
  const timestamp=kickoffMs(match);
  if(timestamp===null)return {date:"Chưa xác định",time:"—"};
  const date=new Date(timestamp);
  const opts={timeZone:"Asia/Ho_Chi_Minh"};
  return {date:new Intl.DateTimeFormat("vi-VN",{...opts,day:"2-digit",month:"2-digit",year:"numeric"}).format(date),time:new Intl.DateTimeFormat("vi-VN",{...opts,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(date)};
}

export function homeDateLabel(value){
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return "";
  const [y,m,d]=value.split("-");
  return d+"/"+m+"/"+y;
}

export function homeFormatLabel(format){
  return ({round_robin:"Vòng tròn một lượt",double_round_robin:"Vòng tròn lượt đi – lượt về",group_knockout:"Vòng bảng + loại trực tiếp",knockout:"Loại trực tiếp"})[format]||"Chưa xác định";
}
