(() => {
  const DATA_API = "https://data-api.binance.vision";
  const strongList = document.getElementById("strong-list");
  const marketBody = document.getElementById("market-body");
  const meta = document.getElementById("meta");
  const CLIENT_REFRESH_MS = 5 * 60 * 1000;
  const TOP_N = 12;
  const MIN_SCORE = 0.58;
  const SETTINGS = {
    timeframe: "15m",
    trendTimeframe: "1h",
    klineLimit: 100,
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
      reasons,
    };
  }

  async function fetchJson(url, timeoutMs = 20000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { cache: "no-store", signal: ctrl.signal });
      if (!res.ok) throw new Error(`${url} -> ${res.status}`);
      return res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function klines(symbol, interval, limit) {
    const rows = await fetchJson(
      `${DATA_API}/api/v3/klines?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=${limit}`,
      15000
    );
    return rows.map((row) => ({
      open: +row[1],
      high: +row[2],
      low: +row[3],
      close: +row[4],
      volume: +row[5],
    }));
  }

  function fmt(n) {
    if (n == null || Number.isNaN(n)) return "—";
    const abs = Math.abs(n);
    let digits = 2;
    if (abs > 0 && abs < 0.0001) digits = 10;
    else if (abs < 0.01) digits = 8;
    else if (abs < 1) digits = 6;
    else if (abs < 100) digits = 4;
    else if (abs < 1000) digits = 3;
    return n.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: digits,
      useGrouping: false,
    });
  }

  function pct(n) {
    if (n == null || Number.isNaN(n)) return "—";
    const sign = n > 0 ? "+" : "";
    return `${sign}${n.toFixed(2)}%`;
  }

  function sideLabel(side) {
    if (side === "LONG") return "شراء / LONG";
    if (side === "SHORT") return "بيع / SHORT";
    return "انتظار";
  }

  function sideClass(side) {
    if (side === "LONG") return "long";
    if (side === "SHORT") return "short";
    return "flat";
  }

  function dubaiTime(iso) {
    try {
      return new Date(iso || Date.now()).toLocaleString("ar-AE", {
        timeZone: "Asia/Dubai",
        hour12: false,
      });
    } catch {
      return String(iso || "");
    }
  }

  function render(data) {
    const strong = data.strong || [];
    const symbols = data.symbols || [];
    meta.innerHTML = `
      <span>آخر تحديث: <strong>${dubaiTime(data.updatedAt)}</strong> (توقيت دبي)</span>
      <span>التحديث كل <strong>5</strong> دقائق</span>
      <span>رموز: <strong>${symbols.length}</strong></span>
      ${data.error ? `<span>ملاحظة: <strong>${data.error}</strong></span>` : ""}
    `;

    if (!strong.length) {
      strongList.innerHTML =
        '<p class="empty">لا توجد صفقات قوية الآن فوق عتبة الثقة. راقب الجدول أو انتظر التحديث التالي.</p>';
    } else {
      strongList.innerHTML = strong
        .map(
          (t, i) => `
        <article class="trade">
          <div>
            <div class="trade-symbol">#${i + 1} ${t.symbol}</div>
            <div class="badge ${sideClass(t.side)}">${sideLabel(t.side)}</div>
          </div>
          <div>
            <div class="score">${Math.round(t.score * 100)}</div>
            <div style="color:var(--muted);font-size:0.85rem">قوة الإشارة</div>
          </div>
          <div class="levels">
            <div>دخول ≈ <b>${fmt(t.price)}</b></div>
            <div>وقف ≈ <b>${fmt(t.stop)}</b></div>
            <div>هدف ≈ <b>${fmt(t.takeProfit)}</b></div>
            <div>تغيّر 24س: <b class="${t.change24h >= 0 ? "up" : "down"}">${pct(t.change24h)}</b></div>
          </div>
          <p class="reasons">${(t.reasons || []).join(" · ")}</p>
        </article>`
        )
        .join("");
    }

    marketBody.innerHTML = symbols
      .map((t) => {
        const changeClass = (t.change24h || 0) >= 0 ? "up" : "down";
        return `
        <tr>
          <td class="mono">${t.symbol}</td>
          <td class="mono">${fmt(t.price)}</td>
          <td class="${changeClass}">${pct(t.change24h)}</td>
          <td class="side-${sideClass(t.side)}">${sideLabel(t.side)}</td>
          <td class="mono">${Math.round((t.score || 0) * 100)}</td>
          <td class="mono">${fmt(t.stop)}</td>
          <td class="mono">${fmt(t.takeProfit)}</td>
        </tr>`;
      })
      .join("");
  }

  async function fromServer() {
    const data = await fetchJson("/api/signals", 25000);
    if (!data || (!data.strong && !data.symbols)) throw new Error("استجابة فارغة من السيرفر");
    if (!(data.symbols || []).length && !(data.strong || []).length) {
      throw new Error(data.error || "لا بيانات بعد على السيرفر");
    }
    return data;
  }

  async function fromBinanceDirect() {
    meta.innerHTML = "<span>تحليل مباشر من بايننس…</span>";
    const tickers = await fetchJson(`${DATA_API}/api/v3/ticker/24hr`, 20000);
    const market = tickers
      .filter(
        (t) =>
          t.symbol.endsWith("USDT") &&
          !/(UP|DOWN|BEAR|BULL)/.test(t.symbol)
      )
      .sort((a, b) => +b.quoteVolume - +a.quoteVolume)
      .slice(0, 12);

    const symbols = [];
    for (let i = 0; i < market.length; i++) {
      const item = market[i];
      meta.innerHTML = `<span>تحليل ${i + 1}/${market.length}: <strong>${item.symbol}</strong></span>`;
      try {
        const [entry, trend] = await Promise.all([
          klines(item.symbol, SETTINGS.timeframe, SETTINGS.klineLimit),
          klines(item.symbol, SETTINGS.trendTimeframe, SETTINGS.klineLimit),
        ]);
        const signal = analyze(item.symbol, entry, trend);
        symbols.push({
          ...signal,
          change24h: +item.priceChangePercent,
          volume24h: +item.quoteVolume,
        });
        // progressive render so the page never looks empty
        const strong = [...symbols]
          .filter((s) => s.side !== "FLAT" && s.score >= MIN_SCORE)
          .sort((a, b) => b.score - a.score)
          .slice(0, TOP_N);
        render({
          updatedAt: new Date().toISOString(),
          symbols: [...symbols].sort((a, b) => b.score - a.score),
          strong,
          error: null,
        });
      } catch {
        // skip
      }
    }
    symbols.sort((a, b) => b.score - a.score);
    return {
      updatedAt: new Date().toISOString(),
      symbols,
      strong: symbols.filter((s) => s.side !== "FLAT" && s.score >= MIN_SCORE).slice(0, TOP_N),
      error: null,
    };
  }

  async function load() {
    meta.innerHTML = "<span>جارٍ جلب أقوى الصفقات…</span>";
    try {
      const data = await fromServer();
      render(data);
      return;
    } catch (serverErr) {
      try {
        const data = await fromBinanceDirect();
        data.error = `تم التحميل مباشرة (السيرفر: ${String(serverErr.message || serverErr)})`;
        render(data);
      } catch (err) {
        meta.innerHTML = `<span>تعذّر التحميل: <strong>${String(err.message || err)}</strong></span>`;
        strongList.innerHTML =
          '<p class="empty">حدّث الصفحة بعد قليل. إذا استمر الفراغ، أعد فتح الرابط.</p>';
      }
    }
  }

  load();
  setInterval(load, CLIENT_REFRESH_MS);
})();
