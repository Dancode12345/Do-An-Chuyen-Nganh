import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { request } from 'node:http';
import { createProductionServer } from '../server/production-http.mjs';

async function fixture(t){
  const dir=await mkdtemp(join(tmpdir(),'football-http-')),dist=join(dir,'dist');
  await mkdir(dist);await mkdir(join(dist,'assets'));
  await writeFile(join(dist,'index.html'),'<h1>Football</h1>');
  await writeFile(join(dist,'assets','app.js'),'console.log(1)');
  await writeFile(join(dist,'video.mp4'),'0123456789');
  await writeFile(join(dir,'secret.txt'),'PRIVATE');
  await writeFile(join(dist,'.env'),'SECRET');
  try{await symlink(join(dir,'secret.txt'),join(dist,'leak.txt'));}catch(e){if(!['EPERM','EACCES','ENOSYS'].includes(e.code))throw e;t.diagnostic('Symlink creation unavailable; traversal and missing-file checks still run.');}
  const server=await createProductionServer({dist,handleApi:async(req,res,next)=>{
    if(req.url.startsWith('/api/')){res.writeHead(req.url.startsWith('/api/status')?200:404,{'Content-Type':'application/json'});return res.end(JSON.stringify({api:true,url:req.url}));}
    return next();
  }});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true});});
  const port=server.address().port;
  return (path,options={})=>new Promise((resolve,reject)=>{
    const req=request({host:'127.0.0.1',port,path,...options},res=>{
      const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString()}));
    });req.on('error',reject);req.end();
  });
}
test('Serves built HTML, assets and HEAD; keeps API query and unknown routes',async t=>{
  const get=await fixture(t);
  const page=await get('/?tournament=demo');assert.equal(page.status,200);assert.match(page.body,/Football/);assert.equal(page.headers['cache-control'],'no-cache');assert.equal(page.headers['x-content-type-options'],'nosniff');
  const js=await get('/assets/app.js');assert.equal(js.status,200);assert.match(js.headers['content-type'],/javascript/);
  const head=await get('/',{method:'HEAD'});assert.equal(head.status,200);assert.equal(head.body,'');
  const api=await get('/api/status?id=a');assert.deepEqual(JSON.parse(api.body),{api:true,url:'/api/status?id=a'});
  assert.equal((await get('/api/missing')).status,404);assert.equal((await get('/missing.js')).status,404);assert.equal((await get('/',{method:'POST'})).status,405);
});
test('Rejects hidden files, traversal and symlinks escaping dist',async t=>{
  const get=await fixture(t);
  for(const path of ['/.env','/../secret.txt','/%2e%2e/secret.txt','/assets%5c..%5csecret.txt','/leak.txt','/%00.txt']){
    const r=await get(path);assert.ok([400,404].includes(r.status),path);assert.doesNotMatch(r.body,/PRIVATE|SECRET/);
  }
});
test('Supports byte ranges for video and rejects invalid ranges',async t=>{
  const get=await fixture(t);
  const part=await get('/video.mp4',{headers:{Range:'bytes=2-5'}});assert.equal(part.status,206);assert.equal(part.body,'2345');assert.equal(part.headers['content-range'],'bytes 2-5/10');
  const suffix=await get('/video.mp4',{headers:{Range:'bytes=-3'}});assert.equal(suffix.body,'789');
  const invalid=await get('/video.mp4',{headers:{Range:'bytes=20-'}});assert.equal(invalid.status,416);
});
