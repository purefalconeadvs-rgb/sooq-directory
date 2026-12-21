'use strict';

// Public indicative broker quotes. The OHLC series is built from mid prices.
// Tick counts describe quote activity, not executed FX volume.
// https://biquote.io/docs/
const symbol = 'EURUSD';
const endpoint = 'https://biquote.io/api/' + symbol;
const minute = 60000;
// M1 is strictly for settling existing positions, never a strategy input.
const steps = {'1m':minute, '5m':5*minute, '15m':15*minute, '4h':240*minute};
const minimum = {'5m':21, '15m':34, '4h':21};
const retained = {'1m':300, '5m':288, '15m':192, '4h':180};
const ny = new Intl.DateTimeFormat('en-US',{
  timeZone:'America/New_York',weekday:'short',hour:'2-digit',hourCycle:'h23',
});
const positive = x => Number.isFinite(x) && x > 0;
const validTime = t => Number.isSafeInteger(t) && t > 0 && t < 8640000000000000;
const timestamp = s => typeof s === 'string' && /Z$/.test(s) ? Date.parse(s) : NaN;

// A local guard independent of the feed's marketState. Using New York time
// handles the 47- and 49-hour closures around daylight saving transitions.
function weekend(at) {
  const fields = ny.formatToParts(at);
  const weekday = fields.find(x=>x.type==='weekday').value;
  const hour = Number(fields.find(x=>x.type==='hour').value);
  return weekday==='Sat' || (weekday==='Fri' && hour>=17) || (weekday==='Sun' && hour<17);
}
function sessionBar(open,step) {
  // Omit the partial 4h bars straddling a Friday close or Sunday open.
  return !weekend(open) && (step!==steps['4h'] || !weekend(open+step-1));
}

async function request(url) {
  const response = await fetch(url,{signal:AbortSignal.timeout(5500),headers:{Accept:'application/json'}});
  if (!response.ok) throw Object.assign(Error('unavailable'),{status:response.status});
  return response.json();
}
// Retry only the failed endpoint, once, for transport or gateway failures.
// Never replay a 429 or schema error, and never fall back to cached candles.
async function read(url,get) {
  try { return await get(url); } catch (err) {
    const retry = err?.status!=null ? [408,500,502,503,504].includes(err.status)
      : err?.name==='TimeoutError' || (err instanceof TypeError && err.cause?.code);
    if (!retry) throw err;
    await new Promise(resolve=>setTimeout(resolve,300));
    return get(url);
  }
}
function barsUrl(tf,range={}) {
  return endpoint + '/ohlc?' + new URLSearchParams({interval:tf,limit:retained[tf]+1,...range});
}

function normalize(payload,tf,start,end) {
  if (payload?.symbol!==symbol || payload.interval!==tf || !Array.isArray(payload.bars))
    throw Error('invalid_candles');
  const step = steps[tf], bars = new Map();
  for (const row of payload.bars) {
    const openTime = timestamp(row?.openTime);
    if (!validTime(openTime) || openTime%step) throw Error('invalid_candles');
    if (openTime<start || openTime+step>end || row.isOpen===true || !sessionBar(openTime,step)) continue;
    const {open,high,low,close,tickVolume:volume} = row;
    if (row.isOpen!==false || bars.has(openTime) || ![open,high,low,close].every(positive) ||
        low>Math.min(open,close) || high<Math.max(open,close) ||
        !Number.isSafeInteger(volume) || volume<=0) throw Error('invalid_candles');
    bars.set(openTime,{openTime,closeTime:openTime+step-1,open,high,low,close,volume});
  }
  return bars;
}

// A gap during an expected session ends the usable series. Never invent
// intervening prices or let an earlier window stand in for a missing close.
function latest(payload,tf,at) {
  const step = steps[tf], end = Math.floor(at/step)*step;
  const bars = normalize(payload,tf,0,end), result = [];
  for (let t=end-step;result.length<retained[tf];t-=step) {
    if (!sessionBar(t,step)) continue;
    const b = bars.get(t);
    if (!b) break;
    result.push(b);
  }
  if (result.length<minimum[tf]) throw Error('history_missing');
  return result.reverse();
}

function state(reason) {
  return {ok:false,market:'forex',symbol,source:'forex',asOf:null,price:null,bid:null,ask:null,
    closed:reason==='closed',delayed:reason==='delayed',reason,volumeType:'ticks',
    candles:{'5m':[],'15m':[],'4h':[]}};
}

async function fetchForex(at=Date.now(),get=request) {
  if (!validTime(at)) return state('unavailable');
  if (weekend(at)) return state('closed');
  const start = Date.now(), frames = Object.keys(minimum);
  let q, payloads;
  try {
    [q,...payloads] = await Promise.all([read(endpoint,get),...frames.map(tf=>read(barsUrl(tf),get))]);
  } catch { return state('unavailable'); }
  if (q?.symbol!==symbol || q.exchange!=='FOREX') return state('invalid_quote');
  if (q.marketState==='closed') return state('closed');
  const asOf = timestamp(q.timestamp), received = at+Math.max(0,Date.now()-start);
  if (q.marketState!=='open' || !validTime(asOf) || asOf>received+1000 ||
      ![q.bid,q.ask,q.mid].every(positive) || q.bid>q.ask ||
      Math.abs(q.mid-(q.ask+q.bid)/2)>1e-8) return state('invalid_quote');
  if (q.stale!==false || received-asOf>2*minute || weekend(asOf) ||
      (q.quoteAgeSeconds!=null && !(Number.isFinite(q.quoteAgeSeconds) &&
        q.quoteAgeSeconds>=0 && q.quoteAgeSeconds<=120))) return state('delayed');
  if (weekend(received)) return state('closed');
  // An in-flight request spanning a close cannot provide a consistent cutoff.
  const boundary = Math.floor(at/steps['5m'])*steps['5m'];
  if (asOf<boundary || received>=boundary+steps['5m']) return state('delayed');
  const candles = {};
  try {
    for (const [i,tf] of frames.entries()) candles[tf] = latest(payloads[i],tf,at);
  } catch (err) {
    return state(err.message==='history_missing'?'history_missing':'invalid_candles');
  }
  return {...state('ok'),ok:true,asOf,price:q.mid,bid:q.bid,ask:q.ask,candles};
}

// Return all closed intervals wholly inside [start,end). The source retains
// 192 M15 bars or 300 M1 bars. If an expected bar expired, leave settlement
// to the caller rather than silently advancing past unobserved prices.
async function history(tf,start,end,get) {
  if (!validTime(start) || !validTime(end) || end<start) throw Error('invalid_range');
  const step = steps[tf], begin = Math.ceil(start/step)*step, until = Math.floor(end/step)*step;
  if (until<=begin) return [];
  if (until-begin>7*86400000) throw Error('history_missing');
  const times = [];
  for (let t=begin;t<until;t+=step) if (!weekend(t)) {
    if (times.length>=retained[tf]) throw Error('history_missing');
    times.push(t);
  }
  if (!times.length) return [];
  const url = barsUrl(tf,{from:new Date(begin).toISOString(),to:new Date(until-1).toISOString()});
  let payload;
  try { payload = await read(url,get); } catch { throw Error('unavailable'); }
  const bars = normalize(payload,tf,begin,until);
  return times.map(t=>{
    if (!bars.has(t)) throw Error('history_missing');
    return bars.get(t);
  });
}
const forexHistory = (start,end,get=request)=>history('15m',start,end,get);
const forexMinuteHistory = (start,end,get=request)=>history('1m',start,end,get);

// Legacy synchronous callers do not have a verified snapshot.
function forexStatus() {
  return {ok:true,market:'forex',available:false,connected:false,provider:null,
    instruments:[],signals:[],prices:[],checkedAt:new Date().toISOString(),
    reason:{ar:'لا تتوفر قراءة حديثة لسعر الصرف.',en:'No recent FX observation is available.'}};
}

module.exports = {forexStatus,fetchForex,forexHistory,forexMinuteHistory,weekend};
