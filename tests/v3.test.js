const {passing}=require('./support/layers');
const test=require('node:test'),assert=require('node:assert/strict');
const {enter,advance,report,metrics,pause,reason}=require('../platform/lib/v3');
function evidence(market,side,end,quoteAsset='USDT'){
 const book=side==='LONG'?{bid:99.99,ask:100}:{bid:100,ask:100.01};
 return {analysis:passing(side,end),issuedAt:new Date(end).toISOString(),signalCandleAt:new Date(end-1).toISOString(),quoteAsset,
  confirmation:{market,end,checks:[{},{}]},depth:{market,quoteAsset,ok:true,at:end,
    books:Array.from({length:3},()=>({...book,bidUsd:10000,askUsd:10000}))}};
}
const signal=(side='LONG')=>({symbol:'ETHUSDT',baseAsset:'ETH',tradeType:'futures',side,score:.81,...evidence('futures',side,0),currentPrice:100,entryPrice:100,stopPrice:side==='LONG'?95:105,indicators:{atr:2,rsi:42,volumeRatio:2},flow:{pressure:-.5,open:101,previous:101,close:100,high:102,floor:102},usdVolume24h:2e7,funding:{available:true,lastFundingRate:0}});
const bar=(t,high,low,close=100)=>({openTime:t.cursor,closeTime:t.cursor+59999,open:100,high,low,close});
test('risk sizing includes execution costs on either side',()=>{
 for(const side of ['LONG','SHORT']){
 const p=metrics();assert.ok(enter(p,signal(side),1));const t=p.active[0];
 advance(p,t,bar(t,106,94));assert.ok(Math.abs(t.net+5)<1e-8);assert.equal(t.why,'stop');
 }
});
test('legacy F5 positions retain funding, partial targets, trailing and fees',()=>{
 const p=metrics();enter(p,signal(),1);const t=p.active[0];
 Object.assign(t,{rules:'F5',targets:[102.5,109,113],cursor:60000});
 advance(p,t,bar(t,110,99,109),[{fundingTime:t.cursor,fundingRate:.001,markPrice:100}]);
 assert.ok(t.funding<0&&t.stop===107&&t.hits===2);
 assert.ok(Math.abs(t.left-.25)<1e-8);assert.throws(()=>advance(p,t,{...bar(t,109,108),openTime:1}));
});
test('shared limits, spot and history thresholds',()=>{
 const p=metrics();for(let n=0;n<4;n++)assert.ok(enter(p,{...signal(),tradeType:'spot',...evidence('spot','LONG',n*900000),baseAsset:String(n)},n*900000+1));
 assert.ok(p.active[0].size<=100&&p.active[0].plannedLoss<=5);assert.equal(enter(p,{...signal(),...evidence('futures','LONG',3600000)},3600001),false);
 p.closed=Array(30).fill({market:'spot',side:'LONG',exit:1,net:-1});
 assert.ok(pause(p,500));assert.equal(report(p,'spot').history[0].rate,0);assert.equal(report(p,'futures').history[0].rate,null);
});
test('short requires breakdown and retest',()=>{
 const s=signal('SHORT'),scan={opportunities:[{symbol:'BTCUSDT',indicators:{htfBias:'SHORT'}}],tickers:[{baseAsset:'BTC',quoteAsset:'USDT',change24h:-1}]};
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
test('strict threshold, 10x and no partial fills or moving stops on either side',()=>{
 for(const side of ['LONG','SHORT']){
 const p=metrics(),s=signal(side);
 assert.equal(enter(p,{...s,score:.799},1),false);
 assert.equal(enter(p,{...s,confirmation:null},1),false);
 assert.ok(enter(p,{...s,score:.8},1));
 const t=p.active[0];assert.equal(t.leverage,10);
 assert.equal(t.targets.length,1);assert.equal(t.netR,1.25);
 advance(p,t,bar(t,103,97));assert.equal(t.left,1);assert.equal(t.stop,t.initialStop);
 advance(p,t,bar(t,101,99));assert.equal(t.left,1);
 advance(p,t,side==='LONG'?bar(t,114,99):bar(t,101,86));
 assert.equal(t.left,0);assert.equal(t.hits,1);assert.equal(t.why,'target');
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
test('reject cost-inflated target relative to initial volatility and shallow or old depth',()=>{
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
test('single full exit matches planned net reward after fees and slippage',()=>{
 for(const side of ['LONG','SHORT']){
  const p=metrics();
  assert.ok(enter(p,signal(side),1));
  const t=p.active[0];
  advance(p,t,side==='LONG'?bar(t,114,99):bar(t,101,86));
  assert.equal(t.hits,1);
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
 assert.equal(r.open[0].rules,'F10');assert.equal(r.closed[0].issuedAt,undefined);
 assert.equal(r.byRules.length,3);
 assert.deepEqual(r.byRules.find(x=>x.rules==='F4'),{rules:'F4',count:1,wins:0,net:-5,open:0});
 assert.equal(r.byRules[0].open,1);assert.equal(r.net,-1);
});
test('cycle ranks tied signals by required move, checks real side of book and restricts same wave',async()=>{
 const {cycle}=require('../platform/lib/v3');
 const p=metrics(),end=1800000,now=end+1000;
 const base={...signal(),...evidence('spot','LONG',end),tradeType:'spot',symbol:'BTCUSDT',baseAsset:'BTC',currentPriceAt:new Date(now).toISOString(),
  flow:{close:100,open:99,previous:99,high48:103,pressure:.2},indicators:{atr:2,volumeRatio:2,htfBias:'LONG'}};
 const best={...base,symbol:'ETHUSDT',baseAsset:'ETH',stopPrice:94};
 const rt={market:'spot',getFreshCache:async()=>({opportunities:[base,best],tickers:[{baseAsset:'BTC',quoteAsset:'USDT',change24h:1}],active:[base,best],dataHealth:{ok:true}})};
 rt.fetch1m=async()=>[bar({cursor:end},100.2,99.9)];
 const deps={clock:()=>now,confirm:async s=>s.confirmation,depth:async s=>({...s.depth,at:now})};
 await cycle(p,[rt],now,deps);
 assert.equal(p.active.length,1);assert.equal(p.active[0].symbol,'ETHUSDT');
 assert.equal(p.active[0].rules,'S10');assert.equal(p.skipped.same_wave,1);
 assert.equal(p.depthHealth.spot.ok,true);
});

test('S10 exits the entire cash position at one level, with risk cap and fees',()=>{
 const s={...signal(),...evidence('spot','LONG',0),tradeType:'spot',stopPrice:98};
 const p=metrics();assert.ok(enter(p,s,1));
 const t=p.active[0];
 assert.equal(t.size,100);assert.equal(t.leverage,1);assert.equal(t.targets.length,1);
 assert.ok(t.plannedLoss<=5);
 advance(p,t,bar(t,t.targets[0],99));
 assert.equal(t.left,0);assert.equal(t.why,'target');
 assert.ok(Math.abs(t.net-1.25*t.plannedLoss)<1e-8);
 assert.ok(Math.abs(p.cash-1000-t.net)<1e-8);
});
test('gap ordering, adverse stop fills and no favorable assumption on ambiguous candles',()=>{
 for(const side of ['LONG','SHORT']){
  const d=side==='LONG'?1:-1;
  for(const gap of [-1,0,1]){
   const p=metrics();enter(p,signal(side),500);
   const t=p.active[0];
   advance(p,t,{...bar(t,115,85),open:100+gap*d*12});
   assert.equal(t.why,gap===1?'target':'stop');
   if(gap===-1)assert.ok(t.net< -t.plannedLoss);
   assert.equal(t.exit,500);assert.equal(t.left,0);
  }
 }
});
test('funding before entry excluded, after entry booked once and expiry liquidates in full',()=>{
 const p=metrics();enter(p,signal(),1000);const t=p.active[0];
 const rate={fundingRate:.0003,markPrice:100};
 advance(p,t,{...bar(t,102,99),entryMinuteUncertain:true},[0,500,1000,1500].map(fundingTime=>({...rate,fundingTime})));
 assert.equal(t.entryMinuteUncertain,true);
 assert.ok(Math.abs(t.funding+t.size*rate.fundingRate*rate.markPrice/t.price)<1e-9);
 const f=t.funding;
 while(t.cursor<t.start+14400000)advance(p,t,bar(t,102,99));
 advance(p,t,bar(t,115,85));
 assert.equal(t.why,'time');assert.equal(t.funding,f);assert.equal(t.left,0);
});
test('market direction uses one supported directional quote per base, without non-dollar or flat bias',()=>{
 const {breadthOf}=require('../platform/lib/v3');
 const tickers=[['BTC','USDT',3,100],['BTC','USDC',-1,50],['ETH','USDT',-2,120],['LTC','BTC',-1,180],
  ['LTC','USDT',0,20],['XRP','USDT',NaN,99],['ADA','USDC',1,10]].map(([baseAsset,quoteAsset,change24h,usdVolume24h])=>({baseAsset,quoteAsset,change24h,usdVolume24h}));
 assert.equal(breadthOf(tickers,'spot'),2/3);
 assert.equal(breadthOf(tickers,'futures'),.5);
 assert.equal(breadthOf([],'spot'),null);
});
test('only comparable and recent growth in open interest on the exact instrument qualifies',async()=>{
 const {risingInterest}=require('../platform/lib/v3'),symbol='ETHUSDT';
 const a={symbol,sumOpenInterest:'100',timestamp:600000},b={symbol,sumOpenInterest:'101',timestamp:900000};
 const probe=changes=>risingInterest(symbol,async()=>[a,{...b,...changes}],()=>900100);
 assert.ok((await probe({}))>0);
 for(const bad of [{timestamp:900500},{symbol:'BTCUSDT'},{sumOpenInterest:'Infinity'},{sumOpenInterest:99},{timestamp:600000}])assert.equal(await probe(bad),null);
 assert.equal(await risingInterest(symbol,async()=>[a,b],()=>1800000),null);
 assert.equal(await risingInterest(symbol,async()=>[a,{...b,timestamp:900000}],()=>899998),null);
});
test('decision join cannot expose rejected levels, mix versions, or grant entry on a later candle',()=>{
 const {screened}=require('../platform/lib/screened');
 const s={...signal(),id:'123',takeProfit1:105,takeProfit2:109,takeProfit3:113};
 const p=metrics(),scan={market:'futures',opportunities:[s],strong:[s],active:[s],radar:{topOpportunities:[s],breakouts:[s],unusualVolume:[s]}};
 const output=()=>screened(scan,report(p,'futures'),1500);
 p.decisions={futures:{ETHUSDT:{rules:'F10',status:'rejected',reason:'market',side:'LONG',at:600,signalCandleAt:s.signalCandleAt}}};
 const rejected=output();
 assert.equal(rejected.opportunities[0].selection.reason,'market');
 assert.ok(['active','strong','opportunities'].every(k=>rejected[k][0].target===null&&rejected[k][0].entryPrice===null));
 assert.equal(rejected.radar.unusualVolume[0].stopPrice,null);assert.doesNotMatch(JSON.stringify(rejected),/takeProfit[123]/);
 assert.equal(s.entryPrice,100);
 assert.ok(enter(p,s,1)); const t=p.active[0];
 const live=output().active[0];assert.equal(live.selection.status,'entered');assert.equal(live.entryPrice,t.price);assert.equal(live.target,t.targets[0]);
 p.closed.push({...p.active.pop(),exit:290});
 assert.equal(output().active[0].selection.status,'closed');
 p.closed[0].rules='F5';
 assert.equal(output().active[0].selection.status,'rejected');
 s.signalCandleAt=new Date(800).toISOString();s.analysis=passing(s.side,801);
 assert.equal(output().active[0].selection.status,'pending');
 s.score=.79999;assert.equal(output().active[0].selection.reason,'score');
});
test('a previous bar high is ignored on entry and the next complete bar exits once',async()=>{
 const {cycle}=require('../platform/lib/v3');
 const p=metrics(),s={...signal(),...evidence('spot','LONG',0),tradeType:'spot'};
 s.depth.at=6600; assert.ok(enter(p,s,6700));
 const rt={market:'spot',fetch1m:async()=>[0,60000].map(openTime=>({openTime,closeTime:openTime+59999,open:100,high:115,low:99,close:100})),getFreshCache:async()=>({dataHealth:{ok:false}})};
 let calls=0;
 await cycle(p,[rt],121000,{entryMinute:async(t,b)=>{calls++;return {...b,high:101}}});
 assert.equal(calls,1);assert.equal(p.active.length,0);assert.equal(p.closed[0].exit,60000);assert.equal(p.closed[0].hits,1);
});

test('verified entry-minute prints honor first touch even if both levels traded',async()=>{
 const {entryMinute}=require('../platform/lib/entryMinute');
 for(const first of [110,94]){
  const p=metrics();enter(p,signal(),1);const t=p.active[0];
  const ticks=[100,first,first===110?94:110,100].map((px,a)=>({a,T:10000+a*10,p:String(px)}));
  const observed=await entryMinute(t,bar(t,110,94),async()=>ticks);
  advance(p,t,observed);
  assert.equal(t.why,first===110?'target':'stop');assert.equal(t.exit,10010);
 }
});
test('trade quality excludes old positions and isolates average losses and closed drawdown',()=>{
 const p=metrics();
 p.closed=[5,-4,-3,1].map((net,exit)=>({net,fees:1,market:'spot',rules:'S10',exit}));
 p.closed.push({net:99,market:'spot',rules:'S5'},{net:-22,market:'futures',rules:'F10',fees:1,exit:7});
 const r=report(p,'spot').results;
 assert.equal(r.losses,2);assert.equal(r.mean,-.25);assert.equal(r.drawdown,7);assert.equal(r.averageLoss,-3.5);
 assert.equal(r.averageWin,3);assert.equal(r.fees,4);assert.equal(r.profitFactor,6/7);
 assert.equal(report(metrics(),'spot').results.mean,null);
});
