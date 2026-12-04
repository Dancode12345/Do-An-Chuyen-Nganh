import { createServer } from "node:http";
import { json } from "./http.mjs";
import { closePool } from "./db.mjs";
import { createLocalApiMiddleware } from "./local-handler.mjs";

// Optional standalone API for debugging only; npm run dev no longer requires it.
const handleApi = createLocalApiMiddleware();
const server = createServer((req,res)=>{
  void handleApi(req,res,()=>json(res,404,{ok:false,error:"API không tồn tại."}));
});
server.on("error",error=>{
  console.error("Không thể mở cổng 3001:",error.code||error.message);
  process.exitCode=1;
});
server.listen(3001,"127.0.0.1",()=>console.log("Football API: http://127.0.0.1:3001"));
async function shutdown(){
  server.close();
  await closePool().catch(()=>{});
}
process.once("SIGINT",shutdown);
process.once("SIGTERM",shutdown);
