import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {initialize,pool,getStore,getDatabase} from './storage.mjs';
if(!process.env.SITE_PASSWORD?.trim() || !process.env.SESSION_SECRET || !process.env.DATABASE_URL)throw Error('Required private application configuration missing');
process.env.CONTEXT ||= 'production';
await initialize();
const {default:api}=await import('./api.mjs');
const root=path.resolve(fileURLToPath(new URL('../platform/public/',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const server=http.createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/healthz'){await pool.query('SELECT 1');res.writeHead(200,{'Content-Type':'application/json'});res.end('{"ok":true,"host":"railway"}');return;}
 if(url.pathname.startsWith('/api/')){
 const chunks=[];let bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>65536){res.writeHead(413);res.end();return;}chunks.push(chunk);}
 const request=new Request(url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})});
 const response=await api(request,{deploy:{context:process.env.CONTEXT}});
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
 }
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
 const rel=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);const target=path.resolve(root,'.'+rel);
 if(!target.startsWith(root+path.sep)&&target!==path.join(root,'index.html')){res.writeHead(403);res.end();return;}
 let body;try{body=await fs.readFile(target);}catch{res.writeHead(404);res.end('Not found');return;}
 res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:body);
 }catch(e){console.error('Request failed',e.code||e.name);res.writeHead(500,{'Content-Type':'application/json'});res.end('{"ok":false,"error":"Service unavailable"}');}
});
server.listen(Number(process.env.PORT||4055),'0.0.0.0',()=>console.log('STMR Railway server ready'));
let timer,busy=false;
if(process.env.PAPER_MONITOR_ENABLED==='true'){
 const {createRuntime}=await import('../platform/lib/runtime.js');
 const {runTick}=await import('../platform/lib/paperTracker.js');
 const runtimes=['spot','futures'].map(market=>createRuntime(process.env.CONTEXT,{getStore,getDatabase,market}));
 const tick=async()=>{if(busy)return;busy=true;try{
  // Sequential bounded markets: no simultaneous bursts, independent leases and journals.
  for(const rt of runtimes){try{
   const result=await runTick({store:rt.getPaperStore(),env:rt.paperEnv,market:rt.market,getSignals:()=>rt.getFreshCache(),fetch1m:rt.fetch1m,fetch1s:rt.fetch1s,owner:'railway-'+process.pid+'-'+rt.market});
   console.log('Demo monitor',rt.market,result.status||result.reason);
  }catch(e){console.error('Monitor failed',rt.market,e.code||e.name);}}
 }finally{busy=false;}};
 timer=setInterval(tick,300000);
}
async function close(){clearInterval(timer);server.close(async()=>{await pool.end();process.exit(0);});}
process.on('SIGTERM',close);process.on('SIGINT',close);
