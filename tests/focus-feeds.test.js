'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createRuntime}=require('../platform/lib/runtime');
const {runScan,sanitizeCache,CACHE_SCHEMA_VERSION}=require('../platform/lib/scan');
const {buildUniverse}=require('../platform/lib/universe');
const {validateCandles}=require('../platform/lib/candleValidation');
const {createFuturesProvider}=require('../platform/lib/futures');
const {confirm}=require('../platform/lib/confirmation');
const {depth}=require('../platform/lib/depth');

const now=Date.UTC(2026,10,5,12), targets=['BTCUSDT','PAXGUSDT'];
function instrument(baseAsset,quoteAsset='USDT'){
 return {symbol:baseAsset+quoteAsset,baseAsset,quoteAsset,status:'TRADING',isSpotTradingAllowed:true,contractType:'PERPETUAL',marginAsset:quoteAsset};
}
const symbols=[instrument('ETH'),instrument('PAXG'),instrument('BTC','USDC'),instrument('BTC'),instrument('PAXG','USDC'),instrument('XAUT')];
const tickers=symbols.map(({symbol})=>({symbol,count:5000,quoteVolume:symbol==='PAXGUSDT'?2e6:2e9,lastPrice:100,closeTime:now,priceChangePercent:'0.5'}));
function bars(tf){
 const step={'5m':300000,'15m':900000,'4h':14400000}[tf];
 return Array.from({length:80},(_,i)=>{
  const openTime=now-(79-i)*step;
  return {openTime,closeTime:openTime+step-1,open:99+i,close:100+i,high:101+i,low:98+i,volume:100,takerBuy:70};
 });
}
test('focus keeps the two exact USDT pairs, never substitutions, stale, suspended or delivery products',()=>{
 function select(exchangeSymbols,market='spot',quotes=tickers){
  return buildUniverse({exchangeSymbols,tickers:quotes,options:{focus:true,asOf:now},market}).selected.map(t=>t.symbol);
 }
 for(const market of ['spot','futures']){
  assert.deepEqual(select(symbols,market),targets);
  assert.deepEqual(select(symbols.map(x=>x.baseAsset==='PAXG'?{...x,status:'BREAK'}:x),market),['BTCUSDT']);
  assert.deepEqual(select(symbols,market,tickers.map(x=>x.symbol==='PAXGUSDT'?{...x,closeTime:now-120001}:x)),['BTCUSDT']);
  assert.deepEqual(select([{...instrument('BTC'),baseAsset:'PAXG'}],market),[]);
 }
 assert.deepEqual(select([{...instrument('BTC'),isSpotTradingAllowed:false}]),[]);
 assert.deepEqual(select([{...instrument('PAXG'),contractType:'CURRENT_QUARTER'}],'futures'),[]);
 assert.deepEqual(select([{...instrument('PAXG'),marginAsset:'USDC'}],'futures'),[]);
});
test('runtime isolates caches and restricts metadata, analyses and every radar list on both markets',async t=>{
 t.mock.method(Date,'now',()=>now);
 const store=new Map(),keys=new Set();
 const getStore=name=>({get:async k=>store.get(name+k),setJSON:async(k,v)=>store.set(name+k,v)});
 for(const market of ['spot','futures']){
  const calls=[];
  function check(input){assert.deepEqual(input,targets);}
  const provider={
   exchangeInfoTrading:async input=>{check(input);return {symbols};},
   ticker24h:async input=>{check(input);return tickers;},
   premiumIndex:async input=>{check(input);return targets.map(symbol=>({symbol,lastFundingRate:0,time:now}));},
   klines:async(symbol,tf)=>{calls.push(symbol+'-'+tf);return bars(tf);}
  };
  const rt=createRuntime('test',{market,provider,getStore,focus:true,fundamentalLoader:async(at,focus)=>{calls.push(at===now&&focus?'fundamentals':'wrong');return null;}});
  const generic=createRuntime('test',{market,getStore});
  keys.add(rt.cacheStoreName);keys.add(generic.cacheStoreName);
  const old={schemaVersion:CACHE_SCHEMA_VERSION,market,source:rt.source,asOf:new Date(now).toISOString(),opportunities:[instrument('ETH')]};
  await getStore(rt.cacheStoreName).setJSON('dashboard',old);
  assert.equal(await rt.loadCache(),null);
  const scan=await rt.getFreshCache();
  assert.equal(scan.dataHealth.ok,true);
  assert.equal(scan.coverage.cap,2);
  assert.equal(scan.coverage.exchangeTradingSymbols,2);
  assert.deepEqual(scan.coverage.unavailableSymbols,[]);
  assert.deepEqual(scan.coverage.timeframes,['5m','15m','4h']);
  assert.deepEqual(calls.sort(),[...targets.flatMap(x=>[x+'-5m',x+'-15m',x+'-4h']),'fundamentals'].sort());
  assert.deepEqual(scan.tickers.map(row=>row.symbol),targets);
  assert.deepEqual(scan.opportunities.map(row=>row.symbol).sort(),targets);
  assert.ok(scan.opportunities.every(x=>x.focus&&x.version11&&x.primaryTf==='5m'&&x.tradeType===market&&x.trades24h===5000));
  const meta=await getStore(rt.cacheStoreName).get('exchange-info');
  assert.deepEqual(meta.symbols.map(row=>row.symbol).sort(),targets);
  const bad=instrument('ETH');
  const dirty={...scan,radar:{...scan.radar},listings:[bad]};
  for(const key of ['active','strong','waiting','tickers','opportunities'])dirty[key]=[...dirty[key],bad];
  for(const key of ['heatmap','topMovers','unusualVolume','breakouts','topOpportunities'])dirty.radar[key]=[...dirty.radar[key],bad];
  const cleaned=sanitizeCache(dirty);
  assert.ok(!JSON.stringify(cleaned).includes('ETHUSDT'));
  assert.deepEqual(cleaned.radar.heatmap.map(x=>x.symbol),targets);
 }
 assert.equal(keys.size,4);
});
test('focused perpetual requests retain valid tickers during a partial outage and reject mismatched replies',async()=>{
 const provider=createFuturesProvider(async u=>{
  const {pathname,searchParams}=new URL(u),symbol=searchParams.get('symbol');
  if(symbol==='BTCUSDT')return {symbol};
  if(pathname.endsWith('premiumIndex'))throw Error('offline');
  return {symbol:'ETHUSDT'};
 });
 for(const read of [provider.ticker24h,provider.premiumIndex])assert.deepEqual(await read(targets),[{symbol:'BTCUSDT'}]);
});

function fixture(base='PAXG',tradeType='spot'){
 const spot=tradeType==='spot';
 const s={...instrument(base),tradeType,focus:true,side:'LONG',flow:{open:99,close:100},entryPrice:100,signalCandleAt:new Date(now-1).toISOString()};
 const category=spot?'spot':'linear', calls=[];
 const row=()=>[now-900000,99,101,98,100,22,0,0,'1'];
 const levels=d=>Array.from({length:20},(_,i)=>[100+d*(i+1)*.01,5]);
 const feeds={
  bybitC:{retCode:0,result:{symbol:s.symbol,category,list:[row()]}},
  okxC:{code:'0',data:[row()]},
  bybitD:{retCode:0,result:{s:s.symbol,category,b:levels(-1),a:levels(1),ts:now}},
  okxD:{code:'0',data:[{ts:String(now),bids:levels(-1),asks:levels(1)}]},
  primary:{lastUpdateId:200,T:now,E:now,bids:levels(-1),asks:levels(1)},
 };
 const request=async u=>{
  calls.push(u);
  if(u.endsWith('&limit=5'))return {lastUpdateId:199};
  if(u.includes('/depth?'))return feeds.primary;
  if(u.includes('/orderbook?'))return feeds.bybitD;
  if(u.includes('/books?'))return feeds.okxD;
  if(u.includes('/kline?'))return feeds.bybitC;
  if(u.includes('/candles?'))return feeds.okxC;
  throw Error('unavailable');
 };
 return {s,request,feeds,calls};
}
test('focused PAXG uses the same verified secondary venue for closed candles and books, never another product',async()=>{
 for(const market of ['spot','futures']){
  const {s,request,calls,feeds}=fixture('PAXG',market);
  const spot=market==='spot',venue=spot?'okx':'bybit';
  s.confirmation=await confirm(s,request,now);
  assert.deepEqual(s.confirmation.venues,[venue]);
  const r=await depth(s,request,()=>now);
  assert.deepEqual(r.venues,[venue]);assert.equal(r.books.length,2);
  assert.equal(calls.filter(u=>u.includes(venue)).length,2);
  assert.ok(calls.every(u=>u.includes('PAXG')&&!u.includes(spot?'bybit':'okx')));
  assert.ok(calls.filter(u=>u.includes(venue)).every(u=>u.includes(spot?'PAXG-USDT':'category=linear')));
  delete feeds[venue+'D'];
  assert.equal((await depth(s,request,()=>now)).ok,false);
  s.confirmation.venues=[spot?'bybit':'okx'];
  assert.equal((await depth(s,request,()=>now)).error,'unsupported');
  delete feeds[venue+'C'];
  assert.equal((await confirm(s,request,now)).error,'missing');
 }
});
test('BTC focus allows an unavailable secondary but never an observed disagreement or unconfirmed book',async()=>{
 const {s,request,feeds}=fixture('BTC');
 s.confirmation=await confirm(s,request,now);
 assert.deepEqual(s.confirmation.venues,['bybit','okx']);
 assert.equal((await depth(s,request,()=>now)).books.length,3);
 feeds.okxC.data[0][4]=98;
 assert.equal((await confirm(s,request,now)).error,'divergence');
 feeds.okxC.data[0][8]='0';
 s.confirmation=await confirm(s,request,now);
 assert.deepEqual(s.confirmation.venues,['bybit']);
 assert.deepEqual((await depth(s,request,()=>now)).venues,['bybit']);
 feeds.bybitD.result.ts-=5001;
 assert.equal((await depth(s,request,()=>now)).error,'stale');
 delete feeds.bybitC;
 assert.equal((await confirm(s,request,now)).error,'missing');
});
test('BTC partial depth can only fall back to another matching candle, and primary freshness is mandatory',async()=>{
 const {s,request,feeds}=fixture('BTC');
 s.confirmation=await confirm(s,request,now);
 feeds.bybitD.result.ts-=5001;
 assert.deepEqual((await depth(s,request,()=>now)).venues,['okx']);
 feeds.primary.lastUpdateId=198;
 assert.equal((await depth(s,request,()=>now)).error,'stale');
});
test('unfocused gold, unrelated assets or mismatched quotes cannot reuse a relaxed quorum',async()=>{
 const {s,request}=fixture();
 s.focus=false;assert.equal((await confirm(s,request,now)).checks.length,2);
 for (const spec of [instrument('BTC','USDC'),instrument('XAUT'),instrument('ETH')]){
  const wrong={...s,...spec,focus:true};
  assert.equal((await confirm(wrong,request,now)).error,'unsupported');
  assert.equal((await depth(wrong,request,()=>now)).error,'unsupported');
 }
});
test('a quiet focused cash snapshot is retried once and still requires an advancing sequence',async()=>{
 const {s,request}=fixture();
 let attempts=0;
 const probe=async u=>{
  if(u.endsWith('&limit=20')&&++attempts===1)return {lastUpdateId:199};
  return request(u);
 };
 const r=await depth(s,probe,()=>now);
 assert.equal(r.ok,true);
 assert.equal(attempts,2);
});
test('focused spot and perpetual scans are partial when an asset has no verified data',async()=>{
 for(const market of ['spot','futures']){
  const rt=createRuntime('partial',{
   market,focus:true,fundamentalLoader:async()=>null,
   provider:{
    exchangeInfoTrading:async()=>({symbols}),
    ticker24h:async()=>tickers.filter(x=>x.symbol!=='PAXGUSDT').map(t=>({...t,closeTime:Date.now()})),
    premiumIndex:async()=>[],
    klines:async(_,tf)=>{
     const step={'5m':300000,'15m':900000,'4h':14400000}[tf],delta=Math.floor(Date.now()/step)*step-now;
     return bars(tf).map(row=>({...row,openTime:row.openTime+delta,closeTime:row.closeTime+delta}));
    }
   },
   getStore:()=>({get:async()=>null,setJSON:async()=>{}})
  });
  const result=await rt.getFreshCache();
  assert.deepEqual(result.coverage.unavailableSymbols,['PAXGUSDT']);
  assert.equal(result.dataHealth.warning,'Partial market scan');
  assert.deepEqual(result.tickers.map(x=>x.symbol),['BTCUSDT']);
 }
});

test('5m validation omits the active candle and rejects gaps, stale bars and placeholders',()=>{
 const rows=bars('5m');
 const closed=validateCandles(rows,'5m',now);
 assert.equal(closed.length,79);assert.equal(closed.at(-1).closeTime,now-1);
 assert.throws(()=>validateCandles(rows.slice(0,-2),'5m',now),/Stale/);
 assert.throws(()=>validateCandles(rows.filter((_,i)=>i!==42),'5m',now),/Malformed/);
 for(const edit of [{placeholder:true},{closed:false},{nonExecutable:true},{volume:-1},{closeTime:now-2}]){
  assert.throws(()=>validateCandles(rows.map((x,i)=>i===78?{...x,...edit}:x),'5m',now),/Malformed/);
 }
});

test('focused listing has no minimum turnover or trade count and still validates numeric market data',()=>{
 const select=quote=>buildUniverse({exchangeSymbols:symbols,tickers:[quote],options:{focus:true,asOf:now}}).selected;
 const q={...tickers[1],count:'0',quoteVolume:'0',priceChangePercent:'0'};
 assert.equal(select(q)[0].symbol,'PAXGUSDT');
 assert.equal(select({...q,count:1,quoteVolume:0.1}).length,1);
 for(const values of [{count:-2},{count:null},{quoteVolume:' '},{quoteVolume:-1},{lastPrice:0},{lastPrice:'x'}])
  assert.equal(select({...q,...values}).length,0);
});

test('focus cache cannot cross a 5m close, including in-flight snapshots and stale schema data',async t=>{
 let at=now+299999,calls=0;
 t.mock.method(Date,'now',()=>at);
 const store=new Map();
 const rt=createRuntime('focus',{focus:true,
  getStore:()=>({get:async k=>store.get(k),setJSON:async(k,v)=>store.set(k,v)}),
  runScan:async({focus})=>{
   assert.ok(focus);
   const asOf=new Date(at).toISOString();
   if(++calls===1)at+=2;
   return {asOf,updatedAt:asOf,schemaVersion:CACHE_SCHEMA_VERSION,coverage:{},
    opportunities:[{...instrument('BTC'),focus:true,version11:true,tradeType:'spot'}]};
  }
 });
 assert.equal(CACHE_SCHEMA_VERSION,11);
 assert.match(rt.cacheStoreName,/btc-paxg-usdt-v11$/);
 store.set('dashboard',{schemaVersion:9,focus:true,market:'spot',source:rt.source,
  asOf:new Date(at-2).toISOString(),opportunities:[instrument('BTC')]});
 assert.equal(await rt.loadCache(),null);
 const scans=await Promise.all([rt.getFreshCache(),rt.getFreshCache(true)]);
 assert.equal(calls,2);
 assert.ok(scans.every(x=>Date.parse(x.asOf)===at));
 at=now+599999;
 await rt.getFreshCache();assert.equal(calls,2);
 at++;assert.equal(await rt.loadCache(),null);await rt.getFreshCache();assert.equal(calls,3);
});

test('focus outage backoff ends on the next 5m boundary',async t=>{
 let at=now+299960,calls=0;
 t.mock.method(Date,'now',()=>at);
 const rt=createRuntime('focus',{focus:true,getStore:()=>({get:async()=>null,setJSON:async()=>{}}),
  runScan:async()=>{calls++;throw Error('missing prices');}
 });
 assert.equal((await rt.getFreshCache()).retryAfter,now+300000);
 await rt.getFreshCache(true);assert.equal(calls,1);
 at+=40;await rt.getFreshCache();assert.equal(calls,2);
});

test('one shared focused re-scan recovers late candle publication before the scheduled decision',async t=>{
 let at=now+50;
 t.mock.method(Date,'now',()=>at);
 for(const market of ['spot','futures']){
  at=now+50;
  let reads=0;
  const delays=[],writes=[];
  const rt=createRuntime('focus',{focus:true,market,
   getStore:()=>({get:async()=>null,setJSON:async(k,v)=>{if(k==='dashboard')writes.push(v);}}),
   sleep:async ms=>{delays.push(ms);at+=ms;},fundamentalLoader:async()=>null,
   provider:{
    exchangeInfoTrading:async()=>({symbols}),
    ticker24h:async()=>{reads++;return tickers;},premiumIndex:async()=>[],
    klines:async(symbol,tf)=>reads===1 && tf==='5m' && (market==='futures'||symbol==='BTCUSDT')
      ?bars(tf).slice(0,-2):bars(tf),
   }
  });
  const scans=await Promise.all([rt.getFreshCache(),rt.getFreshCache(true),rt.getFreshCache()]);
  assert.deepEqual(delays,[9950]);
  assert.equal(reads,2);
  assert.equal(writes.length,1);
  for(const scan of scans){
   assert.equal(Date.parse(scan.asOf),now+10000);
   assert.deepEqual(scan.coverage.unavailableSymbols,[]);
   assert.equal(scan.opportunities.length,2);
   assert.equal(scan.dataHealth.warning,null);
  }
 }
});

test('an exhausted focused retry preserves healthy data and cannot be forced again on this candle',async t=>{
 let at=now+10000;
 t.mock.method(Date,'now',()=>at);
 for(const failed of ['stale','outage','different']){
  at=now+10000;
  let reads=0;
  const store=new Map();
  const deps={focus:true,
   getStore:()=>({get:async k=>store.get(k),setJSON:async(k,v)=>store.set(k,v)}),
   sleep:async ms=>{assert.equal(ms,1000);at+=ms;},
   runScan:async()=>{
    reads++;
    if(reads===2&&failed==='outage')throw Error('429');
    const missing=reads===2&&failed==='different'?'BTC':'PAXG';
    return {schemaVersion:CACHE_SCHEMA_VERSION,coverage:{analysisFailed:1,unavailableSymbols:[missing+'USDT']},
     opportunities:[instrument(missing==='BTC'?'PAXG':'BTC')],scanErrors:[missing+'USDT: Stale closed candles']};
   }
  };
  const rt=createRuntime('focus',deps);
  const scan=await rt.getFreshCache();
  assert.equal(scan.dataHealth.ok,true);
  assert.equal(scan.dataHealth.warning,'Partial market scan');
  assert.deepEqual(scan.opportunities.map(a=>a.symbol),['BTCUSDT']);
  assert.equal(scan.retryAfter,now+300000);
  at=now+100000;
  await rt.getFreshCache(true);
  await createRuntime('focus',deps).getFreshCache(true);
  assert.equal(reads,2);
  at=now+300000+120000;
  await rt.getFreshCache();
  assert.equal(reads,3);
 }
});

test('a focused rescan never retries quota, malformed, skipped, or expired observations',async t=>{
 let at;
 t.mock.method(Date,'now',()=>at);
 for(const [err,overrides={},offset=10000] of [
   ['429 (rate limited)'],['418 (rate limited)'],['Malformed or missing candles'],
   ['Stale closed candles',{skippedForTimeBudget:1}],['Stale closed candles',{excluded:{noTicker:1}}],
   ['Stale closed candles',{},119000]
 ]){
  at=now+offset;
  let calls=0,waits=0;
  const rt=createRuntime('focus',{focus:true,sleep:async()=>{waits++;},
   getStore:()=>({get:async()=>null,setJSON:async()=>{}}),
   runScan:async()=>{
    calls++;
    return {schemaVersion:CACHE_SCHEMA_VERSION,coverage:{analysisFailed:1,...overrides},
      opportunities:[],scanErrors:['BTCUSDT: '+err]};
   }
  });
  assert.equal((await rt.getFreshCache()).dataHealth.ok,false);
  at+=61000;
  await rt.getFreshCache(true);
  assert.equal(calls,1);
  assert.equal(waits,0);
 }
});

test('5m signal and observation timestamps use the completed primary bar between 15m closes',async t=>{
 const at=now+300000;
 t.mock.method(Date,'now',()=>at);
 const provider={
  exchangeInfoTrading:async()=>({symbols}),
  ticker24h:async()=>tickers.map(q=>({...q,closeTime:at})),
  klines:async(_,tf)=>bars(tf).map(b=>tf==='5m'?{...b,openTime:b.openTime+300000,closeTime:b.closeTime+300000,open:b.open+20,close:b.close+20,low:b.low+20,high:b.high+20}:b),
 };
 const scan=await runScan({focus:true,provider,fundamentalLoader:async()=>null});
 assert.deepEqual(scan.scanErrors,[]);
 assert.equal(scan.opportunities.length,2);
 for(const row of scan.opportunities){
  assert.equal(row.flow.close,198);
  assert.equal(row.signalPrice,198);
  assert.equal(row.signalCandleAt,new Date(at-1).toISOString());
  assert.equal(row.marketDataAt.last5mCloseTime,row.signalCandleAt);
  assert.equal(row.marketDataAt.last15mCloseTime,new Date(now-1).toISOString());
  assert.equal(row.marketDataAt.last5mIsClosed,true);
  assert.equal('fourHour' in row.indicators,false);
  assert.equal('candlesByTf' in row,false);
 }
});

test('a focused cache write completing after a boundary refreshes before returning',async t=>{
 let at=now+299999,calls=0;
 t.mock.method(Date,'now',()=>at);
 const rt=createRuntime('test',{focus:true,
  getStore:()=>({get:async()=>null,setJSON:async()=>{at+=2;}}),
  runScan:async()=>{calls++;return {schemaVersion:CACHE_SCHEMA_VERSION,asOf:new Date(at).toISOString(),
   coverage:{},opportunities:[{...instrument('BTC'),focus:true,version11:true,tradeType:'spot'}]};}
 });
 const x=await rt.getFreshCache();
 assert.equal(calls,2);assert.equal(Date.parse(x.asOf),now+300001);
});

test('v11 evaluates each side from the last closed 5m price and forwards the instrument analysis unchanged',async t=>{
 const strategy=require('../platform/lib/strategy11');
 const at=now+300000,asOf=new Date(at-1).toISOString();
 t.mock.method(Date,'now',()=>at);
 const row={id:'pax-gold',symbol:'paxg',market_cap:356000000,circulating_supply:2000000,
  total_supply:2000000,current_price:178,last_updated:new Date(at-15000).toISOString()};
 const provider={
  exchangeInfoTrading:async()=>({symbols:[instrument('PAXG')]}),
  ticker24h:async()=>[{...tickers[1],closeTime:at,lastPrice:110,quoteVolume:'0',count:0}],
  premiumIndex:async()=>[],
  klines:async(_,tf)=>bars(tf).map(b=>tf==='5m'?{...b,openTime:b.openTime+300000,closeTime:b.closeTime+300000,takerBuy:undefined}:b),
 };
 const analysis={status:'pass',test:'v11'};
 t.mock.method(strategy,'evaluate',(frames,fundamental,market)=>{
  assert.equal(market,'futures');
  assert.deepEqual(Object.keys(frames).sort(),['15m','4h','5m']);
  assert.ok(Object.values(frames).every(a=>a.length===79&&a.every(b=>b.closeTime<at)));
  for(const side of ['LONG','SHORT']){
   const f=fundamental(side);
   assert.equal(f.kind,'supply');assert.equal(f.status,'pass');
  }
  return {analysis,side:'LONG',score:.73,indicators:{},signalPrice:178,signalCandleAt:asOf,primaryTf:'5m'};
 });
 t.mock.method(strategy,'instrument',(evaluation,symbol,market,meta)=>{
  assert.equal(symbol,'PAXGUSDT');assert.equal(market,'futures');assert.equal(meta.tradeType,market);
  assert.equal(meta.fundingRate,null);
  return {...evaluation,symbol,tradeType:market,entryPrice:170};
 });
 const scan=await runScan({market:'futures',provider,focus:true,fundamentalLoader:async()=>({supply:new Map([['pax-gold',row]])})});
 assert.deepEqual(scan.scanErrors,[]);
 assert.equal(scan.active.length,1);
 const signal=scan.active[0];
 assert.equal(signal.analysis,analysis);
 assert.equal(signal.currentPrice,110);
 assert.equal(signal.signalPrice,178);
 assert.equal(signal.signalCandleAt,asOf);
 assert.equal(signal.flow,null);
 assert.equal(signal.version11,true);
});
