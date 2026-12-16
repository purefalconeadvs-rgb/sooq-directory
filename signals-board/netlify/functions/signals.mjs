const DATA_API = "https://data-api.binance.vision";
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
    return { symbol, side: "FLAT", score: 0, price, atr: 0, stop: null, takeProfit: null, reasons: ["بيانات غير كافية"] };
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
  } else reasons.push(`حجم ضعيف ×${volRatio.toFixed(2)}`);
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
  return {
    symbol,
    side,
    score: Math.min(1, score),
    price,
    atr: a,
    stop: side === "LONG" ? price - stopDist : side === "SHORT" ? price + stopDist : null,
    takeProfit: side === "LONG" ? price + tpDist : side === "SHORT" ? price - tpDist : null,
    rsi: r,
    trend: htf,
    volumeRatio: volRatio,
    reasons,
  };
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "SignalsBoard/1.0" } });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

async function klines(symbol, interval, limit) {
  const rows = await fetchJson(
    `${DATA_API}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`
  );
  return rows.map((row) => ({
    open: +row[1],
    high: +row[2],
    low: +row[3],
    close: +row[4],
    volume: +row[5],
  }));
}

async function buildPayload() {
  const tickers = await fetchJson(`${DATA_API}/api/v3/ticker/24hr`);
  const market = tickers
    .filter(
      (t) =>
        t.symbol.endsWith("USDT") &&
        !t.symbol.includes("UP") &&
        !t.symbol.includes("DOWN") &&
        !t.symbol.includes("BEAR") &&
        !t.symbol.includes("BULL")
    )
    .sort((a, b) => +b.quoteVolume - +a.quoteVolume)
    .slice(0, 40)
    .map((t) => ({
      symbol: t.symbol,
      lastPrice: +t.lastPrice,
      priceChangePercent: +t.priceChangePercent,
      quoteVolume: +t.quoteVolume,
    }));

  const symbols = [];
  for (const item of market.slice(0, 20)) {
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
    } catch {
      // skip
    }
  }
  symbols.sort((a, b) => b.score - a.score);
  const strong = symbols.filter((s) => s.side !== "FLAT" && s.score >= MIN_SCORE).slice(0, TOP_N);
  return {
    updatedAt: new Date().toISOString(),
    nextUpdateAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    refreshMinutes: 5,
    symbols,
    strong,
    market,
    error: null,
  };
}

export default async () => {
  try {
    const body = await buildPayload();
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=60",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        updatedAt: null,
        strong: [],
        symbols: [],
        market: [],
        error: String(err && err.message ? err.message : err),
      }),
      { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }
};

export const config = {
  path: "/api/signals",
};
