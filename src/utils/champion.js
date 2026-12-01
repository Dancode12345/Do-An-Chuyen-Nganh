import {teamProfile} from "./team-profile.js";
import {calculateScorers,isScore} from "./standings.js";

export function championSummary(tournament,teams,matches){
 if(tournament?.status!=="completed"||!tournament.championTeamId)return null;
 const champion=teams.find(t=>t.id===tournament.championTeamId);
 if(!champion)return null;
 const stats=teamProfile(champion,matches);
 const finals=matches.filter(m=>m.stage==="knockout"&&m.round==="Chung kết"&&m.status==="finished"&&m.winnerTeamId===champion.id&&[m.homeTeamId,m.awayTeamId].includes(champion.id)&&isScore(m.homeScore)&&isScore(m.awayScore));
 const final=finals.length===1?finals[0]:null;
 const opponent=final?teams.find(t=>t.id===(final.homeTeamId===champion.id?final.awayTeamId:final.homeTeamId)):null;
 const scorers=calculateScorers(teams,matches);
 const leaders=scorers.length?scorers.filter(p=>p.goals===scorers[0].goals):[];
 return {champion,stats,final,opponent,leaders,needsReview:matches.some(m=>m.status==="finished"&&m.needsReview)};
}
