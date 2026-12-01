import {identity} from "./player-event-identity.js";
export function playerHref(id){return typeof id==="string"&&id?"#/players/"+encodeURIComponent(id):null;}

export function findPlayer(data,id){for(const team of data.teams||[]){const player=(team.players||[]).find(p=>p.id===id);if(player)return {team,player};}return null;}

export function playerHistory(matches,teamId,playerId){
 const totals={goals:0,assists:0,yellow:0,red:0,ownGoals:0},history=[];
 for(const match of matches){
  if(match.status!=="finished"||![match.homeTeamId,match.awayTeamId].includes(teamId))continue;
  const events=[];
  for(const [list,kind] of [[match.scorers||[],"goal"],[match.assists||[],"assist"],[match.cards||[],"card"]]){
   for(const e of list){
    if(e.teamId!==teamId||e.playerId!==playerId)continue;
    const type=kind==="goal"?(["og","own_goal","own goal","phản lưới","phản lưới nhà"].includes(String(e.goalType||"").toLowerCase())?"own_goal":"goal"):kind==="card"?e.type:kind;
    const count=kind==="goal"?e.goals??1:e.quantity??1;
    const field={goal:"goals",own_goal:"ownGoals",assist:"assists",yellow:"yellow",red:"red"}[type];
    if(!field||!Number.isSafeInteger(count)||count<=0)continue;
    totals[field]+=count;events.push({...e,kind:type,count});
   }
  }
  if(events.length)history.push({match,events:events.sort((a,b)=>(Number.isInteger(a.minute)?a.minute:Infinity)-(Number.isInteger(b.minute)?b.minute:Infinity))});
 }
 history.sort((a,b)=>(Date.parse(b.match.kickoff)||0)-(Date.parse(a.match.kickoff)||0)||String(a.match.id).localeCompare(String(b.match.id)));
 return {...totals,history,recordedMatches:history.length};
}

export function cardRows(teams,matches){
 const byTeam=new Map(teams.map(t=>[t.id,t])),rows=new Map();let sequence=0;
 for(const m of matches){if(m.status!=="finished")continue;
 for(const e of m.cards||[]){
  const team=byTeam.get(e.teamId),count=e.quantity??1;
  if(!team||![m.homeTeamId,m.awayTeamId].includes(e.teamId)||!["yellow","red"].includes(e.type)||!Number.isSafeInteger(count)||count<=0||!String(e.name||"").trim())continue;
  const person=identity(team,e,sequence++),row=rows.get(person.id)||{...person,yellow:0,red:0};
  row[e.type]+=count;rows.set(person.id,row);
 }}
 return [...rows.values()];
}

export function eventOverview(matches){
 let goals=0,ownGoals=0,assists=0,yellow=0,red=0,unlinked=0,review=0;
 for(const m of matches){if(m.status!=="finished")continue;let home=0,away=0;
 for(const [list,kind] of [[m.scorers||[],"goal"],[m.assists||[],"assist"],[m.cards||[],"card"]]){
  for(const e of list){
   if(![m.homeTeamId,m.awayTeamId].includes(e.teamId))continue;
   const count=kind==="goal"?e.goals??1:e.quantity??1;if(!Number.isSafeInteger(count)||count<=0)continue;
   if(!e.playerId)unlinked+=count;
   if(kind==="goal"){
    const own=["og","own_goal","own goal","phản lưới","phản lưới nhà"].includes(String(e.goalType||"").toLowerCase());
    if(own)ownGoals+=count;else goals+=count;
    if(own?e.teamId===m.awayTeamId:e.teamId===m.homeTeamId)home+=count;else away+=count;
   }else if(kind==="assist")assists+=count;else if(e.type==="yellow")yellow+=count;else if(e.type==="red")red+=count;
  }
 }
 if(m.needsReview||home!==m.homeScore||away!==m.awayScore)review++;
 }
 return {goals,ownGoals,assists,yellow,red,unlinked,review};
}
