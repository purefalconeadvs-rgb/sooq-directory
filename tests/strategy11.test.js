'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {evaluate,instrument,MIN_SCORE}=require('../platform/lib/strategy11');
const {cycle,metrics,report,advance}=require('../platform/lib/v3');
const {depth}=require('../platform/lib/depth');
const {screened,qualifiedSignals}=require('../platform/lib/screened');
const {layerReason}=require('../platform/lib/analysis');

const cutoff=Date.parse('2026-12-21T07:05:00Z');
function frames(end=cutoff,d=1){
 const series={};
 for(const [tf,step] of Object.entries({'4h':14400000,'15m':900000,'5m':300000})){
  series[tf]=Array.from({length:79},(_,i)=>{
   const openTime=Math.floor(end/step)*step-(79-i)*step;
   const close=100+d*(i-78)*.05;
   return {openTime,closeTime:openTime+step-1,close,open:close-d*.04,
    low:close-.05,high:close+.05,volume:1};
  });
 }
 const pivot=series['5m'].at(-2);
 if(d>0){pivot.low=99;pivot.high=99.98;}
 else{pivot.high=101;pivot.low=100.02;}
 return series;
}
function snapshot(market='spot',d=1,end=cutoff,base='BTC'){
 const time=end+10000;
 const value=evaluate(frames(end,d),null,market);
 const s={...instrument(value,base+'USDT',market),baseAsset:base,quoteAsset:'USDT',
  issuedAt:new Date(time).toISOString(),currentPriceAt:new Date(time).toISOString()};
 assert.equal(value.analysis.candles.trigger,true);
 const scan={schemaVersion:11,focus:true,market,opportunities:[s],active:[s],dataHealth:{ok:true}};
 const rt={focus:true,market,getFreshCache:async()=>scan,fetch1m:async(symbol,start)=>{
  assert.equal(symbol,s.symbol);assert.equal(start,end);
  return [{openTime:end,closeTime:end+59999,low:99.99,open:100,close:100,high:100.01}];
 }};
 const levels=dir=>Array.from({length:20},(_,i)=>[100+dir*(i+1)*.001,20]);
 const deps={clock:()=>time,confirm:assert.fail,risingInterest:assert.fail,
  depth:sig=>depth(sig,async url=>{
   assert.match(url,/\/depth\?symbol=(BTC|PAXG)USDT&limit=(5|20)$/);
   return {lastUpdateId:url.endsWith('=5')?20:21,E:time,T:time,bids:levels(-1),asks:levels(1)};
  },()=>time)};
 const wallet=metrics();
 return {s,rt,time,deps,scan,wallet,run:()=>cycle(wallet,[rt],time,deps)};
}
test('V11 uses only three completed frames; the current close cannot create its own pivot',()=>{
 const rows=frames();
 const signal=evaluate(rows,null,'futures');
 assert.deepEqual(signal.timeframesAnalyzed,['4h','15m','5m']);
 assert.equal(signal.score,Object.values(signal.analysis.points).reduce((a,b)=>a+b,0)/100);
 assert.equal(signal.analysis.points.fundamental,0);
 assert.equal(signal.analysis.candles.trigger,true);
 assert.deepEqual(evaluate({...rows,'1h':[{close:0}]},null,'futures'),signal);
 for(const key of Object.keys(rows)){
  const changed=structuredClone(rows);
  changed[key].at(-1).closed=false;
  assert.equal(evaluate(changed,null,'spot'),null);
  const missing=structuredClone(rows);
  missing[key].splice(-2,1);
  assert.equal(evaluate(missing,null,'spot'),null);
 }
 rows['5m'].at(-2).low=99.9;
 rows['5m'].at(-1).low=98;
 assert.equal(evaluate(rows,null,'spot').analysis.candles.trigger,false);
 assert.equal(evaluate(frames(cutoff,-1),null,'spot').side,'AVOID');
 rows['5m'].at(-1).open=100;
 assert.equal(evaluate(rows,null,'spot').side,'WAIT');
});
test('V11 enters on :05 and :10 with one actual book, one target and no third-party confirmation',async()=>{
 assert.equal(MIN_SCORE,.60);
 for(const [market,d,end] of [['spot',1,cutoff],['futures',-1,cutoff+300000]]){
  const {s,wallet,scan,time,run}=snapshot(market,d,end);
  s.score=.60;
  await run();
  assert.equal(wallet.active.length,1,JSON.stringify(wallet.skipped));
  const t=wallet.active[0];
  assert.equal(t.depth.books.length,1);
  assert.equal(t.confirmation,undefined);
  assert.equal(t.price,d>0?100.001*1.0005:99.999*.9995);
  assert.equal(t.targets.length,1);
  assert.ok(t.plannedLoss<=5.000001);
  assert.equal(t.signalCandleAt,new Date(end-1).toISOString());
  const view=screened(scan,report(wallet,market),time);
  assert.equal(view.active[0].selection.status,'entered');
  assert.equal(qualifiedSignals(view,time).active.length,0);
  assert.equal(screened(scan,report(wallet,market),end+300000).active[0].selection.reason,'stale');
  await run();
  assert.equal(wallet.active.length,1);
  t.rules=market==='spot'?'S10':'F10';
  advance(wallet,t,{openTime:end,closeTime:end+59999,open:100,close:100,high:d>0?110:100,low:d<0?90:100});
  assert.equal(t.left,0);assert.equal(t.why,'target');
 }
});
test('V11 rejects a stale price, missed swing, invalid fundamental, missing liquidity or weak score',async()=>{
 for(const [key,edit] of [
  ['fundamental',s=>s.analysis.fundamental={status:'conflict',kind:'network'}],
  ['fundamental_missing',s=>s.analysis.fundamental={status:'unavailable',reason:'mismatch'}],
  ['trigger',s=>s.analysis.candles.trigger=false],
  ['candles',s=>s.analysis.candles.status='conflict'],
  ['score',s=>s.score=.599],
  ['stale',s=>s.currentPriceAt=new Date(cutoff-360000).toISOString()],
  ['depth_size',(s,deps)=>{const get=deps.depth;deps.depth=async row=>{
    const book=await get(row);book.books[0].askUsd=1;return book;
  };}],
 ]){
  const {s,run,wallet,deps}=snapshot();edit(s,deps);await run();
  assert.equal(wallet.active.length,0,key);assert.equal(wallet.skipped[key],1,key);
 }
 const {s,time}=snapshot();
 s.analysis.fundamental={kind:'supply',asOf:new Date(time).toISOString(),status:'pass'};
 assert.equal(layerReason(s,time),'fundamental_missing');
});
test('V11 keeps a 15m cooldown per asset and no 24h direction ban or market-wide lock',async()=>{
 for(const delay of [899999,900000]){
  const {wallet,run,time}=snapshot();
  wallet.closed.push({market:'spot',symbol:'BTCUSDT',base:'BTC',exit:time-delay,start:time-delay-60000,side:'LONG',net:1,rules:'S11'});
  await run();assert.equal(wallet.active.length,delay===900000?1:0);
 }
 const {rt,wallet,deps,time}=snapshot();
 const other=snapshot('futures',1,cutoff,'PAXG');
 await cycle(wallet,[rt,other.rt],time,deps);
 assert.equal(wallet.active.length,2,JSON.stringify(wallet.skipped));
});
