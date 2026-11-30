import { createPool } from "../server/db.mjs";
const pool = createPool();
try {
  const { rows } = await pool.query(`SELECT
    (SELECT count(*)::int FROM tournaments) AS tournaments,
    (SELECT count(*)::int FROM teams) AS teams,
    (SELECT count(*)::int FROM players) AS players,
    (SELECT count(*)::int FROM matches) AS matches,
    (SELECT count(*)::int FROM match_events) AS match_events,
    (SELECT count(*)::int FROM news) AS news,
    (SELECT count(*)::int FROM regulations) AS regulations,
    (SELECT count(*)::int FROM users) AS users`);
  console.log("Kết nối PostgreSQL thành công.");
  console.table(rows);
} catch (error) {
  console.error("Kiểm tra cơ sở dữ liệu thất bại:",error.message);
  process.exitCode = 1;
} finally { await pool.end(); }
