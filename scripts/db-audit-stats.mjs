import {createPool} from "../server/db.mjs";
const pool=createPool();let client;
try{
 client=await pool.connect();await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
 const {rows:summary}=await client.query(`SELECT t.id,t.name,t.is_demo,
 (SELECT count(*)::int FROM matches m WHERE m.tournament_id=t.id AND m.status='finished') AS finished,
 (SELECT coalesce(sum(m.home_score+m.away_score),0)::int FROM matches m WHERE m.tournament_id=t.id AND m.status='finished') AS score_goals,
 (SELECT coalesce(sum(e.quantity),0)::int FROM match_events e JOIN matches m ON m.tournament_id=e.tournament_id AND m.id=e.match_id WHERE e.tournament_id=t.id AND m.status='finished' AND e.event_kind IN ('goal','own_goal')) AS recorded_goals
 FROM tournaments t ORDER BY t.id`);
 const {rows:scoreIssues}=await client.query(`SELECT m.tournament_id,m.id,m.home_score,m.away_score,
 coalesce(sum(e.quantity) FILTER(WHERE (e.event_kind='goal' AND e.team_id=m.home_team_id) OR (e.event_kind='own_goal' AND e.team_id=m.away_team_id)),0)::int AS home_events,
 coalesce(sum(e.quantity) FILTER(WHERE (e.event_kind='goal' AND e.team_id=m.away_team_id) OR (e.event_kind='own_goal' AND e.team_id=m.home_team_id)),0)::int AS away_events
 FROM matches m LEFT JOIN match_events e ON e.tournament_id=m.tournament_id AND e.match_id=m.id WHERE m.status='finished' GROUP BY m.tournament_id,m.id,m.home_score,m.away_score
 HAVING m.home_score IS DISTINCT FROM coalesce(sum(e.quantity) FILTER(WHERE (e.event_kind='goal' AND e.team_id=m.home_team_id) OR (e.event_kind='own_goal' AND e.team_id=m.away_team_id)),0)::int OR m.away_score IS DISTINCT FROM coalesce(sum(e.quantity) FILTER(WHERE (e.event_kind='goal' AND e.team_id=m.away_team_id) OR (e.event_kind='own_goal' AND e.team_id=m.home_team_id)),0)::int`);
 const {rows:identityIssues}=await client.query(`SELECT e.tournament_id,e.match_id,e.id,e.event_kind,e.player_id,e.team_id,e.jersey_number AS recorded_number,p.jersey_number AS current_number,
 CASE WHEN p.id IS NULL THEN 'missing_player' ELSE 'historical_identity_differs' END AS issue
 FROM match_events e LEFT JOIN players p ON p.tournament_id=e.tournament_id AND p.team_id=e.team_id AND p.id=e.player_id
 WHERE e.player_id IS NOT NULL AND (p.id IS NULL OR e.jersey_number IS DISTINCT FROM p.jersey_number OR e.recorded_name IS DISTINCT FROM p.name)`);
 console.log("Tổng quan từng giải");console.table(summary);console.log("Trận có tỷ số lệch biên bản:",scoreIssues.length);console.table(scoreIssues);console.log("Thông tin sự kiện khác hồ sơ hiện tại (có thể là lịch sử hợp lệ):",identityIssues.length);console.table(identityIssues);
 await client.query("COMMIT");if(scoreIssues.length||identityIssues.some(e=>e.issue==="missing_player"))process.exitCode=1;
}catch(e){await client?.query("ROLLBACK").catch(()=>{});console.error("Audit failed:",e.message);process.exitCode=1;}finally{client?.release();await pool.end();}
