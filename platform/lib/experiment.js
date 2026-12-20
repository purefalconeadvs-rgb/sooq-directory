'use strict';
const {captureSignals,runTick}=require('./paperTracker');
const {PAPER_DEFAULTS}=require('./paper');
const VERSION='v2';
const POLICY=Object.freeze({capitalUsd:10000,riskPerTradeUsd:20,maxOpenRiskUsd:100,maxNotionalUsd:1000,minScore:80,cooldownMs:3600000});
const namespace=(ctx,market,variant='risk')=>variant==='legacy'?`${ctx}:${market}`:`${ctx}:${market}:v2:${variant}`;
const live=t=>['pending','open'].includes(t.status);
function selectSignals(signals,history,now=Date.now()){
 const active=history.filter(live);
 let notional=active.reduce((s,t)=>s+t.assumptions.notionalUsd,0);
 let risk=active.reduce((s,t)=>s+(t.assumptions.plannedRiskUsd||0),0);
 const bases=new Set(active.map(t=>t.baseAsset));
 const accepted=[],skipped={};const skip=r=>skipped[r]=(skipped[r]||0)+1;
 for(const s of signals){
  if(!['LONG','SHORT'].includes(s.side)||Math.round(s.score*100)<POLICY.minScore){skip('score_or_direction');continue;}
  if(!['USDT','USDC','FDUSD','DAI','TUSD'].includes(s.quoteAsset)){skip('non_usd_quote');continue;}
  if(bases.has(s.baseAsset)){skip('cross_market_exposure');continue;}
  if(history.some(t=>t.baseAsset===s.baseAsset && t.exitAt && now-t.exitAt<POLICY.cooldownMs)){skip('cooldown');continue;}
  if(!Number.isFinite(s.currentPrice)||!Number.isFinite(s.entryPrice)||!Number.isFinite(s.stopPrice)){skip('invalid_price');continue;}
  const distance=Math.abs(s.entryPrice-s.stopPrice)/s.entryPrice;
  if(!(distance>0)||Math.abs(s.currentPrice-s.entryPrice)>Math.abs(s.entryPrice-s.stopPrice)*.25){skip('entry_drift');continue;}
  // Conservative budget includes both simulated fees. Gaps can still exceed it.
  const lossFraction=distance+(PAPER_DEFAULTS.feePctPerSide/100)*(2+distance);
  const size=Math.min(POLICY.maxNotionalUsd,POLICY.riskPerTradeUsd/lossFraction);
  const plannedRisk=size*lossFraction;
  if(notional+size>POLICY.capitalUsd||risk+plannedRisk>POLICY.maxOpenRiskUsd+1e-8){skip('portfolio_limit');continue;}
  notional+=size;risk+=plannedRisk;bases.add(s.baseAsset);
  accepted.push({...s,simulationParams:{engineVersion:VERSION,strategyVersion:VERSION,notionalUsd:size,plannedRiskUsd:plannedRisk,riskPolicy:POLICY}});
 }
 return {accepted,skipped};
}
async function runExperimentCycle({runtimes,now=Date.now(),archiveOnly=true}){
 const store=runtimes[0].getPaperStore(),ctx=runtimes[0].ctx,lock=ctx+':v2:portfolio',owner='v2-'+process.pid;
 if(!await store.acquireLease(lock,owner,180000,now))return {ran:false,reason:'another_cycle_running'};
 let failure=null;
 try{
  // Finish original positions without adding new v1 signals.
  for(const rt of runtimes){
   await runTick({store,env:rt.paperEnv,market:rt.market,getSignals:async()=>({opportunities:[]}),fetch1m:rt.fetch1m,fetch1s:rt.fetch1s});
   for(const variant of ['risk','control']){
    const env=namespace(ctx,rt.market,variant);
    if(!archiveOnly)await store.activate(env,now);
    await runTick({store,env,market:rt.market,getSignals:async()=>({opportunities:[]}),fetch1m:rt.fetch1m,fetch1s:rt.fetch1s});
   }
  }
  // Deployed V1/V2 journals settle outstanding positions only. Replay is opt-in for fixtures.
  if(archiveOnly)return {ran:true,accepted:0,archiveOnly:true};
  const history=(await Promise.all(runtimes.map(rt=>store.listTrades(namespace(ctx,rt.market),{limit:5000})))).flat();
  const candidates=[];
  for(const rt of runtimes){
   const scan=await rt.getFreshCache();
   if(scan.dataHealth?.ok)candidates.push(...scan.opportunities.map(s=>({...s,_market:rt.market})));
  }
  candidates.sort((a,b)=>b.score-a.score||a.symbol.localeCompare(b.symbol));
  const chosen=selectSignals(candidates,history);
  for(const rt of runtimes) for(const variant of ['risk','control']){
   const env=namespace(ctx,rt.market,variant),st=await store.getState(env);
   const signals=chosen.accepted.filter(s=>s._market===rt.market).map(s=>variant==='control'?{...s,simulationParams:{...s.simulationParams,notionalUsd:1000,plannedRiskUsd:null}}:s);
   const capture=await captureSignals({store,env,signals,now:Date.now(),activatedAt:st.activatedAt,market:rt.market});
   await store.finishTick(env,owner,{status:st.lastTickStatus||'ok',error:st.lastTickError||null,stats:{...st.lastTickStats,capture,selection:chosen.skipped},scannedAt:Date.now(),at:Date.now()});
  }
  return {ran:true,accepted:chosen.accepted.length,skipped:chosen.skipped};
 }catch(e){failure=e;throw e;}finally{
  await store.finishTick(lock,owner,{status:failure?'error':'ok',error:failure?String(failure.message):null,stats:{},scannedAt:null,at:Date.now()});
 }
}
module.exports={POLICY,namespace,selectSignals,runExperimentCycle};
