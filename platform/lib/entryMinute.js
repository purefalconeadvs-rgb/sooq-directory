'use strict';

const {DATA_API, FAPI, fetchJson} = require('./binance');
const limit = 1000, maxPages = 4, budgetMs = 3500;
const positive = n => Number.isFinite(n) && n > 0;

// The monitor consumes complete 1m timestamps. Keep those boundaries but never
// reuse the minute's opening price or range, which can precede the fill.
async function entryMinute(t, b, request = fetchJson) {
  const flat = value => ({...b, open:value, high:value, low:value, close:value});
  // A failed lookup cannot establish that the final print happened after entry.
  // Never turn an unverified wick or close into an immediate exit.
  const uncertain = () => ({...noPrints(), entryMinuteUncertain:true});
  const {symbol, market, side, start, stop} = t;
  const target = t.targets?.[0], long = side === 'LONG', spot = market === 'spot';
  // A close can itself be from before entry when there were no later prints.
  // In that case retain the entry quote, without creating any barrier crossing.
  const noPrints = () => {
    const quote = [t.mark,t.price].find(x=>positive(x) && x>Math.min(stop,target) && x<Math.max(stop,target));
    return flat(quote ?? t.price);
  };
  if ((!spot && market !== 'futures') || (!long && (spot || side !== 'SHORT')) ||
      typeof symbol !== 'string' || !/^[A-Z0-9]+USD[TC]$/.test(symbol) ||
      (!spot && !symbol.endsWith('USDT')) || (t.base != null && symbol.slice(0,-4) !== t.base) ||
      !Number.isSafeInteger(start) || start < 0 || b.openTime !== Math.floor(start/60000)*60000 ||
      b.closeTime !== b.openTime+59999 || ![stop,target,b.close,b.low,b.high].every(positive) ||
      !(b.low <= b.close && b.high >= b.close && (long ? stop < target : target < stop))) return uncertain();

  if (start === b.closeTime) return noPrints();
  if (long ? b.low > stop && b.high < target : b.high < stop && b.low > target) return flat(b.close);

  const endpoint = spot ? DATA_API+'/api/v3/aggTrades?' : FAPI+'/fapi/v1/aggTrades?';
  const deadline = Date.now()+budgetMs;
  let id, firstTouch, lastTime = start, open, high = -Infinity, low = Infinity, close;
  try {
    for (let page=0; page<maxPages; page++) {
      const timeoutMs = deadline-Date.now();
      if (timeoutMs<=0) return uncertain();
      // Both time bounds and fromId are inclusive. Continue by ID alone so
      // two trades sharing one millisecond cannot fall between pages.
      const range = page ? {fromId:id+1} : {startTime:start+1,endTime:b.closeTime};
      const rows = await request(endpoint+new URLSearchParams({symbol,...range,limit}), {timeoutMs,retries:0});
      if (!Array.isArray(rows) || rows.length>limit) return uncertain();
      let beyond = false;
      for (const row of rows) {
        if (!Number.isSafeInteger(row?.T)) return uncertain();
        if (!page && row.T<=start && open===undefined) continue;
        if (!Number.isSafeInteger(row.a) || row.a<0 || (id!=null && row.a!==id+1) || row.T<lastTime) return uncertain();
        if (row.T>b.closeTime) { beyond=true; break; }
        const px = typeof row.p==='string' && /^\d+(?:\.\d+)?$/.test(row.p) ? Number(row.p) : row.p;
        if (!positive(px) || px<b.low || px>b.high) return uncertain();
        id=row.a;
        lastTime=row.T;
        open ??= px;
        if (!firstTouch) {
          if (long ? px<=stop : px>=stop) firstTouch={kind:'stop',at:row.T};
          else if (long ? px>=target : px<=target) firstTouch={kind:'target',at:row.T};
        }
        high=Math.max(high,px);
        low=Math.min(low,px);
        close=px;
      }
      if (beyond || rows.length<limit) {
        if (open===undefined) return rows.length===0 ? noPrints() : uncertain();
        if (close!==b.close) return uncertain();
        return {...b,open,high,low,close,...(firstTouch?{firstTouch}:{})};
      }
      if (id==null) return uncertain();
    }
  } catch {
    return uncertain();
  }
  return uncertain();
}

module.exports = {entryMinute};
