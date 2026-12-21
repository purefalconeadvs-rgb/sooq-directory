'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {metrics} = require('../platform/lib/v3');
const {runTrial,trialReport,fourHourFeatures} = require('../platform/lib/trial');
const {runScan} = require('../platform/lib/scan');

const end = Date.parse('2026-12-20T12:00:00Z');
const M = 60000, H = 3600000;
const iso = t => new Date(t).toISOString();
const minuteBar = openTime => ({
  openTime,closeTime:openTime+M-1,open:100,close:100,low:99.9,high:100.1,
});

function scenario(market='spot',d=1) {
  const now = end+10000;
  const row = {
    baseAsset:'ETH',symbol:'ETHUSDT',tradeType:market,quoteAsset:'USDT',
    score:.23,side:'WAIT',currentPrice:100,usdVolume24h:10000000,issuedAt:iso(end+1000),
    signalCandleAt:iso(end-1),currentPriceAt:iso(now),funding:{available:true,lastFundingRate:0},
    flow:{open:100-d*.5,close:100,pressure:d*.1},
    indicators:{fourHour:{
      closeTime:end-1,open:100-d,high:d===1?100.2:102,low:d===1?98:99.8,close:100,
      previousOpen:100-d*.25,previousClose:100-d*.8,ema9:100-d,ema21:100-2*d,
      slope:d*.1,atr:2,rsi:50+10*d,volumeRatio:1.4,priorHigh:99.9,
    }},
  };
  const btc = structuredClone(row);
  Object.assign(btc,{baseAsset:'BTC',symbol:'BTCUSDT',usdVolume24h:1});
  const scan = {market,active:[],opportunities:[row,btc],dataHealth:{ok:true}};
  const rt = {
    market,getFreshCache:async()=>scan,
    fetch1m:async(symbol,from,to)=>[minuteBar(from)],
  };
  const deps = {
    clock:()=>now,risingInterest:async()=>.1,
    confirm:async s=>({market,end,checks:[s.flow,s.flow]}),
    depth:async()=>({ok:true,at:now,market,quoteAsset:'USDT',
      books:Array.from({length:3},()=>({bid:d===1?99.99:100,ask:d===1?100:100.01,bidUsd:10000,askUsd:10000}))}),
  };
  const run=(p=metrics())=>runTrial(p,[rt],now,deps);
  return {now,row,btc,x:row.indicators.fourHour,scan,rt,deps,run};
}

test('scan stores 79-bar observations for the closed four-hour period without trial levels or grades',async t=>{
  t.mock.method(Date,'now',()=>end+10000);
  const bars = tf => Array.from({length:80},(_,i)=>{
    const duration = {'4h':4*H,'15m':15*M,'1h':H}[tf],openTime=end-(79-i)*duration;
    return {openTime,closeTime:openTime+duration-1,open:100+i,close:101+i,low:100+i,high:102+i,volume:100+i,takerBuy:40};
  });
  const scan = await runScan({fundamentalLoader:async()=>null,provider:{
    exchangeInfoTrading:async()=>({symbols:[{symbol:'BTCUSDT',baseAsset:'BTC',quoteAsset:'USDT',status:'TRADING'}]}),
    ticker24h:async()=>[{symbol:'BTCUSDT',closeTime:end,count:20000,quoteVolume:1e8,lastPrice:179,priceChangePercent:1}],
    klines:async(_,tf)=>bars(tf),
  }});
  const f = scan.opportunities[0].indicators.fourHour;
  assert.equal(f.closeTime,end-1);
  assert.equal(f.close,179);
  assert.equal(f.priorHigh,179);
  assert.deepEqual(f,fourHourFeatures(bars('4h').slice(0,-1)));
  assert.equal(fourHourFeatures(bars('4h').slice(0,78)),null);
  assert.equal(JSON.stringify(scan).includes('X8'),false);
  for(const k of ['score','side','target','stopPrice','entryPrice','qualifiedAtEntry']) assert.equal(k in f,false);
});

test('X8 selects independently from WAIT, preserves the primary cache, and cannot qualify',async()=>{
  for(const [market,d,score] of [['spot',1,90],['futures',1,100],['futures',-1,100]]) {
    const s=scenario(market,d),original=structuredClone(s.scan);
    const p=await s.run();
    assert.deepEqual(s.scan,original);
    assert.equal(p.startedAt,s.now);
    assert.equal(p.active.length,1);
    const t=p.active[0];
    assert.equal(t.rules,'X8');assert.equal(t.score,score);
    assert.equal(t.side,d===1?'LONG':'SHORT');
    assert.equal(t.qualifiedAtEntry,false);
    assert.equal(t.stop,100-d*3.2);assert.equal(t.targets.length,1);
    assert.equal(t.leverage,market==='spot'?1:10);
    assert.ok(t.plannedLoss<=5+1e-9 && t.netR===1.25);
    const again=await s.run(structuredClone(p));
    assert.equal(again.active.length,1);
  }
  await assert.rejects(()=>scenario().run({...metrics(),closed:[{rules:'S7'}]}),/separate journal/);
});

test('reject out-of-universe, off-cycle, stale, misaligned, low volume and short spot setup',async()=>{
  for(const change of [
    s=>{s.row.symbol='EOSUSDT';s.row.baseAsset='EOS';},
    s=>{s.row.quoteAsset='USDC';s.row.symbol='ETHUSDC';},
    s=>{s.row.flow.pressure=-.1;},
    s=>{s.row.flow.close=99.99;},
    s=>{s.btc.indicators.fourHour.ema9=95;},
    s=>{s.btc.signalCandleAt=iso(end-1-15*M);},
    s=>{s.x.closeTime=end-1-4*H;},
    s=>{s.x.atr=2.75;},
    s=>{s.x.volumeRatio=1.249;},
    s=>{s.x.priorHigh=100;},
    s=>{s.x.high=102;s.btc.indicators.fourHour.slope=0;},
    s=>{s.deps.clock=()=>end+2*M;},
  ]) {
    const s=scenario();change(s);
    const p=await s.run();assert.equal(p.active.length,0,change.toString());assert.equal(p.cash,1000);
  }
  const s=scenario('spot',-1);s.x.priorHigh=99;
  assert.equal((await s.run()).active.length,0);
});

test('futures respects the pullback, score boundary, funding, rising OI, confirmation and depth',async()=>{
  for(const change of [
    s=>{s.x.previousOpen=98;},
    s=>{s.x.low=99.1;},
    s=>{s.x.ema9=100.1;},
    s=>{s.row.funding.available=false;},
    s=>{s.row.funding.lastFundingRate=.000301;},
    s=>{s.x.volumeRatio=.99;s.x.rsi=50;s.btc.indicators.fourHour.slope=0;},
    s=>{s.deps.risingInterest=async()=>null;},
    s=>{s.deps.confirm=async()=>({error:'missing'});},
    s=>{s.deps.depth=async()=>({ok:false,error:'spread'});},
    s=>{s.rt.fetch1m=async()=>[{...minuteBar(end),low:95}];},
  ]) {
    const s=scenario('futures');change(s);
    assert.equal((await s.run()).active.length,0,change.toString());
  }
  const s=scenario('futures');
  s.x.volumeRatio=.99;s.x.rsi=50;
  const p=await s.run();
  assert.equal(p.active[0].score,80);
});

test('48-hour catch-up pages beyond 1,000 minutes and books funding exactly once',async()=>{
  const s=scenario('futures',-1),p=await s.run(),calls=[];
  const at=end+50*H;
  s.rt.getFreshCache=async()=>({dataHealth:{ok:false}});
  s.rt.fetch1m=async(symbol,from,to)=>{
    calls.push(from);
    assert.ok(to-from<1000*M);
    return Array.from({length:Math.floor((to-from)/M)+1},(_,i)=>minuteBar(from+i*M));
  };
  await runTrial(p,[s.rt],at,{clock:()=>at,entryMinute:async(_,b)=>b,fetchJson:async()=>[
    {fundingTime:end+20*H,fundingRate:.001,markPrice:100},
  ]});
  assert.deepEqual(calls,[end,end+1000*M,end+2000*M]);
  assert.equal(p.startedAt,s.now);
  assert.equal(p.active.length,0);assert.equal(p.closed.length,1);
  const t=p.closed[0];
  assert.equal(t.why,'time');
  assert.equal(t.exit,end+48*H+M);
  assert.ok(Math.abs(t.funding-.001*t.size*100/t.price)<1e-8);
  assert.ok(Math.abs(p.cash-1000-t.net)<1e-8);
});

test('X8 exits the full trade at the single target more than four hours after entry',async()=>{
  const s=scenario(),p=await s.run(),at=end+6*H;
  const target=p.active[0].targets[0];
  s.rt.getFreshCache=async()=>({dataHealth:{ok:false}});
  s.rt.fetch1m=async()=>Array.from({length:360},(_,i)=>({
    ...minuteBar(end+i*M), high:i===305 ? target+1 : 100.1,
  }));
  await runTrial(p,[s.rt],at,{clock:()=>at,entryMinute:async(_,b)=>b});
  const t=p.closed[0];
  assert.equal(t.why,'target');assert.equal(t.left,0);assert.equal(t.hits,1);
  assert.ok(Math.abs(t.net-t.plannedLoss*1.25)<1e-8);
});

test('report scopes both raw journals by fill time, market and version, with drawdown in exit order',()=>{
  const p=metrics(),trial={...metrics(),startedAt:end,last:end+10,skippedByMarket:{spot:{flow:2},futures:{oi:1}}};
  const spot={symbol:'ETHUSDT',market:'spot',start:end,exit:end+2,fees:1,net:4,targets:[103]};
  const rows=rules=>[{...spot,rules,net:-3,exit:end+3},{...spot,rules,net:2,exit:end+4},{...spot,rules},
    {...spot,rules,start:end-1},{...spot,rules,market:'futures'},{...spot,rules:'S6'}];
  trial.closed=rows('X8');p.closed=rows('S10');
  trial.active=[{...spot,rules:'X8',score:80}];
  const r=trialReport(trial,p,'spot');
  assert.deepEqual(r.baseline,{n:3,wins:2,net:3,fees:3,drawdown:3,open:0});
  assert.deepEqual(r.candidate,{...r.baseline,open:1});
  assert.deepEqual(r.skipped,{flow:2});
  assert.deepEqual(r.recent.map(x=>x.net),[2,-3,4]);
  assert.equal(r.active[0].score,80);
  assert.equal(trialReport(null,p,'spot').baseline.n,0);
});
