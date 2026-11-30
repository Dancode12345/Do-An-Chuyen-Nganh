import { readFile } from "node:fs/promises";
import { createPool } from "../server/db.mjs";
const pool = createPool();
let client;
try {
  client = await pool.connect();
  const sql = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
  await client.query("BEGIN");
  await client.query(sql);
  await client.query("COMMIT");
  console.log("Đã khởi tạo cơ sở dữ liệu PostgreSQL (14 bảng).");
} catch (error) {
  if (client) await client.query("ROLLBACK").catch(() => {});
  console.error("Khởi tạo thất bại:", error.message);
  process.exitCode = 1;
} finally {
  client?.release();
  await pool.end();
}
