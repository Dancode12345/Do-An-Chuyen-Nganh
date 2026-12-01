import { fileURLToPath } from 'node:url';
import { loadEnvFile } from 'node:process';
import { existsSync } from 'node:fs';
import { createProductionServer } from './production-http.mjs';
import { createLocalApiMiddleware } from './local-handler.mjs';
import { closePool } from './db.mjs';

const envFile=fileURLToPath(new URL('../.env.local',import.meta.url));
if(!process.env.RENDER&&!process.env.DATABASE_URL&&existsSync(envFile))loadEnvFile(envFile);
if(!process.env.DATABASE_URL){
  console.error('Missing DATABASE_URL. Set it in Render Environment Variables or .env.local.');
  process.exit(1);
}
const port=Number(process.env.PORT||3000);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT.');
const host=process.env.RENDER||process.env.PORT?'0.0.0.0':'127.0.0.1';
const server=await createProductionServer({dist:fileURLToPath(new URL('../dist/',import.meta.url)),handleApi:createLocalApiMiddleware()});
server.on('error',e=>{console.error('Server startup failed:',e.code||e.name);process.exitCode=1;});
server.listen(port,host,()=>console.log('Football web service listening on '+host+':'+port));
let stopping=false;
function shutdown(){
  if(stopping)return;
  stopping=true;
  const timer=setTimeout(()=>process.exit(1),25000);timer.unref();
  server.close(async()=>{try{await closePool();}finally{clearTimeout(timer);}});
}
process.once('SIGINT',shutdown);
process.once('SIGTERM',shutdown);
