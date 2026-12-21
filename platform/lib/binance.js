"use strict";

const DATA_API = "https://data-api.binance.vision";
const FAPI = "https://fapi.binance.com";

/** Last observed Binance used-weight header (per IP, per minute). Informational only. */
const usage = { usedWeight1m: null, lastStatus: null, calls: 0 };

/**
 * GET JSON with a per-request timeout and ONE bounded retry for network/5xx errors.
 * 429/418 (rate-limit / ban) are never retried: the caller must back off.
 */
async function fetchJson(url, { timeoutMs = 8000, retries = 1 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      usage.calls += 1;
      const res = await fetch(url, {
        headers: { "User-Agent": "STMR-Platform/2.0" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      usage.lastStatus = res.status;
      const w = res.headers.get("x-mbx-used-weight-1m");
      if (w) usage.usedWeight1m = Number(w);
      if (res.status === 429 || res.status === 418) {
        const err = new Error(`${url} -> ${res.status} (rate limited)`);
        err.rateLimited = true;
        err.retryAfterSec = Number(res.headers.get("retry-after")) || null;
        throw err;
      }
      if (!res.ok) {
        const err = new Error(`${url} -> ${res.status}`);
        err.status = res.status;
        if (res.status < 500) err.noRetry = true;
        throw err;
      }
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (err.rateLimited || err.noRetry || attempt === retries) break;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function mapKline(row) {
  return {
    openTime: row[0],
    open: +row[1],
    high: +row[2],
    low: +row[3],
    close: +row[4],
    volume: +row[5], takerBuy: Number(row[9]),
    closeTime: row[6],
  };
}

/** Klines in a time range (used by the paper monitor). interval: "1m" | "1s" etc. */
async function klinesRange(symbol, interval, startTime, endTime, limit = 1000) {
  const params = new URLSearchParams({ symbol, interval, limit: String(Math.min(1000, limit)) });
  if (startTime != null) params.set("startTime", String(Math.floor(startTime)));
  if (endTime != null) params.set("endTime", String(Math.floor(endTime)));
  const rows = await fetchJson(`${DATA_API}/api/v3/klines?${params}`);
  return rows.map(mapKline);
}

/** Spot exchange metadata (only TRADING symbols). Weight 20. ~2.6 MB, so callers cache it. */
async function exchangeInfoTrading(symbols) {
  const j = await fetchJson(
    `${DATA_API}/api/v3/exchangeInfo?${symbols ? "symbols=" + encodeURIComponent(JSON.stringify(symbols)) : "permissions=SPOT&symbolStatus=TRADING"}&showPermissionSets=false`,
    { timeoutMs: 15000 }
  );
  return {
    serverTime: j.serverTime || null,
    rateLimits: j.rateLimits || [],
    symbols: (j.symbols || []).map((s) => ({
      symbol: s.symbol,
      status: s.status,
      baseAsset: s.baseAsset,
      quoteAsset: s.quoteAsset,
      isSpotTradingAllowed: s.isSpotTradingAllowed !== false,
    })),
  };
}

async function klines(symbol, interval, limit = 100) {
  const rows = await fetchJson(
    `${DATA_API}/api/v3/klines?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=${limit}`
  );
  return rows.map(mapKline);
}

async function ticker24h(symbols) {
  const query = symbols ? "?symbols=" + encodeURIComponent(JSON.stringify(symbols)) : "";
  return fetchJson(`${DATA_API}/api/v3/ticker/24hr${query}`);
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
  usage,
  klines,
  klinesRange,
  exchangeInfoTrading,
  ticker24h,
  topUsdtTickers,
  futuresExtras,
};
