'use strict';

// Independent, paper-only EUR/USD book. Bid and ask are indicative broker
// quotes. Closed OHLC is mid-price, so exits include an estimated half spread.
const {fetchForex,forexMinuteHistory,weekend}=require('./forex');
const {assessTechnicals}=require('./technicals');
const {ema,sma,rsi,atr,macd,bollinger,volumeRatio}=require('./indicators');
const {maxRiskUsd,targetR,minGrade}=require('./entryPlan');
const {pause}=require('./v3');
const {dubaiDay}=require('./paperTracker');

const minute=60000, quarter=15*minute, pip=.0001;
const iso=t=>new Date(t).toISOString();
const missing=()=>({kind:'calendar',status:'unavailable',reason:'unavailable',asOf:null,eventAt:null});
const initial=()=>({cash:1000,active:[],closed:[],days:{},last:0,decision:null});
const grade=minGrade({focus:true});

async function calendar(at,load=async url=>{
 const r=await fetch(url,{signal:AbortSignal.timeout(4000)});
 if(!r.ok)throw Error('calendar');
 return r.json();
}){
 try{
  const range=new URLSearchParams({countries:'US,EU',importance:'high',from:iso(at-quarter),
    to:iso(at+86400000),limit:200});
  const events=await load('https://biquote.io/api/calendar?'+range);
  if(!Array.isArray(events)||events.length>=200||events.some(e=>
    !['US','EU'].includes(e?.countryCode)||e.importance!=='high'||!Number.isFinite(Date.parse(e.time))))return missing();
  const times=events.filter(e=>e.timeMode==='exact').map(e=>Date.parse(e.time))
   .filter(t=>t>=at-quarter).sort((a,b)=>a-b);
  const eventAt=times.length?iso(times[0]):null,block=times.length>0&&times[0]<=at+quarter;
  if(!block && events.some(e=>e.timeMode!=='exact'))return missing();
  return {kind:'calendar',status:block?'conflict':'pass',reason:block?'calendar_event':'calendar_clear',asOf:iso(at),eventAt};
 }catch{return missing();}
}

// No central transaction volume in this feed. Quote activity contributes
// only five points. Keep the 15m bias and higher-timeframe check independent.
function analyzeFx(candles,fundamental,at){
 const bars=candles['15m'],last=bars.at(-1),prices=bars.map(b=>b.close);
 const fast=ema(prices,9).at(-1),slow=ema(prices,21).at(-1),mean=sma(prices,50).at(-1);
 const strength=rsi(prices).at(-1),momentum=macd(prices),range=atr(bars).at(-1);
 const band=bollinger(prices),activity=volumeRatio(bars.map(b=>b.volume));
 const d=fast>slow?1:-1,bias=d===1?'LONG':'SHORT';
 const {technical,candles:patterns}=assessTechnicals(candles,bias,{focus:true,forex:true});
 const points=[
  [20,d*(fast-slow)>0],[10,d*(last.close-mean)>0],
  [15,d*(strength-50)>2 && d*(strength-50)<=20],
  [15,d*momentum.hist.at(-1)>0 && d*momentum.line.at(-1)>0],
  [5,d*(last.close-band.mid.at(-1))>0 && last.close<band.upper.at(-1)&&last.close>band.lower.at(-1)],
  [10,d*(last.close-last.open)>0],[5,activity>=1],[10,technical.trend1h===bias],
  [5,technical.trend4h===bias],[5,patterns.status==='pass']
 ];
 const score=points.reduce((n,[w,yes])=>n+(yes?w:0),0)/100;
 const side=score>=.62?bias:'WAIT';
 const status=[technical.status,patterns.status,fundamental.status];
 return {symbol:'EURUSD',side,score,scoreIsCalibratedProbability:false,focus:true,issuedAt:iso(at),
  signalCandleAt:iso(last.closeTime),signalPrice:last.close,indicators:{atr:range,rsi:strength},
  analysis:{technical,candles:patterns,fundamental,end:last.closeTime+1,side:bias,
   status:['conflict','unavailable','neutral'].find(k=>status.includes(k))||'pass'}};
}

function entryReason(p,s,q,at){
 const {technical,candles,fundamental,end}=s.analysis;
 const d=s.side==='LONG'?1:-1;
 if(!q.ok||!Number.isSafeInteger(q.asOf)||!(Number.isFinite(q.price)&&q.price>0)||at-q.asOf>=120000||q.asOf<end||q.asOf>at+1000||weekend(at))return 'delayed';
 if(p.active.length)return 'open';
 if(at<end||at-end>=120000)return 'late';
 if(!Number.isFinite(s.score)||s.score<grade||s.score>1||!['LONG','SHORT'].includes(s.side))return 'score';
 if(technical.status!=='pass')return 'technical';
 if(!['neutral','pass'].includes(candles.status))return 'candles';
 if(fundamental.status==='conflict')return 'fundamental';
 if(!(Number.isFinite(q.ask)&&Number.isFinite(q.bid)&&q.ask>=q.bid&&q.bid>0&&q.ask-q.bid<=3*pip+1e-10))return 'spread';
 if(!(s.indicators.atr>0)||Math.abs(q.price-s.signalPrice)>.5*s.indicators.atr)return 'gap';
 if(!(d*(s.signalPrice-q.candles['15m'].at(-1).open)>0))return 'flow';
 if(pause(p,at)||p.cash<=1)return 'risk';
 if(p.closed.length && at-p.closed.at(-1).exit<3600000)return 'cooldown';
 return null;
}
function openTrade(p,s,q,at){
 const d=s.side==='LONG'?1:-1,price=d>0?q.ask:q.bid;
 const distance=Math.max(1.6*s.indicators.atr,3*(q.ask-q.bid));
 const size=Math.min(1000,p.cash*10,maxRiskUsd*price/distance);
 const stop=price-d*distance,target=price+d*distance*targetR;
 if(![stop,price,target,size].every(x=>Number.isFinite(x)&&x>0))return false;
 p.active.push({market:'forex',rules:'FX10',symbol:'EURUSD',base:'EUR',side:s.side,price,
  size,stop,initialStop:stop,targets:[target],plannedLoss:size*distance/price,netR:targetR,leverage:10,
  analysis:structuredClone(s.analysis),score:Math.round(s.score*100),issuedAt:s.issuedAt,
  signalCandleAt:s.signalCandleAt,start:at,spread:q.ask-q.bid,mark:d>0?q.bid:q.ask,
  fees:0,net:0,funding:0,left:1,hits:0,cursor:Math.ceil(at/minute)*minute,minutes:0});
 return true;
}
function exit(p,t,price,at,why){
 t.exitPrice=price;t.why=why;t.exit=at;t.left=0;t.hits=why==='target'?1:0;
 t.net=(t.side==='LONG'?1:-1)*t.size*(price/t.price-1);
 const day=dubaiDay(at);
 p.cash+=t.net;p.days[day]=(p.days[day]||0)+t.net;
 if(p.days[day]<=-30)(p.stoppedDays??={})[day]=true;
 p.closed.push(t);p.active=[];
}
async function settle(p,q,at,history){
 const t=p.active[0];
 if(!t)return;
 const long=t.side==='LONG',d=long?1:-1;
 const offset=d*t.spread/2;
 // Do not use extrema from the partly elapsed minute before entry. Price
 // gaps on the next complete minute take precedence over intrabar touches.
 const limit=Math.floor(at/minute)*minute;
 let until=t.cursor;
 // Cap reads at the position's maximum lifetime, including after a restart.
 for(let left=240-t.minutes;left>0&&until<limit;until+=minute){
  if(!weekend(until))left--;
 }
 if(t.cursor<until){
  const bars=await history(t.cursor,until);
  let next=t.cursor;
  for(const bar of bars){
   while(next<until&&weekend(next))next+=minute;
   if(bar.openTime!==next||bar.closeTime!==next+minute-1||bar.closeTime>=at)throw Error('history_missing');
   const open=bar.open-offset,adverse=(long?bar.low:bar.high)-offset,favourable=(long?bar.high:bar.low)-offset;
   t.minutes++;
   if(d*(open-t.targets[0])>=0)return exit(p,t,t.targets[0],next,'target');
   if(d*(open-t.stop)<=0)return exit(p,t,open,next,'stop');
   if(d*(adverse-t.stop)<=0)return exit(p,t,t.stop,bar.closeTime,'stop');
   if(d*(favourable-t.targets[0])>=0)return exit(p,t,t.targets[0],bar.closeTime,'target');
   t.mark=bar.close-offset;
   if(t.minutes>=240)return exit(p,t,t.mark,bar.closeTime,'time');
   next+=minute;
  }
  while(next<until&&weekend(next))next+=minute;
  if(next!==until)throw Error('history_missing');
  t.cursor=next;
 }
 if(q.ok && q.asOf>t.start && q.asOf>=limit && q.asOf<=at){
  t.mark=long?q.bid:q.ask;
  if(d*(t.mark-t.stop)<=0)return exit(p,t,t.mark,q.asOf,'stop');
  if(d*(t.mark-t.targets[0])>=0)return exit(p,t,t.targets[0],q.asOf,'target');
 }
}

async function update(p,at=Date.now(),deps={}){
 const [q,macro]=await Promise.all([(deps.quote||fetchForex)(at),(deps.macro||calendar)(at)]);
 const now=deps.clock?deps.clock():Date.now();
 if(p.last>=now)return p;
 let reason=q.reason;
 // A missing minute must not partially book a position or allow another entry.
 const working=structuredClone(p);
 try{
  await settle(working,q,now,deps.history||forexMinuteHistory);
  Object.assign(p,working);
 }catch{reason='history_missing';}
 let signal=null;
 if(q.ok){
  signal=analyzeFx(q.candles,macro,now);
  const end=signal.analysis.end;
  if(p.decision?.end===end){
   signal=p.decision.signal;
   if(signal.selection?.status==='entered'&&!p.active.length && p.closed.at(-1)?.signalCandleAt===signal.signalCandleAt)
    signal.selection={status:'closed',at:p.closed.at(-1).exit};
  }else{
   let blocked=reason==='ok'?entryReason(p,signal,q,now):reason;
   if(!blocked&&!openTrade(p,signal,q,now))blocked='levels';
   signal.selection={status:blocked?'rejected':'entered',reason:blocked,at:now};
   p.decision={end,signal};
  }
 }
 p.last=now;
 p.snapshot={ok:q.ok&&reason==='ok',closed:q.closed,delayed:q.delayed,reason,signal,
  bid:q.bid,ask:q.ask,price:q.price,asOf:q.asOf,spreadPips:q.ok?(q.ask-q.bid)/pip:null};
 return p;
}

function view(p,now=Date.now()){
 const snap=p.snapshot||{ok:false,reason:'unavailable',closed:false,delayed:false,price:null,asOf:null,signal:null};
 const shut=weekend(now);
 const overdue=!p.last||now-p.last>6*minute||p.last>now+1000;
 const open=p.active,closed=p.closed;
 const equity=p.cash+open.reduce((v,t)=>v+(t.side==='LONG'?1:-1)*t.size*(t.mark/t.price-1),0);
 return {...snap,...(shut&&snap.ok?{ok:false,closed:true,reason:'closed',signal:null}:overdue&&snap.ok?{ok:false,reason:'delayed',delayed:true,signal:null}:{}),
  paperOnly:true,market:'forex',symbol:'EURUSD',connected:!overdue&&(snap.ok||snap.closed),
  available:!shut&&!overdue&&snap.ok,last:p.last,journal:{current:'FX10',cash:p.cash,equity,open,
   closed:closed.slice(-100).reverse(),count:closed.length,net:p.cash-1000}};
}
module.exports={initial,calendar,analyzeFx,entryReason,openTrade,settle,update,view};
