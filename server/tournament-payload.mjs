import {readCompetitionProfile} from "../src/utils/competition-profile.js";
function emptyPlayerTotals(){return {goals:0,assists:0,yellowCards:0,redCards:0};}
function accumulatePlayerEvent(totalsByPlayer,event,match){
 const field={goal:"goals",assist:"assists",yellow:"yellowCards",red:"redCards"}[event.event_kind];
 if(!Object.hasOwn({goal:1,assist:1,yellow:1,red:1},event.event_kind)||!event.player_id||match?.status!=="finished"||![match.home_team_id,match.away_team_id].includes(event.team_id)||!Number.isSafeInteger(event.quantity)||event.quantity<=0)return;
 const key=JSON.stringify([event.team_id,event.player_id]);
 const totals=totalsByPlayer.get(key)||emptyPlayerTotals();
 totals[field]+=event.quantity;
 totalsByPlayer.set(key,totals);
}
export function buildTournamentPayload({tournament,groups=[],teams=[],players=[],matches=[],events=[],news=[],regulations=[]}) {
  const playerTotals = new Map();
  const matchMap = new Map(matches.map(m=>[m.id,m]));
  const eventMap = new Map();
  for(const e of events){
    if(!matchMap.has(e.match_id))continue;
    if(!eventMap.has(e.match_id))eventMap.set(e.match_id,[]);
    eventMap.get(e.match_id).push(e);
    accumulatePlayerEvent(playerTotals,e,matchMap.get(e.match_id));
  }
  const playerMap=new Map();
  for(const p of players){
    const totals=playerTotals.get(JSON.stringify([p.team_id,p.id]))||emptyPlayerTotals();
    if(!playerMap.has(p.team_id))playerMap.set(p.team_id,[]);
    playerMap.get(p.team_id).push({id:p.id,name:p.name,number:p.jersey_number,position:p.position,avatarUrl:typeof p.avatar_url==="string"?p.avatar_url:null,...totals});
  }
  const publicPlayerIds=new Set(players.filter(p=>teams.some(t=>t.id===p.team_id)).map(p=>p.id));
  const stored=tournament.status==="completed"&&tournament.season_awards&&typeof tournament.season_awards==="object"?tournament.season_awards:{};
  const seasonAwards={mvpPlayerId:publicPlayerIds.has(stored.mvpPlayerId)?stored.mvpPlayerId:null,goalkeeperPlayerId:publicPlayerIds.has(stored.goalkeeperPlayerId)?stored.goalkeeperPlayerId:null,topScorerIds:Array.isArray(stored.topScorerIds)?[...new Set(stored.topScorerIds.filter(id=>publicPlayerIds.has(id)))].slice(0,50):[]};
  return {
    tournament:{id:tournament.id,name:tournament.name,season:tournament.season,organizer:tournament.organizer,venue:tournament.venue,format:tournament.format,competitionProfile:readCompetitionProfile(tournament.competition_profile),status:tournament.status,isDemo:tournament.is_demo,startsOn:tournament.starts_on,endsOn:tournament.ends_on,championTeamId:tournament.champion_team_id,seasonAwards,maxTeams:tournament.max_teams??32,registeredTeams:tournament.registered_teams??0,registrationOnline:(tournament.registered_teams??0)<(tournament.max_teams??32)&&!!tournament.registration_online&&tournament.status==="registration"&&!tournament.is_demo&&matches.length===0},
    groups:groups.map(g=>({code:g.code,name:g.name})),
    teams:teams.map(t=>({id:t.id,name:t.name,shortName:t.short_name,logo:t.logo,color:t.color,group:t.group_code,status:t.status,players:playerMap.get(t.id)||[]})),
    matches:matches.map(m=>{
      const matchEvents=eventMap.get(m.id)||[];
      const person=e=>({id:e.id,playerId:e.player_id,name:e.recorded_name,number:e.jersey_number,teamId:e.team_id,minute:e.minute,source:e.source});
      return {id:m.id,stage:m.stage,group:m.group_code,round:m.round_name,leg:m.leg,homeTeamId:m.home_team_id,awayTeamId:m.away_team_id,kickoff:m.kickoff,venue:m.venue,status:m.status,homeScore:m.home_score,awayScore:m.away_score,winnerTeamId:m.winner_team_id,homePenalties:m.home_penalties,awayPenalties:m.away_penalties,hot:m.hot,needsReview:m.needs_review,
        scorers:matchEvents.filter(e=>["goal","own_goal"].includes(e.event_kind)).map(e=>({...person(e),goals:e.quantity,goalType:e.event_kind==="own_goal"?"OG":"Bàn"})),
        cards:matchEvents.filter(e=>["yellow","red"].includes(e.event_kind)).map(e=>({...person(e),type:e.event_kind,quantity:e.quantity})),
        assists:matchEvents.filter(e=>e.event_kind==="assist").map(e=>({...person(e),quantity:e.quantity})),
        starPlayer:m.star_name?{name:m.star_name,team:m.star_team,image:m.star_image}:null,
        highlightVideo:m.highlight_video,highlightPoster:m.highlight_poster};
    }),
    news:news.map(n=>({id:n.id,title:n.title,content:n.content,category:n.category,imageUrl:n.image_url,videoUrl:n.video_url,createdAt:n.created_date})),
    regulations:regulations.map(r=>({id:r.id,title:r.title,content:r.content}))
  };
}
