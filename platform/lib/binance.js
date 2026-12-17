"use strict";

const DATA_API = "https://data-api.binance.vision";
const FAPI = "https://fapi.binance.com";

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "STMR-Platform/2.0" },
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

async function klines(symbol, interval, limit = 100) {
  const rows = await fetchJson(
    `${DATA_API}/api/v3/klines?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=${limit}`
  );
  return rows.map((row) => ({
    openTime: row[0],
    open: +row[1],
    high: +row[2],
    low: +row[3],
    close: +row[4],
    volume: +row[5],
    closeTime: row[6],
  }));
}

async function ticker24h() {
  return fetchJson(`${DATA_API}/api/v3/ticker/24hr`);
}

/** Stablecoin bases quoted vs USDT — not useful as LONG/SHORT opportunities */
const STABLE_BASES = new Set([
  "USDC",
  "BUSD",
  "TUSD",
  "USDP",
  "DAI",
  "FDUSD",
  "USDD",
  "GUSD",
  "USDE",
  "EURC",
  "AEUR",
  "PYUSD",
  "USD1",
  "XUSD",
  "EURI",
  "BFUSD",
  "PAX",
  "SUSD",
  "USTC",
  "USDS",
  "RLUSD",
  "USD0",
  "USDG",
  "USDT",
]);

function isLeveragedOrWeird(symbol) {
  return /(UP|DOWN|BEAR|BULL)/.test(symbol);
}

function isStableUsdtPair(symbol) {
  if (!symbol.endsWith("USDT")) return false;
  const base = symbol.slice(0, -4);
  return STABLE_BASES.has(base);
}

async function topUsdtTickers(limit = 24) {
  const tickers = await ticker24h();
  return tickers
    .filter(
      (t) =>
        t.symbol.endsWith("USDT") &&
        !isLeveragedOrWeird(t.symbol) &&
        !isStableUsdtPair(t.symbol)
    )
    .sort((a, b) => +b.quoteVolume - +a.quoteVolume)
    .slice(0, limit)
    .map((t) => ({
      symbol: t.symbol,
      lastPrice: +t.lastPrice,
      change24h: +t.priceChangePercent,
      quoteVolume: +t.quoteVolume,
    }));
}

/** Drop stablecoin rows from a dashboard/radar cache payload */
function withoutStablecoins(cache) {
  if (!cache || typeof cache !== "object") return cache;
  const drop = (arr) => (Array.isArray(arr) ? arr.filter((o) => o && !isStableUsdtPair(o.symbol)) : arr);
  const next = {
    ...cache,
    opportunities: drop(cache.opportunities),
    active: drop(cache.active),
    waiting: drop(cache.waiting),
    strong: drop(cache.strong),
    tickers: drop(cache.tickers),
  };
  if (cache.radar) {
    next.radar = {
      ...cache.radar,
      topOpportunities: drop(cache.radar.topOpportunities),
      unusualVolume: drop(cache.radar.unusualVolume),
      breakouts: drop(cache.radar.breakouts),
      topMovers: drop(cache.radar.topMovers),
      heatmap: drop(cache.radar.heatmap),
    };
  }
  return next;
}

/** Best-effort futures metrics; may fail (HTTP 451) in some regions */
async function futuresExtras(symbol) {
  const out = { fundingRate: null, openInterest: null, tradeType: "spot", futuresError: null };
  try {
    const [premium, oi] = await Promise.all([
      fetchJson(`${FAPI}/fapi/v1/premiumIndex?symbol=${encodeURIComponent(symbol)}`),
      fetchJson(`${FAPI}/fapi/v1/openInterest?symbol=${encodeURIComponent(symbol)}`),
    ]);
    out.fundingRate = premium?.lastFundingRate != null ? +premium.lastFundingRate : null;
    out.openInterest = oi?.openInterest != null ? +oi.openInterest : null;
    out.tradeType = "futures";
  } catch (err) {
    out.futuresError = String(err.message || err);
  }
  return out;
}

module.exports = {
  DATA_API,
  FAPI,
  fetchJson,
  klines,
  ticker24h,
  topUsdtTickers,
  futuresExtras,
  isStableUsdtPair,
  withoutStablecoins,
  STABLE_BASES,
};
