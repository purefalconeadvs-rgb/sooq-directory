(() => {
  const REFRESH_MS = 5 * 60 * 1000;
  const I18N = {
    ar: {
      brand: "صفقات المتداولين الرابحة",
      brandSub: "تحليل ذكي · تنفيذ يدوي",
      loginTitle: "دخول خاص",
      loginLeede: "منصة تحليل مالي خاصة. أدخل رقم الدخول لعرض البيانات المحمية على السيرفر.",
      passwordLabel: "رقم الدخول",
      loginBtn: "دخول",
      loginNote: "بدون دفع حالياً · لا صفقات تلقائية · بيانات كريبتو حقيقية من Binance",
      navDashboard: "لوحة التحكم",
      navOpps: "الفرص",
      navRadar: "رادار السوق",
      navMarkets: "الأسواق",
      navPerf: "الأداء",
      navAlerts: "التنبيهات",
      navAssistant: "المساعد",
      navAdmin: "لوحة المالك",
      navSettings: "الإعدادات",
      viewTable: "جدول",
      viewCards: "بطاقات",
      statActive: "فرص نشطة",
      statWait: "انتظار",
      statTop: "أقوى درجة",
      statSource: "المصدر",
      colSymbol: "الأصل",
      colSide: "الاتجاه",
      colEntry: "دخول",
      colStop: "وقف",
      colRR: "R:R",
      colScore: "القوة",
      colPrice: "السعر",
      colVol: "الحجم",
      radarTitle: "رادار السوق الذكي",
      radarTop: "أقوى الفرص",
      radarVol: "حجم غير معتاد",
      radarMovers: "الأكثر حركة",
      askPlaceholder: "اسأل عن BTCUSDT أو أقوى فرصة",
      askBtn: "تحليل",
      askDisclaimer: "يعتمد على بيانات المخزن فقط — لا يخترع أسعاراً.",
      accessTitle: "الوصول",
      accessBody: "جلسة محمية على السيرفر. الدفع لاحقاً.",
      logout: "تسجيل الخروج",
      details: "تفاصيل",
      all: "الكل",
      long: "شراء",
      short: "بيع",
      wait: "انتظار",
      filterLong: "شراء",
      filterShort: "بيع",
      filterWait: "انتظار",
      filterCrypto: "كريبتو",
      filterHigh: "مخاطرة عالية",
      filterMed: "متوسطة",
      filterLow: "منخفضة",
    },
    en: {
      brand: "Winning Traders Deals",
      brandSub: "AI analysis · manual execution",
      loginTitle: "Private access",
      loginLeede: "Private analytics platform. Enter the access code to load server-protected data.",
      passwordLabel: "Access code",
      loginBtn: "Sign in",
      loginNote: "No payments yet · no auto trading · real Binance crypto data",
      navDashboard: "Dashboard",
      navOpps: "Opportunities",
      navRadar: "Market radar",
      navMarkets: "Markets",
      navPerf: "Performance",
      navAlerts: "Alerts",
      navAssistant: "Assistant",
      navAdmin: "Owner panel",
      navSettings: "Settings",
      viewTable: "Table",
      viewCards: "Cards",
      statActive: "Active",
      statWait: "Waiting",
      statTop: "Top score",
      statSource: "Source",
      colSymbol: "Symbol",
      colSide: "Side",
      colEntry: "Entry",
      colStop: "Stop",
      colRR: "R:R",
      colScore: "Strength",
      colPrice: "Price",
      colVol: "Volume",
      radarTitle: "Smart market radar",
      radarTop: "Top opportunities",
      radarVol: "Unusual volume",
      radarMovers: "Top movers",
      askPlaceholder: "Ask about BTCUSDT or top opportunity",
      askBtn: "Analyze",
      askDisclaimer: "Grounded on cached data only — never invents prices.",
      accessTitle: "Access",
      accessBody: "Server-backed session. Payments later.",
      logout: "Sign out",
      details: "Details",
      all: "All",
      long: "Long",
      short: "Short",
      wait: "Wait",
      filterLong: "Long",
      filterShort: "Short",
      filterWait: "Wait",
      filterCrypto: "Crypto",
      filterHigh: "High risk",
      filterMed: "Medium",
      filterLow: "Low",
    },
  };

  const els = {
    gate: document.getElementById("gate"),
    app: document.getElementById("app"),
    meta: document.getElementById("meta"),
    pageTitle: document.getElementById("page-title"),
    loginForm: document.getElementById("login-form"),
    loginError: document.getElementById("login-error"),
    passwordInput: document.getElementById("password-input"),
    filters: document.getElementById("filters"),
    dashList: document.getElementById("dash-list"),
    dashTable: document.getElementById("dash-table"),
    dashTableWrap: document.getElementById("dash-table-wrap"),
    oppList: document.getElementById("opp-list"),
    marketsBody: document.getElementById("markets-body"),
    marketsAvailability: document.getElementById("markets-availability"),
    heatmap: document.getElementById("heatmap"),
    radarBias: document.getElementById("radar-bias"),
    radarTop: document.getElementById("radar-top"),
    radarVol: document.getElementById("radar-vol"),
    radarMovers: document.getElementById("radar-movers"),
    perfCards: document.getElementById("perf-cards"),
    perfNote: document.getElementById("perf-note"),
    alertsList: document.getElementById("alerts-list"),
    alertBadge: document.getElementById("alert-badge"),
    assistantLog: document.getElementById("assistant-log"),
    assistantForm: document.getElementById("assistant-form"),
    assistantInput: document.getElementById("assistant-input"),
    adminJson: document.getElementById("admin-json"),
    dataPill: document.getElementById("data-pill"),
    sidebar: document.getElementById("sidebar"),
    backdrop: document.getElementById("sidebar-backdrop"),
    toast: document.getElementById("toast"),
    modal: document.getElementById("trade-modal"),
    modalTitle: document.getElementById("modal-title"),
    modalBody: document.getElementById("modal-body"),
    chart: document.getElementById("level-chart"),
    statActive: document.getElementById("stat-active"),
    statWait: document.getElementById("stat-wait"),
    statTop: document.getElementById("stat-top"),
    statSource: document.getElementById("stat-source"),
  };

  const state = {
    authenticated: false,
    lang: localStorage.getItem("stmr_lang") || "ar",
    theme: localStorage.getItem("stmr_theme") || "dark",
    view: localStorage.getItem("stmr_view") || "cards",
    filter: "all",
    panel: "dashboard",
    data: null,
    radar: null,
    performance: null,
    alerts: [],
  };

  const t = (key) => I18N[state.lang][key] || I18N.ar[key] || key;

  function applyI18n() {
    document.documentElement.lang = state.lang === "ar" ? "ar" : "en";
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = t(node.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
      node.placeholder = t(node.getAttribute("data-i18n-placeholder"));
    });
    document.getElementById("lang-toggle").textContent = state.lang === "ar" ? "EN" : "ع";
  }

  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      els.toast.hidden = true;
    }, 2800);
  }

  function fmt(n, digits = 4) {
    if (n == null || Number.isNaN(Number(n))) return "—";
    const v = Number(n);
    const abs = Math.abs(v);
    if (abs >= 1000) return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
    if (abs >= 1) return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 5 });
    return v.toPrecision(Math.min(6, Math.max(3, digits)));
  }

  function sideLabel(side) {
    if (side === "LONG") return t("long");
    if (side === "SHORT") return t("short");
    return t("wait");
  }

  function sideClass(side) {
    if (side === "LONG") return "long";
    if (side === "SHORT") return "short";
    return "wait";
  }

  async function fetchJson(url, opts = {}) {
    const res = await fetch(url, { cache: "no-store", credentials: "same-origin", ...opts });
    if (res.status === 401) {
      state.authenticated = false;
      applyGate();
      throw new Error("auth");
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `${url} ${res.status}`);
    }
    return res.json();
  }

  function applyGate() {
    els.gate.hidden = state.authenticated;
    els.app.hidden = !state.authenticated;
    if (state.authenticated) refreshAll();
  }

  async function checkSession() {
    try {
      const s = await fetchJson("/api/session");
      state.authenticated = Boolean(s.authenticated);
    } catch {
      state.authenticated = false;
    }
    applyGate();
  }

  async function login(password) {
    const res = await fetch("/api/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || "login failed");
    state.authenticated = true;
    applyGate();
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST", credentials: "same-origin" }).catch(() => {});
    state.authenticated = false;
    applyGate();
  }

  function filteredOpps() {
    const list = state.data?.opportunities || state.data?.strong || [];
    return list.filter((o) => {
      if (state.filter === "all") return true;
      if (state.filter === "LONG" || state.filter === "SHORT" || state.filter === "WAIT") return o.side === state.filter;
      if (state.filter === "crypto") return o.market === "crypto";
      if (state.filter === "high") return o.riskLevel === "high";
      if (state.filter === "medium") return o.riskLevel === "medium";
      if (state.filter === "low") return o.riskLevel === "low";
      return true;
    });
  }

  function renderFilters() {
    const items = [
      ["all", t("all")],
      ["LONG", t("filterLong")],
      ["SHORT", t("filterShort")],
      ["WAIT", t("filterWait")],
      ["crypto", t("filterCrypto")],
      ["low", t("filterLow")],
      ["medium", t("filterMed")],
      ["high", t("filterHigh")],
    ];
    els.filters.innerHTML = items
      .map(
        ([id, label]) =>
          `<button type="button" class="filter-chip ${state.filter === id ? "active" : ""}" data-filter="${id}">${label}</button>`
      )
      .join("");
  }

  function cardHtml(o, idx) {
    return `<article class="card">
      <div class="card-top">
        <div>
          <h3>${escapeHtml(o.symbol)}</h3>
          <div class="meta-line">${escapeHtml(o.venue || "Binance")} · ${escapeHtml(o.tradeType || "spot")} · ${escapeHtml(o.riskLevel || "—")}</div>
        </div>
        <span class="side ${sideClass(o.side)}">${sideLabel(o.side)}</span>
      </div>
      <div class="levels">
        <div><span>${t("colEntry")}</span>${fmt(o.entryPrice ?? o.currentPrice)}</div>
        <div><span>TP2</span>${fmt(o.takeProfit2)}</div>
        <div><span>${t("colStop")}</span>${fmt(o.stopPrice)}</div>
      </div>
      <div class="meta-line">${t("colScore")}: ${Math.round((o.score || 0) * 100)}% · R:R ${o.riskReward ? o.riskReward.toFixed(2) : "—"} · 24h ${fmtPct(o.change24h)}</div>
      <button type="button" class="btn ghost small" data-open="${idx}">${t("details")}</button>
    </article>`;
  }

  function fmtPct(n) {
    if (n == null || Number.isNaN(Number(n))) return "—";
    const v = Number(n);
    return `${v > 0 ? "+" : ""}${v.toFixed(2)}%`;
  }

  function renderLists() {
    const list = filteredOpps();
    const active = list.filter((o) => o.side !== "WAIT");
    const waiting = list.filter((o) => o.side === "WAIT");
    els.statActive.textContent = String(active.length);
    els.statWait.textContent = String(waiting.length);
    els.statTop.textContent = active[0] ? `${Math.round(active[0].score * 100)}%` : "—";
    els.statSource.textContent = state.data?.dataHealth?.source || "Binance";

    if (state.view === "cards") {
      els.dashList.hidden = false;
      els.dashTableWrap.hidden = true;
      els.dashList.innerHTML = list.length ? list.map((o, i) => cardHtml(o, i)).join("") : `<div class="notice">${state.lang === "ar" ? "لا فرص ضمن الفلتر — الانتظار مقصود عند غياب فرصة." : "No opportunities in filter — WAIT is intentional."}</div>`;
    } else {
      els.dashList.hidden = true;
      els.dashTableWrap.hidden = false;
      els.dashTable.innerHTML = list
        .map(
          (o, i) => `<tr>
          <td><strong>${escapeHtml(o.symbol)}</strong></td>
          <td class="${sideClass(o.side)}">${sideLabel(o.side)}</td>
          <td class="mono">${fmt(o.entryPrice)}</td>
          <td class="mono">${fmt(o.takeProfit1)}</td>
          <td class="mono">${fmt(o.takeProfit2)}</td>
          <td class="mono">${fmt(o.takeProfit3)}</td>
          <td class="mono">${fmt(o.stopPrice)}</td>
          <td class="mono">${o.riskReward ? o.riskReward.toFixed(2) : "—"}</td>
          <td>${Math.round((o.score || 0) * 100)}%</td>
          <td><button type="button" class="btn ghost small" data-open="${i}">${t("details")}</button></td>
        </tr>`
        )
        .join("");
    }
    els.oppList.innerHTML = list.map((o, i) => cardHtml(o, i)).join("") || `<div class="notice">—</div>`;
  }

  function renderMarkets() {
    const avail = state.data?.marketsAvailability || {};
    const lines = Object.entries(avail)
      .map(([k, v]) => `${k}: ${v.available ? "OK" : v.reason || "n/a"}`)
      .join(" · ");
    els.marketsAvailability.textContent =
      state.lang === "ar"
        ? `الأسواق غير المربوطة لا تُعرض بأسعار وهمية. ${lines}`
        : `Unwired markets are not shown with fake prices. ${lines}`;
    const tickers = state.data?.tickers || [];
    els.marketsBody.innerHTML = tickers
      .map(
        (trow) => `<tr>
        <td><strong>${escapeHtml(trow.symbol)}</strong></td>
        <td class="mono">${fmt(trow.lastPrice)}</td>
        <td class="${Number(trow.change24h) >= 0 ? "up" : "down"}">${fmtPct(trow.change24h)}</td>
        <td class="mono">${fmt(trow.quoteVolume, 2)}</td>
      </tr>`
      )
      .join("");
  }

  function renderRadar() {
    const r = state.radar;
    if (!r) return;
    els.radarBias.textContent =
      state.lang === "ar"
        ? `حالة السوق: ${r.marketBias} · متوسط 24س ${fmtPct(r.avgChange24h)} · انتظار ${r.waitingCount}`
        : `Bias: ${r.marketBias} · avg 24h ${fmtPct(r.avgChange24h)} · waiting ${r.waitingCount}`;
    els.heatmap.innerHTML = (r.heatmap || [])
      .map((h) => {
        const ch = Number(h.change24h) || 0;
        const bg =
          ch >= 0
            ? `rgba(34,197,94,${Math.min(0.75, 0.15 + Math.abs(ch) / 20)})`
            : `rgba(239,68,68,${Math.min(0.75, 0.15 + Math.abs(ch) / 20)})`;
        return `<div class="heat-cell" style="background:${bg}">${escapeHtml(h.symbol.replace("USDT", ""))}<br>${fmtPct(ch)}</div>`;
      })
      .join("");
    const mini = (arr) =>
      (arr || [])
        .slice(0, 6)
        .map((o) => `<div class="meta-line"><strong>${escapeHtml(o.symbol)}</strong> · ${sideLabel(o.side || "")} · ${fmtPct(o.change24h)} · ${fmt(o.currentPrice || o.lastPrice)}</div>`)
        .join("") || "—";
    els.radarTop.innerHTML = mini(r.topOpportunities);
    els.radarVol.innerHTML = mini(r.unusualVolume);
    els.radarMovers.innerHTML = mini(r.topMovers);
  }

  function renderPerformance() {
    const p = state.performance;
    if (!p) return;
    els.perfCards.innerHTML = `
      <article class="stat"><span>${state.lang === "ar" ? "إجمالي السجل" : "Ledger total"}</span><strong>${p.total}</strong></article>
      <article class="stat"><span>${state.lang === "ar" ? "مفتوحة" : "Open"}</span><strong>${p.byOutcome?.open || 0}</strong></article>
      <article class="stat"><span>${state.lang === "ar" ? "ناجحة" : "Wins"}</span><strong>${p.byOutcome?.win || 0}</strong></article>
      <article class="stat"><span>${state.lang === "ar" ? "فاشلة" : "Losses"}</span><strong>${p.byOutcome?.loss || 0}</strong></article>`;
    els.perfNote.textContent = state.lang === "ar" ? p.note?.ar || "" : p.note?.en || "";
  }

  function renderAlerts() {
    const alerts = state.alerts || [];
    els.alertBadge.textContent = String(alerts.length);
    els.alertsList.innerHTML = alerts.length
      ? alerts
          .map(
            (a) => `<div class="alert-item"><strong>${escapeHtml(a.symbol || a.type)}</strong><div class="meta-line">${escapeHtml(state.lang === "ar" ? a.messageAr || a.type : a.messageEn || a.type)}</div><div class="meta-line">${escapeHtml(a.createdAt || "")}</div></div>`
          )
          .join("")
      : `<div class="notice">—</div>`;
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function drawLevels(signal) {
    const canvas = els.chart;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(0, 0, w, h);
    const vals = [signal.entryPrice, signal.takeProfit1, signal.takeProfit2, signal.takeProfit3, signal.stopPrice, signal.currentPrice]
      .filter((v) => v != null)
      .map(Number);
    if (vals.length < 2) return;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const pad = (max - min) * 0.08 || 1;
    const yOf = (v) => h - ((v - (min - pad)) / (max - min + 2 * pad)) * (h - 20) - 10;
    const line = (v, color, label) => {
      const y = yOf(v);
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.lineTo(w - 20, y);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = "12px JetBrains Mono, monospace";
      ctx.fillText(`${label} ${fmt(v)}`, 24, y - 4);
    };
    if (signal.stopPrice != null) line(signal.stopPrice, "#ef4444", "SL");
    if (signal.entryPrice != null) line(signal.entryPrice, "#2dd4bf", "IN");
    if (signal.takeProfit1 != null) line(signal.takeProfit1, "#22c55e", "TP1");
    if (signal.takeProfit2 != null) line(signal.takeProfit2, "#4ade80", "TP2");
    if (signal.takeProfit3 != null) line(signal.takeProfit3, "#86efac", "TP3");
  }

  function openModal(signal) {
    if (!signal) return;
    els.modalTitle.textContent = `${signal.symbol} · ${sideLabel(signal.side)}`;
    drawLevels(signal);
    const reasons = (signal.reasons || []).map((r) => (state.lang === "ar" ? r.ar : r.en)).join(" · ");
    const fails = (signal.failFactors || []).map((r) => (state.lang === "ar" ? r.ar : r.en)).join(" · ");
    const rows = [
      [t("colEntry"), `${fmt(signal.entryZone?.low)} – ${fmt(signal.entryZone?.high)}`],
      ["TP1 / TP2 / TP3", `${fmt(signal.takeProfit1)} / ${fmt(signal.takeProfit2)} / ${fmt(signal.takeProfit3)}`],
      [t("colStop"), fmt(signal.stopPrice)],
      [t("colRR"), signal.riskReward ? signal.riskReward.toFixed(2) : "—"],
      [t("colScore"), `${Math.round((signal.score || 0) * 100)}%`],
      [state.lang === "ar" ? "معايرة احتمالية؟" : "Calibrated probability?", signal.scoreIsCalibratedProbability ? "yes" : "no"],
      [state.lang === "ar" ? "صدرت" : "Issued", signal.issuedAt || "—"],
      [state.lang === "ar" ? "تنتهي" : "Expires", signal.expiresAt || "—"],
      [state.lang === "ar" ? "المصدر" : "Source", `${signal.dataSource || ""} @ ${signal.dataUpdatedAt || ""}`],
    ];
    els.modalBody.innerHTML =
      rows.map(([k, v]) => `<div class="modal-row"><span>${escapeHtml(k)}</span><strong class="mono">${escapeHtml(v)}</strong></div>`).join("") +
      `<p class="meta-line"><strong>${state.lang === "ar" ? "الأسباب" : "Reasons"}:</strong> ${escapeHtml(reasons || "—")}</p>` +
      `<p class="meta-line"><strong>${state.lang === "ar" ? "عوامل الفشل" : "Fail factors"}:</strong> ${escapeHtml(fails || "—")}</p>` +
      `<p class="meta-line">${escapeHtml(state.lang === "ar" ? signal.strengthMethod?.ar : signal.strengthMethod?.en || "")}</p>`;
    els.modal.hidden = false;
  }

  function setPanel(name) {
    state.panel = name;
    document.querySelectorAll(".nav-item, .bottom-nav button").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.panel === name);
    });
    document.querySelectorAll("[data-panel-view]").forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.panelView === name);
    });
    els.pageTitle.textContent = t(
      {
        dashboard: "navDashboard",
        opportunities: "navOpps",
        radar: "navRadar",
        markets: "navMarkets",
        performance: "navPerf",
        alerts: "navAlerts",
        assistant: "navAssistant",
        admin: "navAdmin",
        settings: "navSettings",
      }[name] || "navDashboard"
    );
    closeSidebar();
    if (name === "admin") loadAdmin();
    if (name === "assistant") els.assistantInput?.focus();
  }

  function openSidebar() {
    els.sidebar.classList.add("open");
    els.backdrop.hidden = false;
  }
  function closeSidebar() {
    els.sidebar.classList.remove("open");
    els.backdrop.hidden = true;
  }

  async function refreshAll() {
    if (!state.authenticated) return;
    els.meta.textContent = state.lang === "ar" ? "جارٍ التحديث…" : "Refreshing…";
    try {
      const [dash, radar, perf, alerts] = await Promise.all([
        fetchJson("/api/dashboard"),
        fetchJson("/api/radar"),
        fetchJson("/api/performance"),
        fetchJson("/api/alerts"),
      ]);
      state.data = dash;
      state.radar = radar;
      state.performance = perf;
      state.alerts = alerts.alerts || [];
      renderFilters();
      renderLists();
      renderMarkets();
      renderRadar();
      renderPerformance();
      renderAlerts();
      const health = dash.dataHealth || {};
      els.dataPill.textContent = `${health.source || "binance"} · lag ${health.lagMs || 0}ms${health.warning ? " · WARN" : ""}`;
      els.meta.textContent = `${state.lang === "ar" ? "آخر تحديث" : "Updated"} ${dash.updatedAt || "—"} · ${health.ok === false ? "DATA WARN" : "OK"}`;
      if (health.warning) showToast(health.warning);
    } catch (err) {
      if (err.message !== "auth") {
        els.meta.textContent = String(err.message || err);
        showToast(state.lang === "ar" ? "فشل التحديث" : "Refresh failed");
      }
    }
  }

  async function loadAdmin() {
    try {
      const data = await fetchJson("/api/admin/overview");
      els.adminJson.textContent = JSON.stringify(data, null, 2);
    } catch (err) {
      els.adminJson.textContent = String(err.message || err);
    }
  }

  // events
  els.loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    els.loginError.hidden = true;
    try {
      await login(els.passwordInput.value || "");
      els.passwordInput.value = "";
      showToast(state.lang === "ar" ? "تم الدخول" : "Signed in");
    } catch (err) {
      els.loginError.textContent = err.message;
      els.loginError.hidden = false;
    }
  });

  document.getElementById("logout-btn")?.addEventListener("click", () => logout());
  document.getElementById("refresh-btn")?.addEventListener("click", () => refreshAll());
  document.getElementById("menu-toggle")?.addEventListener("click", openSidebar);
  els.backdrop?.addEventListener("click", closeSidebar);
  document.getElementById("modal-close")?.addEventListener("click", () => {
    els.modal.hidden = true;
  });
  els.modal?.addEventListener("click", (e) => {
    if (e.target === els.modal) els.modal.hidden = true;
  });

  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    localStorage.setItem("stmr_theme", state.theme);
    applyTheme();
  });
  document.getElementById("lang-toggle")?.addEventListener("click", () => {
    state.lang = state.lang === "ar" ? "en" : "ar";
    localStorage.setItem("stmr_lang", state.lang);
    applyI18n();
    renderFilters();
    renderLists();
    renderMarkets();
    renderRadar();
    renderPerformance();
    renderAlerts();
    setPanel(state.panel);
  });
  document.getElementById("view-cards")?.addEventListener("click", () => {
    state.view = "cards";
    localStorage.setItem("stmr_view", "cards");
    document.getElementById("view-cards").classList.add("active");
    document.getElementById("view-table").classList.remove("active");
    renderLists();
  });
  document.getElementById("view-table")?.addEventListener("click", () => {
    state.view = "table";
    localStorage.setItem("stmr_view", "table");
    document.getElementById("view-table").classList.add("active");
    document.getElementById("view-cards").classList.remove("active");
    renderLists();
  });

  document.querySelectorAll(".nav-item, .bottom-nav button").forEach((btn) => {
    btn.addEventListener("click", () => setPanel(btn.dataset.panel));
  });

  document.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filter]");
    if (chip) {
      state.filter = chip.dataset.filter;
      renderFilters();
      renderLists();
      return;
    }
    const open = e.target.closest("[data-open]");
    if (open) openModal(filteredOpps()[Number(open.dataset.open)]);
  });

  els.assistantForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = els.assistantInput.value.trim();
    if (!q) return;
    els.assistantLog.innerHTML += `<div class="bubble user">${escapeHtml(q)}</div>`;
    els.assistantInput.value = "";
    try {
      const res = await fetchJson("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, lang: state.lang }),
      });
      els.assistantLog.innerHTML += `<div class="bubble bot">${escapeHtml(res.answer || "—")}</div>`;
      els.assistantLog.scrollTop = els.assistantLog.scrollHeight;
    } catch (err) {
      els.assistantLog.innerHTML += `<div class="bubble bot">${escapeHtml(err.message)}</div>`;
    }
  });

  applyTheme();
  applyI18n();
  if (state.view === "table") {
    document.getElementById("view-table")?.classList.add("active");
    document.getElementById("view-cards")?.classList.remove("active");
  }
  checkSession();
  setInterval(() => {
    if (state.authenticated) refreshAll();
  }, REFRESH_MS);
})();
