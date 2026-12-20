"use strict";

/**
 * Market scan shared by the API function and the scheduled paper monitor.
 *
 * The analysis itself is UNCHANGED: analyze.js `analyzeSymbol` on Binance spot 15m + 1h candles
 * (80 each). What changed is the candidate universe: instead of "top 12 symbols ending in USDT"
 * (which let stablecoin pairs such as USDCUSDT/FDUSDUSDT through as WAIT cards), candidates now
 * come from real exchange metadata (baseAsset/quoteAsset) via universe.js, with stable/stable and
 * other non-directional pairs removed BEFORE analysis, ranking and signal generation.
 */

const binance = require("./binance");
const { analyzeSymbol, buildRadar } = require("./analyze");
const { buildUniverse, DEFAULTS: UNIVERSE_DEFAULTS } = require("./universe");
const { isExcludedRow } = require("./stablecoins");

const CACHE_SCHEMA_VERSION = 6;
const EXCHANGE_INFO_TTL_MS = 6 * 60 * 60 * 1000;
const SCAN_TIME_BUDGET_MS = 12_000;
const KLINE_CONCURRENCY = 10;

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return out;
}

/**
 * Exchange metadata with a cache (Blobs). Returns { symbols, fetchedAt, fromCache }.
 * cacheIO: { get(): Promise<obj|null>, set(obj): Promise<void> }
 */
async function getExchangeSymbols(cacheIO, now = Date.now(), provider = binance) {
  let cached = null;
  try {
    cached = cacheIO ? await cacheIO.get() : null;
  } catch {
    cached = null;
  }
  if (cached?.fetchedAt && now - cached.fetchedAt < EXCHANGE_INFO_TTL_MS && cached.symbols?.length) {
    return { ...cached, fromCache: true };
  }
  try {
    const info = await provider.exchangeInfoTrading();
    const fresh = { symbols: info.symbols, fetchedAt: now, serverTime: info.serverTime };
    if (cacheIO) {
      try {
        await cacheIO.set(fresh);
      } catch {}
    }
    return { ...fresh, fromCache: false };
  } catch (err) {
    if (cached?.symbols?.length) return { ...cached, fromCache: true, staleError: String(err.message || err) };
    throw err;
  }
}

async function runScan({ exchangeCache, options = {}, market = "spot", provider = market === "futures" ? require("./futures") : binance } = {}) {
  const started = Date.now();
  const [exInfo, rawTickers] = await Promise.all([getExchangeSymbols(exchangeCache, started, provider), provider.ticker24h()]);
  const tickersFetchedAt = Date.now();
  const universe = buildUniverse({ exchangeSymbols: exInfo.symbols, tickers: rawTickers, options, market });

  const premiums = new Map();
  let fundingError = null;
  if (market === "futures") {
    try { for (const row of await provider.premiumIndex()) premiums.set(row.symbol, row); }
    catch (err) { fundingError = String(err.message || err); }
  }
  const tfs = ["15m", "1h", "4h"];
  const deadline = started + (options.timeBudgetMs || SCAN_TIME_BUDGET_MS);
  let skippedForTime = 0;
  const errors = [];
  const results = await mapLimit(universe.selected, KLINE_CONCURRENCY, async (c) => {
    if (Date.now() > deadline) {
      skippedForTime++;
      return null;
    }
    try {
      if (!Number.isFinite(Number(c.tickerCloseTime)) || c.tickerCloseTime == null ||
          Math.abs(Date.now()-Number(c.tickerCloseTime))>120000) throw Error('Stale ticker price');
      const candlesByTf = {};
      await Promise.all(tfs.map(async (tf) => (candlesByTf[tf] = require("./candleValidation").validateCandles(await provider.klines(c.symbol, tf, 80), tf))));
      const fetchedAt = new Date().toISOString();
      const last15 = candlesByTf["15m"]?.[candlesByTf["15m"].length - 1];
      const premium = premiums.get(c.symbol);
      const fundingValid = premium && Number.isFinite(Number(premium.lastFundingRate)) && premium.lastFundingRate !== "" && Math.abs(Date.now() - Number(premium.time)) < 600000;
      const signal = analyzeSymbol({
        symbol: c.symbol,
        candlesByTf,
        meta: {
          change24h: c.change24h,
          volume24h: c.quoteVolume,
          tradeType: market,
          fundingRate: fundingValid ? Number(premium.lastFundingRate) : null,
          dataUpdatedAt: fetchedAt,
        },
      });
      if (!signal) return null;
      return {
        ...signal,
        flow: last15 && last15.volume>0 && last15.takerBuy>=0 && last15.takerBuy<=last15.volume ? {
          open:last15.open,close:last15.close,high:last15.high,previous:candlesByTf["15m"].at(-2).close,
          pressure:2*last15.takerBuy/last15.volume-1,
          high48:Math.max(...candlesByTf["15m"].slice(-49,-1).map(b=>b.high)),
          floor:Math.min(...candlesByTf["15m"].slice(-22,-2).map(b=>b.low))
        }:null,
        currentPrice: c.lastPrice,
        currentPriceAt: c.tickerCloseTime ? new Date(Number(c.tickerCloseTime)).toISOString() : null,
        signalPrice: signal.entryPrice,
        signalCandleAt: last15 ? new Date(last15.closeTime).toISOString() : null,
        product: market === "futures" ? "USD-M perpetual" : "cash spot",
        funding: market === "futures" ? {available: !!fundingValid, lastFundingRate: fundingValid ? Number(premium.lastFundingRate) : null, observedAt: fundingValid ? new Date(Number(premium.time)).toISOString() : null, nextFundingTime: fundingValid && Number(premium.nextFundingTime)>0 ? new Date(Number(premium.nextFundingTime)).toISOString() : null, source: "fapi.binance.com/fapi/v1/premiumIndex", note: "Latest reported funding rate; future settlement is not guaranteed. Settled funding is included in the current simulation."} : null,
        // analyze.js derives `name` by stripping "USDT"; use the exchange's own baseAsset instead.
        name: c.baseAsset,
        baseAsset: c.baseAsset,
        quoteAsset: c.quoteAsset,
        usdVolume24h: c.usdVolume24h,
        marketDataAt: {
          klinesFetchedAt: fetchedAt,
          last15mOpenTime: last15 ? new Date(last15.openTime).toISOString() : null,
          last15mCloseTime: last15 ? new Date(last15.closeTime).toISOString() : null,
          last15mIsClosed: last15 ? last15.closeTime < Date.parse(fetchedAt) : null,
          ticker24hFetchedAt: new Date(tickersFetchedAt).toISOString(),
        },
      };
    } catch (err) {
      if (errors.length < 10) errors.push(`${c.symbol}: ${String(err.message || err).slice(0, 160)}`);
      return null;
    }
  });
  const opportunities = results.filter(Boolean).filter((o) => !isExcludedRow(o));

  opportunities.sort((a, b) => {
    const rank = (s) => (["LONG","SHORT"].includes(s.side) ? 1 : 0) * 10 + (s.score || 0);
    return rank(b) - rank(a);
  });

  const active = opportunities.filter((o) => o.side === "LONG" || o.side === "SHORT");
  const waiting = opportunities.filter((o) => o.side === "WAIT" || o.side === "AVOID");

  // Market table / heatmap: the eligible universe (already excludes stable/stable etc.), by liquidity.
  const tickers = universe.selected.map((c) => ({
    symbol: c.symbol,
    baseAsset: c.baseAsset,
    quoteAsset: c.quoteAsset,
    lastPrice: c.lastPrice,
    change24h: c.change24h,
    quoteVolume: c.quoteVolume,
    usdVolume24h: c.usdVolume24h,
  }));
  const radar = buildRadar(opportunities, tickers);

  const finishedAt = Date.now();
  const coverage = {
    ...universe.coverage,
    analyzedOk: opportunities.length,
    analysisFailed: errors.length,
    skippedForTimeBudget: skippedForTime,
    exchangeInfoFetchedAt: new Date(exInfo.fetchedAt).toISOString(),
    exchangeInfoFromCache: !!exInfo.fromCache,
    ticker24hFetchedAt: new Date(tickersFetchedAt).toISOString(),
    timeframes: tfs,
    candlesPerTimeframe: 80,
    source: require("./market").MARKETS[market].source,
    market,
    fundingError,
    note: {
      ar: `يُحلَّل أعلى ${universe.coverage.cap} زوجاً سيولةً من ${universe.coverage.eligible} زوجاً مؤهلاً (من ${universe.coverage.exchangeTradingSymbols} زوجاً قيد التداول في سوق ${market}). أزواج عملة مستقرة/عملة مستقرة مستبعدة قبل التحليل.`,
      en: `Top ${universe.coverage.cap} most-liquid of ${universe.coverage.eligible} eligible pairs are analysed (out of ${universe.coverage.exchangeTradingSymbols} TRADING ${market} pairs). Stable/stable pairs are excluded before analysis.`,
    },
  };

  return {
    schemaVersion: CACHE_SCHEMA_VERSION,
    market,
    source: require("./market").MARKETS[market].source,
    updatedAt: new Date(finishedAt).toISOString(),
    opportunities,
    active,
    waiting,
    strong: active.slice(0, 12),
    tickers,
    radar,
    coverage,
    scanErrors: errors,
    usage: { ...binance.usage },
    lagMs: finishedAt - started,
  };
}

/** Defensive filter for ANY cached payload (old schema included): drops stable/stable & co. */
function sanitizeCache(cache, market = cache?.market || "spot") {
  if (!cache || typeof cache !== "object") return cache;
  const keep = (arr) => (Array.isArray(arr) ? arr.filter((r) => !isExcludedRow(r) && (!r.tradeType || r.tradeType === market) && !(market === "spot" && r.side === "SHORT")) : arr);
  const out = { ...cache };
  for (const k of ["opportunities", "active", "waiting", "strong", "tickers"]) out[k] = keep(cache[k]);
  if (cache.radar && typeof cache.radar === "object") {
    const r = { ...cache.radar };
    for (const k of ["topOpportunities", "unusualVolume", "breakouts", "topMovers", "heatmap"]) r[k] = keep(r[k]);
    if (Array.isArray(out.waiting)) r.waitingCount = out.waiting.length;
    out.radar = r;
  }
  const removed =
    (cache.opportunities?.length || 0) - (out.opportunities?.length || 0) +
    (cache.tickers?.length || 0) - (out.tickers?.length || 0);
  if (removed > 0) out.sanitizedRemoved = removed;
  return out;
}

module.exports = { runScan, sanitizeCache, getExchangeSymbols, CACHE_SCHEMA_VERSION, UNIVERSE_DEFAULTS, mapLimit };
