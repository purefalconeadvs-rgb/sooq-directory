'use strict';
const {fetchJson, DATA_API} = require('./binance');

const LEVELS = 20, MAX_AGE = 5000;
const {slip} = require('./entryPlan');
const {venuesFor} = require('./confirmation');
const requestOptions = {timeoutMs: 3000, retries: 0};
const contracts = new WeakMap();
const fail = error => ({ok: false, error});

// Reject booleans, empty strings, hex, non-finite values and zero quantities.
function positive(value) {
  if (typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value)) value = Number(value);
  return Number.isFinite(value) && value > 0 ? value : NaN;
}
const validSequence = n => Number.isSafeInteger(n) && n > 0;
const fresh = (ts, now) => validSequence(ts) && ts >= now - MAX_AGE && ts <= now + 1000;

async function contractSize(request, instId, base, quote, now) {
  let cache = contracts.get(request);
  if (!cache) contracts.set(request, cache = new Map());
  const cached = cache.get(instId);
  if (cached && now >= cached.at && now - cached.at < 3600000) return cached.size;
  const info = await request('https://www.okx.com/api/v5/public/instruments?instType=SWAP&instId=' + instId, requestOptions);
  const c = info?.code === '0' && Array.isArray(info.data) && info.data.length === 1 && info.data[0];
  // Linear swaps are quoted in contracts. Only handle unambiguous base-denominated face values.
  if (!c || c.instId !== instId || c.instType !== 'SWAP' || c.state !== 'live' ||
      c.ctType !== 'linear' || c.ctValCcy !== base || c.settleCcy !== quote || positive(c.ctMult) !== 1) return NaN;
  const size = positive(c.ctVal);
  if (size > 0) cache.set(instId, {size, at: now});
  return size;
}

// Sum only displayed liquidity near the best price. The snapshot can cover less than the band.
function side(rows, sign, size) {
  if (!Array.isArray(rows) || rows.length !== LEVELS) return null;
  let best, last, usd = 0;
  for (const row of rows) {
    if (!Array.isArray(row)) return null;
    const price = positive(row[0]), quantity = positive(row[1]);
    if (!(price > 0 && quantity > 0) || (last && sign * (price - last) <= 0)) return null;
    best ??= price;
    last = price;
    if (Math.abs(price / best - 1) <= slip + 1e-12) usd += price * quantity * size;
  }
  return Number.isFinite(usd) && usd > 0 ? {best, usd} : null;
}

async function depth(signal, request = fetchJson, clock = Date.now) {
  const {tradeType: market, symbol, baseAsset: base, quoteAsset} = signal || {};
  const spot = market === 'spot';
  if ((!spot && market !== 'futures') || typeof base !== 'string' || !/^[A-Z0-9]+$/.test(base) ||
      !(quoteAsset === 'USDT' || (spot && quoteAsset === 'USDC')) || symbol !== base + quoteAsset) return fail('unsupported');

  const focused = signal.focus === true;
  const allowed = venuesFor(signal);
  const primaryOnly = focused && signal.version11 === true;
  const requested = primaryOnly ? [] : focused && signal.confirmation ? signal.confirmation.venues : allowed;
  if (!Array.isArray(requested) || (!primaryOnly && !requested.length) || new Set(requested).size !== requested.length ||
      !requested.every(venue => allowed.includes(venue))) return fail('unsupported');
  const instId = base + '-' + quoteAsset + (spot ? '' : '-SWAP');
  const primary = (spot ? DATA_API + '/api/v3/' : 'https://fapi.binance.com/fapi/v1/') + 'depth?symbol=' + symbol + '&limit=';
  const start = clock();
  try {
    // Spot snapshot has no event time. Require an advancing sequence in a bounded observation
    // window and report ts=null rather than attributing a local timestamp to the exchange.
    const previous = spot ? (await request(primary + '5', requestOptions))?.lastUpdateId : null;
    if (spot && !validSequence(previous)) return fail('invalid');
    const sources = {
      bybit: async () => {
        const b = await request('https://api.bybit.com/v5/market/orderbook?category=' + (spot ? 'spot' : 'linear') + '&symbol=' + symbol + '&limit=' + LEVELS, requestOptions);
        const row = b?.retCode === 0 && b.result;
        if (!row || row.s !== symbol || (row.category != null && row.category !== (spot ? 'spot' : 'linear'))) return fail('invalid');
        return {bids:row.b, asks:row.a, size:1, ts:row.ts, cts:row.cts};
      },
      okx: async () => {
        const [c,size] = await Promise.all([
          request('https://www.okx.com/api/v5/market/books?instId=' + instId + '&sz=' + LEVELS, requestOptions),
          spot ? 1 : contractSize(request, instId, base, quoteAsset, start),
        ]);
        if (!(size > 0)) return fail('contract');
        const row = c?.code === '0' && Array.isArray(c.data) && c.data.length === 1 && c.data[0];
        if (!row || (row.instId != null && row.instId !== instId)) return fail('invalid');
        return {bids:row.bids, asks:row.asks, size, ts:positive(row.ts)};
      },
    };
    async function primarySnapshot() {
      const snapshot = await request(primary + LEVELS, requestOptions);
      // The cash book has a sequence ID but no timestamp. Give a quiet book
      // one short chance to advance before rejecting the unverified quote.
      if (focused && spot && validSequence(previous) && snapshot?.lastUpdateId === previous && clock() - start < 1500) {
        await new Promise(resolve => setTimeout(resolve, 450));
        return request(primary + LEVELS, {timeoutMs: 2200, retries: 0});
      }
      return snapshot;
    }
    const [a, replies] = await Promise.all([
      primarySnapshot(),
      Promise.allSettled(requested.map(venue => sources[venue]())),
    ]);
    const at = clock();
    if (!validSequence(a?.lastUpdateId)) return fail('invalid');
    if (!validSequence(start) || at < start || at - start > MAX_AGE || !validSequence(at) ||
        (spot ? a.lastUpdateId <= previous : !fresh(a.T, at) || !fresh(a.E, at))) return fail('stale');

    const books = [], venues = [];
    let missing;
    for (const [i, venue] of [null, ...requested].entries()) {
      const result = i === 0 ? {bids:a.bids, asks:a.asks, size:1, ts:spot?null:a.T} : replies[i-1].value;
      const error = !result ? 'unavailable' : result.error ||
        (i && (!fresh(result.ts, at) || (result.cts != null && !fresh(result.cts, at))) ? 'stale' : null);
      if (error) {
        if (!focused || !i) return fail(error);
        missing = error;
        continue;
      }
      const {bids,asks,size:factor,ts:stamp} = result;
      const left = side(bids, -1, factor), right = side(asks, 1, factor);
      if (!left || !right || left.best >= right.best) return fail('invalid');
      const bid = left.best, ask = right.best, bidUsd = left.usd, askUsd = right.usd;
      const spreadBps = (ask / bid - 1) * 10000;
      if (spreadBps > 15 + 1e-9) return fail('spread');
      if (!Number.isFinite(bidUsd + askUsd) || !Number.isFinite(bid + ask)) return fail('invalid');
      books.push({bid, ask, bidUsd, askUsd, ts: stamp, spreadBps, imbalance: (bidUsd - askUsd) / (bidUsd + askUsd)});
      if (venue) venues.push(venue);
    }
    if (!primaryOnly && !venues.length) return fail(missing || 'unavailable');
    const mids = books.map(q => (q.bid + q.ask) / 2);
    if (Math.max(...mids) / Math.min(...mids) > 1.005) return fail('divergence');
    return {ok: true, market, quoteAsset, at, books, ...(focused ? {venues} : {})};
  } catch {
    return fail('unavailable');
  }
}
module.exports = {depth};
