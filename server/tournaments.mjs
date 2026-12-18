import { buildTournamentPayload } from "./tournament-payload.mjs";
import {readCompetitionProfile} from "../src/utils/competition-profile.js";

function mapPublicTournament(t){
  return {id:t.id,name:t.name,season:t.season,organizer:t.organizer,venue:t.venue,format:t.format,competitionProfile:readCompetitionProfile(t.competition_profile),status:t.status,isDemo:t.is_demo,startsOn:t.starts_on,endsOn:t.ends_on};
}
export async function listTournaments(pool) {
  const {rows}=await pool.query("SELECT id,name,season,organizer,venue,format,status,is_demo,starts_on::text AS starts_on,ends_on::text AS ends_on,champion_team_id,registration_online,to_jsonb(tournaments)->'competition_profile' AS competition_profile FROM tournaments WHERE is_published = true ORDER BY created_at DESC,id");
  return rows.map(mapPublicTournament);
}

// One statement snapshot. All projections are explicitly public; no cached
// unpublished data, pending team/contact data, or user/session data.
export const tournamentBundleSql = `WITH published AS (
 SELECT id,name,season,organizer,venue,format,status,is_demo,starts_on::text AS starts_on,ends_on::text AS ends_on,champion_team_id,registration_online,COALESCE((to_jsonb(tournaments)->>'max_teams')::int,32) AS max_teams,(SELECT count(*)::int FROM teams slot WHERE slot.tournament_id=tournaments.id AND slot.status IN ('pending','approved')) AS registered_teams,created_at,to_jsonb(tournaments)->'season_awards' AS season_awards,to_jsonb(tournaments)->'competition_profile' AS competition_profile FROM tournaments WHERE is_published=true
), selected AS (
 SELECT * FROM published
 WHERE (NOT $2::boolean OR id=$1::text)
 ORDER BY (id IS NOT DISTINCT FROM $1::text) DESC,created_at DESC,id LIMIT 1
), public_teams AS (
 SELECT t.tournament_id,t.id,t.name,t.short_name,t.logo,t.color,t.group_code,t.status,t.created_at
 FROM teams t JOIN selected s ON s.id=t.tournament_id
 WHERE t.status IN ('approved','withdrawn')
), public_matches AS (
 SELECT m.tournament_id,m.id,m.stage,m.group_code,m.round_name,m.leg,m.home_team_id,m.away_team_id,
 m.kickoff,m.venue,m.status,m.home_score,m.away_score,m.winner_team_id,m.home_penalties,m.away_penalties,
 m.hot,m.star_name,m.star_team,m.star_image,m.highlight_video,m.highlight_poster,m.needs_review
 FROM matches m JOIN selected s ON s.id=m.tournament_id
 JOIN public_teams h ON h.tournament_id=m.tournament_id AND h.id=m.home_team_id
 JOIN public_teams a ON a.tournament_id=m.tournament_id AND a.id=m.away_team_id
)
SELECT
 COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.created_at DESC,p.id) FROM published p),'[]'::jsonb) AS tournaments,
 (SELECT to_jsonb(s) FROM selected s) AS tournament,
 COALESCE((SELECT jsonb_agg(to_jsonb(g) ORDER BY g.code)
 FROM (SELECT g.code,g.name FROM tournament_groups g JOIN selected s ON s.id=g.tournament_id) g),'[]'::jsonb) AS groups,
 COALESCE((SELECT jsonb_agg(to_jsonb(t) ORDER BY t.group_code NULLS LAST,t.created_at,t.id) FROM public_teams t),'[]'::jsonb) AS teams,
 COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.team_id,p.jersey_number)
 FROM (SELECT p.id,p.team_id,p.name,p.jersey_number,p.position,to_jsonb(p)->>'avatar_url' AS avatar_url FROM players p
 JOIN public_teams t ON t.tournament_id=p.tournament_id AND t.id=p.team_id) p),'[]'::jsonb) AS players,
 COALESCE((SELECT jsonb_agg(to_jsonb(m) ORDER BY m.kickoff NULLS LAST,m.id) FROM public_matches m),'[]'::jsonb) AS matches,
 COALESCE((SELECT jsonb_agg(to_jsonb(e) ORDER BY e.created_at,e.id)
 FROM (SELECT e.id,e.match_id,e.team_id,e.player_id,e.recorded_name,e.jersey_number,e.minute,e.event_kind,e.quantity,e.source,e.created_at
 FROM match_events e JOIN public_matches m ON m.tournament_id=e.tournament_id AND m.id=e.match_id) e),'[]'::jsonb) AS events,
 COALESCE((SELECT jsonb_agg(to_jsonb(n) ORDER BY n.created_at DESC,n.id)
 FROM (SELECT n.id,n.title,n.content,n.category,n.image_url,n.video_url,n.created_at,
 to_char(n.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh','YYYY-MM-DD') AS created_date
 FROM news n JOIN selected s ON s.id=n.tournament_id WHERE n.is_published=true) n),'[]'::jsonb) AS news,
 COALESCE((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.sort_order,r.id)
 FROM (SELECT r.id,r.title,r.content,r.sort_order FROM regulations r JOIN selected s ON s.id=r.tournament_id) r),'[]'::jsonb) AS regulations`;

async function readBundle(pool,preferred,exact){
  const {rows:[row]}=await pool.query(tournamentBundleSql,[preferred||null,exact]);
  return {tournaments:row.tournaments.map(mapPublicTournament),selectedId:row.tournament?.id??null,data:row.tournament?buildTournamentPayload(row):null};
}
export async function loadTournamentBundle(pool,preferred=null){
  return readBundle(pool,preferred,false);
}
export async function loadTournament(pool,id){
  return (await readBundle(pool,id,true)).data;
}
