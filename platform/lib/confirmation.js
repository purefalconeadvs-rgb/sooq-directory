'use strict';
const {fetchJson}=require('./binance');
const {focusPair}=require('./universe');
const interval=900000;
const all=Object.freeze(['bybit','okx']);

// PAXG has a cash book on the second source and a linear swap on the first.
// A missing instrument must never be replaced with a different gold token.
function venuesFor(s){
 if(s.focus!==true)return all;
 if(!focusPair(s))return [];
 if(s.baseAsset==='BTC')return all;
 return s.tradeType==='spot'?['okx']:['bybit'];
}

async function confirm(s,request=fetchJson,now=Date.now()){
 const end=Date.parse(s.signalCandleAt)+1;
 if(!Number.isFinite(end)||end%interval||now<end||now-end>=interval)return {error:'stale'};
 const spot=s.tradeType==='spot',category=spot?'spot':'linear';
 const requested=venuesFor(s);
 if(!requested.length||(!spot&&s.tradeType!=='futures')||!(spot?['USDT','USDC']:['USDT']).includes(s.quoteAsset)||!/^[A-Z0-9]+$/.test(s.baseAsset)||s.symbol!==s.baseAsset+s.quoteAsset)return {error:'unsupported'};
 const urls={
  bybit:'https://api.bybit.com/v5/market/kline?category='+category+'&interval=15&limit=4&symbol='+s.symbol,
  okx:'https://www.okx.com/api/v5/market/candles?bar=15m&limit=4&instId='+s.baseAsset+'-'+s.quoteAsset+(spot?'':'-SWAP')
 };
 const results=await Promise.allSettled(requested.map(async venue=>request(urls[venue],{timeoutMs:3500,retries:0})));
 const checks=[],venues=[];
 const positive=x=>(typeof x==='number'||typeof x==='string'&&/^\d+(?:\.\d+)?$/.test(x))&&Number.isFinite(+x)&&+x>0;
 for(const [i,venue] of requested.entries()){
  const a=results[i].value;
  const list=venue==='bybit'
   ?a?.retCode===0&&a.result?.symbol===s.symbol&&a.result.category===category&&a.result.list
   :a?.code==='0'&&a.data;
  const row=Array.isArray(list)&&list.find(r=>Array.isArray(r)&&Number(r[0])===end-interval);
  if(!row||(venue==='okx'&&row[8]!=='1')||![1,4,5].every(n=>positive(row[n])))continue;
  checks.push({open:+row[1],close:+row[4]});
  venues.push(venue);
 }
 const available=all.map(venue=>venues.includes(venue));
 if(checks.length<(s.focus===true?1:2))return {error:'missing',available};
 const d=s.side==='LONG'?1:-1;
 // Never use a surviving confirmation to outvote an observed contradiction.
 if(![s.flow,...checks].every(x=>x&&d*(x.close-x.open)>0&&Math.abs(x.close/s.entryPrice-1)<=.005))return {error:'divergence',available};
 return {end,checks,market:s.tradeType,...(s.focus===true?{venues,available}:{})};
}
module.exports={confirm,venuesFor};
