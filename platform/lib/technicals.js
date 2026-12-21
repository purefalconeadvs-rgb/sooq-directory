'use strict';

const {ema} = require('./indicators');

const minute = 60000;
const intervals = {'15m':15*minute,'1h':60*minute,'4h':240*minute};
const period = 14;
const minimumADX = 20;
const direction = side => side === 'LONG' ? 1 : side === 'SHORT' || side === 'AVOID' ? -1 : 0;
const verdict = (status,reason) => ({status,reason});

// Use the scanner's closed 15m boundary as the replay clock. A higher timeframe
// is allowed to end earlier only by its own fractional, still-developing period.
function complete(rows,step,end) {
  const minimum = step === intervals['1h'] ? 2*period : 21;
  if (!Array.isArray(rows) || rows.length < minimum) return false;
  let next = Math.floor(end/step)*step - rows.length*step;
  for (const b of rows) {
    if (!b || b.openTime !== next || b.closeTime !== next+step-1 ||
        b.closed === false || b.nonExecutable || b.placeholder ||
        ![b.open,b.high,b.low,b.close].every(x=>Number.isFinite(x) && x>0) ||
        b.low > Math.min(b.open,b.close) || b.high < Math.max(b.open,b.close) ||
        (b.volume !== undefined && !(Number.isFinite(b.volume) && b.volume >= 0))) return false;
    next += step;
  }
  return true;
}

function trend(bars,band=.0005) {
  const closes = bars.map(b=>b.close);
  const fast = ema(closes,9).at(-1), slow = ema(closes,21).at(-1);
  if (!(Number.isFinite(fast) && Number.isFinite(slow))) return null;
  // Match the existing higher-timeframe EMA dead band.
  return fast > slow*(1+band) ? 'LONG' : fast < slow*(1-band) ? 'SHORT' : 'FLAT';
}

// Wilder's first smoothed directional moves and true range use 14 changes.
// DX starts at index 14, ADX at index 27. A tie contributes to neither DM.
function directionalMovement(rows) {
  let tr = 0, plus = 0, minus = 0, plusDI = 0, minusDI = 0, adx = 0;
  for (let i=1; i<rows.length; i++) {
    const b = rows[i], previous = rows[i-1];
    const up = b.high-previous.high, down = previous.low-b.low;
    const range = Math.max(b.high,previous.close)-Math.min(b.low,previous.close);
    if (i > period) {
      tr -= tr/period;
      plus -= plus/period;
      minus -= minus/period;
    }
    tr += range;
    if (up > 0 && up > down) plus += up;
    if (down > 0 && down > up) minus += down;
    if (i < period) continue;
    plusDI = tr > 0 ? 100*(plus/tr) : 0;
    minusDI = tr > 0 ? 100*(minus/tr) : 0;
    const total = plusDI+minusDI;
    const dx = total > 0 ? 100*Math.abs(plusDI-minusDI)/total : 0;
    if (i < 2*period) {
      adx += dx;
      if (i === 2*period-1) adx /= period;
    } else adx = (adx*(period-1)+dx)/period;
  }
  return {adx,plusDI,minusDI};
}

function technicalVerdict(x,d) {
  if (!d) return verdict('neutral','no_direction');
  const votes = [x.trend15m,x.trend1h,x.trend4h].map(direction);
  const momentum = d*(x.plusDI-x.minusDI);
  if (votes.includes(-d) || (x.adx >= minimumADX && momentum < 0))
    return verdict('conflict','opposing_trend');
  if (x.adx < minimumADX) return verdict('neutral','weak_trend');
  if (votes.includes(0) || momentum <= 0) return verdict('neutral','mixed_trend');
  return verdict('pass','aligned');
}

const body = b => Math.abs(b.close-b.open);
const range = b => b.high-b.low;
const sign = b => Math.sign(b.close-b.open);
const doji = b => body(b) <= .10*range(b);

// Require a preceding move to reverse. Examine only candles at or before i,
// including when this function is used on the previous 15m observation.
function patternsAt(rows,i) {
  const a = rows[i-2], b = rows[i-1], c = rows[i];
  if (doji(c)) return ['doji'];
  const matches = [];
  const d = sign(c);
  const upper = c.high-Math.max(c.open,c.close);
  const lower = Math.min(c.open,c.close)-c.low;
  const priorMove = b.close-rows[i-4].close;
  if (priorMove < 0 && c.low < b.low && lower >= 2*body(c) && upper <= .5*body(c))
    matches.push('hammer');
  if (priorMove > 0 && c.high > b.high && upper >= 2*body(c) && lower <= .5*body(c))
    matches.push('shooting_star');

  if (d*priorMove < 0 && sign(b) === -d && !doji(b) && body(c) > body(b) &&
      d*(c.open-b.close) <= 0 && d*(c.close-b.open) >= 0)
    matches.push(d > 0 ? 'bullish_engulfing' : 'bearish_engulfing');

  // Continuous markets can form a star without an overnight price gap.
  // Its body must cluster at the far end of the first candle. The final
  // close must reclaim more than half the initial move.
  if (sign(a) === -d && d*(a.close-rows[i-5].close) < 0 && body(a) >= .55*range(a) &&
      body(b) <= .3*body(a) && Math.max(d*(b.open-a.close),d*(b.close-a.close)) <= .25*body(a) &&
      body(c) >= .5*range(c) && d*(c.close-(a.open+a.close)/2) > 0 &&
      d*(c.close-b.close) > 0)
    matches.push(d > 0 ? 'morning_star' : 'evening_star');

  const typicalBody = rows.slice(i-10,i).reduce((n,x)=>n+body(x),0)/10;
  if (body(c) >= typicalBody && upper <= .1*range(c) && lower <= .1*range(c))
    matches.push(d > 0 ? 'bullish_marubozu' : 'bearish_marubozu');
  return matches;
}

const bullish = new Set(['bullish_engulfing','hammer','morning_star','bullish_marubozu']);
const bearish = new Set(['bearish_engulfing','shooting_star','evening_star','bearish_marubozu']);
function candleVerdict(x,rows,hour,d) {
  if (!d) return verdict('neutral','no_direction');
  const support = d > 0 ? bullish : bearish, against = d > 0 ? bearish : bullish;
  if ([...x.patterns,...x.hourPatterns].some(name=>against.has(name)))
    return verdict('conflict','conflicting_pattern');
  if (x.patterns.includes('doji')) return verdict('neutral','indecision');
  const c = rows.at(-1), b = rows.at(-2);
  if (sign(c) === d) {
    if (x.patterns.some(name=>name.endsWith('_engulfing') || name === 'morning_star' || name === 'evening_star'))
      return verdict('pass','supporting_pattern');
    // A solitary wick or full body is diagnostic. Require follow-through on
    // a prior pattern, or a full-body break following an aligned prior candle.
    // When the hour also just closed it includes c and cannot confirm itself.
    const supported = x.previousPatterns.some(name=>support.has(name)) ||
      (hour.closeTime < c.openTime && x.hourPatterns.some(name=>support.has(name))) ||
      (x.patterns.some(name=>name.endsWith('_marubozu')) && sign(b) === d && !doji(b));
    if (supported && (d > 0 ? c.close > b.high : c.close < b.low))
      return verdict('pass','continuation');
  }
  return verdict('neutral','no_confirmation');
}

function unavailable() {
  const invalid = verdict('unavailable','bad_candles');
  return {
    technical:{...invalid,trend15m:null,trend1h:null,trend4h:null,adx:null,plusDI:null,minusDI:null},
    candles:{...invalid,patterns:[],previousPatterns:[],hourPatterns:[]},
  };
}

function focusedTrend(data,d) {
  if (!d) return verdict('neutral','no_direction');
  const fast=direction(data.trend15m);
  const context=[direction(data.trend1h),direction(data.trend4h)];
  if (fast===d && context.includes(d)) return verdict('pass','focused_alignment');
  if (fast===-d || context.every(b=>b===-d)) return verdict('conflict','opposing_trend');
  return verdict('neutral','mixed_trend');
}

// FX series are session-validated by the FX feed. Ignore only the time spent
// outside the weekly session when checking continuity across the weekend.
function fxComplete(rows,step,end) {
  if(!Array.isArray(rows) || rows.length < (step===intervals['1h'] ? 28 : 21))return false;
  const {weekend}=require('./forex');
  let next=Math.floor(end/step)*step-step;
  for(let i=rows.length-1;i>=0;i--){
    while(weekend(next)||weekend(next+step-1))next-=step;
    const b=rows[i];
    if(!b || b.openTime!==next || b.closeTime!==next+step-1 || b.closed===false ||
       b.placeholder||b.nonExecutable||![b.open,b.close,b.low,b.high,b.volume].every(x=>Number.isFinite(x)&&x>0)||
       b.low>Math.min(b.open,b.close)||b.high<Math.max(b.open,b.close))return false;
    next-=step;
  }
  return true;
}

// Pure assessment of closed candles. This is separate from the screening score.
function assessTechnicals(candlesByTf,side,{focus=false,forex=false}={}) {
  const rows = candlesByTf?.['15m'], hours = candlesByTf?.['1h'];
  const last = Array.isArray(rows) && rows.at(-1)?.closeTime;
  if (!Number.isSafeInteger(last) || !Number.isSafeInteger(last+1) || (last+1)%intervals['15m'] ||
      !Object.entries(intervals).every(([tf,step])=>forex
       ? fxComplete(candlesByTf[tf],step,last+1) : complete(candlesByTf[tf],step,last+1)))
    return unavailable();
  const d = direction(side);
  const band=forex ? .00002 : focus ? .00005 : .0005;
  const technical = {
    trend15m:trend(rows,band),trend1h:trend(hours,band),trend4h:trend(candlesByTf['4h'],band),
    ...directionalMovement(hours),
  };
  if (!technical.trend15m || !technical.trend1h || !technical.trend4h ||
      ![technical.adx,technical.plusDI,technical.minusDI].every(Number.isFinite)) return unavailable();
  const candles = {
    patterns:patternsAt(rows,rows.length-1),
    previousPatterns:patternsAt(rows,rows.length-2),
    hourPatterns:patternsAt(hours,hours.length-1),
  };
  return {
    technical:{...technical,...(focus?focusedTrend(technical,d):technicalVerdict(technical,d))},
    candles:{...candles,...candleVerdict(candles,rows,hours.at(-1),d)},
  };
}

module.exports = {assessTechnicals,patternsAt,bullish,bearish,complete,fxComplete};
