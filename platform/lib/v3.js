'use strict';
const {fetchJson}=require('./binance');
const {dubaiDay}=require('./paperTracker');
const {confirm}=require('./confirmation');
const {depth}=require('./depth');
const {focusPair}=require('./universe');
const {plan,minGrade,maxDistance,comparePicks,sameWave,liquid,fee,slip,weights,rulesFor,maxRiskUsd,targetR}=require('./entryPlan');
const {entryMinute}=require('./entryMinute');
const {evidence,comparison,delayReason,pathReason}=require('./quality');
const {layerReason,analysisStats}=require('./analysis');
const isSingle=t=>t.rules==='X8' || t.rules==='S11' || t.rules==='F11' || t.rules==='F10' || t.rules==='S10' || t.rules==='F9' || t.rules==='S9' || t.rules===rulesFor(t.market) ||
 t.rules===(t.market==='spot'?'S7':'F7') || t.rules===(t.market==='spot'?'S6':'F6');
const minute=60000;
const holdingTime=t=>(t.rules==='X8'?48:4)*3600000;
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
function supports(market,quote){
 return quote==='USDT'||(market==='spot'&&quote==='USDC');
}
// Count each base once using the most liquid eligible quote. Flat or missing
// observations give no evidence for either side.
function breadthOf(tickers,market){
 const assets=new Map();
 for(const t of tickers){
  if(!supports(market,t.quoteAsset)||!t.baseAsset||!Number.isFinite(t.change24h))continue;
  const old=assets.get(t.baseAsset);
  if(!old||t.usdVolume24h>old.usdVolume24h)assets.set(t.baseAsset,t);
 }
 const changes=[...assets.values()].filter(t=>t.change24h!==0);
 return changes.length?changes.filter(t=>t.change24h>0).length/changes.length:null;
}

function reason(s,scan,breadth=breadthOf(scan.tickers,s.tradeType)){
 const d=direction(s),i=s.indicators, f=s.flow;
 if(s.focus===true){
  if(!focusPair(s))return 'unsupported';
  if(s.version12)return null;
  const minimum=s.baseAsset==='PAXG'?1000000:10000000;
  if(!Number.isFinite(s.usdVolume24h)||s.usdVolume24h<minimum||
      !(i?.atr>0&&i.atr/s.entryPrice<=.025)||!(Number.isFinite(i.volumeRatio)&&i.volumeRatio>=.5))return 'liquidity';
  if(!f||!(d*(f.close-f.open)>0)||!Number.isFinite(f.pressure)||d*f.pressure<-.25)return 'flow';
  if(s.tradeType==='futures'&&(!s.funding?.available||!Number.isFinite(s.funding.lastFundingRate)||d*s.funding.lastFundingRate>.0003))return 'funding';
  return null;
 }
 const btc=scan.opportunities.find(x=>x.symbol==='BTCUSDT');
 if(!btc||!Number.isFinite(breadth)||btc.indicators.htfBias!==s.side||
    (d>0?breadth<.5:breadth>.5))return 'market';
 if(!f||!Number.isFinite(s.usdVolume24h)||s.usdVolume24h<10000000||!(i.atr>0&&i.atr/s.entryPrice<=.025)||!(i.volumeRatio>=1))return 'liquidity';
 if(!(d*f.pressure>0)||!(d*(f.close-f.open)>0))return 'flow';
 if(d>0){
  if(f.close<=f.previous || (f.high48>f.close && f.high48-f.close<i.atr))return 'resistance';
 }else if(!(f.previous<f.floor && f.high>=f.floor-.25*i.atr && f.close<f.floor && i.rsi>=32))return 'retest';
 if(s.tradeType==='futures'&&(!s.funding?.available||!Number.isFinite(s.funding.lastFundingRate)||d*s.funding.lastFundingRate>.0003))return 'funding';
 return null;
}
function enter(p,s,now,skip=()=>{},trial=false) {
 const reject=key=>{skip(key);return false;};
 const issued=Date.parse(s.issuedAt), end=Date.parse(s.signalCandleAt)+1;
 const timing=delayReason(end,now,s);
 if(timing)return reject(timing);
 if(!supports(s.tradeType,s.quoteAsset)||!Number.isFinite(s.score)||!(s.score>=minGrade(s) && s.score<=1) ||
    !(issued>=end && issued<=now))return reject('invalid_signal');
 if(s.version12){
  if(!s.focus||!focusPair(s)||trial||s.primaryTf!=='5m'||s.strategyVersion!==rulesFor(s.tradeType)||
     !(s.side==='LONG'||(s.tradeType==='futures'&&s.side==='SHORT')))return reject('invalid_signal');
 }else{
  if(s.focus===true&&(!focusPair(s)||!Array.isArray(s.confirmation?.venues)||
     s.confirmation.venues.length!==s.confirmation.checks?.length))return reject('invalid_signal');
  if(s.confirmation?.market!==s.tradeType||s.confirmation.end!==end||
     (s.confirmation.checks?.length!==2&&!(s.focus===true&&s.confirmation.checks?.length===1)))return reject('invalid_signal');
 }
 if(!trial){
  const blocked=layerReason(s,now);
  if(blocked)return reject(blocked);
 }
 if(!s.version12&&sameWave(p,s))return reject('same_wave');
 if(pause(p,now))return reject('paused');
 if(p.active.length>=4)return reject('capacity');
 if(p.active.some(t=>t.base===s.baseAsset))return reject('risk');
 if(p.closed.some(t=>t.base===s.baseAsset&&now-t.exit<(s.version12?900000:3600000)))return reject('cooldown');
 // Merge repeated signals on the same instrument, including across cash and perpetuals.
 if(s.focus===true && !s.version12 && p.closed.some(t=>t.base===s.baseAsset && t.side===s.side &&
   now-t.start<86400000 && t.rules===rulesFor(t.market)))return reject('repeat_direction');
 const order=plan(s,s.currentPrice);
 if(!order)return reject('levels');
 if(order.requiredMove>maxDistance(s))return reject('net_reward');
 const leverage=s.tradeType==='futures'?10:1;
 const available=p.cash-p.active.reduce((n,t)=>n+t.size*t.left/t.leverage,0);
 const size=Math.min(100*leverage,maxRiskUsd/order.loss,available/(1/leverage+fee));
 if(!(size>1))return reject('risk');
 if(!liquid(s,now,size))return reject('depth_size');
 const prior=trial?{qualified:false,reason:'trial'}:evidence(p.closed,s.tradeType,s.side,now);
 // Relaxed decisions are always labelled experimental, irrespective of older wins.
 if(s.focus && ((!s.version12&&s.analysis.candles?.status!=='pass')||s.analysis.fundamental.status!=='pass')){
  prior.qualified=false;prior.reason='incomplete';
 }
 const t={market:s.tradeType,symbol:s.symbol,base:s.baseAsset,side:s.side,score:Math.floor(s.score*100+1e-9),
  ...(!trial?{analysis:structuredClone(s.analysis)}:{}),
  rawScore:s.score,scoreMaximum:s.scoreMaximum,signalPrice:s.entryPrice,entryDelayMs:now-end,
  exhaustion:s.indicators.exhaustion??null,qualifiedAtEntry:prior.qualified,evidenceAtEntry:prior,
  issuedAt:s.issuedAt,signalCandleAt:s.signalCandleAt,signalId:s.id,
  start:now,cursor:Math.floor(now/minute)*minute,leverage,size,price:order.price,stop:s.stopPrice,
  targets:order.targets,atr:s.indicators.atr,left:1,hits:0,initialStop:s.stopPrice,
  net:0,fees:size*fee,funding:0,mark:s.currentPrice,oi:s.oi,pressure:s.flow?.pressure,
  rules:trial?'X8':order.rules,confirmation:s.confirmation,depth:s.depth,netR:order.netR,plannedLoss:size*order.loss};
 book(p,t,-t.fees,now);p.active.push(t);return true;
}
function advance(p,t,b,rates=[]){
 if(b.openTime!==t.cursor||b.closeTime!==t.cursor+minute-1||![b.open,b.high,b.low,b.close].every(x=>Number.isFinite(x)&&x>0)||b.high<Math.max(b.open,b.close)||b.low>Math.min(b.open,b.close))throw Error('candle gap');
 const d=direction(t),single=isSingle(t);
 if(single && (t.targets?.length!==1||!(t.targets[0]>0)||t.left!==1||t.hits!==0))throw Error('invalid single-target position');
 const touch=single && b.firstTouch;
 const at=touch ? touch.at : Math.max(t.start,b.openTime);
 if(touch && !(at>t.start && at<=b.closeTime))throw Error('invalid touch time');
 if(b.entryMinuteUncertain)t.entryMinuteUncertain=true;
 for(const r of rates){
  if((touch&&r.fundingTime>at)||r.fundingTime<=t.start||r.fundingTime<t.cursor||r.fundingTime>=t.cursor+minute)continue;
  const cost=-d*t.size*t.left*Number(r.fundingRate)*Number(r.markPrice)/t.price;
  if(!Number.isFinite(cost)||!(Number(r.markPrice)>0))throw Error('funding missing');
  book(p,t,cost,r.fundingTime);t.funding+=cost;
 }
 function exit(raw,portion,why){
  const px=raw*(1-d*slip),qty=t.size*portion/t.price,cost=qty*px*fee;
  book(p,t,d*qty*(px-t.price)-cost,at);t.fees+=cost;t.left-=portion;
  if(t.left<1e-8){t.exit=at;t.why=why;t.exitPrice=px;t.left=0;}
 }
 const extreme=d>0?b.low:b.high;
 if(b.openTime>=t.start+holdingTime(t))exit(b.open,t.left,'time');
 // A known opening gap takes precedence. Inside an ambiguous candle assume stop first.
 else if(single&&(touch?.kind==='target'||d*(b.open-t.targets[0])>=0)){exit(t.targets[0],1,'target');t.hits=1;}
 else if(d*(extreme-t.stop)<=0)exit(d*(b.open-t.stop)<0?b.open:t.stop,t.left,'stop');
 else if(single){
  if(d*((d>0?b.high:b.low)-t.targets[0])>=0){exit(t.targets[0],1,'target');t.hits=1;}
 }else{
  // Existing positions must settle under their original partial-fill rules.
  while(t.hits<3&&d*((d>0?b.high:b.low)-t.targets[t.hits])>=0){
   exit(t.targets[t.hits],weights(t.rules)[t.hits],'target');t.hits++;
  }
  // Stop changes apply only to subsequent candles.
  if(t.hits){
   const protect=(t.rules==='F4'||t.rules==='F5')?t.price:t.price*(1+d*fee)/(1-d*fee)/(1-d*slip);
   t.stop=d*Math.max(d*t.stop,d*protect,t.hits>=2?d*b.close-t.atr:-Infinity);
  }
 }
 t.mark=b.close;t.cursor+=minute;
}
const url='https://fapi.binance.com';
async function risingInterest(symbol,request=fetchJson,clock=Date.now){
 try{
  const rows=await request(url+'/futures/data/openInterestHist?'+new URLSearchParams({symbol,period:'5m',limit:2}));
  if(!Array.isArray(rows)||rows.length!==2)return null;
  const [a,b]=rows,lag=clock()-b.timestamp;
  if(!rows.every(x=>x.symbol===symbol&&Number.isSafeInteger(x.timestamp)&&
    ['string','number'].includes(typeof x.sumOpenInterest)&&Number.isFinite(+x.sumOpenInterest)&&+x.sumOpenInterest>0)||
    b.timestamp-a.timestamp!==300000||!(lag>=0&&lag<900000))return null;
  const growth=b.sumOpenInterest/a.sumOpenInterest-1;
  return Number.isFinite(growth)&&growth>0?growth:null;
 }catch{return null;}
}
function hasSignal(t,s){
 return t.market===s.tradeType && t.symbol===s.symbol && t.side===s.side && t.signalCandleAt===s.signalCandleAt;
}
// A trial supplies its own screen over the shared snapshot, never changes the
// primary signals, and uses the same time, risk, liquidity and execution gates.
async function cycle(p,runtimes,now=Date.now(),deps={},trialScreen=null){
 const version=trialScreen?()=>'X8':rulesFor;
 const clock=deps.clock||Date.now;
 const getDepth=deps.depth||depth, check=deps.confirm||confirm;
 const skipped={}, byMarket={spot:{},futures:{}};
 function count(market,key) {
   skipped[key]=(skipped[key]||0)+1;
   const row=byMarket[market];
   row[key]=(row[key]||0)+1;
 }
 const pending=[];
 const decisions={spot:{},futures:{}};
 // Retain this candle's one-shot decisions across restarts and missing scans.
 for(const market of Object.keys(decisions)){
  for(const [symbol,d] of Object.entries(p.decisions?.[market]||{})){
   const age=now-(Date.parse(d.signalCandleAt)+1);
   if(d.rules===version(market)&&age>=0&&age<(d.version12?300000:900000))decisions[market][symbol]=d;
  }
 }
 function rejected(s,code){
  count(s.tradeType,code);
  decisions[s.tradeType][s.symbol]={version12:s.version12,status:'rejected',reason:code,at:clock(),rules:version(s.tradeType),side:s.side,signalCandleAt:s.signalCandleAt};
 }
 for(const t of [...p.active]){
  const rt=runtimes.find(r=>r.market===t.market);
  if(t.cursor+minute>now)continue;
  // A 48-hour position can span three provider pages after downtime.
  // Stop at the first complete minute whose opening can settle the time exit.
  const expiry=Math.ceil((t.start+holdingTime(t))/minute)*minute;
  const until=Math.min(now,expiry+minute);
  const rates=t.market==='futures'?await (deps.fetchJson||fetchJson)(url+'/fapi/v1/fundingRate?'+new URLSearchParams({symbol:t.symbol,startTime:t.cursor,endTime:until})): [];
  if(!Array.isArray(rates))throw Error('funding unavailable');
  for(let from=t.cursor;from+minute<=until;from+=1000*minute){
   const bars=await rt.fetch1m(t.symbol,from,Math.min(until,from+1000*minute-1));
   for(const b of bars){
    if(b.closeTime>=until)break;
    pending.push({t,b,rates});
   }
   if(bars.length<1000)break;
  }
 }
 for(const {t,b,rates} of pending.sort((x,y)=>x.b.openTime-y.b.openTime)){
   if(!t.left)continue;
   const first=isSingle(t)&&t.start>=b.openTime;
   const candle=first?await (deps.entryMinute||entryMinute)(t,b):b;
   advance(p,t,candle,rates);
   if(!t.left){p.closed.push(t);p.active.splice(p.active.indexOf(t),1);}
  }
 for(const t of p.active){
  if(t.left&&t.cursor+minute<=now)throw Error('missing minute');
 }
 const picks=[];const refs={};
 const snapshots=await Promise.all(runtimes.map(rt=>rt.getFreshCache()));
 if(!trialScreen){
  p.assessmentStartedAt??=now;
  p.analysisStats={};
 }
 for(const [index,rt] of runtimes.entries()){
  const skip=key=>count(rt.market,key);
  const scan=snapshots[index];
  if(!scan.dataHealth?.ok){skip('offline');continue;}
  refs[rt.market]=scan.opportunities.find(s=>s.symbol==='BTCUSDT');
  const breadth=trialScreen||rt.focus?null:breadthOf(scan.tickers,rt.market);
  if(!trialScreen)p.analysisStats[rt.market]=analysisStats(scan.active,scan.schemaVersion===12&&scan.focus);
  const candidates=trialScreen?trialScreen(scan,rt.market,skip):scan.active;
  for(const s of candidates){
   if(rt.focus===true && (!s.focus||!focusPair(s)||(scan.schemaVersion===12&&!s.version12))){skip('unsupported');continue;}
   if(s.tradeType!==rt.market){skip('invalid_signal');continue;}
   const previous=decisions[rt.market][s.symbol];
   if(previous?.rules===version(rt.market)&&previous.signalCandleAt===s.signalCandleAt&&
      previous.side===s.side&&previous.status==='rejected'){
    decisions[rt.market][s.symbol]=previous;skip(previous.reason);continue;
   }
   if(!Number.isFinite(s.score)||s.score<minGrade(s)||s.score>1){rejected(s,'score');continue;}
   if(!supports(rt.market,s.quoteAsset)){rejected(s,'quote');continue;}
   if(p.seen[s.tradeType+':'+s.symbol]===s.signalCandleAt)continue;
   const timing=delayReason(Date.parse(s.signalCandleAt)+1,clock(),s);
   if(timing){rejected(s,timing);continue;}
   if(!s.focus&&refs[rt.market]?.signalCandleAt!==s.signalCandleAt){rejected(s,'unsynced');continue;}
   const why=trialScreen?null:reason(s,scan,breadth)||layerReason(s,clock());
   if(why){rejected(s,why);continue;}
   // A ticker ranks candidates only. Price and size are checked again on the actual book.
   const estimate=plan(s,s.currentPrice);
   picks.push({...s,requiredMove:estimate?.requiredMove??Infinity});
  }
 }
 for(const s of picks.sort(comparePicks)){
  const skip=code=>rejected(s,code);
  if(p.active.length>=4){skip('capacity');continue;}
  if(pause(p,now)){skip('paused');continue;}
  const key=s.tradeType+':'+s.symbol;
  if(!s.version12&&s.tradeType==='futures'){
   s.oi=await (deps.risingInterest||risingInterest)(s.symbol);
   if(!s.focus&&!s.oi){skip('oi');continue;}
  }
  if(!s.version12){
   s.confirmation=await check(s);
   if(s.confirmation.error){skip('confirmation_'+s.confirmation.error);continue;}
   if(sameWave(p,s)){skip('same_wave');continue;}
  }
  const end=Date.parse(s.signalCandleAt)+1, requested=clock();
  const timing=delayReason(end,requested,s);
  if(timing){skip(timing);continue;}
  const rt=runtimes.find(x=>x.market===s.tradeType);
  const path=Promise.resolve().then(()=>rt.fetch1m(s.symbol,end,requested)).catch(()=>null);
  const [book,rows]=await Promise.all([getDepth(s),path]);
  s.depth=book;
  if(!s.depth.ok){skip('depth_'+s.depth.error);continue;}
  const primary=s.depth.books[0];
  s.currentPrice=direction(s)>0?primary.ask:primary.bid;
  const at=clock();
  const invalid=pathReason(s,rows,at);
  if(invalid||at-requested>5000){skip(invalid||'history_missing');continue;}
  if(!(at-Date.parse(s.currentPriceAt)>=-1000&&at-Date.parse(s.currentPriceAt)<360000)){skip('stale');continue;}
  if(enter(p,s,at,skip,!!trialScreen))p.seen[key]=s.signalCandleAt;
 }
 p.depthHealth={};
 p.marketFeeds={};
 if(!trialScreen)await Promise.all(runtimes.map(async ({market})=>{
  const btc=refs[market];
  if(btc?.version12){
   const q=await getDepth(btc);
   p.depthHealth[market]={symbol:btc.symbol,ok:!!q?.ok,at:q?.at,error:q?.error};
   p.marketFeeds[market]=[!!q?.ok];
   return;
  }
  const [probe,bookCheck]=btc?.flow?await Promise.all([
    check({...btc,tradeType:market,side:btc.flow.close>btc.flow.open?'LONG':'SHORT'}),
    getDepth({...btc,tradeType:market})
  ]):[null,null];
  p.depthHealth[market]={symbol:'BTCUSDT',ok:!!bookCheck?.ok,at:bookCheck?.at,error:bookCheck?.error};
  const both=probe?.checks?.length===2||probe?.error==='divergence';
  p.marketFeeds[market]=probe?.available||[both,both];
 }));
 p.decisions=decisions;
 p.last=clock();p.skipped=skipped;p.skippedByMarket=byMarket;
 return p;
}
function results(trades){
 const ordered=[...trades].sort((a,b)=>a.exit-b.exit);
 let gain=0,loss=0,fees=0,peak=0,drawdown=0,wins=0,losses=0,uncertain=0;
 for(const trade of ordered){
  if(trade.net>0){wins++;gain+=trade.net;}
  if(trade.net<0){losses++;loss-=trade.net;}
  fees+=trade.fees;
  if(trade.entryMinuteUncertain)uncertain++;
  peak=Math.max(peak,gain-loss);
  drawdown=Math.max(drawdown,peak-(gain-loss));
 }
 return {wins,losses,fees,drawdown,uncertain,
  mean:ordered.length?(gain-loss)/ordered.length:null,
  averageWin:wins?gain/wins:null,averageLoss:losses?-loss/losses:null,
  profitFactor:loss?gain/loss:null};
}
function report(p,market){
 const open=p.active.filter(t=>t.market===market),closed=p.closed.filter(t=>t.market===market);
 const unreal=t=>direction(t)*t.size*t.left*(t.mark/t.price-1);
 const current=rulesFor(market);
 const qualified=closed.filter(t=>t.rules===current && t.qualifiedAtEntry===true);
 const qualifiedClosed={n:qualified.length,wins:qualified.filter(t=>t.net>0).length,
   net:qualified.reduce((v,t)=>v+t.net,0)};
 const versions=new Set([current,...[...open,...closed].map(t=>t.rules||'legacy')]);
 const byRules=Array.from(versions,rules=>{
   const match=t=>(t.rules||'legacy')===rules;
   const done=closed.filter(match);
   return {rules,open:open.filter(match).length,count:done.length,wins:done.filter(t=>t.net>0).length,
     net:done.reduce((sum,t)=>sum+t.net,0)};
 });
 const sides=market==='spot'?['LONG']:['LONG','SHORT'];
 return {current,analysisStats:p.analysisStats?.[market]??null,byRules,qualifiedClosed,evidence:sides.map(side=>evidence(closed,market,side)),
 comparison:market==='futures'?comparison(closed):null,results:results(closed.filter(t=>t.rules===current)),targetR,maxRiskUsd,decisions:p.decisions?.[market]||{},marketSkipped:p.skippedByMarket?.[market],depthHealth:p.depthHealth?.[market],feeds:p.marketFeeds?.[market]??(market==="futures"?p.feeds:null),feedMarket:p.marketFeeds?.[market]?market:null,last:p.last,cash:p.cash,equity:p.cash+p.active.reduce((n,t)=>n+unreal(t),0),open,closed:closed.slice(-100).reverse(),skipped:p.skipped,
 paused:pause(p,Date.now()),count:closed.length,net:closed.reduce((n,t)=>n+t.net,0),
 history:['LONG','SHORT'].map(side=>{const a=closed.filter(t=>t.side===side);return {side,n:a.length,rate:a.length>=30?a.filter(t=>t.net>0).length/a.length:null};})};
}
module.exports={metrics,reason,enter,advance,cycle,report,pause,breadthOf,risingInterest,hasSignal};
