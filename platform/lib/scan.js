"use strict";

// Spot and perpetual scans use one closed-candle cutoff across every symbol and timeframe.

const binance = require("./binance");
const { analyzeSymbol, buildRadar } = require("./analyze");
const { buildUniverse, DEFAULTS: UNIVERSE_DEFAULTS, FOCUS_SYMBOLS, focusPair } = require("./universe");
const { isExcludedRow } = require("./stablecoins");

const { validateCandles } = require("./candleValidation");

const { fourHourFeatures } = require("./trial");
const { analyzeLayers } = require("./analysis");
const { loadFundamentals, fundamentals } = require("./fundamentals");
const CACHE_SCHEMA_VERSION = 12;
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
  const tfs = focus ? ["5m", "15m", "4h"] : ["15m", "1h", "4h"];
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
      const candlesByTf = Object.fromEntries(await Promise.all(tfs.map(async tf => {
        const rows = await provider.klines(c.symbol, tf, 80);
        return [tf, validateCandles(rows, tf, started)];
      })));
      const fetchedAt = new Date(Date.now()).toISOString();
      const primary = candlesByTf[tfs[0]];
      const last = primary.at(-1);
      const last15 = candlesByTf["15m"].at(-1);
      const premium = premiums.get(c.symbol);
      const rate = premium?.lastFundingRate;
      const fundingValid = (typeof rate === "number" || (typeof rate === "string" && rate.trim() !== "")) &&
        Number.isFinite(Number(rate)) && Math.abs(started - Number(premium.time)) < 600000;
      const meta = {
        focus,
        change24h: c.change24h,
        volume24h: c.quoteVolume,
        tradeType: market,
        fundingRate: fundingValid ? Number(premium.lastFundingRate) : null,
        dataUpdatedAt: fetchedAt,
      };
      let signal;
      if (focus) {
        const { evaluate, instrument } = require("./strategy11");
        const feeds = await inputs;
        const fundamental = side => fundamentals(c.baseAsset, side, last.close, started, feeds);
        const evaluation = evaluate(candlesByTf, fundamental, market);
        signal = instrument(evaluation, c.symbol, market, meta);
      } else {
        signal = analyzeSymbol({ symbol: c.symbol, candlesByTf, meta });
      }
      if (!signal) return null;
      return {
        ...signal,
        focus,
        trades24h: c.trades24h,
        ...(focus ? {version12: true} : {
          candlesByTf,
          indicators: {...signal.indicators, fourHour: fourHourFeatures(candlesByTf["4h"])},
        }),
        // Observations follow the signal clock. Missing taker volume does not
        // reject or re-grade a focused strategy decision.
        flow: last.volume>0 && Number.isFinite(last.takerBuy) && last.takerBuy>=0 && last.takerBuy<=last.volume ? {
          open:last.open,close:last.close,high:last.high,previous:primary.at(-2).close,
          pressure:2*last.takerBuy/last.volume-1,
          high48:Math.max(...primary.slice(-49,-1).map(b=>b.high)),
          floor:Math.min(...primary.slice(-22,-2).map(b=>b.low))
        }:null,
        currentPrice: c.lastPrice,
        currentPriceAt: c.tickerCloseTime ? new Date(Number(c.tickerCloseTime)).toISOString() : null,
        signalPrice: focus ? signal.signalPrice : signal.entryPrice,
        signalCandleAt: new Date(last.closeTime).toISOString(),
        product: market === "futures" ? "USD-M perpetual" : "cash spot",
        funding: market === "futures" ? {available: !!fundingValid, lastFundingRate: fundingValid ? Number(premium.lastFundingRate) : null, observedAt: fundingValid ? new Date(Number(premium.time)).toISOString() : null, nextFundingTime: fundingValid && Number(premium.nextFundingTime)>0 ? new Date(Number(premium.nextFundingTime)).toISOString() : null, source: "fapi.binance.com/fapi/v1/premiumIndex", note: "Latest reported funding rate; future settlement is not guaranteed. Settled funding is included in the current simulation."} : null,
        // analyze.js derives `name` by stripping "USDT"; use the exchange's own baseAsset instead.
        name: c.baseAsset,
        baseAsset: c.baseAsset,
        quoteAsset: c.quoteAsset,
        usdVolume24h: c.usdVolume24h,
        marketDataAt: {
          klinesFetchedAt: fetchedAt,
          ...(focus && {
            last5mOpenTime: new Date(last.openTime).toISOString(),
            last5mCloseTime: new Date(last.closeTime).toISOString(),
            last5mIsClosed: last.closeTime < started,
          }),
          last15mOpenTime: new Date(last15.openTime).toISOString(),
          last15mCloseTime: new Date(last15.closeTime).toISOString(),
          last15mIsClosed: last15.closeTime < started,
          ticker24hFetchedAt: new Date(tickersFetchedAt).toISOString(),
        },
      };
    } catch (err) {
      analysisFailed++;
      if (errors.length < 10) errors.push(`${c.symbol}: ${String(err.message || err).slice(0, 160)}`);
      return null;
    }
  });
  // Legacy scans enrich their signals here. Focused scans have already been evaluated.
  const feeds = await inputs;
  const opportunities = results.filter(Boolean).filter((o) => !isExcludedRow(o))
    .map(({candlesByTf,...signal}) => focus ? signal : ({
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
      ar: "نراقب BTCUSDT وPAXGUSDT كل 5 دقائق بمؤشرات فنية لأطر 5 دقائق و15 دقيقة و4 ساعات مع التحليل الأساسي.",
      en: "BTCUSDT and PAXGUSDT use 5m, 15m and 4h technical indicators and fundamentals. The scan rolls over every 5 minutes.",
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
