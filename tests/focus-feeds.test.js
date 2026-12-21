'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createRuntime}=require('../platform/lib/runtime');
const {sanitizeCache,CACHE_SCHEMA_VERSION}=require('../platform/lib/scan');
const {buildUniverse}=require('../platform/lib/universe');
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
 const step={'15m':900000,'1h':3600000,'4h':14400000}[tf];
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
   klines:async(symbol,tf)=>{calls.push(symbol);return bars(tf);}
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
  assert.deepEqual(calls.sort(),[...targets,...targets,...targets,'fundamentals'].sort());
  assert.deepEqual(scan.tickers.map(row=>row.symbol),targets);
  assert.deepEqual(scan.opportunities.map(row=>row.symbol).sort(),targets);
  assert.ok(scan.opportunities.every(x=>x.focus&&x.tradeType===market&&x.trades24h===5000));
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
     const step={'15m':900000,'1h':3600000,'4h':14400000}[tf],delta=Math.floor(Date.now()/step)*step-now;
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
