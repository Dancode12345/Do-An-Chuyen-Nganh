import pg from "pg";
const { Pool } = pg;

export function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Thiếu DATABASE_URL trong .env.local. Hãy sao chép chuỗi kết nối từ Neon.");
  }
  return new Pool({ connectionString, max: 3, connectionTimeoutMillis: 10000 });
}

// Parameterized queries only. SSL settings are supplied by the Neon connection string.
