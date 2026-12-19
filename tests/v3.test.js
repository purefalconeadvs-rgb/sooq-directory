const test=require('node:test'),assert=require('node:assert/strict');
const {enter,advance,report,metrics,pause,reason}=require('../platform/lib/v3');
const signal=(side='LONG')=>({symbol:'ETHUSDT',baseAsset:'ETH',tradeType:'futures',side,score:.81,confirmation:{market:"futures",end:0,checks:[{},{}]},currentPrice:100,entryPrice:100,stopPrice:side==='LONG'?95:105,takeProfit1:side==='LONG'?105:95,takeProfit2:109,takeProfit3:113,indicators:{atr:2,rsi:42,volumeRatio:2},flow:{pressure:-.5,open:101,previous:101,close:100,high:102,floor:102},usdVolume24h:2e7,funding:{available:true,lastFundingRate:0}});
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
 const p=metrics();for(let n=0;n<4;n++)assert.ok(enter(p,{...signal(),tradeType:'spot',confirmation:{...signal().confirmation,market:'spot'},baseAsset:String(n)},1));
 assert.equal(p.active[0].size,100);assert.equal(enter(p,signal(),2),false);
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
