"use strict";

/**
 * Dynamic spot and perpetual universe.
 *
 * Inputs (both real, from data-api.binance.vision, public market data only):
 *   - /api/v3/exchangeInfo?permissions=SPOT&symbolStatus=TRADING  (weight 20, cached 6h)
 *   - /api/v3/ticker/24hr                                          (weight 80, every refresh)
 *
 * Ingestion order (exclusions happen BEFORE analysis, ranking and signal generation):
 *   1. status TRADING + isSpotTradingAllowed (from exchange metadata)
 *   2. drop non-directional markets using exact baseAsset/quoteAsset codes:
 *      stable/stable, stable/fiat, fiat/fiat, pegged-derivative/underlying (WBTC/BTC ...)
 *   3. drop crypto/fiat-quoted duplicates (BTC/TRY, ETH/EUR ...) — same asset, FX-converted
 *   4. drop Binance leveraged tokens (BTCUP/BTCDOWN ...)
 *   5. price the quote in USD (stable quote ≈ 1 USD; crypto quote via its <QUOTE>USDT price)
 *   6. liquidity floor on 24h USD quote volume and trade count
 *   7. one supported stable quote per base. BTCUSDT supplies the direction reference.
 *      Only generic market listings may include liquid crypto/crypto crosses.
 *   8. rank by USD liquidity; analyse the top `cap` (disclosed as coverage)
 */

const {
  classifyAsset,
  isStablecoin,
  isNonDirectionalPair,
  isLeveragedToken,
} = require("./stablecoins");

// The focused watchlist is exact. A similarly named product, another quote
// or an alternative base must never replace a missing instrument.
const FOCUS_SYMBOLS = Object.freeze(["BTCUSDT", "PAXGUSDT"]);
function focusPair(row) {
  return FOCUS_SYMBOLS.includes(row?.symbol) &&
    row.quoteAsset === "USDT" && row.symbol === row.baseAsset + row.quoteAsset;
}

const DEFAULTS = Object.freeze({
  minUsdVolume24h: 3_000_000,
  minTrades24h: 2_000,
  cap: 60,
});

function buildUniverse({ exchangeSymbols, tickers, options = {}, market = "spot" }) {
  const opts = { ...DEFAULTS, ...options };
  if (opts.focus === true) {
    // Keep fresh quotes on the watchlist during quieter periods. The entry
    // checks independently enforce actual turnover, spread and available depth.
    exchangeSymbols = (exchangeSymbols || []).filter(focusPair);
    opts.cap = FOCUS_SYMBOLS.length;
    opts.minUsdVolume24h = 0;
    opts.minTrades24h = 1;
  }
  const tickerBySymbol = new Map();
  for (const t of tickers || []) tickerBySymbol.set(t.symbol, t);
  const knownBases = new Set((exchangeSymbols || []).map((s) => String(s.baseAsset).toUpperCase()));

  const excluded = {
    notTrading: 0,
    stableStable: 0,
    nonDirectional: 0,
    fiatQuoted: 0,
    leveraged: 0,
    noTicker: 0,
    staleTicker: 0,
    unpriceableQuote: 0,
    belowLiquidity: 0,
    unsupportedQuote: 0,
    duplicateBase: 0,
  };
  const stableStableSamples = [];

  const usdPriceOf = (asset) => {
    if (isStablecoin(asset)) return 1; // approximation: pegged ≈ 1 USD (documented)
    const t = tickerBySymbol.get(`${asset}USDT`);
    const p = t ? Number(t.lastPrice) : NaN;
    return Number.isFinite(p) && p > 0 ? p : null;
  };

  const candidates = [];
  for (const s of exchangeSymbols || []) {
    if (s.status !== "TRADING" || (market === "spot" ? s.isSpotTradingAllowed === false : s.contractType !== "PERPETUAL" || !["USDT", "USDC"].includes(s.quoteAsset) || s.marginAsset !== s.quoteAsset)) {
      excluded.notTrading++;
      continue;
    }
    const base = String(s.baseAsset).toUpperCase();
    const quote = String(s.quoteAsset).toUpperCase();
    const bc = classifyAsset(base);
    const qc = classifyAsset(quote);
    if (bc === "stable" && qc === "stable") {
      excluded.stableStable++;
      if (stableStableSamples.length < 12) stableStableSamples.push(s.symbol);
      continue;
    }
    if (isNonDirectionalPair(base, quote)) {
      excluded.nonDirectional++;
      continue;
    }
    if (qc === "fiat" || bc === "fiat") {
      excluded.fiatQuoted++;
      continue;
    }
    if (isLeveragedToken(base, knownBases)) {
      excluded.leveraged++;
      continue;
    }
    const t = tickerBySymbol.get(s.symbol);
    if (!t) {
      excluded.noTicker++;
      continue;
    }
    // Validate before choosing one pair per base and before computing market breadth.
    if (opts.asOf != null && (t.closeTime == null || !Number.isSafeInteger(Number(t.closeTime)) ||
        Math.abs(opts.asOf - Number(t.closeTime)) > 120000)) {
      excluded.staleTicker++;
      continue;
    }
    const quoteUsd = usdPriceOf(quote);
    if (quoteUsd == null) {
      excluded.unpriceableQuote++;
      continue;
    }
    const usdVolume = Number(t.quoteVolume) * quoteUsd;
    const trades = Number(t.count);
    const lastPrice = Number(t.lastPrice);
    if (
      (opts.focus === true && (!(usdVolume > 0) || !Number.isSafeInteger(trades) ||
        !Number.isFinite(Number(t.priceChangePercent)) || t.priceChangePercent == null || t.priceChangePercent === "")) ||
      !Number.isFinite(usdVolume) ||
      usdVolume < opts.minUsdVolume24h ||
      !Number.isFinite(lastPrice) || !(lastPrice > 0) ||
      (Number.isFinite(trades) && trades < opts.minTrades24h)
    ) {
      excluded.belowLiquidity++;
      continue;
    }
    candidates.push({
      symbol: s.symbol,
      baseAsset: base,
      quoteAsset: quote,
      quoteClass: qc,
      lastPrice,
      change24h: Number(t.priceChangePercent),
      quoteVolume: Number(t.quoteVolume),
      usdVolume24h: usdVolume,
      trades24h: Number.isFinite(trades) ? trades : null,
      tickerCloseTime: t.closeTime ?? null,
    });
  }

  // Unsupported high-volume quotes must not occupy a base or crowd out the reference.
  const supported = c => c.quoteAsset === "USDT" || (market === "spot" && c.quoteAsset === "USDC");
  const supportedBases = new Set(candidates.filter(supported).map(c => c.baseAsset));
  candidates.sort((a, b) => Number(b.symbol === "BTCUSDT") - Number(a.symbol === "BTCUSDT") ||
    b.usdVolume24h - a.usdVolume24h);
  const seenStableBase = new Set();
  const eligible = [];
  for (const c of candidates) {
    if (!supported(c) && (opts.supportedQuotesOnly || c.quoteClass === "stable")) {
      if (c.quoteClass === "stable" && supportedBases.has(c.baseAsset)) excluded.duplicateBase++;
      else excluded.unsupportedQuote++;
      continue;
    }
    if (c.quoteClass === "stable") {
      if (seenStableBase.has(c.baseAsset)) {
        excluded.duplicateBase++;
        continue;
      }
      seenStableBase.add(c.baseAsset);
    }
    eligible.push(c);
  }

  const selected = eligible.slice(0, opts.cap).sort((a, b) => b.usdVolume24h - a.usdVolume24h);
  return {
    selected,
    eligibleCount: eligible.length,
    coverage: {
      exchangeTradingSymbols: (exchangeSymbols || []).length,
      eligible: eligible.length,
      analyzed: selected.length,
      cap: opts.cap,
      capped: eligible.length > selected.length,
      minUsdVolume24h: opts.minUsdVolume24h,
      minTrades24h: opts.minTrades24h,
      excluded,
      stableStableSamples,
    },
  };
}

module.exports = { buildUniverse, DEFAULTS, FOCUS_SYMBOLS, focusPair };
