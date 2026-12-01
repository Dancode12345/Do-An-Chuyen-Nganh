export function isScore(value){return typeof value==="number" && Number.isSafeInteger(value) && value>=0;}

export function isGroupMatch(match){return match.stage==="group" || (match.stage==null && /Bảng\s+[A-Z]/iu.test(match.round||""));}

export function calculateStandings(teams,matches){
 const table=new Map(teams.map(t=>[t.id,{id:t.id,teamId:t.id,name:t.name,shortName:t.shortName,logo:t.logo,group:t.group,played:0,won:0,drawn:0,lost:0,goalsFor:0,goalsAgainst:0,goalDifference:0,points:0}]));
 const valid=matches.filter(m=>m.status==="finished" && (isGroupMatch(m)||m.stage==="league") && isScore(m.homeScore) && isScore(m.awayScore) && m.homeTeamId!==m.awayTeamId && table.has(m.homeTeamId) && table.has(m.awayTeamId) && (m.stage==="league" ? !table.get(m.homeTeamId).group && !table.get(m.awayTeamId).group : !!table.get(m.homeTeamId).group && table.get(m.homeTeamId).group===table.get(m.awayTeamId).group));
 for(const m of valid){
  const h=table.get(m.homeTeamId), a=table.get(m.awayTeamId);
  h.played++;a.played++;h.goalsFor+=m.homeScore;h.goalsAgainst+=m.awayScore;a.goalsFor+=m.awayScore;a.goalsAgainst+=m.homeScore;
  if(m.homeScore>m.awayScore){h.won++;a.lost++;h.points+=3;}
  else if(m.homeScore<m.awayScore){a.won++;h.lost++;a.points+=3;}
  else{h.drawn++;a.drawn++;h.points++;a.points++;}
  h.goalDifference=h.goalsFor-h.goalsAgainst;a.goalDifference=a.goalsFor-a.goalsAgainst;
 }
 const rows=[...table.values()];
 const buckets=new Map();
 for(const row of rows){const key=JSON.stringify([row.group,row.points,row.goalDifference,row.goalsFor]);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(row.id);}
 const h2h=new Map(rows.map(row=>[row.id,0]));
 for(const ids of buckets.values()){if(ids.length<2)continue;const set=new Set(ids);for(const m of valid){if(!set.has(m.homeTeamId)||!set.has(m.awayTeamId))continue;h2h.set(m.homeTeamId,h2h.get(m.homeTeamId)+(m.homeScore>m.awayScore?3:m.homeScore===m.awayScore?1:0));h2h.set(m.awayTeamId,h2h.get(m.awayTeamId)+(m.awayScore>m.homeScore?3:m.awayScore===m.homeScore?1:0));}}
 for(const row of rows)row.headToHeadPoints=h2h.get(row.id);
 return rows.sort((a,b)=>String(a.group||"").localeCompare(String(b.group||""))||b.points-a.points||b.goalDifference-a.goalDifference||b.goalsFor-a.goalsFor||h2h.get(b.id)-h2h.get(a.id)||a.name.localeCompare(b.name,"vi"));
}

export function getTeam(teams,id){return teams.find(t=>t.id===id);}

export function getNextMatch(matches,now=new Date()){return matches.find(m=>m.status==="live")||matches.filter(m=>m.status==="scheduled"&&new Date(m.kickoff)>=now).sort((a,b)=>new Date(a.kickoff)-new Date(b.kickoff))[0];}

export function calculateScorers(teams,matches){
 const records=new Map(), byTeam=new Map(teams.map(t=>[t.id,t]));
 for(const match of matches){
  if(match.status!=="finished")continue;
  for(const s of match.scorers||[]){
   const name=String(s.name||"").trim(), type=String(s.goalType||"").trim().toLowerCase();
   if(!name||(!s.playerId&&name.includes("Cầu thủ"))||["og","phản lưới","phản lưới nhà","own_goal","own goal"].includes(type)||/\(og\)/i.test(name))continue;
   const goals=Number(s.goals??1),team=byTeam.get(s.teamId);
   if(!team||![match.homeTeamId,match.awayTeamId].includes(s.teamId)||!Number.isSafeInteger(goals)||goals<=0)continue;
   const id=JSON.stringify([s.teamId,s.playerId||name.normalize("NFC").toLocaleLowerCase("vi")]);
   const player=s.playerId?(team.players||[]).find(p=>p.id===s.playerId):null;
   const row=records.get(id)||{id,playerId:s.playerId??null,teamId:team.id,name:player?.name||name,number:player?.number??s.number??null,team:team.name,logo:team.logo,avatarUrl:player?.avatarUrl??null,goals:0,avatar:"⚽"};
   row.goals+=goals;records.set(id,row);
  }
 }
 return [...records.values()].sort((a,b)=>b.goals-a.goals||a.name.localeCompare(b.name,"vi"));
}

export function parseScore(value){if(value===null||value===undefined||String(value).trim()==="")return null;const number=Number(value);return isScore(number)?number:null;}

export function validateMatchResult(payload){
 if(!["scheduled","live","finished"].includes(payload.status))return null;
 if(payload.status==="scheduled")return {status:"scheduled",homeScore:null,awayScore:null};
 const homeScore=parseScore(payload.homeScore),awayScore=parseScore(payload.awayScore);
 if(homeScore===null||awayScore===null)return null;
 return {status:payload.status,homeScore,awayScore};
}
