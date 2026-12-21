"use strict";

const {
  lastNum,
  ema,
  sma,
  rsi,
  atr,
  macd,
  bollinger,
  vwap,
  supportResistance,
  candlePatterns,
  volumeRatio,
} = require("./indicators");

const {plan, rulesFor, maxDistance} = require("./entryPlan");
const TIMEFRAMES = ["5m", "15m", "30m", "1h", "4h", "1d"];

function riskFromAtr(price, atrVal) {
  if (!price || !atrVal) return "unknown";
  const pct = (atrVal / price) * 100;
  if (pct < 1.2) return "low";
  if (pct < 2.5) return "medium";
  return "high";
}

function scoreSide(longScore, shortScore, minScore = 0.62) {
  if (longScore >= shortScore && longScore >= minScore) return { side: "LONG", score: longScore };
  if (shortScore > longScore && shortScore >= minScore) return { side: "SHORT", score: shortScore };
  return { side: "WAIT", score: Math.max(longScore, shortScore) };
}

/**
 * Analyze one symbol using multi-timeframe candle maps.
 * @param {object} opts
 * @param {string} opts.symbol
 * @param {Record<string, Array>} opts.candlesByTf  e.g. { '15m': [...], '1h': [...] }
 * @param {object} [opts.meta] change24h, volume24h, funding, openInterest
 */
function analyzeSymbol({ symbol, candlesByTf, meta = {} }) {
  const primaryTf = candlesByTf["15m"]?.length ? "15m" : Object.keys(candlesByTf)[0];
  const entry = candlesByTf[primaryTf];
  if (!entry || entry.length < 50) {
    return null;
  }

  const closes = entry.map((c) => c.close);
  const volumes = entry.map((c) => c.volume);
  const price = closes[closes.length - 1];
  const emaFast = ema(closes, 9);
  const emaSlow = ema(closes, 21);
  const sma50 = sma(closes, 50);
  const r = lastNum(rsi(closes, 14));
  const atrSeries = atr(entry, 14);
  const a = lastNum(atrSeries);
  const f = lastNum(emaFast);
  const s = lastNum(emaSlow);
  const s50 = lastNum(sma50);
  const macdSet = macd(closes);
  const macdHist = lastNum(macdSet.hist);
  const macdLine = lastNum(macdSet.line);
  const bb = bollinger(closes, 20, 2);
  const bbUpper = lastNum(bb.upper);
  const bbLower = lastNum(bb.lower);
  const bbMid = lastNum(bb.mid);
  const vw = lastNum(vwap(entry));
  const vr = volumeRatio(volumes, 20);
  const sr = supportResistance(entry, 48);
  const patterns = candlePatterns(entry);

  if (f == null || s == null || r == null || a == null || a <= 0) return null;

  // Observe unusually wide or extended candles without filtering on a failed backtest.
  const priorAtr = atrSeries.at(-2);
  const bar = entry.at(-1), previous = closes.at(-2);
  const range = Math.max(bar.high-bar.low,Math.abs(bar.high-previous),Math.abs(bar.low-previous));
  const exhaustion = meta.tradeType === "futures" && priorAtr > 0 && Number.isFinite(range)
    ? range > 2*priorAtr || Math.abs(price-s) > 2*priorAtr : null;
  const reasons = [];
  const failFactors = [];
  let longScore = 0;
  let shortScore = 0;

  if (f > s) {
    longScore += 0.18;
    reasons.push({ ar: "EMA9 فوق EMA21 على الإطار الأساسي", en: "EMA9 above EMA21 on primary TF" });
  } else {
    shortScore += 0.18;
    reasons.push({ ar: "EMA9 تحت EMA21 على الإطار الأساسي", en: "EMA9 below EMA21 on primary TF" });
  }

  if (s50 != null) {
    if (price > s50) {
      longScore += 0.08;
      reasons.push({ ar: "السعر فوق SMA50", en: "Price above SMA50" });
    } else {
      shortScore += 0.08;
      reasons.push({ ar: "السعر تحت SMA50", en: "Price below SMA50" });
    }
  }

  if (r > 52 && r <= 68) {
    longScore += 0.14;
    reasons.push({ ar: `RSI ضمن زخم صاعد معتدل (${r.toFixed(1)})`, en: `RSI moderate bullish (${r.toFixed(1)})` });
  } else if (r >= 32 && r < 48) {
    shortScore += 0.14;
    reasons.push({ ar: `RSI ضمن زخم هابط معتدل (${r.toFixed(1)})`, en: `RSI moderate bearish (${r.toFixed(1)})` });
  } else if (r > 72) {
    failFactors.push({ ar: "RSI مرتفع جداً — خطر تشبع شرائي", en: "RSI very high — overbought risk" });
    shortScore += 0.05;
  } else if (r < 28) {
    failFactors.push({ ar: "RSI منخفض جداً — خطر تشبع بيعي", en: "RSI very low — oversold risk" });
    longScore += 0.05;
  }

  if (macdHist != null && macdLine != null) {
    if (macdHist > 0 && macdLine > 0) {
      longScore += 0.12;
      reasons.push({ ar: "MACD إيجابي فوق خط الإشارة", en: "MACD histogram positive above signal" });
    } else if (macdHist < 0 && macdLine < 0) {
      shortScore += 0.12;
      reasons.push({ ar: "MACD سلبي تحت خط الإشارة", en: "MACD histogram negative below signal" });
    } else {
      failFactors.push({ ar: "MACD متضارب مع الاتجاه", en: "MACD mixed vs trend" });
    }
  }

  if (bbUpper != null && bbLower != null && bbMid != null) {
    if (price > bbMid && price < bbUpper) {
      longScore += 0.06;
      reasons.push({ ar: "السعر في النصف العلوي من بولينجر", en: "Price in upper half of Bollinger" });
    } else if (price < bbMid && price > bbLower) {
      shortScore += 0.06;
      reasons.push({ ar: "السعر في النصف السفلي من بولينجر", en: "Price in lower half of Bollinger" });
    }
    if (price >= bbUpper) failFactors.push({ ar: "ملامسة الحد العلوي لبولينجر", en: "Touching upper Bollinger band" });
    if (price <= bbLower) failFactors.push({ ar: "ملامسة الحد السفلي لبولينجر", en: "Touching lower Bollinger band" });
  }

  if (vw != null) {
    if (price >= vw) {
      longScore += 0.06;
      reasons.push({ ar: "السعر فوق VWAP نافذة التحليل", en: "Price above window VWAP" });
    } else {
      shortScore += 0.06;
      reasons.push({ ar: "السعر تحت VWAP نافذة التحليل", en: "Price below window VWAP" });
    }
  }

  if (vr != null && vr >= 1.25) {
    longScore += 0.05;
    shortScore += 0.05;
    reasons.push({ ar: `حجم غير معتاد ×${vr.toFixed(2)}`, en: `Unusual volume ×${vr.toFixed(2)}` });
  }

  if (patterns.includes("bullish_engulfing") || patterns.includes("hammer_like")) {
    longScore += 0.05;
    reasons.push({ ar: "شكل شمعة صاعد في الفحص الأوّلي", en: "Initial bullish candle shape" });
  }
  if (patterns.includes("bearish_engulfing")) {
    shortScore += 0.05;
    reasons.push({ ar: "شكل شمعة هابط في الفحص الأوّلي", en: "Initial bearish candle shape" });
  }

  // Higher timeframe bias
  const htfOrder = ["1h", "4h", "1d"];
  let htfBias = "FLAT";
  for (const tf of htfOrder) {
    const bars = candlesByTf[tf];
    if (!bars || bars.length < 30) continue;
    const c = bars.map((x) => x.close);
    const ef = lastNum(ema(c, 9));
    const es = lastNum(ema(c, 21));
    if (ef == null || es == null) continue;
    htfBias = ef > es * 1.0005 ? "LONG" : ef < es * 0.9995 ? "SHORT" : "FLAT";
    reasons.push({
      ar: `اتجاه ${tf}: ${htfBias === "LONG" ? "صاعد" : htfBias === "SHORT" ? "هابط" : "محايد"}`,
      en: `${tf} bias: ${htfBias}`,
    });
    if (htfBias === "LONG") longScore += 0.12;
    if (htfBias === "SHORT") shortScore += 0.12;
    break;
  }

  if (htfBias === "LONG" && shortScore > longScore) {
    failFactors.push({ ar: "تعارض مع الإطار الأعلى", en: "Conflicts with higher timeframe" });
  }
  if (htfBias === "SHORT" && longScore > shortScore) {
    failFactors.push({ ar: "تعارض مع الإطار الأعلى", en: "Conflicts with higher timeframe" });
  }

  // Funding / OI soft signals when present
  if (meta.tradeType === "futures" && meta.fundingRate != null) {
    const fr = Number(meta.fundingRate);
    if (fr > 0.0003) {
      shortScore += 0.03;
      failFactors.push({ ar: "تمويل مرتفع — ازدحام مراكز شراء", en: "Elevated funding — long crowding" });
    } else if (fr < -0.0003) {
      longScore += 0.03;
      failFactors.push({ ar: "تمويل سالب — ازدحام مراكز بيع", en: "Negative funding — short crowding" });
    }
  }

  let { side, score } = scoreSide(longScore, shortScore, 0.62);
  if (!meta.focus && side === "LONG" && htfBias === "SHORT") side = "WAIT";
  if (!meta.focus && side === "SHORT" && htfBias === "LONG") side = "WAIT";

  const higher = candlesByTf["4h"];
  if (!meta.focus && higher?.length >= 50) {
    const hc = higher.map(b=>b.close), hf=lastNum(ema(hc,9)), hs=lastNum(ema(hc,21));
    if ((side==="LONG" && hf<hs) || (side==="SHORT" && hf>hs)) {
      side="WAIT"; failFactors.push({ar:"تعارض مع اتجاه 4 ساعات",en:"Conflicts with 4h trend"});
    }
  }
  // Cash spot cannot open a short position: retain bearish analysis as AVOID.
  if (side === "SHORT" && meta.tradeType !== "futures") side = "AVOID";
  const stopDist = meta.focus ? Math.max(a*1.6,price*.004) : a*1.6;
  const entryZone =
    side === "LONG"
      ? { low: price - a * 0.25, high: price }
      : side === "SHORT"
        ? { low: price, high: price + a * 0.25 }
        : { low: price - a * 0.2, high: price + a * 0.2 };

  const stop =
    side === "LONG" ? price - stopDist : side === "SHORT" ? price + stopDist : null;
  const tradeType = meta.tradeType || "spot";
  const indicative = plan({tradeType,side,entryPrice:price,stopPrice:stop,indicators:{atr:a}},price);
  const feasible = indicative && indicative.requiredMove <= maxDistance(meta);
  const strategyVersion = rulesFor(tradeType);

  const issuedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();

  const cancelConditions = [
    { ar: "لمس وقف الخسارة", en: "Touch stop loss" },
    { ar: "انتهاء صلاحية الإشارة (4 ساعات)", en: "Signal expiry (4 hours)" },
  ];

  const strengthMethod = meta.focus ? {
    ar: "تصف الدرجة الاتجاه والزخم والحجم والشموع. يبدأ الفحص من 62 والترشيح التجريبي من 70، ثم يُفحص الاتجاه والسيولة والأسعار والتكاليف.",
    en: "The grade combines trend, momentum, volume and candle shape. Screening starts at 62 and simulated entry at 70, subject to trend, liquidity, price and cost checks.",
  } : {
    ar: "تجمع الدرجة الأولية المتوسطات والزخم وبولينجر وVWAP والحجم وشكل الشمعة واتجاه الساعة، مع التمويل للعقود. يبدأ الترشيح من 62 والدخول التجريبي من 80 بعد التأكيد. تتحقق قراءة الشموع اليابانية من السياق دون إضافة نقاط.",
    en: "Initial grade uses averages, momentum, Bollinger, VWAP, volume, candle shape and hourly bias, plus funding for futures. Screening begins at 62 and paper entry at 80 after checks. Candlestick confirmation considers context without adding points.",
  };

  return {
    strategyVersion,
    scoreMaximum: meta.tradeType === "futures" ? 89 : 86,
    id: `${strategyVersion}:${tradeType}:${symbol}:${bar.closeTime ?? issuedAt}`,
    symbol,
    name: symbol.replace("USDT", "").replace("BUSD", ""),
    venue: tradeType,
    market: "crypto",
    tradeType: meta.tradeType || "spot",
    side,
    status: ["WAIT", "AVOID"].includes(side) ? "waiting" : "active",
    score: Math.min(1, Math.round(score * 1e10) / 1e10),
    // Do NOT present score as calibrated win probability
    scoreIsCalibratedProbability: false,
    currentPrice: price,
    entryZone,
    entryPrice: price,
    target: feasible ? indicative.targets[0] : null,
    stopPrice: stop,
    riskReward: feasible ? indicative.netR : null,
    riskLevel: riskFromAtr(price, a),
    reasons,
    failFactors,
    cancelConditions,
    issuedAt,
    expiresAt,
    primaryTf,
    timeframesAnalyzed: Object.keys(candlesByTf),
    strengthMethod,
    indicators: {
      rsi: r,
      atr: a,
      exhaustion,
      ema9: f,
      ema21: s,
      sma50: s50,
      macdHist,
      bbUpper,
      bbLower,
      vwap: vw,
      volumeRatio: vr,
      support: sr.support,
      resistance: sr.resistance,
      patterns,
      htfBias,
    },
    change24h: meta.change24h ?? null,
    volume24h: meta.volume24h ?? null,
    fundingRate: meta.tradeType === "futures" ? meta.fundingRate ?? null : null,
    openInterest: meta.openInterest ?? null,
    dataSource: meta.tradeType === "futures" ? "binance-usdm-futures" : "binance-data-api",
    dataUpdatedAt: meta.dataUpdatedAt || issuedAt,
  };
}

function buildRadar(opportunities, tickers) {
  const active = opportunities.filter((o) => o.side === "LONG" || o.side === "SHORT");
  const waiting = opportunities.filter((o) => o.side === "WAIT");
  const byVol = [...active].sort((a, b) => (b.volumeRatio || b.indicators?.volumeRatio || 0) - (a.volumeRatio || a.indicators?.volumeRatio || 0));
  const unusualVolume = active.filter((o) => (o.indicators?.volumeRatio || 0) >= 1.4).slice(0, 10);
  const breakouts = active.filter((o) => {
    const px = o.currentPrice;
    const res = o.indicators?.resistance;
    const sup = o.indicators?.support;
    if (o.side === "LONG" && res && px >= res * 0.998) return true;
    if (o.side === "SHORT" && sup && px <= sup * 1.002) return true;
    return false;
  });

  const movers = (tickers || [])
    .slice()
    .sort((a, b) => Math.abs(b.change24h || 0) - Math.abs(a.change24h || 0))
    .slice(0, 12)
    .map((t) => ({
      symbol: t.symbol,
      change24h: t.change24h,
      lastPrice: t.lastPrice,
      quoteVolume: t.quoteVolume,
    }));

  const heat = (tickers || []).slice(0, 36).map((t) => ({
    symbol: t.symbol,
    change24h: t.change24h,
  }));

  const avgChange =
    heat.length > 0 ? heat.reduce((a, h) => a + (h.change24h || 0), 0) / heat.length : 0;

  return {
    generatedAt: new Date().toISOString(),
    marketBias: avgChange > 0.4 ? "risk_on" : avgChange < -0.4 ? "risk_off" : "neutral",
    avgChange24h: avgChange,
    topOpportunities: active.slice(0, 8),
    waitingCount: waiting.length,
    unusualVolume,
    breakouts: breakouts.slice(0, 8),
    topMovers: movers,
    heatmap: heat,
    methodology: {
      ar: "الرادار مبني على بيانات السوق الفعلية وتشمل حجم نسبي، اختراق دعم/مقاومة محلي، وزخم 24س.",
      en: "Radar tracks relative volume, local breakouts and 24-hour momentum.",
    },
  };
}

module.exports = {
  TIMEFRAMES,
  analyzeSymbol,
  buildRadar,
  scoreSide,
};
