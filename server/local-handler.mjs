import { createApiHandler, json } from "./http.mjs";
import { createAuthHandler } from "./auth-http.mjs";
import { createRegistrationHandler } from "./registration.mjs";
import { createMediaHandler } from "./media.mjs";

export function createLocalApiMiddleware(routes = new Map([
  ["/api/status", createApiHandler("status")],
  ["/api/tournaments", createApiHandler("tournaments")],
  ["/api/tournament", createApiHandler("tournament")],
  ["/api/auth", createAuthHandler("auth")],
  ["/api/manage", createAuthHandler("manage")],
  ["/api/register", createRegistrationHandler()],
  ["/api/media", createMediaHandler()]
])) {
  return async (req, res, next) => {
    let path;
    try {
      path = new URL(req.url || "/", "http://localhost").pathname.replace(/\/$/, "");
    } catch {
      return json(res, 400, {ok:false,error:"Đường dẫn không hợp lệ."});
    }
    if (path !== "/api" && !path.startsWith("/api/")) return next();
    const handler = routes.get(path);
    if (!handler) return json(res, 404, {ok:false,error:"API không tồn tại."});
    try {
      // Keep the original URL, query, method, headers, and request body intact.
      await handler(req, res);
    } catch {
      if (!res.headersSent) json(res, 500, {ok:false,error:"Lỗi máy chủ."});
      else if (!res.writableEnded) res.end();
    }
  };
}
