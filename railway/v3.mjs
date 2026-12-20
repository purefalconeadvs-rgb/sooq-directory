import {pool,getStore} from './storage.mjs';
import sim from '../platform/lib/v3.js';
import trial from '../platform/lib/trial.js';
import carry from '../platform/lib/carry.js';
const key=ctx=>'portfolio-v3-'+ctx;
const trialKey='trial-split-8', carryKey='trial-funding-8';
export async function readV3(ctx,market){
 const store=getStore(key(ctx));
 const primary=await store.get('journal')||sim.metrics();
 return sim.report(primary,market);
}
export async function readPerformance(ctx,market){
 const store=getStore(key(ctx));
 const [main,split,pairs]=await Promise.all([
  store.get('journal'),store.get(trialKey).catch(()=>null),store.get(carryKey).catch(()=>null)
 ]);
 const p=main||sim.metrics();
 return {...sim.report(p,market),
  trial:split?trial.trialReport(split,p,market):null,
  carry:pairs?carry.carryReport(pairs):null};
}

// Under the portfolio advisory lock. Each experiment owns its state and failures.
// Only the primary ledger is consulted for dashboard selection and signal eligibility.
export async function runLedgers(store,runtimes,now=Date.now()){
 const base=async()=>{
  const p=await store.get('journal')||sim.metrics();
  await sim.cycle(p,runtimes,now);
  await store.setJSON('journal',p);
  console.log('V3 saved',p.last,p.active.length,p.closed.length,JSON.stringify(p.skipped));
 };
 const split=async()=>{
  const p=await store.get(trialKey)||sim.metrics();
  await trial.runTrial(p,runtimes,now);
  await store.setJSON(trialKey,p);
 };
 const pairs=async()=>{
  const p=await store.get(carryKey)||carry.newCarry();
  if(await carry.runCarry(p,runtimes,now))await store.setJSON(carryKey,p);
 };
 const [main,a,b]=await Promise.allSettled([base(),split(),pairs()]);
 for(const [name,result] of [['trial',a],['funding',b]]){
  if(result.status==='rejected')console.error('Paper experiment unavailable',name,result.reason?.name);
 }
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
