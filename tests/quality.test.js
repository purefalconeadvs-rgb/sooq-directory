'use strict';
const {passing}=require('./support/layers');
const test=require('node:test');
const assert=require('node:assert/strict');
const {evidence,comparison,nextScanDelay}=require('../platform/lib/quality');
const {enter,report,metrics}=require('../platform/lib/v3');
const {candlePatterns}=require('../platform/lib/indicators');
const {analyzeSymbol}=require('../platform/lib/analyze');
const {screened,qualifiedSignals}=require('../platform/lib/screened');
const row=(net,exit)=>({net,exit,market:'spot',side:'LONG',rules:'S12',fees:0,size:100,price:100,exitPrice:100});
const sample=(n=30)=>Array.from({length:n},(_,i)=>row(i%3===0?-1:1,i+1));
const assess=(rows,at)=>evidence(rows,'spot','LONG',at);
test('eligibility requires prior closes by market, direction and rules, and uses only the latest 30',()=>{
 const good=sample();
 const other=[{...row(10,24),side:'SHORT'},{...row(10,24),market:'futures'},{...row(10,24),rules:'S6'},row(10,undefined)];
 const rows=[row(-100,0),...other,...good].reverse();
 const {stressedNet,...match}=assess(rows,31);
 assert.ok(Math.abs(stressedNet-7)<1e-10);
 assert.deepEqual(match,{qualified:true,minimum:30,n:30,side:'LONG',wins:20,reason:'pass',net:10,withoutBest:9,firstHalf:5,secondHalf:5,uncertain:0});
 assert.equal(assess(rows,30).qualified,false);
 assert.equal(assess([...good,...other],30).n,29);
 assert.equal(assess([]).reason,'sample');
 assert.equal(assess(good.slice(5)).secondHalf,null);
 assert.equal(assess([...good,row(-100,31)]).reason,'net');
});
test('a windfall, weak half, missing P&L or uncertain execution cannot qualify',()=>{
 const block=(i,v)=>sample().map((t,k)=>k===i?{...t,...v}:t);
 assert.equal(assess(block(0,{entryMinuteUncertain:true})).reason,'uncertain');
 assert.equal(assess(block(0,{net:null})).qualified,false);
 assert.equal(assess([...Array(29).fill(-1),35].map(row)).reason,'outlier');
 assert.equal(assess([...Array(15).fill(2),...Array(15).fill(-1)].map(row)).reason,'unstable');
 assert.equal(assess([...Array(15).fill(-1),...Array(15).fill(2)].map(row)).reason,'unstable');
});
test('small positive net fails after adverse costs, including shorts, partial samples and missing fills',()=>{
 const rows=sample().map(t=>({...t,net:.09,exitPrice:120}));
 const a=assess(rows);
 assert.equal(a.qualified,false);assert.equal(a.reason,'costs');
 assert.ok(Math.abs(a.stressedNet+.60)<1e-10);
 assert.equal(assess(rows.slice(1)).reason,'sample');
 assert.equal(assess([]).stressedNet,null);
 assert.equal(assess(sample().map(t=>({...t,net:.1}))).reason,'costs');
 const shorts=rows.map(t=>({...t,rules:'F12',market:'futures',side:'SHORT',size:500,exitPrice:80,net:.44}));
 const short=evidence(shorts,'futures','SHORT');
 assert.equal(short.reason,'costs');assert.ok(Math.abs(short.stressedNet+.30)<1e-10);
 const good=sample();delete good[0].exitPrice;
 assert.equal(assess(good).reason,'fills');
 assert.equal(assess(good).stressedNet,null);
});
test('comparison is descriptive only, partitioned on information captured at entry',()=>{
 const p=metrics();
 p.closed=[...sample(),...[4,-2,-1,3].map((net,i)=>({...row(net,i),rules:'F12',market:'futures',exhaustion:[false,true,false,null][i]})),
   {...row(97,4),market:'futures',rules:'F6',exhaustion:false}];
 const copy=structuredClone(p);
 const sums=comparison(p.closed);
 assert.deepEqual(sums,{n:4,wins:2,net:4,drawdown:3,unknown:1,
  kept:{n:2,wins:1,net:3,drawdown:1},removed:{n:1,wins:0,net:-2,drawdown:2}});
 assert.deepEqual(report(p,'futures').comparison,sums);
 assert.equal(report(p,'spot').comparison,null);
 assert.deepEqual(p,copy);
});
test('reject a false hammer but allow a genuine hammer and a separate engulfing setup',()=>{
 const bars=[{}, {open:106,close:100,low:99,high:107}];
 assert.deepEqual(candlePatterns([...bars,{open:99,low:98,high:104,close:103}]),[]);
 assert.deepEqual(candlePatterns([...bars,{open:100,low:97,high:102,close:101}]),['hammer_like']);
 assert.deepEqual(candlePatterns([...bars,{open:99,low:98,high:108,close:107}]),['bullish_engulfing']);
});
test('exhaustion is observed from closed prices, versioned and does not inflate the score',()=>{
 const rows=Array.from({length:79},(_,i)=>({closeTime:900000*(i+1)-1,open:100,low:99,high:101,close:100+.1*(i%2),volume:100}));
 const make=tradeType=>analyzeSymbol({symbol:'BTCUSDT',meta:{tradeType},candlesByTf:{'15m':rows}});
 const a=make('futures');
 assert.equal(a.indicators.exhaustion,false);
 rows.at(-1).high=110;
 const b=make('futures');
 assert.equal(b.indicators.exhaustion,true);
 assert.equal(a.id,b.id);
 assert.equal(make('spot').indicators.exhaustion,null);
});
const end=900000;
const iso=ms=>new Date(ms).toISOString();
const signal={analysis:passing('LONG',end),symbol:'BTCUSDT',tradeType:'spot',quoteAsset:'USDT',side:'LONG',baseAsset:'BTC',
 score:.81,currentPrice:100,entryPrice:100,stopPrice:98,indicators:{atr:1.25},flow:{pressure:.25},
 issuedAt:iso(end+10),signalCandleAt:iso(end-1),confirmation:{market:'spot',checks:[{},{}],end},
 depth:{market:'spot',quoteAsset:'USDT',ok:true,at:end+100,books:Array(3).fill({ask:100,bid:99.99,bidUsd:10000,askUsd:10000})}};
function scan(p,now){
 const arr=[signal];
 return screened({dataHealth:{ok:true},market:'spot',opportunities:arr,waiting:arr,active:arr,strong:arr,
  radar:{topOpportunities:arr,breakouts:arr,unusualVolume:arr}},report(p,'spot'),now);
}
test('signals withhold trials on every listing and do not reclassify a fill when evidence changes',()=>{
 const p=metrics();p.closed=sample(29);
 assert.ok(enter(p,signal,end+200));
 const t=p.active[0];
 assert.equal(t.qualifiedAtEntry,false);assert.equal(t.entryDelayMs,200);
 p.closed.push(row(1,300+end));
 assert.equal(report(p,'spot').evidence[0].qualified,true);
 const c=scan(p,end+500);
 assert.equal(c.opportunities[0].selection.qualifiedAtEntry,false);
 assert.equal(c.opportunities[0].target,t.targets[0]);
 const result=qualifiedSignals(c,end+500);
 for(const list of [result.active,result.waiting,result.strong,result.opportunities,...Object.values(result.radar).filter(Array.isArray)])
  assert.equal(list.length,0);
 assert.equal(result.paperOnly,true);
});
test('only a fresh, funded-by-simulation, assessed entry can appear in the signals feed',()=>{
 const p=metrics();p.closed=sample();
 assert.ok(enter(p,signal,end+200));
 const c=scan(p,end+500);
 assert.equal(c.active[0].selection.qualifiedAtEntry,true);
 assert.equal(qualifiedSignals(c,end+119999).active.length,1);
 assert.equal(qualifiedSignals(c,end+120000).active.length,0);
 assert.equal(qualifiedSignals(c,end+100).active.length,0);
 assert.equal(qualifiedSignals({...c,dataHealth:{ok:false}},end+500).active.length,0);
 p.closed.push({...p.active.pop(),exit:end+400});
 assert.equal(qualifiedSignals(scan(p,end+500),end+500).active.length,0);
 assert.equal(scan(metrics(),end+120000).active[0].selection.reason,'late');
});
test('five-minute scan timer realigns to ten seconds past the boundary',()=>{
 for(const now of [0,1,9999,10000,240001,299999,300000,900000,Date.now()]){
  const delay=nextScanDelay(now);
  assert.ok(delay>0&&delay<=300000);
  assert.equal((delay+now)%300000,10000);
 }
});

test('post-assessment results count only current closed fills that passed when entered',()=>{
 const p=metrics();
 const a={...row(1,100),qualifiedAtEntry:true};
 p.closed=[a,{...a,net:-2},{...a,qualifiedAtEntry:false},{...a,rules:'S6'},
  {...a,market:'futures'},{...a,qualifiedAtEntry:undefined}];
 p.active=[{...a,price:1,size:10,mark:1,left:1,exit:null}];
 assert.deepEqual(report(p,'spot').qualifiedClosed,{n:2,wins:1,net:-1});
 assert.deepEqual(report(p,'futures').qualifiedClosed,{n:0,wins:0,net:0});
});
