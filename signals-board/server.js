"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const PORT = Number(process.env.PORT || 3847);
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_API = "https://data-api.binance.vision";
const REFRESH_MS = 5 * 60 * 1000;
const TOP_N = 12;
const MIN_SCORE = 0.58;

const SETTINGS = {
  timeframe: "15m",
  trendTimeframe: "1h",
  klineLimit: 120,
  emaFast: 9,
  emaSlow: 21,
  rsiPeriod: 14,
  atrPeriod: 14,
  stopAtrMult: 1.6,
  takeProfitR: 1.8,
  rsiLongMin: 48,
  rsiLongMax: 68,
  rsiShortMin: 32,
  rsiShortMax: 52,
  minVolumeRatio: 1.05,
};

let cache = {
  updatedAt: null,
  symbols: [],
  strong: [],
  market: [],
  error: null,
};

function ema(values, period) {
  const out = Array(values.length).fill(null);
  if (values.length < period) return out;
  let prev = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  out[period - 1] = prev;
  const mult = 2 / (period + 1);
  for (let i = period; i < values.length; i++) {
    prev = (values[i] - prev) * mult + prev;
    out[i] = prev;
  }
  return out;
}

function rsi(closes, period = 14) {
  const out = Array(closes.length).fill(null);
  if (closes.length <= period) return out;
  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) avgGain += diff;
    else avgLoss -= diff;
  }
  avgGain /= period;
  avgLoss /= period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

function atr(candles, period = 14) {
  const out = Array(candles.length).fill(null);
  if (candles.length <= period) return out;
  const trs = candles.map((c, i) => {
    if (i === 0) return c.high - c.low;
    const prev = candles[i - 1].close;
    return Math.max(c.high - c.low, Math.abs(c.high - prev), Math.abs(c.low - prev));
  });
  let prev = trs.slice(1, period + 1).reduce((a, b) => a + b, 0) / period;
  out[period] = prev;
  for (let i = period + 1; i < candles.length; i++) {
    prev = (prev * (period - 1) + trs[i]) / period;
    out[i] = prev;
  }
  return out;
}

function lastNum(series) {
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i] != null) return series[i];
  }
  return null;
}

function trendSide(candles) {
  const closes = candles.map((c) => c.close);
  const f = lastNum(ema(closes, SETTINGS.emaFast));
  const s = lastNum(ema(closes, SETTINGS.emaSlow));
  if (f == null || s == null) return "FLAT";
  if (f > s * 1.0005) return "LONG";
  if (f < s * 0.9995) return "SHORT";
  return "FLAT";
}

function analyze(symbol, entry, trend) {
  const closes = entry.map((c) => c.close);
  const volumes = entry.map((c) => c.volume);
  const price = closes[closes.length - 1];
  const fast = ema(closes, SETTINGS.emaFast);
  const slow = ema(closes, SETTINGS.emaSlow);
  const rsiSeries = rsi(closes, SETTINGS.rsiPeriod);
  const atrSeries = atr(entry, SETTINGS.atrPeriod);
  const f = lastNum(fast);
  const s = lastNum(slow);
  const r = lastNum(rsiSeries);
  const a = lastNum(atrSeries);
  const reasons = [];
  if (f == null || s == null || r == null || a == null || a <= 0) {
    return {
      symbol,
      side: "FLAT",
      score: 0,
      price,
      atr: 0,
      stop: null,
      takeProfit: null,
      reasons: ["بيانات غير كافية"],
    };
  }

  const volSlice = volumes.slice(-21, -1);
  const volAvg =
    volSlice.length > 0
      ? volSlice.reduce((x, y) => x + y, 0) / volSlice.length
      : volumes.slice(0, -1).reduce((x, y) => x + y, 0) / Math.max(1, volumes.length - 1);
  const volRatio = volAvg > 0 ? volumes[volumes.length - 1] / volAvg : 0;
  const htf = trendSide(trend);

  let longScore = 0;
  let shortScore = 0;
  if (f > s) {
    longScore += 0.28;
    reasons.push("EMA صاعد");
  } else if (f < s) {
    shortScore += 0.28;
    reasons.push("EMA هابط");
  }
  if (r >= SETTINGS.rsiLongMin && r <= SETTINGS.rsiLongMax) {
    longScore += 0.22;
    reasons.push(`RSI مناسب للشراء ${r.toFixed(1)}`);
  }
  if (r >= SETTINGS.rsiShortMin && r <= SETTINGS.rsiShortMax) {
    shortScore += 0.22;
    reasons.push(`RSI مناسب للبيع ${r.toFixed(1)}`);
  }
  if (htf === "LONG") {
    longScore += 0.25;
    reasons.push("اتجاه ساعة صاعد");
  } else if (htf === "SHORT") {
    shortScore += 0.25;
    reasons.push("اتجاه ساعة هابط");
  }
  if (volRatio >= SETTINGS.minVolumeRatio) {
    longScore += 0.12;
    shortScore += 0.12;
    reasons.push(`حجم قوي ×${volRatio.toFixed(2)}`);
  } else {
    reasons.push(`حجم ضعيف ×${volRatio.toFixed(2)}`);
  }
  if (fast.length >= 3 && fast[fast.length - 3] != null && slow[slow.length - 3] != null) {
    if (fast[fast.length - 3] <= slow[slow.length - 3] && f > s) {
      longScore += 0.13;
      reasons.push("تقاطع شرائي");
    }
    if (fast[fast.length - 3] >= slow[slow.length - 3] && f < s) {
      shortScore += 0.13;
      reasons.push("تقاطع بيعي");
    }
  }

  let side = "FLAT";
  let score = Math.max(longScore, shortScore);
  if (longScore >= shortScore && longScore >= MIN_SCORE && htf !== "SHORT") {
    side = "LONG";
    score = longScore;
  } else if (shortScore > longScore && shortScore >= MIN_SCORE && htf !== "LONG") {
    side = "SHORT";
    score = shortScore;
  }

  const stopDist = a * SETTINGS.stopAtrMult;
  const tpDist = stopDist * SETTINGS.takeProfitR;
  const stop = side === "LONG" ? price - stopDist : side === "SHORT" ? price + stopDist : null;
  const takeProfit =
    side === "LONG" ? price + tpDist : side === "SHORT" ? price - tpDist : null;

  return {
    symbol,
    side,
    score: Math.min(1, score),
    price,
    atr: a,
    stop,
    takeProfit,
    stopDistance: stopDist,
    takeProfitDistance: tpDist,
    rsi: r,
    trend: htf,
    volumeRatio: volRatio,
    reasons,
  };
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "SignalsBoard/1.0" },
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

async function klines(symbol, interval, limit) {
  const url = `${DATA_API}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const rows = await fetchJson(url);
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

async function topUsdtSymbols(limit = 40) {
  const tickers = await fetchJson(`${DATA_API}/api/v3/ticker/24hr`);
  return tickers
    .filter((t) => t.symbol.endsWith("USDT") && !t.symbol.includes("UP") && !t.symbol.includes("DOWN") && !t.symbol.includes("BEAR") && !t.symbol.includes("BULL"))
    .sort((a, b) => +b.quoteVolume - +a.quoteVolume)
    .slice(0, limit)
    .map((t) => ({
      symbol: t.symbol,
      lastPrice: +t.lastPrice,
      priceChangePercent: +t.priceChangePercent,
      quoteVolume: +t.quoteVolume,
      highPrice: +t.highPrice,
      lowPrice: +t.lowPrice,
    }));
}

async function refresh() {
  try {
    const market = await topUsdtSymbols(40);
    const symbols = [];
    // Analyze top volume names first (strongest actionable universe)
    const candidates = market.slice(0, 25);
    for (const item of candidates) {
      try {
        const [entry, trend] = await Promise.all([
          klines(item.symbol, SETTINGS.timeframe, SETTINGS.klineLimit),
          klines(item.symbol, SETTINGS.trendTimeframe, SETTINGS.klineLimit),
        ]);
        const signal = analyze(item.symbol, entry, trend);
        symbols.push({
          ...signal,
          change24h: item.priceChangePercent,
          volume24h: item.quoteVolume,
        });
      } catch (err) {
        // skip broken symbol
      }
    }
    symbols.sort((a, b) => b.score - a.score);
    const strong = symbols
      .filter((s) => s.side !== "FLAT" && s.score >= MIN_SCORE)
      .slice(0, TOP_N);
    cache = {
      updatedAt: new Date().toISOString(),
      nextUpdateAt: new Date(Date.now() + REFRESH_MS).toISOString(),
      refreshMinutes: 5,
      symbols,
      strong,
      market,
      error: null,
    };
    console.log(
      `[signals] updated ${symbols.length} symbols, strong=${strong.length} @ ${cache.updatedAt}`
    );
  } catch (err) {
    cache = { ...cache, error: String(err && err.message ? err.message : err) };
    console.error("[signals] refresh failed", err);
  }
}

function contentType(filePath) {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".js")) return "application/javascript; charset=utf-8";
  if (filePath.endsWith(".svg")) return "image/svg+xml";
  return "application/octet-stream";
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === "/api/signals") {
    return sendJson(res, 200, cache);
  }
  if (url.pathname === "/api/health") {
    return sendJson(res, 200, { ok: true, updatedAt: cache.updatedAt });
  }

  let filePath = url.pathname === "/" ? "/index.html" : url.pathname;
  filePath = path.normalize(filePath).replace(/^(\.\.[/\\])+/, "");
  const abs = path.join(PUBLIC_DIR, filePath);
  if (!abs.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.readFile(abs, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": contentType(abs) });
    res.end(data);
  });
});

async function boot() {
  console.log(`Signals board listening on http://127.0.0.1:${PORT}`);
  server.listen(PORT, "127.0.0.1");
  await refresh();
  setInterval(refresh, REFRESH_MS);
}

boot().catch((err) => {
  console.error(err);
  process.exit(1);
});
