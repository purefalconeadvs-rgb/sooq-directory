'use strict';

const {ema,atr,rsi,macd}=require('./indicators');
const {complete,fxComplete}=require('./technicals');
const {plan,rulesFor,maxDistance,minGrade}=require('./entryPlan');

const MIN_SCORE=minGrade({version12:true});
const steps={'4h':14400000,'15m':900000,'5m':300000};
const trend=(fast,slow)=>fast>slow?'LONG':fast<slow?'SHORT':'FLAT';
const mean=(closes,n)=>ema(closes,n).at(-1);
function averages(rows) {
 const closes=rows.map(b=>b.close);
 const fast=mean(closes,9),slow=mean(closes,21);
 return {fast,slow,trend:trend(fast,slow)};
}

// Always evaluate at a completed five-minute boundary. Each slower series
// must end at the last fully closed bar available at that instant.
function evaluate(frames,fundamentals,market) {
 const fast=frames?.['5m'],mid=frames?.['15m'],slow=frames?.['4h'];
 const end=fast?.at(-1)?.closeTime+1;
 const valid=market==='forex'?fxComplete:complete;
 if(!Number.isSafeInteger(end)||end%steps['5m']||mid?.length<34||
   !Object.entries(steps).every(([key,step])=>valid(frames[key],step,end)))return null;
 const last=fast.at(-1),price=last.close;
 const a=averages(fast),b=averages(mid),c=averages(slow);
 const closes=mid.map(x=>x.close);
 const rsi15m=rsi(closes).at(-1),macdHist=macd(closes).hist.at(-1);
 const range=atr(mid).at(-1);
 if(![rsi15m,macdHist,range,a.fast,a.slow,b.fast,b.slow,c.fast,c.slow].every(Number.isFinite))return null;
 // Signal direction is the larger of two technical totals. The same
 // factors grade both sides. A tie is neutral even with positive fundamentals.
 function votes(d){
  const side=d>0?'LONG':'SHORT';
  return {
   trend4h:c.trend===side?20:0,trend15m:b.trend===side?25:0,
   rsi15m:d*(rsi15m-50)>0?10:0,macd15m:d*macdHist>price*1e-12?10:0,
   momentum5m:d*(price-fast.at(-2).close)>0?15:0,price5m:d*(price-a.fast)>0?10:0,
   trend5m:a.trend===side?5:0,
  };
 }
 const sum=points=>Object.values(points).reduce((n,v)=>n+v,0);
 const up=votes(1),down=votes(-1);
 const d=Math.sign(sum(up)-sum(down));
 const bias=d>0?'LONG':d<0?'SHORT':'WAIT';
 const side=market==='spot'&&bias==='SHORT'?'AVOID':bias;
 const aligned=[b.trend,c.trend].filter(t=>t===bias).length;
 const technical={trend5m:a.trend,trend15m:b.trend,trend4h:c.trend,ema9:b.fast,ema21:b.slow,rsi15m,macdHist,
  status:!d?'neutral':aligned?'pass':'conflict',
  reason:!d?'no_direction':aligned===2?'aligned':aligned?'mixed_trend':'opposing_trend'};
 const fundamental=(typeof fundamentals==='function'?fundamentals(bias):fundamentals)||
   {kind:null,status:'unavailable',reason:'unavailable',asOf:null};
 // These are evidence weights, never win probabilities. Missing fundamental
 // data receives zero points and cannot qualify a trial as a verified signal.
 const points=d>0?up:d<0?down:Object.fromEntries(Object.keys(up).map(k=>[k,0]));
 points.fundamental=d&&fundamental.status==='pass'?5:0;
 const score=sum(points)/100;
 const states=[technical.status,fundamental.status];
 const status=['conflict','unavailable','neutral'].find(v=>states.includes(v))||'pass';
 return {version12:true,primaryTf:'5m',timeframesAnalyzed:Object.keys(steps),side,score,scoreMaximum:100,
  scoreIsCalibratedProbability:false,signalCandleAt:new Date(end-1).toISOString(),signalPrice:price,
  indicators:{rsi:rsi15m,ema9:b.fast,ema21:b.slow,atr:range,macdHist,htfBias:c.trend},
  analysis:{status,side,end,technical,fundamental,points}};
}

function instrument(signal,symbol,market,meta={}) {
 if(!signal)return null;
 const {side,signalPrice:price,indicators:{atr:range},analysis:{points,end}}=signal;
 const active=['LONG','SHORT'].includes(side);
 const distance=Math.max(3*range,price*.008);
 const stopPrice=active?price+(side==='LONG'?-1:1)*distance:null;
 const strategyVersion=rulesFor(market);
 const issuedAt=new Date().toISOString();
 const row={...signal,focus:true,strategyVersion,id:[strategyVersion,market,symbol,end-1].join(':'),
  market:'crypto',tradeType:market,venue:market,symbol,side,status:active?'active':'waiting',
  currentPrice:price,entryPrice:price,entryZone:{low:price,high:price},stopPrice,
  riskLevel:range/price<.012?'low':range/price<.025?'medium':'high',
  issuedAt,expiresAt:new Date(end+14400000).toISOString(),
  change24h:meta.change24h??null,volume24h:meta.volume24h??null,fundingRate:meta.fundingRate??null,
  dataUpdatedAt:meta.dataUpdatedAt||issuedAt,
  reasons:[
   points.trend4h&&{ar:'اتجاه ٤ ساعات يؤيد الحركة',en:'4h trend supports the move'},
   points.trend15m&&{ar:'اتجاه ١٥ دقيقة يؤيد الحركة',en:'15m trend supports the move'},
   points.momentum5m&&{ar:'الإغلاق تجاوز الإغلاق السابق في اتجاه الصفقة',en:'5m close advanced in the signal direction'},
   points.trend5m&&{ar:'اتجاه متوسطات ٥ دقائق يؤيد الحركة',en:'5m moving averages support the move'},
  ].filter(Boolean),failFactors:[],cancelConditions:[
   {ar:'لمس وقف الخسارة',en:'Stop hit'},{ar:'مرور ٤ ساعات من الدخول',en:'Four hours after entry'}],
  strengthMethod:{ar:'درجة من ١٠٠ تعتمد على اتجاه ٤ ساعات و١٥ دقيقة والزخم ومؤشرات ٥ دقائق والبيانات الأساسية. يبدأ الترشيح التجريبي من ٦٠ نقطة.',
   en:'4h and 15m trends, momentum, 5m indicators and fundamentals. Paper screening starts at 60 points out of 100.'}};
 const estimate=plan(row,price),feasible=estimate&&estimate.requiredMove<=maxDistance(row);
 return {...row,target:feasible?estimate.targets[0]:null,riskReward:feasible?estimate.netR:null};
}
module.exports={MIN_SCORE,evaluate,instrument};
