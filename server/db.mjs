import pg from "pg";
const { Pool } = pg;

export function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Thiếu DATABASE_URL.");
  const pool = new Pool({ connectionString, max: 3, connectionTimeoutMillis: 10000, idleTimeoutMillis: 10000, statement_timeout: 15000 });
  pool.on("error", () => console.error("Kết nối PostgreSQL nhàn rỗi bị gián đoạn."));
  return pool;
}

let sharedPool;
export function getPool() {
  return sharedPool ??= createPool();
}
export async function closePool() {
  if (sharedPool) {
    const pool = sharedPool;
    sharedPool = undefined;
    await pool.end();
  }
}
