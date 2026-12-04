import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';

const mime = new Map(Object.entries({
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8', '.xml':'application/xml; charset=utf-8', '.txt':'text/plain; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.webp':'image/webp', '.gif':'image/gif', '.ico':'image/x-icon', '.woff':'font/woff', '.woff2':'font/woff2', '.mp4':'video/mp4', '.webm':'video/webm'
}));
function reject(res,status){
  res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});
  res.end(status===404?'Not found':status===405?'Method not allowed':'Bad request');
}
function byteRange(value,size){
  if(typeof value!=='string')return null;
  const m=/^bytes=(\d*)-(\d*)$/.exec(value);
  if(!m||(!m[1]&&!m[2])||size===0)return false;
  let start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  let end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return false;
  return {start,end};
}
export async function createProductionServer({dist,handleApi}){
  const root=await realpath(dist);
  if(!(await stat(resolve(root,'index.html'))).isFile())throw Error('Build output missing index.html. Run npm run build.');
  return createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    try{
      await handleApi(req,res,async()=>{
        if(req.method!=='GET'&&req.method!=='HEAD'){
          res.setHeader('Allow','GET, HEAD');return reject(res,405);
        }
        let pathname;
        try{pathname=decodeURIComponent((req.url||'/').split('?')[0]);}catch{return reject(res,400);}
        if(!pathname.startsWith('/')||pathname.startsWith('//')||/[\\\x00-\x1f\x7f]/.test(pathname)||pathname.split('/').some(part=>part.startsWith('.')))return reject(res,400);
        const assetPath=pathname==='/players/k8tn.mp4'?'/players/HLTNK8.mp4':pathname;
        const requested=resolve(root,'.'+(assetPath==='/'?'/index.html':assetPath));
        const type=mime.get(extname(requested).toLowerCase());
        if(!type||!requested.startsWith(root+sep))return reject(res,404);
        let file,info;
        try{file=await realpath(requested);if(!file.startsWith(root+sep))return reject(res,404);info=await stat(file);}catch(e){if(['ENOENT','ENOTDIR','EACCES'].includes(e.code))return reject(res,404);throw e;}
        if(!info.isFile())return reject(res,404);
        const range=byteRange(req.headers.range,info.size);
        res.setHeader('Content-Type',type);
        res.setHeader('Cache-Control',extname(file)==='.html'?'no-cache':'public, max-age=300');
        res.setHeader('Accept-Ranges','bytes');
        if(range===false){res.writeHead(416,{'Content-Range':`bytes */${info.size}`});return res.end();}
        res.statusCode=range?206:200;
        if(range)res.setHeader('Content-Range',`bytes ${range.start}-${range.end}/${info.size}`);
        res.setHeader('Content-Length',range?range.end-range.start+1:info.size);
        if(req.method==='HEAD'||!info.size)return res.end();
        await pipeline(createReadStream(file,range||{}),res);
      });
    }catch(error){
      console.error('HTTP request failed:',error?.code||error?.name||'Error');
      if(!res.headersSent&&!res.destroyed){res.statusCode=500;res.end('Internal server error');}
      else if(!res.writableEnded)res.destroy();
    }
  });
}
