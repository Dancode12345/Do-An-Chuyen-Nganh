import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { createLocalApiMiddleware } from "./server/local-handler.mjs";
import { closePool } from "./server/db.mjs";

function localFootballApi() {
  function install(server) {
    // Load only on local serve/preview, not during the production build.
    // DATABASE_URL remains server-side; never use a VITE_ prefix for it.
    const envFile = resolve(server.config.root, ".env.local");
    if (existsSync(envFile)) loadEnvFile(envFile);
    if (!process.env.DATABASE_URL) {
      server.config.logger.warn("Chưa có DATABASE_URL. Cấu hình trong .env.local để sử dụng API PostgreSQL.");
    }
    const api = createLocalApiMiddleware();
    server.middlewares.use((req, res, next) => {
      void api(req, res, next).catch(next);
    });
    server.httpServer?.once("close", () => {
      void closePool().catch(() => {});
    });
  }
  return {
    name: "football-local-api",
    configureServer: install,
    configurePreviewServer: install
  };
}

export default defineConfig({
  plugins: [react(), localFootballApi()],
  base: "./",
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  preview: { host: "127.0.0.1", strictPort: true }
});
