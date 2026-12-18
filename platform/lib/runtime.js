'use strict';
const binance = require('./binance');
const futures = require('./futures');
const { MARKETS, marketName, journalNamespace } = require('./market');
const { runScan, sanitizeCache, CACHE_SCHEMA_VERSION } = require('./scan');
const { createSqlStore } = require('./paperStore');
const { buildRadar } = require('./analyze');
const CACHE_MAX_AGE_MS = 300000;
function normalizeContext(raw) {
 const c=String(raw||'').trim();return c.replace(/[^a-z0-9-]/gi,'').slice(0,40)||'unknown';
}
function unavailableMarkets() {return {
 forex:{available:false,reason:'يتطلب مزوّد بيانات مرخّص'},metals:{available:false},oil:{available:false},stocks:{available:false},
};}
function createRuntime(contextName, deps={}) {
 const {getStore,getDatabase}=deps, ctx=normalizeContext(contextName), market=marketName(deps.market||'spot');
 const provider=deps.provider || (market==='futures'?futures:binance), spec=MARKETS[market];
 const paperEnv=journalNamespace(ctx,market), cacheStoreName=`stmr-cache-${ctx}-${market}-v3`;
 const blob=()=>getStore(cacheStoreName);
 let inFlight=null, retryAfter=0, memory=null;
 async function loadCache(){try{return memory || await blob().get('dashboard',{type:'json'}) || null;}catch{return memory;}}
 async function saveCache(c){memory=c;try{await blob().setJSON('dashboard',c);}catch{console.warn('Market cache write unavailable',market);}}
 const exchangeCache={get:async()=>{try{return await blob().get('exchange-info',{type:'json'});}catch{return null;}},set:v=>blob().setJSON('exchange-info',v)};
 async function refresh(){
  const scan=await (deps.runScan || runScan)({exchangeCache,market,provider});
  const cache={...scan,market,source:spec.source,listings:[],marketsAvailability:unavailableMarkets(),allowSynthetic:false,
   dataHealth:{ok:scan.opportunities.length>0,source:spec.source,market,lagMs:scan.lagMs,warning:scan.opportunities.length===0?'No instruments could be analysed':scan.coverage.analysisFailed||scan.coverage.skippedForTimeBudget?'Partial market scan':null,coverage:scan.coverage},
   error:null,platformName:'صفقات المتداولين الرابحة',deployContext:ctx};
  await saveCache(cache);return cache;
 }
 async function getFreshCache(force=false){
  const old=await loadCache();const age=old?.updatedAt?Date.now()-Date.parse(old.updatedAt):Infinity;
  const valid=old?.schemaVersion===CACHE_SCHEMA_VERSION && old.market===market && old.source===spec.source;
  // All callers (UI, API and monitor) share one scan; force cannot bypass outage backoff.
  if(valid && (Date.now()<Math.max(retryAfter,old.retryAfter||0)||age<(force?60000:CACHE_MAX_AGE_MS)))return sanitizeCache(old,market);
  if(inFlight)return inFlight;
  inFlight=(async()=>{try{return sanitizeCache(await refresh(),market);}catch(err){
   retryAfter=Date.now()+CACHE_MAX_AGE_MS;
   const c={schemaVersion:CACHE_SCHEMA_VERSION,market,source:spec.source,updatedAt:new Date().toISOString(),retryAfter,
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
 return {ctx,market,paperEnv,isProduction:ctx==='production',cacheStoreName,provider,source:spec.source,loadCache,getFreshCache,refresh,getPaperStore,paperStoreError:()=>storeError,fetch1m,fetch1s,unavailableMarkets};
}
module.exports={createRuntime,normalizeContext,unavailableMarkets};
