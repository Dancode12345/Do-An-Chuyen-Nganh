import test from "node:test";
import assert from "node:assert/strict";
import { createLocalApiMiddleware } from "../server/local-handler.mjs";

async function invoke(middleware,url,method="GET"){
 const req={url,method,headers:{host:"127.0.0.1:5173"}};
 const headers={};
 let nextCalls=0,body;
 const res={statusCode:200,headersSent:false,writableEnded:false,setHeader(k,v){headers[k]=v;},end(v){body=JSON.parse(v);this.headersSent=true;this.writableEnded=true;}};
 await middleware(req,res,()=>{nextCalls++;});
 return {status:res.statusCode,body,headers,nextCalls};
}
test("API tích hợp không chặn đường dẫn và tài nguyên giao diện Vite",async()=>{
 const handle=createLocalApiMiddleware();
 for(const path of ["/","/src/main.jsx","/assets/style.css","/api-example"]){
  const r=await invoke(handle,path);
  assert.equal(r.nextCalls,1);
  assert.equal(r.body,undefined);
 }
});
test("API tích hợp chuyển đúng đường dẫn và giữ nguyên query, phương thức, host",async()=>{
 const routes=new Map([["/api/manage",async(req,res)=>{
  res.end(JSON.stringify({url:req.url,method:req.method,host:req.headers.host}));
 }]]);
 const r=await invoke(createLocalApiMiddleware(routes),"/api/manage/?resource=roster&tournamentId=demo","POST");
 assert.deepEqual(r.body,{url:"/api/manage/?resource=roster&tournamentId=demo",method:"POST",host:"127.0.0.1:5173"});
 assert.equal(r.nextCalls,0);
});
test("API không tồn tại trả JSON 404 thay vì HTML frontend",async()=>{
 const handle=createLocalApiMiddleware();
 for(const path of ["/api","/api/","/api/not-found"]){
  const r=await invoke(handle,path);
  assert.equal(r.status,404);
  assert.equal(r.body.ok,false);
  assert.match(r.headers["Content-Type"],/application\/json/);
  assert.equal(r.nextCalls,0);
 }
});
test("API công khai vẫn từ chối ghi và mã giải sai qua máy chủ tích hợp",async()=>{
 const handle=createLocalApiMiddleware();
 assert.equal((await invoke(handle,"/api/tournaments","POST")).status,405);
 assert.equal((await invoke(handle,"/api/tournament?id=bad%20id")).status,400);
});
test("Lỗi bất ngờ từ API không làm lộ thông tin nội bộ",async()=>{
 const handle=createLocalApiMiddleware(new Map([["/api/status",async()=>{throw Error("private database credential");}]]));
 const r=await invoke(handle,"/api/status");
 assert.equal(r.status,500);
 assert.equal(r.body.ok,false);
 assert.ok(!JSON.stringify(r.body).includes("private database credential"));
});
