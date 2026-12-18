import {pool,getStore} from './storage.mjs';
import sim from '../platform/lib/v3.js';
const key=ctx=>'portfolio-v3-'+ctx;
export async function readV3(ctx,market){
 return sim.report(await getStore(key(ctx)).get('journal')||sim.metrics(),market);
}
export async function runV3(runtimes){
 const ctx=runtimes[0].ctx,c=await pool.connect();
 try{
  const {rows}=await c.query('SELECT pg_try_advisory_lock(7719283) AS locked');
  if(!rows[0].locked)return;
  const store=getStore(key(ctx)),p=await store.get('journal')||sim.metrics();
  await sim.cycle(p,runtimes);
  await store.setJSON('journal',p);
  console.log('V3 saved',p.last,p.active.length,p.closed.length,JSON.stringify(p.skipped));
 }finally{try{await c.query('SELECT pg_advisory_unlock(7719283)');}finally{c.release();}}
}
