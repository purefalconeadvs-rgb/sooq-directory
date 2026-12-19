'use strict';
const {fetchJson}=require('./binance');
const interval=900000;
async function confirm(s,request=fetchJson,now=Date.now()){
 const end=Date.parse(s.signalCandleAt)+1;
 if(!Number.isFinite(end)||end%interval||now<end||now-end>=interval)return {error:'stale'};
 const spot=s.tradeType==='spot',category=spot?'spot':'linear';
 if((!spot&&s.tradeType!=='futures')||!(spot?['USDT','USDC']:['USDT']).includes(s.quoteAsset)||!/^[A-Z0-9]+$/.test(s.baseAsset)||s.symbol!==s.baseAsset+s.quoteAsset)return {error:'unsupported'};
 const results=await Promise.allSettled([
  request('https://api.bybit.com/v5/market/kline?category='+category+'&interval=15&limit=4&symbol='+s.symbol,{timeoutMs:3500,retries:0}),
  request('https://www.okx.com/api/v5/market/candles?bar=15m&limit=4&instId='+s.baseAsset+'-'+s.quoteAsset+(spot?'':'-SWAP'),{timeoutMs:3500,retries:0})
 ]);
 const [a,b]=results.map(x=>x.value);
 const rows=[a?.retCode===0&&a.result?.symbol===s.symbol&&a.result.category===category?a.result.list:null,b?.code==='0'?b.data:null];
 const checks=rows.map((list,i)=>{
  const row=Array.isArray(list)&&list.find(r=>Number(r[0])===end-interval);
  if(!row||(i===1&&row[8]!=='1')||![1,4,5].every(n=>Number.isFinite(+row[n])&&+row[n]>0))return null;
  return {open:+row[1],close:+row[4]};
 });
 if(checks.some(x=>!x))return {error:'missing',available:checks.map(Boolean)};
 const d=s.side==='LONG'?1:-1;
 if(![s.flow,...checks].every(x=>d*(x.close-x.open)>0&&Math.abs(x.close/s.entryPrice-1)<=.005))return {error:'divergence'};
 return {end,checks,market:s.tradeType};
}
module.exports={confirm};
