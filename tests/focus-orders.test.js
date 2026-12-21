'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {cycle,enter,metrics,report,advance}=require('../platform/lib/v3');
const {layerReason,analysisStats}=require('../platform/lib/analysis');
const {screened,qualifiedSignals}=require('../platform/lib/screened');
const {passing}=require('./support/layers');
const {assessTechnicals}=require('../platform/lib/technicals');
const end=Date.parse('2026-12-21T05:45:00Z'), now=end+12000;
function scene(market='spot',base='PAXG',side='LONG'){
 const d=side==='LONG'?1:-1;
 const venue=market==='spot'?'okx':'bybit';
 const analysis=passing(side,end);
 analysis.candles={status:'neutral',reason:'no_confirmation'};
 analysis.status='neutral';
 if(base==='BTC')analysis.fundamental={kind:'network',status:'unavailable',reason:'unavailable'};
 const s={focus:true,symbol:base+'USDT',baseAsset:base,quoteAsset:'USDT',tradeType:market,
  issuedAt:new Date(end+1000).toISOString(),signalCandleAt:new Date(end-1).toISOString(),
  side,score:.70,analysis,signalPrice:100,currentPrice:100,currentPriceAt:new Date(now).toISOString(),
  entryPrice:100,stopPrice:100-d*.4,indicators:{atr:.2,htfBias:'FLAT',volumeRatio:.6},
  usdVolume24h:base==='PAXG'?4e6:1e8,funding:{available:true,lastFundingRate:0},
  flow:{close:100,open:100-d*.1,pressure:0},confirmation:{market,end,checks:[{}],venues:[venue]},
  depth:{ok:true,at:now,market,quoteAsset:'USDT',venues:[venue],
   books:Array.from({length:2},()=>({bid:side==='LONG'?99.99:100,ask:side==='LONG'?100:100.01,askUsd:2000,bidUsd:2000}))}};
 const scan={market,focus:true,active:[s],opportunities:[s],dataHealth:{ok:true},tickers:[]};
 const rt={market,focus:true,getFreshCache:async()=>scan,fetch1m:async()=>[
   {openTime:end,closeTime:end+59999,open:100,low:99.95,high:100.05,close:100}]};
 const deps={clock:()=>now,risingInterest:async()=>null,confirm:async()=>s.confirmation,depth:async()=>s.depth};
 const p=metrics();
 return {s,p,scan,run:async()=>cycle(p,[rt],now,deps)};
}
test('Focused entries work at grade 70, without a second directional asset, with two verified books',async()=>{
 for(const m of ['spot','futures'])for(const base of ['BTC','PAXG']){
  const {s,p,scan,run}=scene(m,base,m==='futures'?'SHORT':'LONG');
  await run();
  assert.equal(p.active.length,1,JSON.stringify(p.skipped));
  const t=p.active[0];assert.equal(t.score,70);assert.equal(t.targets.length,1);
  assert.equal(t.rules,m==='spot'?'S10':'F10');assert(t.plannedLoss<=5.00001);
  assert.equal(t.leverage,m==='spot'?1:10);
  assert.equal(analysisStats([s]).total,1);
  const view=screened(scan,report(p,m),now);
  assert.equal(view.active[0].selection.status,'entered');
  assert.equal(qualifiedSignals(view,now).active.length,0);
  await run();assert.equal(p.active.length,1);
 }
});
test('Prevent other assets, conflicting candles or fundamentals, mismatched venues and poor liquidity',async()=>{
 for(const [edit,code] of [
  [s=>s.symbol='ETHUSDT','unsupported'],[s=>s.focus=false,'unsupported'],[s=>s.score=.699,'score'],
  [s=>s.analysis.candles.status='conflict','candles'],[s=>s.analysis.technical.status='neutral','technical'],
  [s=>s.analysis.fundamental.status='conflict','fundamental'],
  [s=>s.analysis.fundamental.reason='mismatch','fundamental_missing'],
  [s=>s.depth.venues=['bad'],'depth_size'],[s=>s.depth.books.pop(),'depth_size'],
  [s=>s.usdVolume24h=999999,'liquidity'],[s=>s.indicators.volumeRatio=.49,'liquidity'],
  [s=>s.flow.pressure=-.27,'flow'],[s=>s.analysis.end--,'technical']]){
  const {s,p,run}=scene();edit(s);await run();
  assert.equal(p.skipped[code],1,code+JSON.stringify(p.skipped));assert.equal(p.active.length,0);
 }
 const q=scene('spot','BTC','SHORT');
 assert.equal(enter(q.p,q.s,now),false);
 assert.equal(layerReason(q.s,now),null);
});
test('Avoid duplicate directions across spot and futures until 24 hours from entry; preserve the opposite side',()=>{
 const {s,p}=scene();
 p.closed.push({market:'futures',base:'PAXG',side:'LONG',rules:'F10',start:now-5*3600000,exit:now-3*3600000,net:-1});
 const skipped=[];assert.equal(enter(p,s,now,k=>skipped.push(k)),false);
 assert.deepEqual(skipped,['repeat_direction']);
 const opposite=scene('futures','PAXG','SHORT').s;
 assert.equal(enter(structuredClone(p),opposite,now),true);
 p.closed[0].start=now-86400000;
 assert.equal(enter(p,s,now),true);
});
test('An existing S9 or F9 position still exits in full, without changing prior results',()=>{
 for(const [market,rules] of [['spot','S9'],['futures','F9']]){
  const {s,p}=scene(market);assert.equal(enter(p,s,now),true);
  const t=p.active[0];t.rules=rules;
  advance(p,t,{openTime:end,closeTime:end+59999,open:100,high:102,low:100,close:101});
  assert.equal(t.left,0);assert.equal(t.hits,1);assert.equal(t.why,'target');
 }
});
test('15m plus one supporting frame suffices, but both opposing frames block',()=>{
 const frames=Object.fromEntries([['15m',900000],['1h',3600000],['4h',14400000]].map(([k,dt])=>[k,Array.from({length:60},(_,i)=>{
  const t=Math.floor(end/dt)*dt-(60-i)*dt,price=k==='4h'?200-i:100+i;
  return {openTime:t,closeTime:t+dt-1,open:price-.1,close:price,low:price-.2,high:price+.1,volume:2};
 })]));
 assert.equal(assessTechnicals(frames,'LONG',{focus:true}).technical.status,'pass');
 assert.equal(assessTechnicals(frames,'LONG').technical.status,'conflict');
 for(const b of frames['1h']){for(const k of ['open','high','low','close'])b[k]=300-b[k];[b.high,b.low]=[b.low,b.high];}
 assert.equal(assessTechnicals(frames,'LONG',{focus:true}).technical.status,'conflict');
});
