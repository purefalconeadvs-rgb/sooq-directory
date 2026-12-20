'use strict';

const {assessTechnicals}=require('./technicals');
const {fundamentals}=require('./fundamentals');

// The original screening score still ranks candidates. Extra checks can veto
// a setup, never raise its score or manufacture a direction.
function analyzeLayers(signal,candles,base,at,feeds){
 const {technical,candles:patterns}=assessTechnicals(candles,signal.side);
 const fundamental=fundamentals(base,signal.side,signal.entryPrice,at,feeds);
 const states=[technical.status,patterns.status,fundamental.status];
 const status=['unavailable','conflict','neutral'].find(s=>states.includes(s))||'pass';
 return {status,side:signal.side,end:candles['15m'].at(-1).closeTime+1,
   technical,candles:patterns,fundamental};
}
function layerReason(signal,at){
 const a=signal.analysis;
 if(!a||a.end!==Date.parse(signal.signalCandleAt)+1||a.side!==signal.side||
    a.technical?.status!=='pass')return 'technical';
 if(a.candles?.status!=='pass')return 'candles';
 const f=a.fundamental,stamp=Date.parse(f?.asOf);
 if(!f||!['network','supply'].includes(f.kind)||f.status==='unavailable'||!Number.isFinite(stamp)||
    !Number.isFinite(at)||stamp>at||
    (f.kind==='supply'?at-stamp>1800000:stamp!==Math.floor(at/86400000)*86400000-172800000))
  return 'fundamental_missing';
 if(f.status!=='pass'||a.status!=='pass')return 'fundamental';
 return null;
}
function analysisStats(rows){
 const stats={total:0,technical:0,candles:0,fundamental:0,complete:0,missing:0,aligned:0};
 const layers=['technical','candles','fundamental'];
 for(const row of rows){
  if(!['LONG','SHORT'].includes(row.side)||!Number.isFinite(row.score)||row.score<.8||row.score>1)continue;
  stats.total++;
  const a=row.analysis;
  for(const key of layers)if(a?.[key]?.status==='pass')stats[key]++;
  if(layers.every(key=>['neutral','conflict','pass'].includes(a?.[key]?.status)))stats.complete++;
  else stats.missing++;
  if(a?.status==='pass'&&layers.every(key=>a[key]?.status==='pass'))stats.aligned++;
 }
 return stats;
}
module.exports={analyzeLayers,layerReason,analysisStats};
