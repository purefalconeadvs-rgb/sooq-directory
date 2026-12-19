'use strict';
const {fetchJson}=require('./binance');
const {dubaiDay}=require('./paperTracker');
const {confirm}=require('./confirmation');
const fee=.001, slip=.0005, minute=60000;
const direction=s=>s.side==='LONG'?1:-1;
const metrics=()=>({cash:1000,active:[],closed:[],days:{},last:0,seen:{}});
function book(p,t,amount,at){
 p.cash+=amount;t.net+=amount;
 const day=dubaiDay(at);
 p.days[day]=(p.days[day]||0)+amount;
 if(p.days[day]<=-30)(p.stoppedDays??={})[day]=true;
}
function pause(p,now){
 const last=p.closed.slice().sort((a,b)=>b.exit-a.exit).slice(0,3);
 return !!p.stoppedDays?.[dubaiDay(now)] || (p.days[dubaiDay(now)]||0)<=-30 ||
  (last.length===3&&last.every(t=>t.net<0)&&now-last[0].exit<7200000);
}
function reason(s,scan){
 const d=direction(s),i=s.indicators, f=s.flow;
 const btc=scan.opportunities.find(x=>x.symbol==='BTCUSDT');
 const breadth=scan.tickers.filter(x=>x.change24h>0).length/scan.tickers.length;
 if(!btc||!Number.isFinite(breadth)||btc.indicators.htfBias!==s.side||
    (d>0?breadth<.5:breadth>.5))return 'market';
 if(!f||s.usdVolume24h<10000000||i.atr/s.entryPrice>.025||!(i.volumeRatio>=1))return 'liquidity';
 if(!(d*f.pressure>0)||!(d*(f.close-f.open)>0))return 'flow';
 if(d>0){
  if(f.close<=f.previous || (f.high48>f.close && f.high48-f.close<i.atr))return 'resistance';
 }else if(!(f.previous<f.floor && f.high>=f.floor-.25*i.atr && f.close<f.floor && i.rsi>=32))return 'retest';
 if(s.tradeType==='futures'&&(!s.funding?.available||d*s.funding.lastFundingRate>.0003))return 'funding';
 return null;
}
function enter(p,s,now){
 const futures=s.tradeType==='futures';
 if((!futures&&s.side!=='LONG')||s.confirmation?.market!==s.tradeType||!(s.score>=.8)||!s.confirmation?.checks||s.confirmation.checks.length!==2||!(now>=s.confirmation.end&&now-s.confirmation.end<900000))return false;
 const d=direction(s),leverage=futures?10:1, price=s.currentPrice*(1+d*slip);
 const dist=d*(price-s.stopPrice);
 if(p.active.length>=4||pause(p,now)||p.active.some(t=>t.base===s.baseAsset)||
  p.closed.some(t=>t.base===s.baseAsset&&now-t.exit<3600000)||
  !(dist>0)||Math.abs(s.currentPrice-s.entryPrice)>.25*Math.abs(s.entryPrice-s.stopPrice)||
  !(d*(s.takeProfit1-price)>price*2*(fee+slip)))return false;
 const first=futures?price+(s.takeProfit1-price)*.5:s.takeProfit1;
 // Keep enough room for entry and both exits if the remainder stops at entry.
 if(futures && d*(first-price)<price*.0055)return false;
 const loss=d*(price-s.stopPrice*(1-d*slip))/price+fee*(1+s.stopPrice*(1-d*slip)/price);
 const available=p.cash-p.active.reduce((n,t)=>n+t.size*t.left/t.leverage,0);
 const size=Math.min(100*leverage,10/loss,available/(1/leverage+fee));
 if(!(size>1))return false;
 const t={market:s.tradeType,symbol:s.symbol,base:s.baseAsset,side:s.side,score:Math.round(s.score*100),
  start:now,cursor:Math.ceil((now+1)/minute)*minute,leverage,size,price,stop:s.stopPrice,
  targets:[first,s.takeProfit2,s.takeProfit3],atr:s.indicators.atr,left:1,hits:0,
  net:0,fees:size*fee,funding:0,mark:s.currentPrice,oi:s.oi,pressure:s.flow.pressure};
 t.rules=futures?'F4':'S4';t.confirmation=s.confirmation;
 book(p,t,-t.fees,now);p.active.push(t);return true;
}
function advance(p,t,b,rates=[]){
 if(b.openTime!==t.cursor||b.closeTime!==t.cursor+minute-1||![b.open,b.high,b.low,b.close].every(x=>Number.isFinite(x)&&x>0)||b.high<Math.max(b.open,b.close)||b.low>Math.min(b.open,b.close))throw Error('candle gap');
 const d=direction(t);
 for(const r of rates){
  if(r.fundingTime<t.cursor||r.fundingTime>=t.cursor+minute)continue;
  const cost=-d*t.size*t.left*Number(r.fundingRate)*Number(r.markPrice)/t.price;
  if(!Number.isFinite(cost)||!(Number(r.markPrice)>0))throw Error('funding missing');
  book(p,t,cost,r.fundingTime);t.funding+=cost;
 }
 function exit(raw,portion,why){
  const px=raw*(1-d*slip),qty=t.size*portion/t.price,cost=qty*px*fee;
  book(p,t,d*qty*(px-t.price)-cost,b.openTime);t.fees+=cost;t.left-=portion;
  if(t.left<1e-8){t.exit=b.openTime;t.why=why;t.left=0;}
 }
 const extreme=d>0?b.low:b.high;
 if(b.openTime>=t.start+14400000)exit(b.open,t.left,'time');
 else if(d*(extreme-t.stop)<=0)exit(d*(b.open-t.stop)<0?b.open:t.stop,t.left,'stop');
 else{
  while(t.hits<3&&d*((d>0?b.high:b.low)-t.targets[t.hits])>=0){
   exit(t.targets[t.hits],(t.rules==='F4'?[.5,.25,.25]:[.4,.3,.3])[t.hits],'target');t.hits++;
  }
  // Stop changes apply only to subsequent candles.
  if(t.hits){
   const protect=t.rules==='F4'?t.price:t.price*(1+d*fee)/(1-d*fee)/(1-d*slip);
   t.stop=d*Math.max(d*t.stop,d*protect,t.hits>=2?d*b.close-t.atr:-Infinity);
  }
 }
 t.mark=b.close;t.cursor+=minute;
}
const url='https://fapi.binance.com';
async function cycle(p,runtimes,now=Date.now()){
 const skipped={};const skip=k=>skipped[k]=(skipped[k]||0)+1;
 const pending=[];
 for(const t of [...p.active]){
  const rt=runtimes.find(r=>r.market===t.market);
  if(t.cursor+minute>now)continue;
  const bars=await rt.fetch1m(t.symbol,t.cursor,now);
  const rates=t.market==='futures'?await fetchJson(url+'/fapi/v1/fundingRate?'+new URLSearchParams({symbol:t.symbol,startTime:t.cursor,endTime:now})): [];
  if(!Array.isArray(rates))throw Error('funding unavailable');
  for(const b of bars){
   if(b.closeTime>=now)break;
   pending.push({t,b,rates});
  }
 }
 for(const {t,b,rates} of pending.sort((x,y)=>x.b.openTime-y.b.openTime)){
   if(!t.left)continue;
   advance(p,t,b,rates);
   if(!t.left){p.closed.push(t);p.active.splice(p.active.indexOf(t),1);}
  }
 for(const t of p.active){
  if(t.left&&t.cursor+minute<=now)throw Error('missing minute');
 }
 const picks=[];const refs={};
 for(const rt of runtimes){
  const scan=await rt.getFreshCache();
  if(!scan.dataHealth?.ok){skip('offline');continue;}
  refs[rt.market]=scan.opportunities.find(s=>s.symbol==='BTCUSDT');
  for(const s of scan.active){
   if(!(s.score>=.8)||!['USDT','USDC'].includes(s.quoteAsset))continue;
   const why=reason(s,scan);
   if(why){skip(why);continue;}
   picks.push({...s});
  }
 }
 for(const s of picks.sort((a,b)=>b.score-a.score)){
  if(p.active.length>=4||pause(p,now))break;
  const key=s.tradeType+':'+s.symbol;
  if(p.seen[key]===s.signalCandleAt)continue;
  if(s.tradeType==='futures'){
   try{
    const rows=await fetchJson(url+'/futures/data/openInterestHist?'+new URLSearchParams({symbol:s.symbol,period:'5m',limit:2}));
    const [a,b]=rows;
    if(!(a.sumOpenInterest>0&&Number(b.sumOpenInterest)>Number(a.sumOpenInterest)&&b.timestamp-a.timestamp===300000&&Math.abs(Date.now()-b.timestamp)<900000))throw Error();
    s.oi=b.sumOpenInterest/a.sumOpenInterest-1;
   }catch{skip('oi');continue;}
  }
  s.confirmation=await confirm(s);
  if(s.confirmation.error){skip('confirmation_'+s.confirmation.error);continue;}
  try{
   const endpoint=s.tradeType==='futures'?url+'/fapi/v1/ticker/bookTicker':'https://data-api.binance.vision/api/v3/ticker/bookTicker';
   const quote=await fetchJson(endpoint+'?symbol='+encodeURIComponent(s.symbol));
   const bid=Number(quote.bidPrice),ask=Number(quote.askPrice);
   if(!(bid>0&&ask>=bid&&ask/bid<=1.0015))throw Error();
   s.currentPrice=direction(s)>0?ask:bid;
  }catch{skip('spread');continue;}
  const at=Date.now();
  if(!(Math.abs(at-Date.parse(s.currentPriceAt))<360000&&at-Date.parse(s.signalCandleAt)<1020000)){skip('stale');continue;}
  if(enter(p,s,at))p.seen[key]=s.signalCandleAt;else skip('risk');
 }
 p.marketFeeds={};
 await Promise.all(runtimes.map(async ({market})=>{
  const btc=refs[market];
  const probe=btc?.flow?await confirm({...btc,tradeType:market,side:btc.flow.close>btc.flow.open?'LONG':'SHORT'}):null;
  const both=!!probe?.checks||probe?.error==='divergence';
  p.marketFeeds[market]=probe?.available||[both,both];
 }));
 p.last=Date.now();p.skipped=skipped;
 return p;
}
function report(p,market){
 const open=p.active.filter(t=>t.market===market),closed=p.closed.filter(t=>t.market===market);
 const unreal=t=>direction(t)*t.size*t.left*(t.mark/t.price-1);
 return {feeds:p.marketFeeds?.[market]??(market==="futures"?p.feeds:null),feedMarket:p.marketFeeds?.[market]?market:null,last:p.last,cash:p.cash,equity:p.cash+p.active.reduce((n,t)=>n+unreal(t),0),open,closed:closed.slice(-100).reverse(),skipped:p.skipped,
 paused:pause(p,Date.now()),count:closed.length,net:closed.reduce((n,t)=>n+t.net,0),
 history:['LONG','SHORT'].map(side=>{const a=closed.filter(t=>t.side===side);return {side,n:a.length,rate:a.length>=30?a.filter(t=>t.net>0).length/a.length:null};})};
}
module.exports={metrics,reason,enter,advance,cycle,report,pause};
