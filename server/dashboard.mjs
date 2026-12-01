import { HttpError } from "./auth.mjs";

// One read-only statement: all aggregates and lists share one snapshot and
// the same active-account / tournament membership predicate.
export const dashboardSql = `
WITH permitted AS (
 SELECT t.id,t.status,t.format,t.is_published,t.is_demo,t.registration_online,t.champion_team_id,to_jsonb(t)->'competition_profile' AS competition_profile
 FROM tournaments t
 WHERE t.id=$1 AND EXISTS(
  SELECT 1 FROM users u WHERE u.id=$2::uuid AND u.is_active=true AND u.role=$3
   AND (u.role='admin' OR EXISTS(
    SELECT 1 FROM tournament_memberships tm WHERE tm.tournament_id=t.id AND tm.user_id=u.id
   ))
 )
)
SELECT t.id AS "tournamentId",t.status,t.format,t.is_published AS "isPublished",
 t.is_demo AS "isDemo",t.registration_online AS "registrationOnline",now() AS "asOf",
 champion.name AS "championName",champion.logo AS "championLogo",
 jsonb_build_object(
  'teams',tc.total,'approved',tc.approved,'pending',tc.pending,'withdrawn',tc.withdrawn,
  'rejected',tc.rejected,'withoutPlayers',tc.without_players,'understrength',tc.understrength,'ungrouped',tc.ungrouped,
  'pendingReports',(SELECT count(*)::int FROM match_reports r WHERE r.tournament_id=t.id AND r.status='pending'),
  'unassignedMatches',(SELECT count(*)::int FROM matches m WHERE m.tournament_id=t.id AND m.status IN ('scheduled','live') AND NOT EXISTS(SELECT 1 FROM referee_assignments a WHERE a.tournament_id=m.tournament_id AND a.match_id=m.id)),
  'players',(SELECT count(*)::int FROM players p WHERE p.tournament_id=t.id),
  'groups',(SELECT count(*)::int FROM tournament_groups g WHERE g.tournament_id=t.id),
  'matches',mc.total,'finished',mc.finished,'live',mc.live,'upcoming',mc.upcoming,
  'overdue',mc.overdue,'undated',mc.undated,'needsReview',mc.needs_review,'goals',mc.goals,
  'news',nc.total,'publishedNews',nc.published,'draftNews',nc.total-nc.published,
  'regulations',(SELECT count(*)::int FROM regulations r WHERE r.tournament_id=t.id)
 ) AS counts,
 COALESCE((SELECT jsonb_agg(to_jsonb(x) ORDER BY (x.status='live') DESC,x.kickoff NULLS LAST,x.id)
 FROM (
  SELECT m.id,m.status,m.kickoff,m.round_name AS round,m.venue,
    h.name AS "homeName",a.name AS "awayName",m.home_score AS "homeScore",m.away_score AS "awayScore"
  FROM matches m JOIN teams h ON h.tournament_id=m.tournament_id AND h.id=m.home_team_id
  JOIN teams a ON a.tournament_id=m.tournament_id AND a.id=m.away_team_id
  WHERE m.tournament_id=t.id AND (m.status='live' OR (m.status='scheduled' AND m.kickoff>=now()))
  ORDER BY (m.status='live') DESC,m.kickoff NULLS LAST,m.id LIMIT 6
 ) x),'[]'::jsonb) AS "nextMatches",
 COALESCE((SELECT jsonb_agg(to_jsonb(x) ORDER BY x."createdAt" DESC,x.sequence DESC)
 FROM (
  SELECT l.id::text AS id,l.id AS sequence,l.action,l.created_at AS "createdAt",u.display_name AS actor
  FROM audit_logs l LEFT JOIN users u ON u.id=l.user_id
  WHERE l.tournament_id=t.id ORDER BY l.created_at DESC,l.id DESC LIMIT 8
 ) x),'[]'::jsonb) AS activity
FROM permitted t
LEFT JOIN teams champion ON champion.tournament_id=t.id AND champion.id=t.champion_team_id
CROSS JOIN LATERAL (
 SELECT count(*)::int AS total,
  count(*) FILTER (WHERE x.status='approved')::int AS approved,
  count(*) FILTER (WHERE x.status='pending')::int AS pending,
  count(*) FILTER (WHERE x.status='withdrawn')::int AS withdrawn,
  count(*) FILTER (WHERE x.status='rejected')::int AS rejected,
  count(*) FILTER (WHERE x.status='approved' AND x.group_code IS NULL)::int AS ungrouped,
  count(*) FILTER (WHERE x.status='approved' AND NOT EXISTS(
   SELECT 1 FROM players p WHERE p.tournament_id=x.tournament_id AND p.team_id=x.id
  ))::int AS without_players,
  count(*) FILTER (WHERE x.status='approved' AND (SELECT count(*) FROM players p WHERE p.tournament_id=x.tournament_id AND p.team_id=x.id)<CASE WHEN t.competition_profile->>'playersPerSide' ~ '^[0-9]{1,2}
) tc
CROSS JOIN LATERAL (
 SELECT count(*)::int AS total,
  count(*) FILTER (WHERE status='finished')::int AS finished,
  count(*) FILTER (WHERE status='live')::int AS live,
  count(*) FILTER (WHERE status='scheduled' AND kickoff>=now())::int AS upcoming,
  count(*) FILTER (WHERE status='scheduled' AND kickoff<now())::int AS overdue,
  count(*) FILTER (WHERE status='scheduled' AND kickoff IS NULL)::int AS undated,
  count(*) FILTER (WHERE status='finished' AND needs_review)::int AS needs_review,
  COALESCE(sum(home_score::bigint+away_score::bigint) FILTER (WHERE status='finished'),0)::bigint AS goals
 FROM matches WHERE tournament_id=t.id
) mc
CROSS JOIN LATERAL (
 SELECT count(*)::int AS total,count(*) FILTER (WHERE is_published)::int AS published
 FROM news WHERE tournament_id=t.id
) nc
`;

export async function getTournamentDashboard(pool,user,id){
 if(typeof id!=="string"||!/^[-A-Za-z0-9_]{1,100}$/.test(id))throw new HttpError(400,"Mã giải đấu không hợp lệ.");
 const {rows:[row]}=await pool.query(dashboardSql,[id,user.id,user.role]);
 if(!row)throw new HttpError(403,"Bạn không có quyền quản lý giải đấu này.");
 // Expose no raw audit details, account identifiers, passwords or session data.
 return {...row,activity:row.activity.map(({id,action,createdAt,actor})=>({id,action,createdAt,actor}))};
}
 THEN (t.competition_profile->>'playersPerSide')::int ELSE 1 END)::int AS understrength
 FROM teams x WHERE x.tournament_id=t.id
) tc
CROSS JOIN LATERAL (
 SELECT count(*)::int AS total,
  count(*) FILTER (WHERE status='finished')::int AS finished,
  count(*) FILTER (WHERE status='live')::int AS live,
  count(*) FILTER (WHERE status='scheduled' AND kickoff>=now())::int AS upcoming,
  count(*) FILTER (WHERE status='scheduled' AND kickoff<now())::int AS overdue,
  count(*) FILTER (WHERE status='scheduled' AND kickoff IS NULL)::int AS undated,
  count(*) FILTER (WHERE status='finished' AND needs_review)::int AS needs_review,
  COALESCE(sum(home_score::bigint+away_score::bigint) FILTER (WHERE status='finished'),0)::bigint AS goals
 FROM matches WHERE tournament_id=t.id
) mc
CROSS JOIN LATERAL (
 SELECT count(*)::int AS total,count(*) FILTER (WHERE is_published)::int AS published
 FROM news WHERE tournament_id=t.id
) nc
`;

export async function getTournamentDashboard(pool,user,id){
 if(typeof id!=="string"||!/^[-A-Za-z0-9_]{1,100}$/.test(id))throw new HttpError(400,"Mã giải đấu không hợp lệ.");
 const {rows:[row]}=await pool.query(dashboardSql,[id,user.id,user.role]);
 if(!row)throw new HttpError(403,"Bạn không có quyền quản lý giải đấu này.");
 // Expose no raw audit details, account identifiers, passwords or session data.
 return {...row,activity:row.activity.map(({id,action,createdAt,actor})=>({id,action,createdAt,actor}))};
}
