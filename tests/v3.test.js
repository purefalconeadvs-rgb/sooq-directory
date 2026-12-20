const test=require('node:test'),assert=require('node:assert/strict');
const {enter,advance,report,metrics,pause,reason}=require('../platform/lib/v3');
function evidence(market,side,end,quoteAsset='USDT'){
 const book=side==='LONG'?{bid:99.99,ask:100}:{bid:100,ask:100.01};
 return {issuedAt:new Date(end).toISOString(),signalCandleAt:new Date(end-1).toISOString(),quoteAsset,
  confirmation:{market,end,checks:[{},{}]},depth:{market,quoteAsset,ok:true,at:end,
    books:Array.from({length:3},()=>({...book,bidUsd:10000,askUsd:10000}))}};
}
const signal=(side='LONG')=>({symbol:'ETHUSDT',baseAsset:'ETH',tradeType:'futures',side,score:.81,...evidence('futures',side,0),currentPrice:100,entryPrice:100,stopPrice:side==='LONG'?95:105,takeProfit1:side==='LONG'?105:95,takeProfit2:side==='LONG'?109:91,takeProfit3:side==='LONG'?113:87,indicators:{atr:2,rsi:42,volumeRatio:2},flow:{pressure:-.5,open:101,previous:101,close:100,high:102,floor:102},usdVolume24h:2e7,funding:{available:true,lastFundingRate:0}});
const bar=(t,high,low,close=100)=>({openTime:t.cursor,closeTime:t.cursor+59999,open:100,high,low,close});
test('risk sizing includes execution costs on either side',()=>{
 for(const side of ['LONG','SHORT']){
 const p=metrics();assert.ok(enter(p,signal(side),1));const t=p.active[0];
 advance(p,t,bar(t,106,94));assert.ok(Math.abs(t.net+10)<1e-8);assert.equal(t.why,'stop');
 }
});
test('funding once, partial targets, trailing and fees',()=>{
 const p=metrics();enter(p,signal(),1);const t=p.active[0];
 advance(p,t,bar(t,110,99,109),[{fundingTime:t.cursor,fundingRate:.001,markPrice:100}]);
 assert.ok(t.funding<0&&t.stop===107&&t.hits===2);
 assert.ok(Math.abs(t.left-.25)<1e-8);assert.throws(()=>advance(p,t,{...bar(t,109,108),openTime:1}));
});
test('shared limits, spot and history thresholds',()=>{
 const p=metrics();for(let n=0;n<4;n++)assert.ok(enter(p,{...signal(),tradeType:'spot',...evidence('spot','LONG',n*900000),baseAsset:String(n)},n*900000+1));
 assert.equal(p.active[0].size,100);assert.equal(enter(p,{...signal(),...evidence('futures','LONG',3600000)},3600001),false);
 p.closed=Array(30).fill({market:'spot',side:'LONG',exit:1,net:-1});
 assert.ok(pause(p,500));assert.equal(report(p,'spot').history[0].rate,0);assert.equal(report(p,'futures').history[0].rate,null);
});
test('short requires breakdown and retest',()=>{
 const s=signal('SHORT'),scan={opportunities:[{symbol:'BTCUSDT',indicators:{htfBias:'SHORT'}}],tickers:[{change24h:-1}]};
 assert.equal(reason(s,scan),null);s.flow.high=101;assert.equal(reason(s,scan),'retest');
});
const {confirm}=require('../platform/lib/confirmation');
test('two matching closed external candles required alongside primary',async()=>{
 const end=1800000,s={...signal(),quoteAsset:'USDT',signalCandleAt:new Date(end-1).toISOString(),flow:{open:99,close:100}};
 const check=(close,flag)=>confirm(s,async u=>u.includes('bybit')?{retCode:0,result:{symbol:s.symbol,category:'linear',list:[[900000,99,101,98,100,10]]}}:{code:'0',data:[[900000,99,101,98,close,10,1,1,flag]]},end+1);
 assert.equal((await check(100,'1')).checks.length,2);
 assert.equal((await check(98,'1')).error,'divergence');
 assert.equal((await check(100,'0')).error,'missing');
 assert.equal((await confirm(s,async()=>{throw Error()},end+1)).error,'missing');
});
test('strict threshold, 10x and half exit move stop to fill on both sides',()=>{
 for(const side of ['LONG','SHORT']){
 const p=metrics(),s=signal(side);
 if(side==='SHORT')Object.assign(s,{takeProfit2:91,takeProfit3:87});
 assert.equal(enter(p,{...s,score:.799},1),false);
 assert.equal(enter(p,{...s,confirmation:null},1),false);
 assert.ok(enter(p,{...s,score:.8},1));
 const t=p.active[0];assert.equal(t.leverage,10);
 assert.equal(t.targets[0],(t.price+s.takeProfit1)/2);
 advance(p,t,bar(t,103,97));assert.equal(t.left,.5);assert.equal(t.stop,t.price);
 advance(p,t,bar(t,101,99));assert.equal(t.left,0);
 }
});
test('spot confirms the exact cash pair on both feeds and never uses swap evidence',async()=>{
 for(const quoteAsset of ['USDC','USDT']){
  const s={...signal(),tradeType:'spot',quoteAsset,symbol:'ETH'+quoteAsset,signalCandleAt:new Date(1799999).toISOString(),flow:{open:99,close:100}};
  const p=metrics();
  assert.equal(enter(p,s,1),false);
  Object.assign(s,evidence('spot','LONG',1800000,quoteAsset));
  s.confirmation=await confirm(s,async url=>{
   const q=new URL(url).searchParams;
   if(q.has('category')){
    assert.equal(q.get('category'),'spot');assert.equal(q.get('symbol'),s.symbol);
    return {retCode:0,result:{symbol:s.symbol,category:'spot',list:[[900000,99,101,98,100,10]]}};
   }
   assert.equal(q.get('instId'),'ETH-'+quoteAsset);
   return {code:'0',data:[[900000,99,101,98,100,10,1,1,'1']]};
  },1800001);
  assert.equal(enter(p,{...s,score:.799},1800001),false);
  assert.equal(enter(p,{...s,side:'SHORT'},1800001),false);
  assert.ok(enter(p,s,1800001));assert.equal(p.active[0].leverage,1);
  assert.equal(p.active[0].confirmation.checks.length,2);
 }
});
test('per-direction cap crosses markets, survives immediate exit, resets next signal candle',()=>{
 const p=metrics();
 assert.ok(enter(p,signal(),1));
 const spot={...signal(),...evidence('spot','LONG',0),tradeType:'spot',symbol:'ADAUSDT',baseAsset:'ADA'};
 assert.equal(enter(p,spot,2),false);
 const t=p.active.pop(); p.closed.push({...t,exit:3});
 assert.equal(enter(p,spot,4),false);
 assert.ok(enter(p,{...spot,...evidence('spot','LONG',900000)},900001));
});
test('reject unprofitable ladder relative to stop after costs and shallow or old depth',()=>{
 const p=metrics();
 const thin={...signal(),...evidence('spot','LONG',0),tradeType:'spot',
   stopPrice:99.4,takeProfit1:100.6,takeProfit2:101.08,takeProfit3:101.56};
 const rejected=[];
 assert.equal(enter(p,thin,1,k=>rejected.push(k)),false);
 assert.deepEqual(rejected,['net_reward']);
 const s=signal();
 assert.equal(enter(p,{...s,depth:null},1),false);
 assert.equal(enter(p,s,5001),false);
 s.depth.books[2].askUsd=2;
 assert.equal(enter(p,s,1),false);
 assert.equal(p.cash,1000);
});
test('net reward and planned loss use exact partial sizes, fees and slippage',()=>{
 for(const side of ['LONG','SHORT']){
  const p=metrics();
  assert.ok(enter(p,signal(side),1));
  const t=p.active[0];
  advance(p,t,side==='LONG'?bar(t,114,99):bar(t,101,86));
  assert.equal(t.hits,3);
  assert.ok(Math.abs(t.net-t.netR*t.plannedLoss)<1e-8);
 }
});
test('timestamps preserve raw issue and fill across UAE midnight, old versions stay separate',()=>{
 const p=metrics(),end=Date.parse('2026-12-19T20:00:00Z');
 const s={...signal(),...evidence('futures','LONG',end)};
 assert.equal(enter(p,{...s,issuedAt:undefined},end+1000),false);
 assert.equal(enter(p,{...s,issuedAt:new Date(end+1100).toISOString()},end+1000),false);
 assert.ok(enter(p,s,end+1000));
 p.closed=[{market:'futures',net:4},{market:'futures',net:-5,rules:'F4'},{market:'spot',net:12,rules:'S4'}];
 const r=report(JSON.parse(JSON.stringify(p)),'futures');
 assert.equal(r.open[0].issuedAt,s.issuedAt);assert.equal(r.open[0].start,end+1000);
 assert.equal(r.open[0].rules,'F5');assert.equal(r.closed[0].issuedAt,undefined);
 assert.equal(r.byRules.length,3);
 assert.deepEqual(r.byRules.find(x=>x.rules==='F4'),{rules:'F4',count:1,wins:0,net:-5,open:0});
 assert.equal(r.byRules[0].open,1);assert.equal(r.net,-1);
});
test('cycle ranks tied signals by payout, checks real side of book and restricts same wave',async()=>{
 const {cycle}=require('../platform/lib/v3');
 const p=metrics(),now=Date.now(),end=Math.floor(now/900000)*900000;
 const base={...signal(),...evidence('spot','LONG',end),tradeType:'spot',symbol:'BTCUSDT',baseAsset:'BTC',currentPriceAt:new Date(now).toISOString(),
  flow:{close:100,open:99,previous:99,high48:103,pressure:.2},indicators:{atr:2,volumeRatio:2,htfBias:'LONG'}};
 const best={...base,symbol:'ETHUSDT',baseAsset:'ETH',takeProfit3:115};
 const rt={market:'spot',getFreshCache:async()=>({opportunities:[base,best],tickers:[{change24h:1}],active:[base,best],dataHealth:{ok:true}})};
 const deps={confirm:async s=>s.confirmation,depth:async s=>({...s.depth,at:Date.now()})};
 await cycle(p,[rt],now,deps);
 assert.equal(p.active.length,1);assert.equal(p.active[0].symbol,'ETHUSDT');
 assert.equal(p.active[0].rules,'S5');assert.equal(p.skipped.same_wave,1);
 assert.equal(p.depthHealth.spot.ok,true);
});
