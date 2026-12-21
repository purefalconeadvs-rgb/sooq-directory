"use strict";

// Spot and perpetual scans use one closed-candle cutoff across every symbol and timeframe.

const binance = require("./binance");
const { analyzeSymbol, buildRadar } = require("./analyze");
const { buildUniverse, DEFAULTS: UNIVERSE_DEFAULTS, FOCUS_SYMBOLS, focusPair } = require("./universe");
const { isExcludedRow } = require("./stablecoins");

const { validateCandles } = require("./candleValidation");

const { fourHourFeatures } = require("./trial");
const { analyzeLayers } = require("./analysis");
const { loadFundamentals } = require("./fundamentals");
const CACHE_SCHEMA_VERSION = 9;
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
async function getExchangeSymbols(cacheIO, now = Date.now(), provider = binance, focus = false) {
  let cached = null;
  try {
    cached = cacheIO ? await cacheIO.get() : null;
  } catch {
    cached = null;
  }
  if (focus && cached) cached = Array.isArray(cached.symbols) ? { ...cached, symbols: cached.symbols.filter(focusPair) } : null;
  const full = !focus || FOCUS_SYMBOLS.every(symbol => cached?.symbols?.some(row => row.symbol === symbol));
  if (full && cached?.fetchedAt && now >= cached.fetchedAt && now - cached.fetchedAt < EXCHANGE_INFO_TTL_MS && cached.symbols?.length) {
    return { ...cached, fromCache: true };
  }
  try {
    const info = await provider.exchangeInfoTrading(focus ? FOCUS_SYMBOLS : undefined);
    const fresh = { symbols: focus ? info.symbols.filter(focusPair) : info.symbols, fetchedAt: now, serverTime: info.serverTime };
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

async function runScan({ exchangeCache, fundamentalLoader = loadFundamentals, options = {}, focus = options.focus === true, market = "spot", provider = market === "futures" ? require("./futures") : binance } = {}) {
  const started = Date.now();
  const symbols = focus ? FOCUS_SYMBOLS : undefined;
  // Fetch the auxiliary inputs in parallel with the market scan.
  // A source outage may block an entry but cannot suppress market prices.
  const inputs = Promise.resolve().then(() => fundamentalLoader(started, focus)).catch(() => null);
  const [exInfo, rawTickers] = await Promise.all([getExchangeSymbols(exchangeCache, started, provider, focus), provider.ticker24h(symbols)]);
  const tickersFetchedAt = Date.now();
  const universe = buildUniverse({ exchangeSymbols: exInfo.symbols, tickers: rawTickers, options: {...options, focus, supportedQuotesOnly: true, asOf: started}, market });

  const premiums = new Map();
  let fundingError = null;
  if (market === "futures") {
    try { for (const row of await provider.premiumIndex(symbols)) premiums.set(row.symbol, row); }
    catch (err) { fundingError = String(err.message || err); }
  }
  const tfs = ["15m", "1h", "4h"];
  const deadline = started + (options.timeBudgetMs || SCAN_TIME_BUDGET_MS);
  let skippedForTime = 0;
  let analysisFailed = 0;
  const errors = [];
  const results = await mapLimit(universe.selected, KLINE_CONCURRENCY, async (c) => {
    if (Date.now() > deadline) {
      skippedForTime++;
      return null;
    }
    try {
      const candlesByTf = {};
      await Promise.all(tfs.map(async (tf) => (candlesByTf[tf] = validateCandles(await provider.klines(c.symbol, tf, 80), tf, started))));
      const fetchedAt = new Date(Date.now()).toISOString();
      const last15 = candlesByTf["15m"]?.[candlesByTf["15m"].length - 1];
      const premium = premiums.get(c.symbol);
      const rate = premium?.lastFundingRate;
      const fundingValid = (typeof rate === "number" || (typeof rate === "string" && rate.trim() !== "")) &&
        Number.isFinite(Number(rate)) && Math.abs(started - Number(premium.time)) < 600000;
      const signal = analyzeSymbol({
        symbol: c.symbol,
        candlesByTf,
        meta: {
          focus,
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
        focus,
        trades24h: c.trades24h,
        candlesByTf,
        indicators: {...signal.indicators, fourHour: fourHourFeatures(candlesByTf["4h"])},
        flow: last15 && last15.volume>0 && Number.isFinite(last15.takerBuy) && last15.takerBuy>=0 && last15.takerBuy<=last15.volume ? {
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
      analysisFailed++;
      if (errors.length < 10) errors.push(`${c.symbol}: ${String(err.message || err).slice(0, 160)}`);
      return null;
    }
  });
  // No price worker waits on the auxiliary feeds, even if one times out.
  const feeds = await inputs;
  const opportunities = results.filter(Boolean).filter((o) => !isExcludedRow(o))
    .map(({candlesByTf,...signal}) => ({
      ...signal, analysis: analyzeLayers(signal, candlesByTf, signal.baseAsset, started, feeds),
    }));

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
    trades24h: c.trades24h,
    usdVolume24h: c.usdVolume24h,
  }));
  const radar = buildRadar(opportunities, tickers);

  const finishedAt = Date.now();
  const coverage = {
    ...universe.coverage,
    analyzedOk: opportunities.length,
    analysisFailed,
    skippedForTimeBudget: skippedForTime,
    exchangeInfoFetchedAt: new Date(exInfo.fetchedAt).toISOString(),
    exchangeInfoFromCache: !!exInfo.fromCache,
    ticker24hFetchedAt: new Date(tickersFetchedAt).toISOString(),
    timeframes: tfs,
    candlesPerTimeframe: 80,
    source: require("./market").MARKETS[market].source,
    market,
    fundingError,
    ...(focus && {unavailableSymbols: FOCUS_SYMBOLS.filter(symbol => !opportunities.some(o => o.symbol === symbol))}),
    note: focus ? {
      ar: "تقتصر المتابعة على BTCUSDT وPAXGUSDT. تُفحص سيولة التنفيذ عند اختيار الصفقات.",
      en: "Only BTCUSDT and PAXGUSDT are monitored. Entry liquidity is checked independently.",
    } : {
      ar: `يُحلَّل أعلى ${universe.coverage.cap} زوجاً سيولةً من ${universe.coverage.eligible} زوجاً مؤهلاً (من ${universe.coverage.exchangeTradingSymbols} زوجاً قيد التداول في سوق ${market}). أزواج عملة مستقرة/عملة مستقرة مستبعدة قبل التحليل.`,
      en: `Top ${universe.coverage.cap} most-liquid of ${universe.coverage.eligible} eligible pairs are analysed (out of ${universe.coverage.exchangeTradingSymbols} TRADING ${market} pairs). Stable/stable pairs are excluded before analysis.`,
    },
  };

  return {
    schemaVersion: CACHE_SCHEMA_VERSION,
    focus,
    market,
    source: require("./market").MARKETS[market].source,
    asOf: new Date(started).toISOString(),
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
function sanitizeCache(cache, market = cache?.market || "spot", focus = cache?.focus === true) {
  if (!cache || typeof cache !== "object") return cache;
  // Compact radar rows have only a symbol. Executable rows require full identity.
  const keep = (arr, summary = false) => Array.isArray(arr) ? arr.filter(row => {
    if (!row || isExcludedRow(row) || (row.tradeType && row.tradeType !== market) ||
        (market === "spot" && row.side === "SHORT")) return false;
    if (!focus) return true;
    if (summary && row.baseAsset == null && row.quoteAsset == null) return FOCUS_SYMBOLS.includes(row.symbol);
    return focusPair(row);
  }) : arr;
  const out = { ...cache };
  if (focus) out.listings = [];
  for (const k of ["opportunities", "active", "waiting", "strong", "tickers"]) out[k] = keep(cache[k]);
  if (cache.radar && typeof cache.radar === "object") {
    const r = { ...cache.radar };
    for (const k of ["topOpportunities", "unusualVolume", "breakouts", "topMovers", "heatmap"]) r[k] = keep(r[k], k === "topMovers" || k === "heatmap");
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
