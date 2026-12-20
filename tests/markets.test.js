'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {MARKETS,marketName,journalNamespace}=require('../platform/lib/market');
const {createFuturesProvider}=require('../platform/lib/futures');
const {createRuntime}=require('../platform/lib/runtime');
const {runScan,CACHE_SCHEMA_VERSION}=require('../platform/lib/scan');
const {buildUniverse}=require('../platform/lib/universe');
const {analyzeSymbol}=require('../platform/lib/analyze');
const {createFileStore}=require('../platform/lib/paperStore');
const T=require('../platform/lib/paperTracker');
const now=Date.now();
const bars=(down=false)=>Array.from({length:80},(_,i)=>{const close=down?200-i*.2+Math.sin(i)*2:100+i;return {openTime:now-(81-i)*60000,closeTime:now-(80-i)*60000-1,open:close+.1,close,high:close+1,low:close-1,volume:i===79?1000:100+i};});
const symbols=['BTC','USDC'].map(base=>({symbol:base+'USDT',baseAsset:base,quoteAsset:'USDT',marginAsset:'USDT',contractType:'PERPETUAL',status:'TRADING'}));
const tickers=symbols.map(s=>({symbol:s.symbol,lastPrice:'100',quoteVolume:'10000000',count:10000,priceChangePercent:'1',closeTime:now}));
function mem(){const map=new Map();return name=>({get:async k=>map.get(name+':'+k),setJSON:async(k,v)=>map.set(name+':'+k,v)});}
function signal(market,side='LONG') {const long=side==='LONG';return {id:'same-signal',symbol:'BTCUSDT',baseAsset:'BTC',quoteAsset:'USDT',tradeType:market,dataSource:MARKETS[market].source,side,entryPrice:100,stopPrice:long?95:105,takeProfit1:long?105:95,takeProfit2:long?109:91,takeProfit3:long?113:87,issuedAt:new Date(now-1000).toISOString(),dataUpdatedAt:new Date(now-1000).toISOString(),expiresAt:new Date(now+3600000).toISOString()};}

test('market validation and ledger identities isolate same symbols and signal IDs',()=>{
 assert.throws(()=>marketName('margin'));assert.equal(marketName(),'spot');
 assert.notEqual(T.tradeIdFor(journalNamespace('production','spot'),'same'),T.tradeIdFor(journalNamespace('production','futures'),'same'));
});
test('futures provider uses only futures endpoints and refuses unsupported fine candles',async()=>{
 const urls=[];const p=createFuturesProvider(async url=>{urls.push(url);if(url.includes('exchangeInfo'))return {symbols:[...symbols,{...symbols[0],symbol:'BTCQUARTER',contractType:'CURRENT_QUARTER'},{...symbols[0],symbol:'HALTED',status:'BREAK'}]};if(url.includes('klines'))return [[1,'100','101','99','100','5',59999]];return [];});
 assert.equal((await p.exchangeInfoTrading()).symbols.length,2);
 await p.ticker24h();await p.premiumIndex();await p.klines('BTCUSDT','15m');await p.klinesRange('BTCUSDT','1m',0,60000);
 assert.ok(urls.every(u=>u.startsWith('https://fapi.binance.com/fapi/v1/')));
 await assert.rejects(()=>p.klinesRange('BTCUSDT','1s',0,60000));
});
test('both universes exclude stable/stable; futures rejects delivery and mismatched margin',()=>{
 for(const market of ['spot','futures']){const u=buildUniverse({exchangeSymbols:[...symbols,{...symbols[0],symbol:'BADUSDT',contractType:'CURRENT_QUARTER'}],tickers:[...tickers,{...tickers[0],symbol:'BADUSDT'}],market});assert.ok(!u.selected.some(s=>s.baseAsset==='USDC'));if(market==='futures')assert.deepEqual(u.selected.map(s=>s.symbol),['BTCUSDT']);}
});
test('spot bearish signals cannot open shorts and futures funding cannot influence spot',()=>{
 const candlesByTf={'15m':bars(true),'1h':bars(true)};
 const spot=analyzeSymbol({symbol:'BTCUSDT',candlesByTf,meta:{tradeType:'spot'}});
 const extra=analyzeSymbol({symbol:'BTCUSDT',candlesByTf,meta:{tradeType:'spot',fundingRate:1}});
 assert.equal(spot.side,'AVOID');assert.equal(spot.stopPrice,null);assert.equal(spot.score,extra.score);assert.equal(extra.fundingRate,null);
 const fut=analyzeSymbol({symbol:'BTCUSDT',candlesByTf,meta:{tradeType:'futures'}});
 assert.equal(fut.side,'SHORT');assert.equal('takeProfit2' in fut,false);assert.equal(fut.riskReward,1.25);assert.ok(fut.stopPrice>fut.entryPrice&&fut.target!=null&&fut.target<fut.entryPrice);
});
test('scan uses supplied market provider; missing funding stays null, never spot substitute',async()=>{
 let candles=0;
 const provider={exchangeInfoTrading:async()=>({symbols,serverTime:now}),ticker24h:async()=>tickers,premiumIndex:async()=>{throw Error('funding unavailable');},klines:async(symbol,tf)=>{candles++;const step={'15m':900000,'1h':3600000,'4h':14400000}[tf],end=Math.floor(Date.now()/step)*step;return bars(true).map((b,i)=>({...b,openTime:end-(80-i)*step,closeTime:end-(79-i)*step-1}));}};
 const scan=await runScan({fundamentalLoader:async()=>null,market:'futures',provider});
 assert.equal(candles,3);assert.equal(scan.market,'futures');assert.equal(scan.opportunities.length,1);
 assert.equal(scan.opportunities[0].dataSource,MARKETS.futures.source);assert.equal(scan.opportunities[0].funding.available,false);assert.equal(scan.opportunities[0].fundingRate,null);
});
test('runtime isolates cache, coalesces parallel scans and backs off when futures unavailable',async()=>{
 const getStore=mem();let spotCalls=0,futureCalls=0;
 const scan=async({market})=>{if(market==='futures'){futureCalls++;throw Error('451 unavailable');}spotCalls++;await new Promise(r=>setTimeout(r,5));return {schemaVersion:CACHE_SCHEMA_VERSION,market,source:MARKETS[market].source,updatedAt:new Date().toISOString(),opportunities:[signal(market)],coverage:{analyzedOk:1},radar:{}};};
 const spot=createRuntime('production',{getStore,market:'spot',runScan:scan});const fut=createRuntime('production',{getStore,market:'futures',runScan:scan});
 await Promise.all([spot.getFreshCache(),spot.getFreshCache(),spot.getFreshCache()]);assert.equal(spotCalls,1);
 const failed=await fut.getFreshCache();assert.equal(failed.dataHealth.ok,false);assert.deepEqual(failed.opportunities,[]);assert.equal(failed.source,MARKETS.futures.source);
 await fut.getFreshCache(true);assert.equal(futureCalls,1);assert.notEqual(spot.cacheStoreName,fut.cacheStoreName);
 assert.equal((await spot.getFreshCache()).opportunities[0].tradeType,'spot');
});
test('journal rejects wrong provenance and new spot shorts',()=>{
 const context={now,activatedAt:now-60000};
 assert.equal(T.eligibility(signal('spot','SHORT'),context).reason,'spot_short_forbidden');
 assert.equal(T.eligibility(signal('spot'),{...context,market:'futures'}).reason,'wrong_market');
 assert.equal(T.eligibility({...signal('futures'),dataSource:MARKETS.spot.source},{...context,market:'futures'}).reason,'wrong_market_source');
 assert.equal(T.eligibility(signal('futures','SHORT'),{...context,market:'futures'}).ok,true);
});
test('independent journals activate, dedupe and report without mixing; legacy retained',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'stmr-markets-'));try{
 const store=createFileStore(path.join(dir,'db.json'));
 for(const market of ['spot','futures']){const env=journalNamespace('production',market);await store.activate(env,now-60000);const r=await T.captureSignals({store,env,market,signals:[signal(market),signal(market)],now,activatedAt:now-60000});assert.equal(r.inserted,1);}
 const legacy=T.tradeFromSignal(signal('spot','SHORT'),{env:'production',now});await store.insertTrade(legacy);
 for(const market of ['spot','futures']){const report=await T.buildReport({store,env:journalNamespace('production',market),market,now});assert.equal(report.allTime.count.issued,1);assert.equal(report.market,market);assert.equal(report.trades[0].source,MARKETS[market].source);}
 const report=await T.buildReport({store,env:'production',now});assert.equal(report.trades[0].legacySpotShort,true);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('futures LONG and SHORT use futures observations and report independent daily outcomes',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'stmr-outcomes-'));try{
 const store=createFileStore(path.join(dir,'db.json')), env=journalNamespace('test','futures');
 await store.activate(env,now-60000);
 for(const side of ['LONG','SHORT']){
 const s={...signal('futures',side),id:side,symbol:side==='LONG'?'BTCUSDT':'ETHUSDT'};
 const t=T.tradeFromSignal(s,{env,now});await store.insertTrade(t);
 const start=t.cursorMs;
 const candles=[{openTime:start,closeTime:start+59999,open:100,high:101,low:99,close:100},{openTime:start+60000,closeTime:start+119999,open:100,high:side==='LONG'?114:101,low:side==='LONG'?99:86,close:side==='LONG'?113:87}];
 const result=await T.monitorLive({store,env,market:'futures',now:start+180000,fetch1m:async symbol=>symbol===s.symbol?candles:[],fetch1s:null});assert.equal(result.stats.fetchErrors,0);
 }
 const r=await T.buildReport({store,env,market:'futures',now});assert.equal(r.allTime.count.closedProfit,2);assert.equal(r.daily.count.issued,2);
 assert.equal((await store.listTrades(journalNamespace('test','spot'))).length,0);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('new captures wait for the first closed candle instead of requesting a reversed time range',async()=>{
 const t=T.tradeFromSignal(signal('futures'),{env:'test:futures',now});let requests=0;
 const result=await T.monitorLive({store:{listLive:async()=>[t]},env:t.env,market:'futures',now,fetch1m:async()=>{requests++;throw Error('must not fetch future interval');}});
 assert.equal(requests,0);assert.equal(result.stats.fetchErrors,0);
});
