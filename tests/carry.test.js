'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {runCarry,carryReport,newCarry,settlements}=require('../platform/lib/carry');
const bar=900000,h=3600000,day=24*h,base=Date.UTC(2026,11,15),first=base+bar;
function scene(end=first,{rate=.0001,s=100,f=100,assetStatus=true,tooThin=false,lag=15000,latestRate,volume=9e8}={}){
 const now=end+lag;
 const scans=['spot','futures'].map(market=>({market,dataHealth:{ok:assetStatus},opportunities:['BTC','ETH'].map(asset=>({
   symbol:asset+'USDT',signalPrice:market==='spot'?s:f,signalCandleAt:new Date(end-1).toISOString(),
   tradeType:market,usdVolume24h:volume,quoteAsset:'USDT',
 }))}));
 const runtimes=scans.map(scan=>({market:scan.market,getFreshCache:async()=>scan}));
 const request=async url=>{
   const q=new URL(url).searchParams,rows=[];
   for(let t=base-100*day;t<=Number(q.get('endTime'));t+=8*h){
    if(t<Number(q.get('startTime')))continue;
    rows.push({fundingTime:t,symbol:q.get('symbol'),fundingRate:String(t===base&&latestRate!=null?latestRate:rate),markPrice:'100'});
   }
   return rows.slice(0,1000);
 };
 const deps={request,clock:()=>now,depth:async({tradeType:market})=>{
   const mid=market==='spot'?s:f;
   return {market,quoteAsset:'USDT',ok:true,at:now,books:Array.from({length:3},()=>({ask:mid+.001,bid:mid-.001,bidUsd:tooThin?4:5000,askUsd:5000}))};
 }};
 return {now,scans,deps,run:p=>runCarry(p,runtimes,now,deps)};
}
test('isolated carry buys and shorts the same quantity and books four costs, never an existing settlement',async()=>{
 const p=newCarry(),x=scene(first,{latestRate:-.01});
 assert.equal(await x.run(p),true);
 const r=carryReport(p,x.now);
 assert.ok(r.paperOnly&&!r.stale);assert.equal(r.active.length,2);
 assert.equal(r.cash,1000);assert.ok(r.equity<998.80&&r.equity>998.77);
 for(const t of r.active){
  assert.ok(t.qty>0&&t.qty<=1);assert.equal(t.funding,0);
  assert.ok(Math.abs(t.fees-.4)<.0001);
 }
 assert.equal(r.n,0);assert.equal(r.net,0);assert.equal(r.fees,0);
 assert.equal(await x.run(p),false);
});
test('funding uses only settled prior history. Reject invalid timestamp, duplicates, gap, marks, NaN or wrong asset',async()=>{
 const x=scene(first,{latestRate:-.05});
 const a=await settlements('BTC',first,null,x.deps.request);
 assert.ok(Math.abs(a.avg-.0001)<1e-9);
 for(const edit of [r=>r.splice(7,1),r=>r[7].fundingTime+=3600000,r=>r[7].markPrice='',r=>r[7].fundingRate=' ',r=>r[7].symbol='ETHUSDT',r=>r[7].fundingRate='Infinity',r=>r.push(r.at(-1))]){
  const request=async u=>{const rows=await x.deps.request(u);edit(rows);return rows};
  await assert.rejects(settlements('BTC',first,null,request));
 }
});
test('one bad leg rejects the whole pair and no unavailable prices create equity',async()=>{
 for(const [opts,reason] of [[{rate:0},'low'],[{lag:120000},'waiting'],[{volume:99},'liquidity'],[{tooThin:true},'depth'],[{s:102},'basis'],[{assetStatus:false},'unavailable']]){
  const x=scene(first,opts),p=newCarry();await x.run(p);
  assert.equal(Object.keys(p.positions).length,0);
  assert.equal(p.observations[0].reason,reason);
  if(['depth','unavailable'].includes(reason))assert.equal(carryReport(p,x.now).equity,null);
 }
});
test('payment cursor survives restart and an outage, does not double charge a settlement',async()=>{
 const p=newCarry();await scene().run(p);
 const x=scene(base+8*h);
 await x.run(p);assert.ok(Math.abs(p.positions.BTC.funding-.01)<1e-5);
 const restored=JSON.parse(JSON.stringify(p));
 await scene(base+8*h+bar).run(restored);
 assert.equal(restored.positions.BTC.funding,p.positions.BTC.funding);
 const fail=scene(base+day,{assetStatus:false});await fail.run(restored);
 const r=carryReport(restored,fail.now);assert.ok(r.stale);assert.equal(r.active[0].net,null);
 await scene(base+day+bar).run(restored);
 assert.ok(Math.abs(restored.positions.BTC.funding-.03)<1e-5);
});
test('a doubled quote forces an exit even with flat basis. A scheduled rate exit waits for a daily observation',async()=>{
 for(const [why,x] of [['collateral',scene(first+bar,{s:203,f:203})],['rate',scene(first+15*day,{rate:-.0001})]]){
  const p=newCarry();await scene().run(p);await x.run(p);assert.equal(p.closed.length,2);
  assert.equal(p.closed[0].why,why);assert.equal(Object.keys(p.positions).length,0);
 }
});
test('exits use both sides of the book, exact realized costs, one net target, stop and 28 day cooldown',async()=>{
 for(const [s,why] of [[110,'target'],[90,'stop']]){
  const p=newCarry();await scene().run(p);
  const x=scene(first+bar,{s});await x.run(p);
  const r=carryReport(p,x.now);
  assert.equal(r.n,2);assert.equal(r.active.length,0);assert.equal(r.cash,r.equity);
  const t=r.recent[0];assert.equal(t.why,why);
  assert.ok(Math.abs(r.net-2*(t.qty*(t.spotBid*.9995-t.spot+t.short-t.perpAsk*1.0005)+t.funding-t.fees))<1e-8);
  await scene(first+day).run(p);assert.equal(p.observations[0].reason,'cooldown');
  await scene(first+29*day).run(p);assert.equal(Object.keys(p.positions).length,2);
 }
});
test('an exit missed for lack of depth stays pending and uses the next available quote, never a stale win',async()=>{
 const p=newCarry();await scene().run(p);
 await scene(first+bar,{s:110,tooThin:true}).run(p);
 assert.equal(p.closed.length,0);assert.equal(p.positions.BTC.pendingExit,'target');
 await scene(first+2*bar,{s:100}).run(p);
 assert.equal(p.closed.length,2);assert.ok(p.closed.every(x=>x.net<0));
});
