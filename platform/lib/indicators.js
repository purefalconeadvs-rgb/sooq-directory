"use strict";

function lastNum(series) {
  for (let i = series.length - 1; i >= 0; i--) if (series[i] != null) return series[i];
  return null;
}

function sma(values, period) {
  const out = Array(values.length).fill(null);
  if (values.length < period) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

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
  out[period] = avgLoss === 0 ? (avgGain === 0 ? 50 : 100) : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? (avgGain === 0 ? 50 : 100) : 100 - 100 / (1 + avgGain / avgLoss);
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

function macd(closes, fast = 12, slow = 26, signal = 9) {
  const emaFast = ema(closes, fast);
  const emaSlow = ema(closes, slow);
  const line = closes.map((_, i) =>
    emaFast[i] != null && emaSlow[i] != null ? emaFast[i] - emaSlow[i] : null
  );
  const valid = line.map((v) => (v == null ? 0 : v));
  const firstIdx = line.findIndex((v) => v != null);
  const signalLine = Array(closes.length).fill(null);
  if (firstIdx >= 0 && closes.length - firstIdx >= signal) {
    const slice = line.slice(firstIdx);
    const sigSlice = ema(
      slice.map((v) => v ?? 0),
      signal
    );
    for (let i = 0; i < sigSlice.length; i++) {
      if (slice[i] != null && sigSlice[i] != null) signalLine[firstIdx + i] = sigSlice[i];
    }
  }
  const hist = closes.map((_, i) =>
    line[i] != null && signalLine[i] != null ? line[i] - signalLine[i] : null
  );
  return { line, signal: signalLine, hist, valid };
}

function bollinger(closes, period = 20, mult = 2) {
  const mid = sma(closes, period);
  const upper = Array(closes.length).fill(null);
  const lower = Array(closes.length).fill(null);
  for (let i = period - 1; i < closes.length; i++) {
    const window = closes.slice(i - period + 1, i + 1);
    const mean = mid[i];
    const variance = window.reduce((a, v) => a + (v - mean) ** 2, 0) / period;
    const sd = Math.sqrt(variance);
    upper[i] = mean + mult * sd;
    lower[i] = mean - mult * sd;
  }
  return { mid, upper, lower };
}

function vwap(candles) {
  const out = Array(candles.length).fill(null);
  let cumPv = 0;
  let cumVol = 0;
  for (let i = 0; i < candles.length; i++) {
    const typical = (candles[i].high + candles[i].low + candles[i].close) / 3;
    cumPv += typical * candles[i].volume;
    cumVol += candles[i].volume;
    out[i] = cumVol > 0 ? cumPv / cumVol : null;
  }
  return out;
}

function supportResistance(candles, lookback = 40) {
  const slice = candles.slice(-lookback);
  if (!slice.length) return { support: null, resistance: null };
  let support = Infinity;
  let resistance = -Infinity;
  for (const c of slice) {
    support = Math.min(support, c.low);
    resistance = Math.max(resistance, c.high);
  }
  return { support, resistance };
}

function candlePatterns(candles) {
  if (candles.length < 3) return [];
  const a = candles[candles.length - 3];
  const b = candles[candles.length - 2];
  const c = candles[candles.length - 1];
  const patterns = [];
  const body = (x) => Math.abs(x.close - x.open);
  const bull = (x) => x.close > x.open;
  const bear = (x) => x.close < x.open;
  if (bear(b) && bull(c) && c.close >= b.open && c.open <= b.close) {
    patterns.push("bullish_engulfing");
  }
  if (bull(b) && bear(c) && c.close <= b.open && c.open >= b.close) {
    patterns.push("bearish_engulfing");
  }
  if (body(c) / Math.max(c.high - c.low, 1e-12) < 0.15) patterns.push("doji");
  if (bull(c) && c.low < b.low && c.close > b.close && bear(b) &&
      c.open - c.low >= 2 * body(c) && c.high - c.close <= body(c)) patterns.push("hammer_like");
  if (a && b && c) {
    /* keep patterns list short and evidence-based */
  }
  return patterns;
}

function volumeRatio(volumes, lookback = 20) {
  if (volumes.length < lookback + 1) return null;
  const avg =
    volumes.slice(-lookback - 1, -1).reduce((a, b) => a + b, 0) / lookback;
  if (avg <= 0) return null;
  return volumes[volumes.length - 1] / avg;
}

module.exports = {
  lastNum,
  sma,
  ema,
  rsi,
  atr,
  macd,
  bollinger,
  vwap,
  supportResistance,
  candlePatterns,
  volumeRatio,
};
