'use strict';
const DURATIONS = {'5m':300000,'15m':900000,'1h':3600000,'4h':14400000};
function validateCandles(rows, interval, now=Date.now()) {
 const step=DURATIONS[interval];
 if(!Number.isSafeInteger(step)||!Array.isArray(rows)||!Number.isSafeInteger(now))throw Error('Invalid candle series');
 const closed=rows.filter(b=>b.closeTime<now);
 if(closed.length<50)throw Error('Insufficient closed candles');
 for(let i=0;i<closed.length;i++){
  const b=closed[i];
  if(b.closed===false||b.placeholder||b.nonExecutable||!['openTime','closeTime','open','high','low','close','volume'].every(k=>Number.isFinite(b[k])) ||
   Math.min(b.open,b.high,b.low,b.close)<=0 || b.volume<0 || b.high<Math.max(b.open,b.close,b.low) || b.low>Math.min(b.open,b.close,b.high) ||
   b.openTime%step!==0 || b.closeTime!==b.openTime+step-1 ||
   (i && b.openTime!==closed[i-1].openTime+step))throw Error('Malformed or missing candles');
 }
 // A provider lagging by one bar just after close would mix two distinct snapshots.
 if(closed.at(-1).closeTime!==Math.floor(now/step)*step-1)throw Error('Stale closed candles');
 return closed;
}
module.exports={validateCandles};
