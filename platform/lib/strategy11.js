'use strict';

const {ema,atr,rsi,macd}=require('./indicators');
const {patternsAt,bullish,bearish,complete,fxComplete}=require('./technicals');
const {plan,rulesFor,maxDistance,minGrade}=require('./entryPlan');

const MIN_SCORE=minGrade({version11:true});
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
 const patterns=patternsAt(fast,fast.length-1);
 const previousPatterns=patternsAt(fast,fast.length-2);
 const quarterPatterns=patternsAt(mid,mid.length-1);
 const d=patterns.includes('doji')?0:Math.sign(price-last.open);
 const bias=d>0?'LONG':d<0?'SHORT':'WAIT';
 const side=market==='spot'&&bias==='SHORT'?'AVOID':bias;
 const a=averages(fast),b=averages(mid),c=averages(slow);
 const closes=mid.map(x=>x.close);
 const rsi15m=rsi(closes).at(-1),macdHist=macd(closes).hist.at(-1);
 const range=atr(mid).at(-1);
 if(![rsi15m,macdHist,range,a.fast,a.slow,b.fast,b.slow,c.fast,c.slow].every(Number.isFinite))return null;
 const aligned=[b.trend,c.trend].filter(t=>t===bias).length;
 const technical={trend5m:a.trend,trend15m:b.trend,trend4h:c.trend,ema9:b.fast,ema21:b.slow,rsi15m,macdHist,
  status:!d?'neutral':aligned?'pass':'conflict',
  reason:!d?'no_direction':aligned===2?'aligned':aligned?'mixed_trend':'opposing_trend'};
 const support=d>0?bullish:bearish,opposing=d>0?bearish:bullish;
 const conflict=patterns.some(p=>opposing.has(p));
 const advancing=d*(price-fast.at(-2).close)>0;
 const pattern=patterns.some(p=>support.has(p))||quarterPatterns.some(p=>support.has(p))||
   (advancing&&previousPatterns.some(p=>support.has(p)));
 const candles={patterns,previousPatterns,quarterPatterns,
  status:!d?'neutral':conflict?'conflict':pattern||advancing?'pass':'neutral',
  reason:!d?'indecision':conflict?'conflicting_pattern':pattern?'supporting_pattern':advancing?'continuation':'no_confirmation'};
 // Trade a new swing break, not every close in the same crypto move.
 // The preceding 12 bars include the pivot but never its confirmation.
 if(market!=='forex'){
  const pivot=fast.at(-2),previous=fast.slice(-13,-1);
  candles.triggerLevel=d>0?pivot.high:d<0?pivot.low:null;
  candles.trigger=d>0 ? price>pivot.high && previous.every(bar=>bar.low>=pivot.low) :
    d<0 && price<pivot.low && previous.every(bar=>bar.high<=pivot.high);
 }
 const fundamental=(typeof fundamentals==='function'?fundamentals(bias):fundamentals)||
   {kind:null,status:'unavailable',reason:'unavailable',asOf:null};
 // These are evidence weights, never win probabilities. Missing fundamental
 // data receives zero points and cannot qualify a trial as a verified signal.
 const points={
  trend4h:c.trend===bias?20:0,trend15m:b.trend===bias?25:0,
  rsi15m:d*(rsi15m-50)>0?10:0,macd15m:d*macdHist>price*1e-12?10:0,
  momentum5m:advancing?15:0,price5m:d*(price-a.fast)>0?10:0,
  pattern:d&&pattern&&!conflict?5:0,fundamental:d&&fundamental.status==='pass'?5:0,
 };
 const score=Object.values(points).reduce((n,v)=>n+v,0)/100;
 const states=[technical.status,candles.status,fundamental.status];
 const status=['conflict','unavailable','neutral'].find(v=>states.includes(v))||'pass';
 return {version11:true,primaryTf:'5m',timeframesAnalyzed:Object.keys(steps),side,score,scoreMaximum:100,
  scoreIsCalibratedProbability:false,signalCandleAt:new Date(end-1).toISOString(),signalPrice:price,
  indicators:{rsi:rsi15m,ema9:b.fast,ema21:b.slow,atr:range,macdHist,patterns,htfBias:c.trend},
  analysis:{status,side,end,technical,candles,fundamental,points}};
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
   signal.analysis.candles.trigger&&{ar:'تأكّد الارتداد بإغلاق شمعة ٥ دقائق',en:'5m swing break confirmed on close'},
   points.trend4h&&{ar:'اتجاه ٤ ساعات يؤيد الحركة',en:'4h trend supports the move'},
   points.trend15m&&{ar:'اتجاه ١٥ دقيقة يؤيد الحركة',en:'15m trend supports the move'},
   points.momentum5m&&{ar:'الإغلاق تجاوز الإغلاق السابق في اتجاه الصفقة',en:'5m close advanced in the signal direction'},
   points.pattern&&{ar:'نموذج شموع مؤيد',en:'Supporting candlestick pattern'},
  ].filter(Boolean),failFactors:[],cancelConditions:[
   {ar:'لمس وقف الخسارة',en:'Stop hit'},{ar:'مرور ٤ ساعات من الدخول',en:'Four hours after entry'}],
  strengthMethod:{ar:'درجة من ١٠٠ تعتمد على اتجاه ٤ ساعات و١٥ دقيقة والزخم وشموع ٥ دقائق والبيانات الأساسية. يبدأ الترشيح التجريبي من ٦٠ نقطة.',
   en:'4h and 15m trends, momentum, 5m candles and fundamentals. Paper screening starts at 60 points out of 100.'}};
 const estimate=plan(row,price),feasible=estimate&&estimate.requiredMove<=maxDistance(row);
 return {...row,target:feasible?estimate.targets[0]:null,riskReward:feasible?estimate.netR:null};
}
module.exports={MIN_SCORE,evaluate,instrument};
