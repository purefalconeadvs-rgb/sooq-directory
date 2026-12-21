import {pool,getStore} from './storage.mjs';
import sim from '../platform/lib/v3.js';
import fx from '../platform/lib/fxPaper.js';
const key=ctx=>'portfolio-v3-'+ctx;
const fxKey='forex-eurusd-10';
export async function readFX(ctx){
 const ledger=await getStore(key(ctx)).get(fxKey);
 return fx.view(ledger||fx.initial());
}
export async function readV3(ctx,market){
 const store=getStore(key(ctx));
 const primary=await store.get('journal')||sim.metrics();
 return sim.report(primary,market);
}
export async function readPerformance(ctx,market){
 // Pre-focus experiments are retained in storage, with no new scans or fills.
 return readV3(ctx,market);
}

// Under the portfolio advisory lock. Each experiment owns its state and failures.
// Only the primary ledger is consulted for dashboard selection and signal eligibility.
export async function runLedgers(store,runtimes,now=Date.now()){
 const base=async()=>{
  const p=await store.get('journal')||sim.metrics();
  if(p.assessmentVersion!==11){p.assessmentVersion=11;p.assessmentStartedAt=now;}
  await sim.cycle(p,runtimes,now);
  await store.setJSON('journal',p);
  console.log('V3 saved',p.last,p.active.length,p.closed.length,JSON.stringify(p.skipped));
 };
 const currency=async()=>{
  const p=await store.get(fxKey)||fx.initial();
  await fx.update(p,Date.now());
  await store.setJSON(fxKey,p);
  console.log('FX saved',p.last,p.active.length,p.closed.length,p.snapshot?.reason,p.snapshot?.signal?.selection?.reason||p.snapshot?.signal?.selection?.status||'no-signal');
 };
 const [main,forex]=await Promise.allSettled([base(),currency()]);
 if(forex.status==='rejected')console.error('FX cycle failed',forex.reason?.name);
 if(main.status==='rejected')throw main.reason;
}
export async function runV3(runtimes){
 const ctx=runtimes[0].ctx,c=await pool.connect();
 try{
  const {rows}=await c.query('SELECT pg_try_advisory_lock(7719283) AS locked');
  if(!rows[0].locked)return;
  await runLedgers(getStore(key(ctx)),runtimes);
 }finally{try{await c.query('SELECT pg_advisory_unlock(7719283)');}finally{c.release();}}
}
