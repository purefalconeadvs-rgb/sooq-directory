'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {passing}=require('./support/layers');
const {layerReason,analysisStats}=require('../platform/lib/analysis');
const {runScan}=require('../platform/lib/scan');
const {metrics,cycle,report,advance}=require('../platform/lib/v3');
const {trialReport}=require('../platform/lib/trial');
const {screened,qualifiedSignals}=require('../platform/lib/screened');
const end=Date.UTC(2026,11,20,12,15),now=end+10000,iso=ms=>new Date(ms).toISOString();
const market='spot';
function scene(){
 const signal={symbol:'SOLUSDT',baseAsset:'SOL',quoteAsset:'USDT',tradeType:market,side:'LONG',issuedAt:iso(now-50),
   score:.81,currentPrice:100,currentPriceAt:iso(now),entryPrice:100,stopPrice:98,signalCandleAt:iso(end-1),
   flow:{open:99,close:100,previous:98,pressure:.4,high48:105},usdVolume24h:2e7,indicators:{htfBias:'LONG',atr:1.25,volumeRatio:1.8},
   analysis:passing('LONG',end)};
 const ref={symbol:'BTCUSDT',signalCandleAt:signal.signalCandleAt,indicators:{htfBias:'LONG'}};
 const scan={market,active:[signal],opportunities:[ref,signal],tickers:[{quoteAsset:'USDT',baseAsset:'BTC',change24h:1}],dataHealth:{ok:true}};
 const rt={market,getFreshCache:async()=>scan,fetch1m:async()=>[{openTime:end,closeTime:end+59999,open:100,high:100.1,low:99.9,close:100}]};
 const deps={clock:()=>now,confirm:async()=>({checks:[{},{}],market,end}),depth:async()=>({
    ok:true,market,quoteAsset:'USDT',at:now,books:Array(3).fill({bid:99.99,ask:100,askUsd:1e4,bidUsd:1e4})})};
 const p=metrics();
 return {p,signal,scan,run:()=>cycle(p,[rt],now,deps)};
}
test('each additional gate independently rejects an otherwise valid entry; incomplete coverage is tracked',async()=>{
 for(const [key,state,code] of [['technical','neutral','technical'],['candles','conflict','candles'],
  ['fundamental','conflict','fundamental'],['fundamental','unavailable','fundamental_missing']]){
  const {p,signal,run}=scene();signal.analysis[key].status=state;signal.analysis.status=state;
  await run();assert.equal(p.active.length,0);assert.equal(p.cash,1000);
  assert.equal(p.decisions.spot.SOLUSDT.reason,code);
  const stats=report(p,market).analysisStats;
  assert.equal(stats.total,1);assert.equal(stats.aligned,0);
  assert.equal(stats[key],0);assert.equal(stats.missing,Number(state==='unavailable'));
 }
 const a=scene();a.signal.analysis=null;await a.run();assert.equal(a.p.active.length,0);
 const b=scene();b.signal.usdVolume24h=1000;await b.run();
 assert.equal(b.p.decisions.spot.SOLUSDT.reason,'liquidity');
 assert.deepEqual(analysisStats([b.signal,{...b.signal,score:.7999},{...b.signal,side:'WAIT'}]),
  {total:1,technical:1,candles:1,fundamental:1,aligned:1,complete:1,missing:0});
});
test('neither a prior candle, different side, missing source nor an expired snapshot may pass',()=>{
 const {signal}=scene();
 assert.equal(layerReason(signal,now),null);
 assert.equal(layerReason({...signal,side:'SHORT'},now),'technical');
 assert.equal(layerReason({...signal,signalCandleAt:iso(end-900001)},now),'technical');
 for(const asOf of [iso(now-1800001),iso(now+1),null]){
  signal.analysis.fundamental.asOf=asOf;
  assert.equal(layerReason(signal,now),'fundamental_missing');
 }
});
test('preserve all three entry checks on rescans without granting prior version credit',async()=>{
 const {p,signal,scan,run}=scene();
 p.closed=Array.from({length:30},(_,i)=>({market,side:'LONG',rules:'S7',size:100,price:100,exitPrice:101,net:2,exit:i,fees:.2}));
 await run();assert.equal(p.active.length,1);
 const t=p.active[0];assert.equal(t.rules,'S12');assert.equal(t.qualifiedAtEntry,false);
 assert.equal(t.targets.length,1);assert.equal(t.evidenceAtEntry.n,0);
 signal.analysis.candles.status='conflict';signal.analysis.status='conflict';
 assert.equal(t.analysis.candles.status,'pass');
 const view=screened(scan,report(p,market),now);
 assert.equal(view.active[0].analysis.status,'pass');
 assert.equal(qualifiedSignals(view,now).active.length,0);
 assert.equal(t.score,81);
 const trial={...metrics(),startedAt:now-1000};
 assert.equal(trialReport(trial,p,market).startedAt,now);
});
test('S7 and F7 archive positions retain a single full close during the migration',()=>{
 for(const [market,rules] of [['spot','S7'],['futures','F7']]){
  const p=metrics(),t={market,rules,side:'LONG',targets:[105],start:end-1,cursor:end,price:100,stop:90,
     size:100,left:1,hits:0,net:0,fees:0,funding:0};
  advance(p,t,{openTime:end,closeTime:end+59999,open:100,close:102,high:106,low:99});
  assert.equal(t.left,0);assert.equal(t.hits,1);assert.equal(t.why,'target');
 }
});
test('slow or offline fundamentals never block price workers or substitute synthetic values',async t=>{
 t.mock.method(Date,'now',()=>now);
 let resolve,count=0;
 const inputs=new Promise(r=>{resolve=r});
 const tickers=['SOL','BTC','ADA','ETH','AAVE','BNB','LTC','XLM','XRP','SUI','DOGE','ALGO'];
 const provider={exchangeInfoTrading:async()=>({symbols:tickers.map(baseAsset=>({baseAsset,symbol:baseAsset+'USDT',quoteAsset:'USDT',status:'TRADING'}))}),
  ticker24h:async()=>tickers.map(x=>({symbol:x+'USDT',lastPrice:100,quoteVolume:5e7,closeTime:now,count:12000,priceChangePercent:1})),
  klines:async(_,tf)=>{
   count++;
   const step={'15m':900000,'1h':3600000,'4h':14400000}[tf],cut=Math.floor(now/step)*step;
   return Array.from({length:79},(_,i)=>({openTime:cut-(79-i)*step,closeTime:cut-(78-i)*step-1,
      open:21+i,close:22+i,low:20+i,high:22+i,volume:100,takerBuy:80}));
  }};
 const task=runScan({provider,fundamentalLoader:()=>inputs});
 await new Promise(r=>setImmediate(r));assert.equal(count,36);
 const snapshot={symbol:'sol',id:'solana',last_updated:iso(now-1000),current_price:100,total_supply:8e6,circulating_supply:5e6,market_cap:5e8};
 resolve({supply:new Map([['solana',snapshot]])});
 const result=await task;
 assert.equal(result.opportunities.length,12);
 const sol=result.opportunities.find(x=>x.baseAsset==='SOL');
 assert.equal(sol.analysis.fundamental.status,'pass');
 assert.equal(sol.analysis.end,end);assert.equal(sol.analysis.technical.adx,100);
 assert.equal(sol.candlesByTf,undefined);
 const fail=await runScan({provider,fundamentalLoader:async()=>{throw Error('offline')}});
 assert.equal(fail.opportunities.length,12);
 assert.ok(fail.opportunities.every(x=>x.analysis.status==='unavailable'));
 assert.equal(sol.score,fail.opportunities.find(x=>x.baseAsset==='SOL').score);
});
