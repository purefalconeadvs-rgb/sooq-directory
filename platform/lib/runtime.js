'use strict';
const binance = require('./binance');
const futures = require('./futures');
const { MARKETS, marketName, journalNamespace } = require('./market');
const { runScan, sanitizeCache, CACHE_SCHEMA_VERSION } = require('./scan');
const { createSqlStore } = require('./paperStore');
const { buildRadar } = require('./analyze');
const CACHE_MAX_AGE_MS = 300000;
const BAR_MS = 15 * 60000;
const sameCandle = (asOf, now) => asOf <= now && Math.floor(asOf / BAR_MS) === Math.floor(now / BAR_MS);
function normalizeContext(raw) {
 const c=String(raw||'').trim();return c.replace(/[^a-z0-9-]/gi,'').slice(0,40)||'unknown';
}
function unavailableMarkets() {return {
 forex:{available:false,reason:'يتطلب مزوّد بيانات مرخّص'},metals:{available:false},oil:{available:false},stocks:{available:false},
};}
function createRuntime(contextName, deps={}) {
 const {getStore,getDatabase}=deps, ctx=normalizeContext(contextName), market=marketName(deps.market||'spot');
 const provider=deps.provider || (market==='futures'?futures:binance), spec=MARKETS[market];
 const focus=deps.focus===true;
 const namespace=focus?'btc-paxg-usdt-v1':'v3';
 const paperEnv=journalNamespace(ctx,market), cacheStoreName=`stmr-cache-${ctx}-${market}-${namespace}`;
 const blob=()=>getStore(cacheStoreName);
 let inFlight=null, retryAfter=0, memory=null;
 async function loadCache(){
  try{
   const value=memory || await blob().get('dashboard',{type:'json'}) || null;
   if(focus!==(value?.focus===true))return null;
   return focus?sanitizeCache(value,market,true):value;
  }catch{return null;}
 }
 async function saveCache(c){memory=c;try{await blob().setJSON('dashboard',c);}catch{console.warn('Market cache write unavailable',market);}}
 const exchangeCache={get:async()=>{try{return await blob().get('exchange-info',{type:'json'});}catch{return null;}},set:v=>blob().setJSON('exchange-info',v)};
 async function refresh(){
  // Never commit a pre-close snapshot as a post-close scan. All callers share this retry.
  let scan, asOf;
  for(let attempt=0;attempt<2;attempt++){
   const started=Date.now();
   scan=await (deps.runScan || runScan)({exchangeCache,market,provider,focus,fundamentalLoader:deps.fundamentalLoader});
   if(focus)scan=sanitizeCache(scan,market,true);
   asOf=scan.asOf ?? new Date(started).toISOString();
   if(sameCandle(Date.parse(asOf),Date.now()))break;
   if(attempt)throw Error('Market snapshot expired during refresh');
  }
  const cache={...scan,asOf,market,focus,source:spec.source,listings:[],marketsAvailability:unavailableMarkets(),allowSynthetic:false,
   dataHealth:{ok:scan.opportunities.length>0,source:spec.source,market,lagMs:scan.lagMs,warning:scan.opportunities.length===0?'No instruments could be analysed':scan.coverage.analysisFailed||scan.coverage.skippedForTimeBudget||scan.coverage.unavailableSymbols?.length?'Partial market scan':null,coverage:scan.coverage},
   error:null,platformName:'صفقات المتداولين الرابحة',deployContext:ctx};
  await saveCache(cache);return cache;
 }
 async function getFreshCache(force=false){
  const old=await loadCache(), now=Date.now();
  const asOf=Date.parse(old?.asOf ?? old?.updatedAt);
  const valid=old?.schemaVersion===CACHE_SCHEMA_VERSION && old.market===market && old.source===spec.source;
  // All callers (UI, API and monitor) share one scan; force cannot bypass outage backoff.
  if(valid && !old.dataHealth?.ok && now<Math.max(retryAfter,old.retryAfter||0))return sanitizeCache(old,market);
  if(valid && sameCandle(asOf,now) && now-asOf<(force?60000:CACHE_MAX_AGE_MS))return sanitizeCache(old,market);
  if(inFlight)return inFlight;
  inFlight=(async()=>{try{return sanitizeCache(await refresh(),market);}catch(err){
   retryAfter=Date.now()+CACHE_MAX_AGE_MS;
   const c={schemaVersion:CACHE_SCHEMA_VERSION,market,focus,source:spec.source,updatedAt:new Date().toISOString(),retryAfter,
    opportunities:[],active:[],waiting:[],strong:[],tickers:[],radar:buildRadar([],[]),listings:[],coverage:null,
    marketsAvailability:unavailableMarkets(),allowSynthetic:false,available:false,error:String(err.message||err),
    lastSuccessfulAt:old?.dataHealth?.ok?old.updatedAt:old?.lastSuccessfulAt||null,
    dataHealth:{ok:false,market,source:spec.source,warning:market==='futures'?'بيانات العقود الآجلة غير متاحة من المصدر؛ لا تُستبدل بأسعار الفوري.':'بيانات السوق الفوري غير متاحة من المصدر.',reason:String(err.message||err)},deployContext:ctx};
   await saveCache(c);return c;
  }finally{inFlight=null;}})();return inFlight;
 }
 let paperStore=null,storeError=null;
 function getPaperStore(){try{if(!paperStore){paperStore=createSqlStore(getDatabase().pool);paperStore.kind='postgresql';}return paperStore;}catch(e){storeError=String(e.message||e);return null;}}
 const fetch1m=(symbol,start,end)=>provider.klinesRange(symbol,'1m',start,end,1000);
 const fetch1s=market==='spot'?(symbol,start,end)=>provider.klinesRange(symbol,'1s',start,end,60):null;
 return {ctx,market,focus,paperEnv,isProduction:ctx==='production',cacheStoreName,provider,source:spec.source,loadCache,getFreshCache,refresh,getPaperStore,paperStoreError:()=>storeError,fetch1m,fetch1s,unavailableMarkets};
}
module.exports={createRuntime,normalizeContext,unavailableMarkets};
