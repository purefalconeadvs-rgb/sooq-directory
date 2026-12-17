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

async function topUsdtTickers(limit = 24) {
  const tickers = await ticker24h();
  return tickers
    .filter((t) => t.symbol.endsWith("USDT") && !/(UP|DOWN|BEAR|BULL)/.test(t.symbol))
    .sort((a, b) => +b.quoteVolume - +a.quoteVolume)
    .slice(0, limit)
    .map((t) => ({
      symbol: t.symbol,
      lastPrice: +t.lastPrice,
      change24h: +t.priceChangePercent,
      quoteVolume: +t.quoteVolume,
    }));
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
};
