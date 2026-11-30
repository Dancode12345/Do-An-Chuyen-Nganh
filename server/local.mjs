import { createServer } from "node:http";
import { createApiHandler,json } from "./http.mjs";
import { closePool } from "./db.mjs";
import { createAuthHandler } from "./auth-http.mjs";

const routes=new Map([
  ["/api/status",createApiHandler("status")],
  ["/api/tournaments",createApiHandler("tournaments")],
  ["/api/tournament",createApiHandler("tournament")],
  ["/api/auth",createAuthHandler("auth")],
  ["/api/manage",createAuthHandler("manage")]
]);
const server=createServer((req,res)=>{
  const path=new URL(req.url||"/","http://localhost").pathname.replace(/\/$/,"");
  const handler=routes.get(path);
  if(!handler)return json(res,404,{ok:false,error:"API không tồn tại."});
  handler(req,res).catch(()=>{
    if(!res.headersSent)json(res,500,{ok:false,error:"Lỗi máy chủ."});
    else res.end();
  });
});
server.on("error",error=>{console.error("Không thể mở cổng 3001:",error.code||error.message);process.exitCode=1;});
server.listen(3001,"127.0.0.1",()=>console.log("Football API: http://127.0.0.1:3001"));
async function shutdown(){
  server.close();
  await closePool().catch(()=>{});
}
process.once("SIGINT",shutdown);
process.once("SIGTERM",shutdown);
