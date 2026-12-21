'use strict';

// Only explicit asset identities are eligible. A failed network series must
// never be replaced by a less demanding snapshot for the same asset.
const day=86400000, minCap=250000000, maxSnapshotAge=30*60000;
const networks=new Map('BTC ETH ADA DOGE LINK XRP LTC BCH XLM UNI ZEC AAVE ALGO ETC ICP COMP CRV LDO DASH SHIB'
  .split(' ').map(x=>[x,x==='SHIB'?'shib_eth':x.toLowerCase()]));
const tokens=new Map(Object.entries({
  PAXG:'pax-gold',BNB:'binancecoin',SOL:'solana',TRX:'tron',HYPE:'hyperliquid',XMR:'monero',NEAR:'near',AVAX:'avalanche-2',
  SUI:'sui',HBAR:'hedera-hashgraph',TAO:'bittensor',QNT:'quant-network',ENA:'ethena',PEPE:'pepe',
  VVV:'venice-token',BTW:'bitway',PIEVERSE:'pieverse',DOT:'polkadot',ASTER:'aster-2',PUMP:'pump-fun',
  ONDO:'ondo-finance',WLD:'worldcoin-wld',ARB:'arbitrum',JUP:'jupiter-exchange-solana',POL:'polygon-ecosystem-token',
  LIT:'lighter',RENDER:'render-token',ATOM:'cosmos',INJ:'injective-protocol',STRK:'starknet',VET:'vechain',
  FIL:'filecoin',STX:'blockstack',PYTH:'pyth-network',AERO:'aero',APT:'aptos',TRUMP:'official-trump',
  TIA:'celestia',SEI:'sei-network',FET:'fetch-ai',BONK:'bonk',PENDLE:'pendle',GRT:'the-graph',FLOKI:'floki',
  RUNE:'thorchain',AR:'arweave',OP:'optimism',USELESS:'useless-3',XPL:'plasma',WIF:'dogwifcoin',THETA:'theta-token',
  SKYAI:'skyai',PONS:'pons',MORPHO:'morpho',JST:'just',SKY:'sky',KAS:'kaspa',CAKE:'pancakeswap-token',
  ZRO:'layerzero',ETHFI:'ether-fi',RAY:'raydium',SUN:'sun-token',GRAM:'the-open-network'
}));
const networkUrl='https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets='+
 [...networks.values()].join(',')+'&metrics=TxCnt,AdrActCnt,SplyCur,CapMrktCurUSD,AssetEODCompletionTime&frequency=1d&limit_per_asset=39&paging_from=end&page_size=1000';
const supplyUrl='https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&sparkline=false';
const positive=x=>Number.isFinite(x)&&x>0;
const numeric=x=>typeof x==='number'?x:typeof x==='string'&&x.trim()?Number(x):NaN;
const missing=(kind=null,reason='unavailable')=>({kind,status:'unavailable',reason,asOf:null,
 marketCapUsd:null,activityPct:null,txPct:null,supplyChangePct:null,circulatingPct:null});
const result=(details,reason,ok)=>({...details,status:ok?'pass':'conflict',reason});
const change=(a,b)=>100*(a/b-1);
const utcDay=ms=>Math.floor(ms/day)*day;
function networkRisk(history,side,at){
 const blank=missing('network');
 if(!Array.isArray(history)||!history.length||!Number.isSafeInteger(at))return blank;
 // One full extra UTC day of lag. Reject even older rows in the window if
 // that edition of the row had not yet finished processing at decision time.
 const end=utcDay(at)-2*day;
 const rows=history.filter(d=>d&&d.time>=end-34*day&&d.time<=end);
 if(rows.length!==35)return missing('network','stale');
 for(const [i,r] of rows.entries()){
  if(r.time!==end-(34-i)*day||!Number.isSafeInteger(r.AssetEODCompletionTime)||
     r.AssetEODCompletionTime*1000>at||r.AssetEODCompletionTime*1000<r.time+day)return missing('network','stale');
  if(![r.SplyCur,r.CapMrktCurUSD,r.TxCnt,r.AdrActCnt].every(positive))return blank;
 }
 const last=rows.at(-1);
 function activity(key){
  const sum=a=>a.reduce((v,t)=>v+t[key],0);
  return change(sum(rows.slice(-7))/7,sum(rows.slice(0,28))/28);
 }
 const activityPct=activity('AdrActCnt'),txPct=activity('TxCnt'),supplyChangePct=change(last.SplyCur,rows.at(-31).SplyCur);
 if(![activityPct,txPct,supplyChangePct].every(Number.isFinite))return blank;
 const details={...blank,asOf:new Date(end).toISOString(),activityPct,txPct,supplyChangePct,marketCapUsd:last.CapMrktCurUSD};
 if(last.CapMrktCurUSD<minCap)return result(details,'small_cap',false);
 if(side==='LONG'&&supplyChangePct>2+1e-9)return result(details,'dilution',false);
 if(side==='LONG'&&Math.max(txPct,activityPct)<=-15+1e-9)return result(details,'network_weak',false);
 if(['SHORT','AVOID'].includes(side)&&Math.min(txPct,activityPct)>=15-1e-9)return result(details,'network_strong',false);
 return result(details,'network_ok',true);
}
function supplyRisk(row,base,price,at){
 const blank=missing('supply');
 if(!row||!tokens.has(base))return blank;
 if(row.id!==tokens.get(base)||row.symbol!==base.toLowerCase())return missing('supply','mismatch');
 const updated=Date.parse(row.last_updated);
 if(!Number.isSafeInteger(at)||!Number.isFinite(updated)||updated>at||at-updated>maxSnapshotAge)return missing('supply','stale');
 const {market_cap:cap,circulating_supply:float,total_supply:total,current_price:usd}=row;
 if(![cap,float,total,usd,price].every(positive))return blank;
 // Deliberately exclude wrapped products, multi-token lots and namesakes.
 if(float>total*1.00001||Math.abs(price/usd-1)>.05+1e-12||Math.abs(float*usd/cap-1)>.05+1e-12)
  return missing('supply','mismatch');
 const details={...blank,asOf:new Date(updated).toISOString(),marketCapUsd:cap,circulatingPct:Math.min(100,100*float/total)};
 if(cap<minCap)return result(details,'small_cap',false);
 if(details.circulatingPct<50)return result(details,'float_low',false);
 return result(details,'supply_ok',true);
}
function compileNetwork(payload){
 const data=new Map();
 if(!Array.isArray(payload?.data)||payload.next_page_url)return data;
 for(const row of payload.data){
  if(!row||typeof row.asset!=='string')continue;
  if(!data.has(row.asset))data.set(row.asset,[]);
  data.get(row.asset).push({time:Date.parse(row.time),TxCnt:numeric(row.TxCnt),AdrActCnt:numeric(row.AdrActCnt),
   SplyCur:numeric(row.SplyCur),CapMrktCurUSD:numeric(row.CapMrktCurUSD),AssetEODCompletionTime:numeric(row.AssetEODCompletionTime)});
 }
 for(const rows of data.values())rows.sort((a,b)=>a.time-b.time);
 return data;
}
function compileSupply(rows){
 const data=new Map();
 if(Array.isArray(rows))for(const r of rows){
  if(!r||typeof r.id!=='string')continue;
  data.set(r.id,data.has(r.id)?null:r);
 }
 return data;
}
async function request(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(4800),headers:{Accept:'application/json'}});
 if(!r.ok)throw Error('Fundamental data unavailable');
 return r.json();
}
function makeLoader(get=request){
 const entries=new Map();
 async function cached(url,at,ttl,parse){
  const old=entries.get(url);
  if(old&&at>=old.at&&at<old.until)return old.promise;
  const slot={at,until:at+ttl};
  slot.promise=Promise.resolve().then(()=>get(url)).then(parse).then(data=>{
   if(data.size===0)throw Error('empty data');
   return data;
  }).catch(()=>{slot.until=at+5*60000;return new Map();});
  entries.set(url,slot);
  return slot.promise;
 }
 return async function load(at,focus=false){
  const [network,supply]=await Promise.all([cached(focus?networkUrl.replace(/assets=[^&]+/,'assets=btc'):networkUrl,at,3600000,compileNetwork),
    cached(focus?supplyUrl+'&ids=pax-gold':supplyUrl,at,10*60000,compileSupply)]);
  return {network,supply};
 };
}
function fundamentals(base,side,price,at,feeds){
 if(networks.has(base))return networkRisk(feeds?.network?.get(networks.get(base)),side,at);
 if(tokens.has(base))return supplyRisk(feeds?.supply?.get(tokens.get(base)),base,price,at);
 return missing();
}
module.exports={fundamentals,networkRisk,supplyRisk,loadFundamentals:makeLoader(),makeLoader};
