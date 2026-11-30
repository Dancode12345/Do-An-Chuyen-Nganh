import { buildTournamentPayload } from "./tournament-payload.mjs";

const tournamentColumns = "id,name,season,organizer,venue,format,status,is_demo,starts_on::text,ends_on::text,champion_team_id,registration_online";
export async function listTournaments(pool) {
  const {rows} = await pool.query(`SELECT ${tournamentColumns} FROM tournaments WHERE is_published = true ORDER BY created_at DESC,id`);
  return rows.map(t=>({id:t.id,name:t.name,season:t.season,organizer:t.organizer,venue:t.venue,format:t.format,status:t.status,isDemo:t.is_demo,startsOn:t.starts_on,endsOn:t.ends_on}));
}
export async function loadTournament(pool,id) {
  const client=await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const {rows:[tournament]}=await client.query(`SELECT ${tournamentColumns} FROM tournaments WHERE id=$1 AND is_published=true`,[id]);
    if(!tournament){await client.query("COMMIT");return null;}
    const queries={
      groups:"SELECT code,name FROM tournament_groups WHERE tournament_id=$1 ORDER BY code",
      teams:"SELECT id,name,short_name,logo,color,group_code,status FROM teams WHERE tournament_id=$1 AND status IN ('approved','withdrawn') ORDER BY group_code NULLS LAST,created_at,id",
      players:"SELECT p.id,p.team_id,p.name,p.jersey_number,p.position FROM players p JOIN teams t ON t.tournament_id=p.tournament_id AND t.id=p.team_id WHERE p.tournament_id=$1 AND t.status IN ('approved','withdrawn') ORDER BY p.team_id,p.jersey_number",
      matches:"SELECT m.id,m.stage,m.group_code,m.round_name,m.leg,m.home_team_id,m.away_team_id,m.kickoff,m.venue,m.status,m.home_score,m.away_score,m.winner_team_id,m.home_penalties,m.away_penalties,m.hot,m.star_name,m.star_team,m.star_image,m.highlight_video,m.highlight_poster,m.needs_review FROM matches m JOIN teams h ON h.tournament_id=m.tournament_id AND h.id=m.home_team_id JOIN teams a ON a.tournament_id=m.tournament_id AND a.id=m.away_team_id WHERE m.tournament_id=$1 AND h.status IN ('approved','withdrawn') AND a.status IN ('approved','withdrawn') ORDER BY m.kickoff NULLS LAST,m.id",
      events:"SELECT id,match_id,team_id,player_id,recorded_name,jersey_number,minute,event_kind,quantity,source FROM match_events WHERE tournament_id=$1 ORDER BY created_at,id",
      news:"SELECT id,title,content,category,image_url,video_url,to_char(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh','YYYY-MM-DD') AS created_date FROM news WHERE tournament_id=$1 AND is_published=true ORDER BY created_at DESC,id",
      regulations:"SELECT id,title,content FROM regulations WHERE tournament_id=$1 ORDER BY sort_order,id"
    };
    const data={tournament};
    for(const [key,sql] of Object.entries(queries)){
      data[key]=(await client.query(sql,[id])).rows;
    }
    const payload=buildTournamentPayload(data);
    await client.query("COMMIT");
    return payload;
  } catch(error) {
    await client.query("ROLLBACK").catch(()=>{});
    throw error;
  } finally {
    client.release();
  }
}
