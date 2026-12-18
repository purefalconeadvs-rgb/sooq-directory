const test=require('node:test'),assert=require('node:assert/strict');
const {enter,advance,report,metrics,pause,reason}=require('../platform/lib/v3');
const signal=(side='LONG')=>({symbol:'ETHUSDT',baseAsset:'ETH',tradeType:'futures',side,score:.81,currentPrice:100,entryPrice:100,stopPrice:side==='LONG'?95:105,takeProfit1:side==='LONG'?105:95,takeProfit2:109,takeProfit3:113,indicators:{atr:2,rsi:42,volumeRatio:2},flow:{pressure:-.5,open:101,previous:101,close:100,high:102,floor:102},usdVolume24h:2e7,funding:{available:true,lastFundingRate:0}});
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
 assert.ok(Math.abs(t.left-.3)<1e-8);assert.throws(()=>advance(p,t,{...bar(t,109,108),openTime:1}));
});
test('shared limits, spot and history thresholds',()=>{
 const p=metrics();for(let n=0;n<4;n++)assert.ok(enter(p,{...signal(),tradeType:'spot',baseAsset:String(n)},1));
 assert.equal(p.active[0].size,100);assert.equal(enter(p,signal(),2),false);
 p.closed=Array(30).fill({market:'spot',side:'LONG',exit:1,net:-1});
 assert.ok(pause(p,500));assert.equal(report(p,'spot').history[0].rate,0);assert.equal(report(p,'futures').history[0].rate,null);
});
test('short requires breakdown and retest',()=>{
 const s=signal('SHORT'),scan={opportunities:[{symbol:'BTCUSDT',indicators:{htfBias:'SHORT'}}],tickers:[{change24h:-1}]};
 assert.equal(reason(s,scan),null);s.flow.high=101;assert.equal(reason(s,scan),'retest');
});
