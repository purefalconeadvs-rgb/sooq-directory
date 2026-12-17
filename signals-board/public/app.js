(() => {
  const DATA_API = "https://data-api.binance.vision";
  const CLIENT_REFRESH_MS = 5 * 60 * 1000;
  const TOP_N = 12;
  const MIN_SCORE = 0.58;
  const TARGET_CAPITAL = 100;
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

  const els = {
    meta: document.getElementById("meta"),
    strongList: document.getElementById("strong-list"),
    marketBody: document.getElementById("market-body"),
    oppBody: document.getElementById("opp-body"),
    oppBodyFull: document.getElementById("opp-body-full"),
    livePrices: document.getElementById("live-prices"),
    alertsList: document.getElementById("alerts-list"),
    alertsListFull: document.getElementById("alerts-list-full"),
    alertBadge: document.getElementById("alert-badge"),
    walletBalance: document.getElementById("wallet-balance"),
    walletBalance2: document.getElementById("wallet-balance-2"),
    walletChange: document.getElementById("wallet-change"),
    dailyPnl: document.getElementById("daily-pnl"),
    dailyPnlSub: document.getElementById("daily-pnl-sub"),
    aiConfidence: document.getElementById("ai-confidence"),
    aiConfidenceSub: document.getElementById("ai-confidence-sub"),
    gaugeArc: document.getElementById("gauge-arc"),
    chartSymbol: document.getElementById("chart-symbol"),
    chartPrice: document.getElementById("chart-price"),
    chartChange: document.getElementById("chart-change"),
    chartOverlay: document.getElementById("chart-overlay"),
    canvas: document.getElementById("candle-chart"),
    reportsSummary: document.getElementById("reports-summary"),
    sidebar: document.getElementById("sidebar"),
    backdrop: document.getElementById("sidebar-backdrop"),
    toast: document.getElementById("toast"),
  };

  let state = {
    data: null,
    selectedSymbol: "BTCUSDT",
    chartTf: "1h",
    chartCandles: [],
    chartSignal: null,
  };

  /* ---------------- indicators / signals (unchanged logic) ---------------- */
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
      openTime: row[0],
      open: +row[1],
      high: +row[2],
      low: +row[3],
      close: +row[4],
      volume: +row[5],
    }));
  }

  /* ---------------- helpers / UI ---------------- */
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
    if (side === "LONG") return "شراء";
    if (side === "SHORT") return "بيع";
    return "انتظار";
  }

  function sideClass(side) {
    if (side === "LONG") return "long";
    if (side === "SHORT") return "short";
    return "flat";
  }

  function riskLevel(score, atr, price) {
    const atrPct = price > 0 ? (atr / price) * 100 : 0;
    if (score >= 0.8 && atrPct < 1.5) return { key: "low", label: "منخفضة" };
    if (score >= 0.65 && atrPct < 3) return { key: "mid", label: "متوسطة" };
    return { key: "high", label: "مرتفعة" };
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

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      els.toast.hidden = true;
    }, 2800);
  }

  function binanceUrl(symbol) {
    return `https://www.binance.com/ar/futures/${encodeURIComponent(symbol)}`;
  }

  function setGauge(confidencePct) {
    const clamped = Math.max(0, Math.min(100, confidencePct || 0));
    const len = 157;
    const offset = len - (clamped / 100) * len;
    els.gaugeArc.style.strokeDashoffset = String(offset);
    els.aiConfidence.textContent = `${Math.round(clamped)}%`;
  }

  function drawSpark(values, up) {
    if (!values.length) return "";
    const w = 54;
    const h = 22;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const pts = values
      .map((v, i) => {
        const x = (i / (values.length - 1 || 1)) * (w - 2) + 1;
        const y = h - ((v - min) / span) * (h - 4) - 2;
        return `${x},${y}`;
      })
      .join(" ");
    const color = up ? "#22c55e" : "#ef4444";
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline fill="none" stroke="${color}" stroke-width="1.8" points="${pts}"/></svg>`;
  }

  function drawChart(candles, signal) {
    const canvas = els.canvas;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 900;
    const cssH = 360;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    if (!candles.length) {
      els.chartOverlay.hidden = false;
      els.chartOverlay.textContent = "لا توجد بيانات للمخطط";
      return;
    }
    els.chartOverlay.hidden = true;

    const pad = { t: 18, r: 16, b: 28, l: 12 };
    const plotW = cssW - pad.l - pad.r;
    const plotH = cssH - pad.t - pad.b;
    const highs = candles.map((c) => c.high);
    const lows = candles.map((c) => c.low);
    const min = Math.min(...lows);
    const max = Math.max(...highs);
    const span = max - min || 1;
    const gap = plotW / candles.length;
    const bodyW = Math.max(2, gap * 0.62);

    const yOf = (price) => pad.t + ((max - price) / span) * plotH;

    ctx.strokeStyle = "rgba(120,150,200,0.12)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const y = pad.t + (plotH / 3) * i;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(cssW - pad.r, y);
      ctx.stroke();
    }

    candles.forEach((c, i) => {
      const x = pad.l + i * gap + gap / 2;
      const up = c.close >= c.open;
      ctx.strokeStyle = up ? "#22c55e" : "#ef4444";
      ctx.fillStyle = up ? "#22c55e" : "#ef4444";
      ctx.beginPath();
      ctx.moveTo(x, yOf(c.high));
      ctx.lineTo(x, yOf(c.low));
      ctx.stroke();
      const top = yOf(Math.max(c.open, c.close));
      const bot = yOf(Math.min(c.open, c.close));
      ctx.fillRect(x - bodyW / 2, top, bodyW, Math.max(1, bot - top));
    });

    if (signal && signal.side !== "FLAT") {
      const lastX = pad.l + (candles.length - 1) * gap + gap / 2;
      const y = yOf(signal.price);
      ctx.fillStyle = signal.side === "LONG" ? "#22c55e" : "#ef4444";
      ctx.beginPath();
      ctx.moveTo(lastX, y);
      if (signal.side === "LONG") {
        ctx.lineTo(lastX - 8, y + 12);
        ctx.lineTo(lastX + 8, y + 12);
      } else {
        ctx.lineTo(lastX - 8, y - 12);
        ctx.lineTo(lastX + 8, y - 12);
      }
      ctx.closePath();
      ctx.fill();
      ctx.font = "600 12px IBM Plex Sans Arabic, sans-serif";
      ctx.fillText(signal.side === "LONG" ? "شراء" : "بيع", lastX - 16, signal.side === "LONG" ? y + 26 : y - 16);
    }
  }

  function opportunityRow(t) {
    const risk = riskLevel(t.score || 0, t.atr || 0, t.price || 0);
    const conf = Math.round((t.score || 0) * 100);
    return `
      <tr>
        <td class="mono"><button type="button" class="sym-link" data-select="${t.symbol}">${t.symbol}</button></td>
        <td class="side-${sideClass(t.side)}">${sideLabel(t.side)}</td>
        <td class="mono">${fmt(t.price)}</td>
        <td class="mono">${fmt(t.takeProfit)}</td>
        <td class="mono">${fmt(t.stop)}</td>
        <td><span class="risk ${risk.key}">${risk.label}</span></td>
        <td>
          <span class="mono">${conf}%</span>
          <span class="confidence-bar"><span style="width:${conf}%"></span></span>
        </td>
        <td>
          <a class="btn green" href="${binanceUrl(t.symbol)}" target="_blank" rel="noopener">تنفيذ الصفقة</a>
        </td>
      </tr>`;
  }

  function render(data) {
    state.data = data;
    const strong = data.strong || [];
    const symbols = data.symbols || [];

    els.meta.innerHTML = `آخر تحديث: <strong>${dubaiTime(data.updatedAt)}</strong> · كل 5 دقائق · رموز: <strong>${symbols.length}</strong>${
      data.error ? ` · ${data.error}` : ""
    }`;

    // stats
    els.walletBalance.textContent = `${TARGET_CAPITAL.toFixed(2)} USDT`;
    els.walletBalance2.textContent = `${TARGET_CAPITAL.toFixed(2)} USDT`;
    els.walletChange.textContent = "رأس مال مستهدف للواجهة · التنفيذ يدوي على بايننس";

    const avgConf =
      strong.length > 0 ? (strong.reduce((s, x) => s + (x.score || 0), 0) / strong.length) * 100 : 0;
    setGauge(avgConf);
    els.aiConfidenceSub.textContent = strong.length
      ? "ثقة عالية في إشارات التداول الحالية"
      : "لا توجد إشارات قوية حالياً";

    const longBias = strong.filter((s) => s.side === "LONG").length;
    const shortBias = strong.filter((s) => s.side === "SHORT").length;
    const est = ((longBias - shortBias) / Math.max(1, strong.length)) * 1.2;
    els.dailyPnl.textContent = `${est >= 0 ? "+" : ""}${est.toFixed(2)} USDT`;
    els.dailyPnl.className = `stat-value ${est >= 0 ? "up" : "down"}`;
    els.dailyPnlSub.textContent = "تقدير واجهة فقط من توازن الإشارات";

    // opportunities
    if (!strong.length) {
      els.oppBody.innerHTML = `<tr><td colspan="8" class="empty">لا توجد فرص قوية الآن</td></tr>`;
      els.oppBodyFull.innerHTML = `<tr><td colspan="7" class="empty">لا توجد فرص قوية الآن</td></tr>`;
    } else {
      els.oppBody.innerHTML = strong.map(opportunityRow).join("");
      els.oppBodyFull.innerHTML = strong
        .map((t) => {
          const conf = Math.round((t.score || 0) * 100);
          return `
          <tr>
            <td class="mono">${t.symbol}</td>
            <td class="side-${sideClass(t.side)}">${sideLabel(t.side)}</td>
            <td class="mono">${fmt(t.price)}</td>
            <td class="mono">${fmt(t.takeProfit)}</td>
            <td class="mono">${fmt(t.stop)}</td>
            <td class="mono">${conf}%</td>
            <td><a class="btn green" href="${binanceUrl(t.symbol)}" target="_blank" rel="noopener">تنفيذ</a></td>
          </tr>`;
        })
        .join("");
    }

    // markets table
    if (!symbols.length) {
      els.marketBody.innerHTML = `<tr><td colspan="7" class="empty">لا بيانات سوق حالياً</td></tr>`;
    } else {
      els.marketBody.innerHTML = symbols
        .map((t) => {
          const changeClass = (t.change24h || 0) >= 0 ? "up" : "down";
          return `
          <tr>
            <td class="mono"><button type="button" class="sym-link" data-select="${t.symbol}">${t.symbol}</button></td>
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

    // live prices (top symbols)
    const live = symbols.slice(0, 8);
    if (!live.length) {
      els.livePrices.innerHTML = `<div class="empty">لا توجد أسعار بعد</div>`;
    } else {
      els.livePrices.innerHTML = live
        .map((t) => {
          const up = (t.change24h || 0) >= 0;
          const sparkVals = [t.price * 0.99, t.price * 0.995, t.price, t.price * (up ? 1.004 : 0.996), t.price];
          return `
          <button type="button" class="live-row" data-select="${t.symbol}">
            <div class="sym">${t.symbol.replace("USDT", "")}<small style="color:var(--muted)"> /USDT</small></div>
            <div class="px">${fmt(t.price)}</div>
            <div class="${up ? "up" : "down"}">${pct(t.change24h)} ${drawSpark(sparkVals, up)}</div>
          </button>`;
        })
        .join("");
    }

    // trades cards
    if (!strong.length) {
      els.strongList.innerHTML = `<div class="empty">لا صفقات مقترحة حالياً</div>`;
    } else {
      els.strongList.innerHTML = strong
        .map(
          (t, i) => `
        <article class="trade">
          <div>
            <div class="trade-symbol">#${i + 1} ${t.symbol}</div>
            <div class="badge ${sideClass(t.side)}">${sideLabel(t.side)}</div>
          </div>
          <div>
            <div class="score">${Math.round(t.score * 100)}</div>
            <div style="color:var(--muted);font-size:0.8rem">الثقة</div>
          </div>
          <div class="levels">
            <div>دخول ≈ <b>${fmt(t.price)}</b></div>
            <div>وقف ≈ <b>${fmt(t.stop)}</b></div>
            <div>هدف ≈ <b>${fmt(t.takeProfit)}</b></div>
            <div><a class="btn green" href="${binanceUrl(t.symbol)}" target="_blank" rel="noopener">تنفيذ الصفقة</a></div>
          </div>
          <p class="reasons">${(t.reasons || []).join(" · ")}</p>
        </article>`
        )
        .join("");
    }

    // alerts
    const alerts = strong.slice(0, 5).map((t) => ({
      type: t.side === "LONG" ? "buy" : "sell",
      title: t.side === "LONG" ? "إشارة شراء قوية" : "إشارة بيع قوية",
      detail: `${t.symbol} · ثقة ${Math.round(t.score * 100)}% · دخول ${fmt(t.price)}`,
    }));
    if (!alerts.length) {
      els.alertsList.innerHTML = `<div class="empty">لا تنبيهات حالياً</div>`;
      els.alertsListFull.innerHTML = `<div class="empty">لا تنبيهات حالياً</div>`;
      els.alertBadge.textContent = "0";
    } else {
      const html = alerts
        .map(
          (a) => `
        <div class="alert-item">
          <span class="alert-dot ${a.type}"></span>
          <div>
            <strong>${a.title}</strong>
            <span>${a.detail}</span>
          </div>
        </div>`
        )
        .join("");
      els.alertsList.innerHTML = html;
      els.alertsListFull.innerHTML = html;
      els.alertBadge.textContent = String(alerts.length);
    }

    els.reportsSummary.textContent = `تم تحليل ${symbols.length} رمزاً · إشارات قوية: ${strong.length} · متوسط الثقة: ${Math.round(avgConf)}%`;

    // selected chart symbol preference: first strong, else BTC/first market
    if (!symbols.find((s) => s.symbol === state.selectedSymbol)) {
      state.selectedSymbol = (strong[0] || symbols[0] || { symbol: "BTCUSDT" }).symbol;
    }
    state.chartSignal = symbols.find((s) => s.symbol === state.selectedSymbol) || strong[0] || null;
    loadChart(state.selectedSymbol, state.chartTf);
  }

  async function loadChart(symbol, tf) {
    els.chartSymbol.textContent = symbol;
    els.chartOverlay.hidden = false;
    els.chartOverlay.textContent = "جارٍ تحميل المخطط…";
    try {
      const candles = await klines(symbol, tf, 80);
      state.chartCandles = candles;
      const last = candles[candles.length - 1];
      const prev = candles[candles.length - 2] || last;
      const change = prev.close ? ((last.close - prev.close) / prev.close) * 100 : 0;
      els.chartPrice.textContent = `${fmt(last.close)} USDT`;
      els.chartChange.textContent = pct(change);
      els.chartChange.className = `pill ${change >= 0 ? "up" : "down"}`;
      const signal = state.chartSignal && state.chartSignal.symbol === symbol ? state.chartSignal : null;
      drawChart(candles, signal);
    } catch (err) {
      els.chartOverlay.hidden = false;
      els.chartOverlay.textContent = `تعذّر تحميل المخطط: ${String(err.message || err)}`;
    }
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
    els.meta.textContent = "تحليل مباشر من بايننس…";
    const tickers = await fetchJson(`${DATA_API}/api/v3/ticker/24hr`, 20000);
    const market = tickers
      .filter((t) => t.symbol.endsWith("USDT") && !/(UP|DOWN|BEAR|BULL)/.test(t.symbol))
      .sort((a, b) => +b.quoteVolume - +a.quoteVolume)
      .slice(0, 12);

    const symbols = [];
    for (let i = 0; i < market.length; i++) {
      const item = market[i];
      els.meta.textContent = `تحليل ${i + 1}/${market.length}: ${item.symbol}`;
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
    els.meta.textContent = "جارٍ جلب أقوى الصفقات…";
    try {
      const data = await fromServer();
      render(data);
    } catch (serverErr) {
      try {
        const data = await fromBinanceDirect();
        data.error = `تحميل مباشر`;
        render(data);
      } catch (err) {
        els.meta.innerHTML = `تعذّر التحميل: <strong>${String(err.message || err)}</strong>`;
        els.oppBody.innerHTML = `<tr><td colspan="8" class="empty">حدّث الصفحة بعد قليل</td></tr>`;
        els.strongList.innerHTML = `<div class="empty">حدّث الصفحة بعد قليل</div>`;
      }
    }
  }

  /* navigation / interactions */
  function openSidebar(open) {
    els.sidebar.classList.toggle("open", open);
    els.backdrop.hidden = !open;
  }

  document.getElementById("menu-toggle").addEventListener("click", () => openSidebar(true));
  els.backdrop.addEventListener("click", () => openSidebar(false));
  document.getElementById("refresh-btn").addEventListener("click", () => {
    showToast("جاري التحديث…");
    load();
  });
  document.getElementById("ai-ask-btn").addEventListener("click", () => {
    const top = (state.data && state.data.strong && state.data.strong[0]) || null;
    if (!top) {
      showToast("لا توجد إشارة قوية حالياً للتعليق عليها.");
      return;
    }
    showToast(
      `${top.symbol}: ${sideLabel(top.side)} بثقة ${Math.round(top.score * 100)}%. راجع الوقف ${fmt(top.stop)} قبل التنفيذ.`
    );
  });

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const panel = btn.dataset.panel;
      document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".panel").forEach((p) => {
        p.classList.toggle("active", p.dataset.panelView === panel);
      });
      openSidebar(false);
    });
  });

  document.getElementById("tf-group").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-tf]");
    if (!btn) return;
    document.querySelectorAll("#tf-group button").forEach((b) => b.classList.toggle("active", b === btn));
    state.chartTf = btn.dataset.tf;
    loadChart(state.selectedSymbol, state.chartTf);
  });

  document.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-select]");
    if (!pick) return;
    state.selectedSymbol = pick.dataset.select;
    if (state.data) {
      state.chartSignal = (state.data.symbols || []).find((s) => s.symbol === state.selectedSymbol) || null;
    }
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.panel === "dashboard"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.dataset.panelView === "dashboard"));
    loadChart(state.selectedSymbol, state.chartTf);
    showToast(`تم اختيار ${state.selectedSymbol}`);
  });

  window.addEventListener("resize", () => {
    if (state.chartCandles.length) drawChart(state.chartCandles, state.chartSignal);
  });

  // style helper for symbol buttons inside tables
  const style = document.createElement("style");
  style.textContent = `.sym-link{color:var(--cyan);font-family:var(--mono);font-weight:700;padding:0;background:none;border:0;cursor:pointer}`;
  document.head.appendChild(style);

  load();
  setInterval(load, CLIENT_REFRESH_MS);
})();
