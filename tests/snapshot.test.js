'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateCandles } = require('../platform/lib/candleValidation');
const { runScan, CACHE_SCHEMA_VERSION } = require('../platform/lib/scan');
const { createRuntime } = require('../platform/lib/runtime');
const { buildUniverse } = require('../platform/lib/universe');
const { screened } = require('../platform/lib/screened');
const { rulesFor } = require('../platform/lib/entryPlan');

const noon = Date.parse('2026-03-05T12:00:00Z');
const intervals = { '15m': 900000, '1h': 3600000, '4h': 14400000 };
const iso = ms => new Date(ms).toISOString();
function bars(tf) {
  const step = intervals[tf];
  return Array.from({length: 80}, (_,i) => {
    const openTime = noon - (80-i)*step;
    const close = 200-i*.2+Math.sin(i)*2;
    return {openTime,closeTime:openTime+step-1,open:close+.1,high:close+1,low:close-1,close,volume:100+i};
  });
}
function universe(rows) {
  const exchangeSymbols = [], tickers = [];
  for (const [baseAsset,quoteAsset,volume,closeTime=noon] of rows) {
    const symbol = baseAsset + quoteAsset;
    exchangeSymbols.push({symbol,baseAsset,quoteAsset,status:'TRADING',contractType:'PERPETUAL',marginAsset:quoteAsset});
    tickers.push({symbol,closeTime,lastPrice:'180',priceChangePercent:'1',count:50000,quoteVolume:1e6*volume});
  }
  return { exchangeSymbols, tickers };
}

test('each timeframe requires the most recent completed bar, including immediately after a close', () => {
  for (const [tf,step] of Object.entries(intervals)) {
    const rows = bars(tf);
    assert.equal(validateCandles(rows,tf,noon-1).at(-1).closeTime,noon-step-1);
    assert.equal(validateCandles(rows,tf,noon).at(-1).closeTime,noon-1);
    assert.throws(() => validateCandles(rows.slice(0,-1),tf,noon+500),/Stale/);
  }
});

test('one candle cutoff for a scan spanning a boundary and missing funding cannot pass as zero', async t => {
  let now = noon-25;
  t.mock.method(Date,'now',()=>now);
  const {exchangeSymbols:symbols,tickers} = universe([['BTC','USDT',30],['ETH','USDT',50]]);
  const provider = {
    exchangeInfoTrading:async()=>({symbols}),
    ticker24h:async()=>tickers,
    premiumIndex:async()=>[{symbol:'BTCUSDT',lastFundingRate:null,time:noon},{symbol:'ETHUSDT',lastFundingRate:'0',time:noon}],
    klines:async(_,tf)=>{ now = noon+50; return bars(tf); },
  };
  const scan = await runScan({fundamentalLoader:async()=>null,market:'futures',provider});
  assert.equal(scan.asOf,iso(noon-25));
  assert.equal(scan.updatedAt,iso(noon+50));
  assert.equal(scan.opportunities.length,2);
  for (const o of scan.opportunities) {
    assert.equal(o.signalCandleAt,iso(noon-intervals['15m']-1));
    assert.equal(o.funding.available,o.symbol==='ETHUSDT');
  }
});

test('a market cache cannot straddle a 15m boundary and concurrent callers share one rollover retry', async t => {
  let now = noon-50, calls = 0;
  t.mock.method(Date,'now',()=>now);
  const writes = [];
  const rt = createRuntime('test',{
    getStore:()=>({get:async()=>null,setJSON:async(_,v)=>writes.push(v)}),
    runScan:async()=>{
      const asOf = iso(now);
      if (++calls===1) now = noon+1;
      return {asOf,schemaVersion:CACHE_SCHEMA_VERSION,updatedAt:iso(now),opportunities:[{symbol:'BTCUSDT'}],coverage:{}};
    },
  });
  const scans = await Promise.all([rt.getFreshCache(),rt.getFreshCache(true),rt.getFreshCache()]);
  assert.equal(calls,2);
  assert.equal(writes.length,1);
  assert.ok(scans.every(s=>s.asOf===iso(noon+1)));
  now = noon+100;
  await rt.getFreshCache();
  assert.equal(calls,2);
  now = noon+intervals['15m']-10;
  await rt.getFreshCache();
  assert.equal(calls,3);
  now += 10;
  const fresh = await rt.getFreshCache();
  assert.equal(calls,4);
  assert.equal(fresh.asOf,iso(now));
});

test('stale or unsupported quotes cannot win dedup or consume slots needed by BTCUSDT', () => {
  const input = universe([
    ['BTC','USDT',12],['BTC','USDC',95],['BTC','FDUSD',400],
    ['ETH','USDC',80],['ETH','USDT',50],['XRP','BTC',300],
    ['SOL','USDT',20],['SOL','USDC',90,noon-120001],['ADA','FDUSD',350],
  ]);
  const selected = (market,cap=60) => buildUniverse({...input,market,options:{asOf:noon,supportedQuotesOnly:true,cap}})
    .selected.map(x=>x.symbol).sort();
  assert.deepEqual(selected('spot'),['BTCUSDT','ETHUSDC','SOLUSDT']);
  assert.deepEqual(selected('futures'),['BTCUSDT','ETHUSDT','SOLUSDT']);
  assert.deepEqual(selected('spot',1),['BTCUSDT']);
});

test('a filled signal keeps its own score and identity on rescans, with no executable levels on stale bars', () => {
  const s = {id:'later',symbol:'ETHUSDT',tradeType:'spot',side:'LONG',signalCandleAt:iso(noon-1),
    issuedAt:iso(noon+2000),score:.88,scoreMaximum:91,signalPrice:123,currentPrice:124};
  const tr = {signalId:'original',symbol:s.symbol,market:s.tradeType,side:s.side,signalCandleAt:s.signalCandleAt,
    rules:rulesFor('spot'),issuedAt:iso(noon+50),start:noon+100,score:82,rawScore:.823,scoreMaximum:93,
    signalPrice:122,price:122.1,initialStop:120,targets:[125],netR:1.25};
  const project = at => screened({market:'spot',opportunities:[s]}, {open:[tr],closed:[]}, at).opportunities[0];
  const current = project(noon+4000);
  assert.equal(current.selection.status,'entered');
  assert.equal(current.id,tr.signalId);
  assert.equal(current.score,tr.rawScore);
  assert.equal(current.issuedAt,tr.issuedAt);
  assert.equal(current.scoreMaximum,tr.scoreMaximum);
  assert.equal(current.signalPrice,tr.signalPrice);
  assert.equal(current.currentPrice,s.currentPrice);
  assert.deepEqual(current.latestScan,{id:s.id,issuedAt:s.issuedAt,score:s.score});
  delete tr.rawScore;
  assert.equal(project(noon+4000).score,.82);
  const stale = project(noon+intervals['15m']);
  assert.equal(stale.selection.reason,'stale');
  assert.equal(stale.entryPrice,null);
  assert.equal(stale.target,null);
});
