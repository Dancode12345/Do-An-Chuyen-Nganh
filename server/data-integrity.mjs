// Read-only integrity analysis of one consistent tournament snapshot.
export function auditTournamentIntegrity({tournament,teams=[],players=[],matches=[],events=[]}){
 const issues=[],add=(severity,code,detail={})=>issues.push({severity,code,...detail});
 const teamMap=new Map(teams.map(t=>[t.id,t])),playerMap=new Map(players.map(p=>[p.id,p])),matchMap=new Map(matches.map(m=>[m.id,m])),byMatch=new Map(),shirts=new Set(),slots=new Set(),venues=new Set(),eventIds=new Set();
 const counts={teams:teams.length,approvedTeams:teams.filter(t=>t.status==="approved").length,players:players.length,matches:matches.length,finished:0,scoreGoals:0,recordedGoals:0,ownGoals:0,identifiedGoals:0,assists:0,yellow:0,red:0};
 const score=v=>Number.isSafeInteger(v)&&v>=0,personalGoals=new Map();
 for(const [kind,rows] of [["team",teams],["player",players],["match",matches],["event",events]]){
  if(rows.some(x=>x.tournament_id!=null&&x.tournament_id!==tournament.id))add("error","cross_tournament_row",{kind});
  if(kind!=="event"&&new Set(rows.map(x=>x.id)).size!==rows.length)add("error","duplicate_id",{kind});
 }
 for(const p of players){
  const k=JSON.stringify([p.team_id,p.jersey_number]);
  if(!teamMap.has(p.team_id)||!Number.isInteger(p.jersey_number)||p.jersey_number<1||p.jersey_number>99)add("error","invalid_roster",{playerId:p.id});
  if(shirts.has(k))add("error","duplicate_jersey",{playerId:p.id,teamId:p.team_id});
  shirts.add(k);
 }
 for(const e of events){
  const d={matchId:e.match_id,eventId:e.id},m=matchMap.get(e.match_id);
  if(eventIds.has(e.id)){add("error","duplicate_event",d);continue;}eventIds.add(e.id);
  if(!m||![m.home_team_id,m.away_team_id].includes(e.team_id)){add("error","invalid_event_team_or_match",d);continue;}
  if(!["goal","own_goal","assist","yellow","red"].includes(e.event_kind)||!Number.isSafeInteger(e.quantity)||e.quantity<1){add("error","invalid_event",d);continue;}
  if(e.minute!=null&&(!Number.isInteger(e.minute)||e.minute<0||e.minute>150))add("warning","event_minute_review",d);
  if(!byMatch.has(m.id))byMatch.set(m.id,[]);byMatch.get(m.id).push(e);
  if(m.status==="scheduled")add("error","event_before_match",d);
  const p=e.player_id?playerMap.get(e.player_id):null,linked=p&&p.team_id===e.team_id;
  if(e.player_id&&!linked)add("error","invalid_player_reference",d);
  else if(!e.player_id)add(m.status==="finished"&&e.event_kind==="goal"?"error":"warning","unlinked_event",d);
  else if(p.jersey_number!==e.jersey_number||p.name!==e.recorded_name)add("warning","historical_identity_differs",d);
  if(m.status==="finished"){
   if(e.event_kind==="goal"&&linked){counts.identifiedGoals+=e.quantity;personalGoals.set(p.id,(personalGoals.get(p.id)||0)+e.quantity);}
   if(e.event_kind==="assist")counts.assists+=e.quantity;
   if(e.event_kind==="yellow")counts.yellow+=e.quantity;
   if(e.event_kind==="red")counts.red+=e.quantity;
  }
 }
 const roundOrder=["Vòng 32 đội","Vòng 16 đội","Tứ kết","Bán kết","Chung kết"];
 const koRounds=new Map(),pairs=new Set();
 for(const m of matches){
  const d={matchId:m.id},h=teamMap.get(m.home_team_id),a=teamMap.get(m.away_team_id);
  if(!h||!a||m.home_team_id===m.away_team_id)add("error","invalid_participants",d);
  if([h,a].some(t=>t&&["pending","rejected"].includes(t.status)))add("error","unapproved_match_team",d);
  if(m.stage==="group"&&(!m.group_code||h?.group_code!==m.group_code||a?.group_code!==m.group_code))add("error","invalid_group",d);
  if(["group","league"].includes(m.stage)){
   const key=JSON.stringify([m.stage,...[m.home_team_id,m.away_team_id].sort(),m.leg??1]);if(pairs.has(key))add("error","duplicate_fixture",d);pairs.add(key);
  }
  if(m.stage==="knockout"){
   const index=roundOrder.indexOf(m.round_name);if(index>=0){if(!koRounds.has(index))koRounds.set(index,[]);koRounds.get(index).push(m);}else add("warning","unknown_knockout_round",d);
  }
  if(m.status==="scheduled"&&(m.home_score!=null||m.away_score!=null))add("error","scheduled_has_score",d);
  if(m.kickoff!=null){
   const time=Date.parse(m.kickoff);
   if(!Number.isFinite(time))add("error","invalid_kickoff",d);
   else{
    for(const id of [m.home_team_id,m.away_team_id]){const k=JSON.stringify([id,time]);if(slots.has(k))add("error","team_same_kickoff",{...d,teamId:id});slots.add(k);}
    const venue=String(m.venue||"").trim().normalize("NFC").toLocaleLowerCase("vi");
    if(venue){const k=JSON.stringify([venue,time]);if(venues.has(k))add("warning","venue_same_kickoff",d);venues.add(k);}
   }
  }
  if(m.status!=="finished")continue;
  counts.finished++;
  let home=0,away=0,homeAssists=0,awayAssists=0,homeOwn=0,awayOwn=0;
  for(const e of byMatch.get(m.id)||[]){
   if(e.event_kind==="assist"){if(e.team_id===m.home_team_id)homeAssists+=e.quantity;else awayAssists+=e.quantity;continue;}
   if(!["goal","own_goal"].includes(e.event_kind))continue;
   const homeGoal=e.event_kind==="goal"?e.team_id===m.home_team_id:e.team_id===m.away_team_id;
   if(homeGoal)home+=e.quantity;else away+=e.quantity;
   if(e.event_kind==="own_goal"){counts.ownGoals+=e.quantity;if(homeGoal)homeOwn+=e.quantity;else awayOwn+=e.quantity;}
  }
  counts.recordedGoals+=home+away;
  if(!score(m.home_score)||!score(m.away_score)){add("error","invalid_final_score",d);continue;}
  counts.scoreGoals+=m.home_score+m.away_score;
  if(home!==m.home_score||away!==m.away_score)add("error","score_event_mismatch",{...d,score:[m.home_score,m.away_score],events:[home,away]});
  if(homeAssists>m.home_score-homeOwn||awayAssists>m.away_score-awayOwn)add("warning","assist_count_review",d);
  if(m.needs_review)add("error","match_needs_review",d);
  if(m.stage==="knockout"){
   const tied=m.home_score===m.away_score,validPenalties=score(m.home_penalties)&&score(m.away_penalties)&&m.home_penalties!==m.away_penalties;
   const winner=tied?(validPenalties?(m.home_penalties>m.away_penalties?m.home_team_id:m.away_team_id):null):(m.home_score>m.away_score?m.home_team_id:m.away_team_id);
   if(!winner||winner!==m.winner_team_id||(!tied&&(m.home_penalties!=null||m.away_penalties!=null)))add("error","invalid_knockout_result",d);
  }else if(m.winner_team_id!=null||m.home_penalties!=null||m.away_penalties!=null)add("error","unexpected_penalties",d);
 }
 for(const [index,round] of koRounds){
  const next=koRounds.get(index+1);if(!next)continue;
  const winners=round.map(m=>m.status==="finished"?m.winner_team_id:null),participants=next.flatMap(m=>[m.home_team_id,m.away_team_id]);
  if(winners.some(id=>!id)||new Set(winners).size!==winners.length||JSON.stringify(winners.slice().sort())!==JSON.stringify(participants.slice().sort()))add("error","knockout_progression_mismatch",{round:roundOrder[index+1]});
 }
 if(tournament.status==="completed"){
  if(!tournament.champion_team_id||!teamMap.has(tournament.champion_team_id))add("error","missing_champion");
  if(!matches.length||counts.finished!==matches.length)add("error","completed_with_unfinished_matches");
  if(["knockout","group_knockout"].includes(tournament.format)){
   const finals=koRounds.get(4)||[];
   if(finals.length!==1||finals[0].status!=="finished"||finals[0].winner_team_id!==tournament.champion_team_id)add("error","champion_final_mismatch");
  }
 }else if(tournament.champion_team_id)add("warning","champion_before_completion");
 const awards=tournament.season_awards||{},top=Array.isArray(awards.topScorerIds)?awards.topScorerIds:[];
 for(const [kind,id] of [["mvp",awards.mvpPlayerId],["goalkeeper",awards.goalkeeperPlayerId],...top.map(id=>["scorer",id])]){
  if(!id)continue;const p=playerMap.get(id);
  if(!p||teamMap.get(p.team_id)?.status!=="approved")add("error","award_ineligible_player",{kind,playerId:id});
  else if(kind==="goalkeeper"&&p.position!=="Thủ môn")add("error","award_wrong_position",{playerId:id});
 }
 if(top.length){
  const eligible=[...personalGoals].filter(([id])=>teamMap.get(playerMap.get(id)?.team_id)?.status==="approved"),max=Math.max(0,...eligible.map(([,n])=>n));
  const expected=eligible.filter(([,n])=>n===max&&n>0).map(([id])=>id).sort();
  if(!expected.length||JSON.stringify([...new Set(top)].sort())!==JSON.stringify(expected))add("error","award_scorer_mismatch");
  if(issues.some(i=>i.severity==="error"&&["score_event_mismatch","match_needs_review","unlinked_event","invalid_player_reference","invalid_event_team_or_match"].includes(i.code)))add("error","award_requires_review");
 }
 const errors=issues.filter(i=>i.severity==="error").length;
 return {tournamentId:tournament.id,isDemo:!!tournament.is_demo,counts,errors,warnings:issues.length-errors,issues};
}
