(() => {
  const REFRESH_MS = 5 * 60 * 1000;
  const I18N = {
    ar: {
      brand: "صفقات المتداولين الرابحة",
      openingPlatform: "جارٍ فتح المنصة…",
      dataConnection: "اتصال البيانات", connecting: "جارٍ الاتصال", marketOverview: "نظرة عامة على السوق", overviewPending: "تُعرض ملخصات السوق عند اكتمال تحديث البيانات.", marketAverage: "متوسط الحركة خلال 24 ساعة", searchSymbol: "ابحث عن عملة", allOpportunities: "جميع الفرص", technicalDetails: "التفاصيل التقنية", priceLevels: "مستويات الأسعار — ليست شموعاً تاريخية", currentPrice: "السعر الحالي", scoreGrade: "درجة الإشارة", risk: "المخاطر", sourceLive: "تم تحديث البيانات", sourceWarn: "تحذير في البيانات", refreshFailed: "تعذر تحديث البيانات", loading: "جارٍ تحميل البيانات…", noAlerts: "لا توجد تنبيهات حالياً", emptyOpps: "لا توجد فرص مطابقة للفلاتر الحالية.", emptyMarkets: "لا توجد بيانات أسعار متاحة.", emptyAssistant: "اكتب اسم العملة أو سؤالك لعرض تحليل البيانات المتوفرة.", scoreNote: "درجة تقييم وليست احتمالاً للنجاح.",
      brandSub: "تحليل ذكي · تنفيذ يدوي",
      loginTitle: "دخول خاص",
      loginLeede: "منصة تحليل مالي خاصة. أدخل رقم الدخول لعرض البيانات المحمية على السيرفر.",
      passwordLabel: "رقم الدخول",
      loginBtn: "دخول",
      loginNote: "بدون دفع حالياً · لا صفقات تلقائية · بيانات سوق فعلية",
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
      statSource: "السوق",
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
      navForex: "الفوركس", perfDay: "اليوم (توقيت الإمارات)", perfReload: "تحديث", perfTick: "فحص يدوي محدود", perfActivate: "بدء التتبع التجريبي", perfTrades: "الصفقات التجريبية لليوم", perfAssumptions: "افتراضات المحاكاة", forexTitle: "تحليل الفوركس", forexOff: "غير متصل", forexSetup: "المطلوب لتفعيل الفوركس", forexNoMix: "صفحة مستقلة: لا تُخلط أزواج الكريبتو مع الفوركس ولا تُعرض أسعار أو إشارات غير حقيقية.",
    },
    en: {
      brand: "Winning Traders Deals",
      openingPlatform: "Opening platform…",
      dataConnection: "Data connection", connecting: "Connecting", marketOverview: "Market overview", overviewPending: "Market summaries appear after the data refresh.", marketAverage: "Average 24h change", searchSymbol: "Search assets", allOpportunities: "All opportunities", technicalDetails: "Technical details", priceLevels: "Price levels — not historical candles", currentPrice: "Current price", scoreGrade: "Signal score", risk: "Risk", sourceLive: "Data updated", sourceWarn: "Data warning", refreshFailed: "Refresh failed", loading: "Loading data…", noAlerts: "No alerts at the moment", emptyOpps: "No opportunities match the current filters.", emptyMarkets: "No market prices available.", emptyAssistant: "Enter an asset or question to analyze the available data.", scoreNote: "Rating, not a probability of success.",
      brandSub: "AI analysis · manual execution",
      loginTitle: "Private access",
      loginLeede: "Private analytics platform. Enter the access code to load server-protected data.",
      passwordLabel: "Access code",
      loginBtn: "Sign in",
      loginNote: "No payments yet · no auto trading · real market data",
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
      statSource: "Market",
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
      navForex: "Forex", perfDay: "Day (UAE time)", perfReload: "Reload", perfTick: "Bounded manual check", perfActivate: "Start demo tracking", perfTrades: "Paper trades for the day", perfAssumptions: "Simulation assumptions", forexTitle: "Forex analysis", forexOff: "Not connected", forexSetup: "Required to enable forex", forexNoMix: "Separate page: crypto pairs are never mixed with forex and no unreal prices or signals are shown.",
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
    market: "spot",
    authenticated: false,
    lang: localStorage.getItem("stmr_lang") === "en" ? "en" : "ar",
    theme: localStorage.getItem("stmr_theme") === "light" ? "light" : "dark",
    view: localStorage.getItem("stmr_view") === "table" ? "table" : "cards",
    filter: "all",
    query: "",
    refreshId: 0,
    loading: false,
    panel: "dashboard",
    data: null,
    radar: null,
    performance: null,
    alerts: [],
    paper: null,
    paperDay: null,
    paperVariant: "risk",
    paperScore: "all",
    paperBusy: false,
    forex: null,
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
    const search = document.getElementById("symbol-search");
    search.setAttribute("aria-label", t("searchSymbol"));
    if (!els.assistantLog.querySelector(".bubble")) els.assistantLog.textContent = t("emptyAssistant");
  }

  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
  }

  function showToast(msg) {
    els.toast.textContent = displayText(msg);
    els.toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      els.toast.hidden = true;
    }, 2800);
  }

  function fmt(n, digits = 4) {
    if (n == null || n === "" || !Number.isFinite(Number(n))) return "—";
    const v = Number(n);
    const abs = Math.abs(v);
    if (abs >= 1000) return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
    if (abs >= 1) return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 5 });
    if (v === 0) return "0.00";
    return v.toLocaleString("en-US", {maximumSignificantDigits: Math.min(6, Math.max(3, digits)), useGrouping: false});
  }

  function sideLabel(side) {
    if (side === "LONG") return t("long");
    if (side === "SHORT") return t("short");
    if (side === "AVOID") return state.lang === "ar" ? "تجنّب / اتجاه هابط" : "Avoid / bearish";
    return t("wait");
  }

  function sideClass(side) {
    if (side === "LONG") return "long";
    if (side === "SHORT") return "short";
    return "wait";
  }

  async function fetchJson(url, opts = {}) {
    const selectedMarket=state.market;
    if(url.startsWith('/api/') && !/\/api\/(login|session|logout)/.test(url)) {
      const u=new URL(url,location.origin);u.searchParams.set('market',selectedMarket);url=u.pathname+u.search;
    }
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
    const data=await res.json();
    if(selectedMarket!==state.market){const error=new Error('market changed');error.staleMarket=true;throw error;}
    return data;
  }

  function applyGate() {
    document.getElementById("boot").hidden = true;
    els.gate.hidden = state.authenticated;
    els.app.hidden = !state.authenticated;
    if (state.authenticated) refreshAll();
    else {
      state.refreshId++; state.loading = false; state.data = null; state.radar = null; state.performance = null; state.alerts = []; state.paper = null; state.paperDay = null; state.forex = null;
      document.getElementById("refresh-btn").disabled=false;
      document.getElementById("market-average").textContent="—";
      document.getElementById("market-bias").textContent="—";
      document.getElementById("overview-summary").textContent=t("overviewPending");
      els.meta.textContent="—"; els.alertBadge.textContent="0"; showHealth(null,"pending");
      els.modal.hidden = true; closeSidebar(); els.assistantLog.textContent = t("emptyAssistant");
      document.getElementById("v3").replaceChildren();
      els.adminJson.textContent = ""; document.getElementById("admin-overview").replaceChildren();
      [els.dashList, els.dashTable, els.oppList, els.marketsBody, els.heatmap, els.radarTop, els.radarVol, els.radarMovers, els.perfCards, els.alertsList, document.getElementById("perf-rates"), document.getElementById("perf-trades"), document.getElementById("perf-status"), document.getElementById("coverage-line")].forEach(el=>el&&el.replaceChildren());
      [els.statActive,els.statWait,els.statTop,els.statSource].forEach(el=>el.textContent="—");
      setPanel("dashboard");
    }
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
      if (state.query && !String(o.symbol || "").toUpperCase().includes(state.query)) return false;
      if (state.filter === "all") return true;
      if (state.filter === "LONG" || state.filter === "SHORT" || state.filter === "AVOID" || state.filter === "WAIT") return o.side === state.filter;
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
      [state.market === "spot" ? "AVOID" : "SHORT", state.market === "spot" ? (state.lang === "ar" ? "تجنّب" : "Avoid") : t("filterShort")],
      ["WAIT", t("filterWait")],
      ["crypto", t("filterCrypto")],
      ["low", t("filterLow")],
      ["medium", t("filterMed")],
      ["high", t("filterHigh")],
    ];
    els.filters.innerHTML = items
      .map(
        ([id, label]) =>
          `<button type="button" class="filter-chip ${state.filter === id ? "active" : ""}" data-filter="${id}" aria-pressed="${state.filter === id}">${label}</button>`
      )
      .join("");
  }

  function grade(o) {
    if (o.score == null || o.score === "" || !Number.isFinite(Number(o.score))) return null;
    return Math.round(Number(o.score) * 100);
  }
  const gradeLabel = (o) => grade(o) == null ? "—" : String(grade(o)) + "/100";
  const rr = (v) => v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v).toFixed(2) : "—";
  const riskLabel = (v) => ({high: t("filterHigh"), medium: t("filterMed"), low: t("filterLow")}[v] || "—");
  function cardHtml(o, idx, full = false) {
    const score = grade(o), symbol = String(o.symbol || "—"), color = Number(o.change24h) > 0 ? "up" : Number(o.change24h) < 0 ? "down" : "";
    const levels = [[t("colEntry"),o.entryPrice,""],["TP1",o.takeProfit1,"profit"],["TP2",o.takeProfit2,"profit"],["TP3",o.takeProfit3,"profit"],[t("colStop"),o.stopPrice,"stop"],["R:R",rr(o.riskReward),""]];
    const levelCells = levels.map(([name,value,cls],i)=>`<div class="level-cell ${cls}"><span>${escapeHtml(name)}</span><div class="level-value">${escapeHtml(i===5?value:fmt(value))}</div></div>`).join("");
    return `<article class="card">
      <div class="card-top">
        <div class="asset-identity"><span class="asset-icon" aria-hidden="true">${escapeHtml(symbol.replace(/USDT$/,"").slice(0,3))}</span><div><h3>${escapeHtml(symbol)}</h3><div class="meta-line">${escapeHtml("STMR")} · ${escapeHtml(o.tradeType || "—")}</div></div></div>
        <span class="side ${sideClass(o.side)}">${sideLabel(o.side)}</span>
      </div>
      <div class="asset-price"><div><div class="asset-price-label">${t("currentPrice")}</div><div class="price-amount">${fmt(o.currentPrice)}</div></div><span class="change-badge ${color}">${fmtPct(o.change24h)}</span></div>
      <div class="level-grid">${levelCells}</div>
      <div class="card-footer">
      <div class="score-row" title="${t("scoreNote")}"><span>${t("scoreGrade")}</span><strong class="score-value">${gradeLabel(o)}</strong></div>
      <div class="score-track" role="presentation"><i style="width:${Math.max(0,Math.min(100,score??0))}%"></i></div>
      <div class="card-actions"><span class="risk-text">${t("risk")}: ${riskLabel(o.riskLevel)}</span><button type="button" class="btn ghost small" data-open="${idx}" data-full="${full}">${t("details")} <span aria-hidden="true">↗</span></button></div>
      </div>
    </article>`;
  }

  function fmtPct(n) {
    if (n == null || n === "" || !Number.isFinite(Number(n))) return "—";
    const v = Number(n);
    return `${v > 0 ? "+" : ""}${v.toFixed(2)}%`;
  }

  function renderLists() {
    const list = filteredOpps();
    const all = state.data?.opportunities || state.data?.strong || [];
    const active = all.filter(o => ["LONG","SHORT"].includes(o.side));
    const waiting = all.filter(o => o.side === "WAIT" || o.side === "AVOID");
    const grades = active.map(grade).filter(v=>v!=null);
    els.statActive.textContent = state.data ? String(active.length) : "—";
    els.statWait.textContent = state.data ? String(waiting.length) : "—";
    els.statTop.textContent = grades.length ? Math.max(...grades) + "/100" : "—";
    els.statSource.textContent = state.data ? marketLabel() : "—";
    document.getElementById("result-count").textContent = state.data ? (state.lang==="ar" ? `${list.length} من ${all.length} فرصة · ${t("scoreNote")}` : `${list.length} of ${all.length} · ${t("scoreNote")}`) : t("loading");

    if (state.view === "cards") {
      els.dashList.hidden = false;
      els.dashTableWrap.hidden = true;
      els.dashList.innerHTML = list.length ? list.map((o, i) => cardHtml(o, i)).join("") : `<div class="notice">${state.data ? t("emptyOpps") : t("loading")}</div>`;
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
          <td class="mono">${rr(o.riskReward)}</td>
          <td>${gradeLabel(o)}</td>
          <td><button type="button" class="btn ghost small" data-open="${i}">${t("details")}</button></td>
        </tr>`
        )
        .join("") || `<tr><td colspan="10">${state.data ? t("emptyOpps") : t("loading")}</td></tr>`;
    }
    els.oppList.innerHTML = all.map((o,i)=>cardHtml(o,i,true)).join("") || `<div class="notice">${state.data ? t("emptyOpps") : t("loading")}</div>`;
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
      .join("") || `<tr><td colspan="4">${t("emptyMarkets")}</td></tr>`;
  }

  function renderRadar() {
    const r = state.radar;
    if (!r) {els.radarBias.textContent=t("loading");return;}
    const avg = document.getElementById("market-average");
    avg.textContent = fmtPct(r.avgChange24h);
    avg.classList.toggle("up", Number(r.avgChange24h)>0);
    avg.classList.toggle("down", Number(r.avgChange24h)<0);
    document.getElementById("market-bias").textContent = r.marketBias || "—";
    document.getElementById("overview-summary").textContent = state.lang==="ar" ? `الفرص النشطة وحالات الانتظار بناءً على آخر بيانات السوق المتاحة.` : "Active signals and waiting states based on the latest available market data.";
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
        return `<div class="heat-cell" style="background:${bg}">${escapeHtml(String(h.symbol || "").replace("USDT", ""))}<br>${fmtPct(ch)}</div>`;
      })
      .join("");
    const mini = (arr) =>
      (arr || [])
        .slice(0, 6)
        .map((o) => `<div class="radar-mini"><strong>${escapeHtml(o.symbol)}</strong><span class="mono ${Number(o.change24h)>0?"up":Number(o.change24h)<0?"down":""}">${fmtPct(o.change24h)}</span><span class="mono">${fmt(o.currentPrice ?? o.lastPrice)}</span></div>`)
        .join("") || "—";
    els.radarTop.innerHTML = mini(r.topOpportunities);
    els.radarVol.innerHTML = mini(r.unusualVolume);
    els.radarMovers.innerHTML = mini(r.topMovers);
  }

  const L = (ar, en) => (state.lang === "ar" ? ar : en);
  function dubaiTime(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.valueOf())) return "—";
    return d.toLocaleString(state.lang === "ar" ? "ar-AE" : "en-GB", { timeZone: "Asia/Dubai", dateStyle: "short", timeStyle: "medium" });
  }
  function rateText(r) {
    if (!r || !r.den) return `— (0/0)`;
    return `${(r.value * 100).toFixed(1)}% (${r.num}/${r.den})`;
  }
  function signed(n, digits = 2, suffix = "") {
    const v = Number(n);
    if (!Number.isFinite(v)) return "—";
    return `${v > 0 ? "+" : ""}${v.toFixed(digits)}${suffix}`;
  }
  const STATUS_LABEL = {
    pending: ["بانتظار الدخول", "Pending entry"], open: ["مفتوحة", "Open"], closed: ["مغلقة", "Closed"], expired: ["انتهت دون دخول", "Expired unfilled"],
  };
  const OUTCOME_LABEL = { profit: ["ربح", "Profit"], loss: ["خسارة", "Loss"], breakeven: ["تعادل", "Breakeven"], missed: ["فائتة", "Missed"] };
  const EVENT_LABEL = {
    fill: ["دخول (محاكاة)", "Fill (simulated)"], tp1: ["الهدف 1", "TP1"], tp2: ["الهدف 2", "TP2"], tp3: ["الهدف 3", "TP3"], sl: ["وقف الخسارة", "Stop loss"],
    expire: ["انتهاء دون دخول", "Expired"], time_exit: ["خروج بانتهاء الصلاحية", "Time exit"], gap: ["فجوة بيانات", "Data gap"],
  };
  const lbl = (map, k) => (map[k] ? L(map[k][0], map[k][1]) : k || "—");

  function renderPerformance() {
    const p = state.paper;
    const legacy = state.performance;
    if (!p) {
      // Fallback to the backwards-compatible /api/performance summary.
      if (!legacy) return;
      els.perfCards.innerHTML = `
      <article class="stat"><span>${L("إجمالي السجل", "Ledger total")}</span><strong>${escapeHtml(legacy.total ?? "—")}</strong></article>
      <article class="stat"><span>${L("مفتوحة", "Open")}</span><strong>${escapeHtml(legacy.byOutcome?.open ?? "—")}</strong></article>
      <article class="stat"><span>${L("رابحة", "Profitable")}</span><strong>${escapeHtml(legacy.byOutcome?.win ?? "—")}</strong></article>
      <article class="stat"><span>${L("خاسرة", "Losses")}</span><strong>${escapeHtml(legacy.byOutcome?.loss ?? "—")}</strong></article>`;
      els.perfNote.textContent = L(legacy.note?.ar || "", legacy.note?.en || "");
      return;
    }
    const tr = p.tracking || {};
    const daySel = document.getElementById("perf-day");
    const days = [...new Set([p.day, ...(p.availableDays || [])])].sort().reverse();
    daySel.innerHTML = days.map((d) => `<option value="${escapeHtml(d)}"${d === p.day ? " selected" : ""}>${escapeHtml(d)}</option>`).join("");
    document.getElementById("perf-activate").hidden = !!tr.activated || p.readOnly;
    document.getElementById("perf-tick").hidden=!!p.readOnly;
    const variants=document.getElementById("perf-variant").options;
    variants[0].text=L("V2 — مخاطرة محدودة (تجربة)","V2 — bounded risk experiment");
    variants[1].text=L("V2 — نفس الإشارات بحجم ثابت","V2 — same signals, fixed size");
    variants[2].text=L("V1 — السجل السابق؛ متابعة فقط","V1 — previous journal; exits only");
    const sched = p.scheduler || {};
    const statusLines = [
      p.variant==="risk" ? L("تجربة V2: ميزانية افتراضية مشتركة 10,000$؛ مخاطرة مخططة حتى 20$ للصفقة و100$ إجمالاً؛ الفجوات قد تتجاوزها. دخول 80 فأعلى فقط. ليست نتائج مثبتة.","V2 experiment: shared virtual $10,000 budget; planned risk up to $20 per trade / $100 total; gaps can exceed it. Entry score 80+. Unproven results.") : p.variant==="control" ? L("مقارنة: نفس إشارات V2 بحجم 1000$ ثابت؛ ليست محفظة مقيدة بنفس رأس المال.","Control: same V2 signals at fixed $1,000 size; not an equally capital-constrained portfolio.") : L("السجل السابق محفوظ؛ لا إشارات جديدة، وتستمر متابعة المفتوحة حتى الخروج.","Previous journal preserved; no new entries; open positions continue to exit."),
      `<strong>${tr.activated ? L("التتبع مفعّل منذ", "Tracking active since") + " " + escapeHtml(dubaiTime(tr.activatedAt)) + " " + L("(توقيت الإمارات)", "(UAE)") : L("التتبع غير مفعّل بعد في هذه البيئة — لا توجد نتائج.", "Tracking not activated in this environment — no results exist.")}</strong>`,
      `${L("البيئة", "Environment")}: <span class="mono">${escapeHtml(p.deployContext || p.env)}</span> · ${L("آخر فحص", "Last monitor tick")}: ${escapeHtml(dubaiTime(tr.lastTickAt))} · ${L("الحالة", "Status")}: <span class="mono">${escapeHtml(tr.lastTickStatus || "—")}</span>`,
      `${L("آخر مسح للإشارات", "Last signal scan")}: ${escapeHtml(dubaiTime(tr.lastScanAt))} · ${L("آخر شمعة سوق مرصودة", "Last market candle observed")}: ${escapeHtml(dubaiTime(tr.lastMarketObservationAt))} · ${L("صفقات حية", "Live trades")}: ${escapeHtml(tr.liveTrades ?? 0)}${tr.staleLiveTrades ? ` · <span class="down">${L("بيانات متأخرة", "stale")}: ${escapeHtml(tr.staleLiveTrades)}</span>` : ""}`,
      tr.lastTickError ? `<span class="down">${L("خطأ", "Error")}: ${escapeHtml(tr.lastTickError)}</span>` : "",
      `<span class="muted">${sched.activeHere ? L("المراقبة المجدولة تعمل كل 5 دقائق على النسخة المنشورة.", "Scheduled monitoring runs every 5 minutes on the published deploy.") : L("المراقبة المجدولة لا تعمل على نسخ المعاينة؛ تعمل فقط بعد نشر الإنتاج. استخدم الفحص اليدوي المحدود هنا.", "Scheduled monitoring does not run on previews — only on the published production deploy. Use the bounded manual check here.")}</span>`,
    ].filter(Boolean);
    document.getElementById("perf-status").innerHTML = statusLines.map((x) => `<div>${x}</div>`).join("");

    const d = (state.paperScore==="80" ? p.highScore : p.daily) || {};
    const c = d.count || {};
    const pnl = d.pnl || {};
    const card = (label, value, cls = "") => `<article class="stat"><span>${label}</span><strong class="${cls}">${escapeHtml(value)}</strong></article>`;
    els.perfCards.innerHTML = [
      card(L("إشارات مُصدرة", "Signals issued"), c.issued ?? 0),
      card(L("دخلت", "Entered"), c.entered ?? 0),
      card(L("بانتظار الدخول", "Pending"), c.pending ?? 0),
      card(L("انتهت دون دخول", "Expired unfilled"), c.expiredUnfilled ?? 0),
      card(L("مفتوحة", "Open"), c.open ?? 0),
      card(L("مغلقة: ربح / خسارة / تعادل", "Closed: profit / loss / BE"), `${c.closedProfit ?? 0} / ${c.closedLoss ?? 0} / ${c.closedBreakeven ?? 0}`),
      card("TP1 / TP2 / TP3", `${c.tp1 ?? 0} / ${c.tp2 ?? 0} / ${c.tp3 ?? 0}`),
      card(L("وقف الخسارة", "Stop losses"), c.sl ?? 0),
    ].join("");
    const r = d.rates || {};
    const net = pnl.realizedNetUsd, gross = pnl.realizedGrossUsd, unr = pnl.unrealizedGrossUsd;
    document.getElementById("perf-rates").innerHTML = [
      card(L("نسبة ربح المغلقة (التي دخلت فقط)", "Win rate (closed entered only)"), rateText(r.winRateClosed)),
      card(L("إصابة TP1 / TP2 / TP3 من الداخلة", "TP1 / TP2 / TP3 hit of entered"), `${rateText(r.tp1HitRate)} · ${rateText(r.tp2HitRate)} · ${rateText(r.tp3HitRate)}`),
      card(L("محقق صافٍ / إجمالي (محاكاة)", "Realized net / gross (sim.)"), `${signed(net, 2, "$")} / ${signed(gross, 2, "$")}`, Number(net) > 0 ? "up" : Number(net) < 0 ? "down" : ""),
      card(L("صافي المغلقة فقط", "Closed trades net only"), signed(pnl.closedNetUsd,2,"$")),
      card(L("المحقق من المفتوحة", "Realized from open trades"), signed(pnl.openRealizedNetUsd,2,"$")),
      card(L("رسوم المحاكاة", "Simulated fees"), signed(pnl.feesUsd,2,"$")),
      card(L("غير محقق (مفتوحة)", "Unrealized (open)"), signed(unr, 2, "$"), Number(unr) > 0 ? "up" : Number(unr) < 0 ? "down" : ""),
    ].join("");
    const all = p.allTime?.count || {};
    const sizeNote = p.variant==="risk" ? L("حجم متغير حسب المخاطرة؛ لا تجمع النسب كعائد محفظة.","Variable risk sizing; summed percentages are not portfolio returns.") : L("حجم افتراضي 1000$ لكل صفقة.","Standard simulated $1,000 per trade.");
    els.perfNote.textContent = sizeNote + " " + L(
      `حجم العينة لهذا اليوم: ${c.issued ?? 0} إشارة (منذ التفعيل إجمالاً: ${all.issued ?? 0}). مبالغ محاكاة حسب الحجم المسجل لكل صفقة — ليست تنفيذاً حقيقياً. صفقات بترتيب غامض: ${c.ambiguous ?? 0} · بفجوات بيانات: ${c.withDataGaps ?? 0}. التجميع حسب يوم تفعيل الصفقة بتوقيت الإمارات؛ ليس يوم تحقق الربح. ${p.historyTruncated ? "السجل محدود بآخر 5000 صفقة." : ""}`,
      `Sample size for this day: ${c.issued ?? 0} signals (all-time since activation: ${all.issued ?? 0}). USD amounts use each recorded trade size — simulation, not real fills. Ambiguous-order trades: ${c.ambiguous ?? 0} · with data gaps: ${c.withDataGaps ?? 0}. Grouped by activation day (UAE), not profit booking day. ${p.historyTruncated ? "Limited to latest 5000 trades." : ""}`
    );

    const trades = (p.trades || []).filter(t=>state.paperScore!=="80"||Math.round(t.score*100)>=80);
    document.getElementById("perf-trades").innerHTML = trades.length
      ? trades.map((t) => {
          const evs = (t.events || []).map((e) => `<li><span class="mono">${escapeHtml(dubaiTime(e.at))}</span> · <strong>${escapeHtml(lbl(EVENT_LABEL, e.type))}</strong>${e.price != null ? ` @ <span class="mono">${fmt(e.price)}</span>` : ""}${e.fraction != null && e.type !== "fill" ? ` · ${(e.fraction * 100).toFixed(0)}%` : ""}${e.netPct != null ? ` · ${L("صافي", "net")} <span class="mono">${signed(e.netPct, 3, "%")}</span>` : ""}${e.resolution ? ` · <span class="muted mono">${escapeHtml(e.resolution)}</span>` : ""}${e.type === "gap" && e.detail?.missingMinutes ? ` · ${escapeHtml(e.detail.missingMinutes)} ${L("دقيقة", "min")}` : ""}</li>`).join("");
          const res = t.status === "open" ? `${L("غير محقق", "unrealized")} ${signed(t.unrealizedGrossPct, 2, "%")}` : `${L("صافي محقق", "net realized")} ${signed(t.realizedNetPct, 2, "%")}`;
          return `<article class="paper-trade">
            <header><strong>${escapeHtml(t.symbol)}</strong><span class="side-tag ${sideClass(t.side)}">${escapeHtml(sideLabel(t.side))}</span><span class="status-tag status-${escapeHtml(t.status)}">${escapeHtml(lbl(STATUS_LABEL, t.status))}${t.outcome ? " · " + escapeHtml(lbl(OUTCOME_LABEL, t.outcome)) : ""}</span>${t.ambiguous ? `<span class="status-tag warn">${L("ترتيب غامض", "ambiguous")}</span>` : ""}${t.gapMinutes ? `<span class="status-tag warn">${L("فجوة", "gap")} ${escapeHtml(t.gapMinutes)}m</span>` : ""}${t.isTest ? `<span class="status-tag warn">TEST</span>` : ""}</header>
            <div class="meta-line">${L("الحجم التجريبي","Simulated size")}: ${fmt(t.assumptions?.notionalUsd)}$ · ${L("الدرجة","Score")}: ${Math.round(t.score*100)}/100</div><div class="paper-levels mono"><span>${L("دخول", "Entry")} ${fmt(t.entry)}</span><span>SL ${fmt(t.stop)}</span><span>TP1 ${fmt(t.tp1)}</span><span>TP2 ${fmt(t.tp2)}</span><span>TP3 ${fmt(t.tp3)}</span></div>
            <div class="meta-line">${L("التفعيل", "Activated")}: ${escapeHtml(dubaiTime(t.activatedAt))} · ${L("الصلاحية حتى", "Expires")}: ${escapeHtml(dubaiTime(t.expiresAt))} · ${escapeHtml(res)}</div>
            <details><summary>${L("سجل الأحداث", "Event trail")} (${(t.events || []).length})</summary><ul class="event-trail">${evs || `<li class="muted">${L("لا أحداث بعد — لم تصل الأسعار لأي مستوى.", "No events yet — price has not reached any level.")}</li>`}</ul>
            <p class="muted mono">${escapeHtml(t.source)} · ${escapeHtml(t.marketType)} · ${L("بيانات الإشارة", "signal data")} ${escapeHtml(dubaiTime(t.signalDataAt))} · ${L("مرصود حتى", "observed through")} ${escapeHtml(dubaiTime(t.observedThrough))} · id ${escapeHtml(String(t.signalId))}</p></details>
          </article>`;
        }).join("")
      : `<div class="notice">${tr.activated ? L("لا توجد صفقات تجريبية لهذا اليوم بعد.", "No paper trades for this day yet.") : L("لا توجد بيانات: التتبع لم يُفعَّل. لا تُعبأ نتائج بأثر رجعي.", "No data: tracking not activated. Results are never backfilled.")}</div>`;
    const as = p.assumptions || {};
    document.getElementById("perf-assumptions").innerHTML = ["sizing", "allocation", "entry", "stop", "expiry", "ambiguity", "fees", "short", "dataSource"]
      .filter((k) => as[k])
      .map((k) => `<li><strong>${escapeHtml(k)}</strong>: ${escapeHtml(as[k])}</li>`)
      .join("") + `<li><strong>notional</strong>: ${escapeHtml(as.notionalUsd)} USD · <strong>fee/side</strong>: ${escapeHtml(as.feePctPerSide)}%</li>`;
  }

  async function loadV3(){
    const market=state.market, el=document.getElementById("v3");
    el.replaceChildren();
    try{
      const r=await fetchJson("/api/v3-report");
      if(market!==state.market||!state.authenticated)return;
      const money=n=>signed(n,2,"$");
      const history=r.history.map(h=>h.side+" ("+h.n+") "+(h.rate==null?L("بيانات غير كافية","Insufficient data"):(100*h.rate).toFixed(1)+"%")).join(" · ");
      el.innerHTML='<h2>V3 · '+marketLabel()+' · '+L("محاكاة مستقلة","Separate simulation")+'</h2>'+
        '<p>'+L("قيمة المحفظة المشتركة","Combined equity")+' '+money(r.equity)+' / $1,000 · '+L("آخر دورة","Last cycle")+' '+(r.last?dubaiTime(r.last):"—")+'</p>'+
        '<p>'+L("مفتوحة","Open")+' '+r.open.length+' · '+L("مغلقة","Closed")+' '+r.count+' · '+L("صافي المغلقة","Closed net")+' '+money(r.net)+'</p>'+
        '<p>'+history+'</p><p class="muted">'+L("نسبة الفوز بعد 30 إغلاقًا لكل اتجاه. حجم الفوري حتى 100$ وهامش العقود حتى 100$ برافعة 10× للصفقات الجديدة. رسوم 0.1% وانزلاق 0.05% لكل جانب، والتمويل حسب التسوية. التصفية غير محسوبة. الفلاتر أدناه تخص السجلات السابقة.","Win rates after 30 closes per direction. Spot up to $100, futures margin up to $100 at 10× for new entries. Fees 0.1% and slippage 0.05% per side plus settled funding. No liquidation model. Filters below apply to earlier journals.")+'</p>'+
        (market==='futures'?'<p>'+L('العقود الجديدة · 80 فأعلى · توافق 3 مصادر · إغلاق 50% عند الهدف القريب ثم نقل الوقف للدخول من الشمعة التالية. قد تبقى تكاليف.','New futures · 80+ · 3 sources · close 50% at the nearer target, then stop at entry from the next candle. Costs still apply.')+'</p>':'')+
        (r.paused?'<p>'+L("الدخول متوقف مؤقتًا","Entries paused")+'</p>':'')+
        [...r.open,...r.closed].map(t=>'<div class="paper-trade"><strong>'+escapeHtml(t.symbol)+' · '+t.side+' · '+t.score+'/100</strong> '+(t.exit?L("مغلقة","Closed"):L("مفتوحة","Open"))+' · '+L("الدخول","Entry")+' '+fmt(t.price)+' · SL '+fmt(t.stop)+' · TP1 '+fmt(t.targets[0])+' · '+t.leverage+'× · '+L("الحجم","Size")+' '+money(t.size)+' · '+L("المحقق","Realized")+' '+money(t.net)+' · '+L("الرسوم","Fees")+' '+money(t.fees)+' · '+L("التمويل","Funding")+' '+money(t.funding)+'</div>').join("");
    }catch{if(market===state.market)el.textContent=L("تعذر تحميل V3","V3 unavailable");}
  }
  async function loadPaper(day) {
    if(state.authenticated)loadV3();
    if (!state.authenticated) return;
    const requestMarket=state.market, requestVariant=state.paperVariant;
    const want = day || state.paperDay || "";
    try {
      const data = await fetchJson(`/api/paper?variant=${requestVariant}${want ? `&day=${encodeURIComponent(want)}` : ""}`);
      if (!state.authenticated || requestMarket!==state.market || requestVariant!==state.paperVariant) return;
      state.paper = data;
      state.paperDay = data.day;
    } catch (err) {
      if (requestMarket!==state.market || requestVariant!==state.paperVariant) return;
      state.paper = null;
      document.getElementById("perf-status").innerHTML = `<div class="down">${escapeHtml(L("تعذر تحميل سجل التداول التجريبي: ", "Could not load the paper journal: ") + (err.message || err))}</div>`;
    }
    renderPerformance();
  }

  async function paperAction(kind) {
    if (state.paperBusy) return;
    if (kind === "activate" && !confirm(L("بدء التتبع التجريبي الآن؟ وقت البدء يُسجَّل مرة واحدة ولا يتغير، ولا تُضاف نتائج سابقة.", "Start demo tracking now? The start time is recorded once and never moves; nothing is backfilled."))) return;
    state.paperBusy = true;
    const btn = document.getElementById(kind === "activate" ? "perf-activate" : "perf-tick");
    btn.disabled = true;
    try {
      const res = await fetchJson(`/api/paper/${kind}`, { method: "POST" });
      if (kind === "tick") {
        const cap = res.capture || {}, mon = res.monitor || {};
        showToast(res.ran ? L(`اكتملت دورة المحاكاة؛ مرشحات جديدة ${res.accepted ?? 0}`, `Simulation cycle completed; new candidates ${res.accepted ?? 0}`) : L(`لم يُنفَّذ: ${res.reason}`, `Not run: ${res.reason}`));
      } else showToast(L("بدأ التتبع التجريبي", "Demo tracking started"));
    } catch (err) {
      showToast(String(err.message || err));
    } finally {
      state.paperBusy = false;
      btn.disabled = false;
      loadPaper();
    }
  }

  async function loadForex() {
    try {
      state.forex = await fetchJson("/api/forex");
    } catch (err) {
      state.forex = { available: false, reason: { ar: String(err.message || err), en: String(err.message || err) }, setupRequired: { ar: [], en: [] } };
    }
    renderForex();
  }
  function renderForex() {
    const f = state.forex;
    if (!f) return;
    document.getElementById("forex-badge").textContent = f.available ? L("متصل", "Connected") : t("forexOff");
    document.getElementById("forex-reason").textContent = displayText(L(f.reason?.ar || "", f.reason?.en || ""));
    document.getElementById("forex-setup").innerHTML = (L(f.setupRequired?.ar, f.setupRequired?.en) || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("");
  }

  function renderCoverage() {
    const el = document.getElementById("coverage-line");
    const cv = state.data?.coverage;
    if (!el) return;
    if (!cv) { el.textContent = ""; return; }
    const ex = cv.excluded || {};
    el.textContent = L(
      `التغطية: حُلّل ${cv.analyzedOk ?? "—"} من ${cv.analyzed ?? "—"} زوجاً (الحد الأعلى ${cv.cap}) من أصل ${cv.eligible ?? "—"} زوجاً مؤهلاً و${cv.exchangeTradingSymbols ?? "—"} زوجاً قيد التداول في ${marketLabel()} · مستبعد: مستقرة/مستقرة ${ex.stableStable ?? 0}، غير اتجاهية ${ex.nonDirectional ?? 0}، مقابل عملة ورقية ${ex.fiatQuoted ?? 0}، سيولة منخفضة ${ex.belowLiquidity ?? 0} · بيانات الأزواج ${dubaiTime(cv.exchangeInfoFetchedAt)} · أسعار 24س ${dubaiTime(cv.ticker24hFetchedAt)}`,
      `Coverage: ${cv.analyzedOk ?? "—"} of ${cv.analyzed ?? "—"} pairs analysed (cap ${cv.cap}) out of ${cv.eligible ?? "—"} eligible and ${cv.exchangeTradingSymbols ?? "—"} trading ${marketLabel()} pairs · excluded: stable/stable ${ex.stableStable ?? 0}, non-directional ${ex.nonDirectional ?? 0}, fiat-quoted ${ex.fiatQuoted ?? 0}, below liquidity ${ex.belowLiquidity ?? 0} · metadata ${dubaiTime(cv.exchangeInfoFetchedAt)} · 24h tickers ${dubaiTime(cv.ticker24hFetchedAt)} (UAE)`
    );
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
      : `<div class="notice">${t("noAlerts")}</div>`;
  }

  function marketLabel() {
    return state.market === 'futures' ? (state.lang === 'ar' ? 'العقود الآجلة' : 'Futures') : (state.lang === 'ar' ? 'السوق الفوري' : 'Spot');
  }
  // Presentation labels only: source provenance is retained unchanged in server data.
  function displayText(value) {
    return String(value ?? '')
      .replace(/https?:\/\/[^\s"<>]*(?:binance|netlify|railway)[^\s"<>]*/gi, state.lang === 'ar' ? 'اتصال بيانات السوق' : 'market data connection')
      .replace(/binance-usdm-futures/gi, state.lang === 'ar' ? 'بيانات العقود الآجلة' : 'futures market data')
      .replace(/binance-data-api/gi, state.lang === 'ar' ? 'بيانات السوق الفوري' : 'spot market data')
      .replace(/(?:data-api\.)?binance\.(?:vision|com)/gi, state.lang === 'ar' ? 'مزود بيانات السوق' : 'market data provider')
      .replace(/binance/gi, state.lang === 'ar' ? 'السوق' : 'market')
      .replace(/netlify|railway/gi, state.lang === 'ar' ? 'الخادم' : 'server');
  }
  function escapeHtml(s) {
    return displayText(s)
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
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--input");
    ctx.fillRect(0, 0, w, h);
    const vals = [signal.entryPrice, signal.takeProfit1, signal.takeProfit2, signal.takeProfit3, signal.stopPrice, signal.currentPrice]
      .filter((v) => v != null)
      .map(Number).filter(Number.isFinite);
    if (vals.length < 2) {ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--muted");ctx.font="16px sans-serif";ctx.fillText(state.lang==="ar"?"لا توجد مستويات كافية":"No price levels available",20,100);return;}
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const pad = (max - min) * 0.08 || 1;
    const yOf = (v) => h - ((v - (min - pad)) / (max - min + 2 * pad)) * (h - 20) - 10;
    const theme = getComputedStyle(document.documentElement);
    const levels = [["SL",signal.stopPrice,"--red"],["IN",signal.entryPrice,"--accent"],["TP1",signal.takeProfit1,"--green"],["TP2",signal.takeProfit2,"--green"],["TP3",signal.takeProfit3,"--green"],["NOW",signal.currentPrice,"--muted"]].filter(([,v])=>v!=null && Number.isFinite(Number(v))).sort((a,b)=>Number(b[1])-Number(a[1]));
    const labelX=24, lineX=210, plotEnd=w-24;
    levels.forEach(([label,v,css],i)=>{
      const rowY=22+i*(h-44)/Math.max(1,levels.length-1);
      const y=yOf(Number(v)); const color=theme.getPropertyValue(css).trim();
      ctx.strokeStyle=color;ctx.globalAlpha=.65;ctx.beginPath();ctx.moveTo(lineX,rowY);ctx.lineTo(lineX+45,y);ctx.lineTo(plotEnd,y);ctx.stroke();ctx.globalAlpha=1;
      ctx.fillStyle=color;ctx.font="14px JetBrains Mono, monospace";ctx.fillText(label+"  "+fmt(v),labelX,rowY+4);
    });
  }

  let modalOpener = null;
  function closeModal(){els.modal.hidden=true;modalOpener?.focus();}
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
      [t("colRR"), rr(signal.riskReward)],
      [t("colScore"), `${gradeLabel(signal)} · ${L("حد المعادلة","Formula maximum")} ${signal.scoreMaximum || "—"} · ${L("ليس احتمال نجاح","not a win probability")}`],
      [L("سعر الإشارة عند إغلاق الشمعة","Signal candle close price"), fmt(signal.entryPrice)],
      [L("وقت شمعة الإشارة","Signal candle time"), dubaiTime(signal.signalCandleAt)],
      [state.lang === "ar" ? "معايرة احتمالية؟" : "Calibrated probability?", signal.scoreIsCalibratedProbability ? (state.lang==="ar"?"نعم":"Yes") : (state.lang==="ar"?"لا":"No")],
      [state.lang === "ar" ? "صدرت" : "Issued", signal.issuedAt || "—"],
      [state.lang === "ar" ? "تنتهي" : "Expires", signal.expiresAt || "—"],
      ...(signal.tradeType === "futures" ? [
        [L("معدل التمويل المبلّغ", "Reported funding rate"), signal.funding?.available ? `${(signal.funding.lastFundingRate*100).toFixed(4)}% · ${dubaiTime(signal.funding.observedAt)}` : L("غير متاح", "Unavailable")],
        [L("موعد التمويل القادم", "Next funding time"), dubaiTime(signal.funding?.nextFundingTime)],
        [L("افتراض المحاكاة", "Simulation assumption"), L("بدون رافعة؛ التمويل والهامش والتصفية غير محسوبة", "Unleveraged; funding, margin and liquidation not modelled")]
      ] : []),
      [state.lang === "ar" ? "بيانات السوق" : "Market data", `${marketLabel()} · ${signal.dataUpdatedAt || ""}`],
    ];
    els.modalBody.innerHTML =
      rows.map(([k, v]) => `<div class="modal-row"><span>${escapeHtml(k)}</span><strong class="mono">${escapeHtml(v)}</strong></div>`).join("") +
      `<p class="meta-line"><strong>${state.lang === "ar" ? "الأسباب" : "Reasons"}:</strong> ${escapeHtml(reasons || "—")}</p>` +
      `<p class="meta-line"><strong>${state.lang === "ar" ? "عوامل الفشل" : "Fail factors"}:</strong> ${escapeHtml(fails || "—")}</p>` +
      `<p class="meta-line">${escapeHtml(state.lang === "ar" ? signal.strengthMethod?.ar : signal.strengthMethod?.en || "")}</p>`;
    modalOpener=document.activeElement;
    els.modal.hidden = false;
    document.getElementById("modal-close").focus();
  }

  function setPanel(name) {
    state.panel = name;
    document.querySelectorAll(".nav-item, .bottom-nav button").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.panel === name);
      if(btn.dataset.panel===name) btn.setAttribute("aria-current","page");else btn.removeAttribute("aria-current");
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
        forex: "navForex",
        performance: "navPerf",
        alerts: "navAlerts",
        assistant: "navAssistant",
        admin: "navAdmin",
        settings: "navSettings",
      }[name] || "navDashboard"
    );
    closeSidebar();
    if (name === "admin" && state.authenticated) loadAdmin();
    if (name === "performance" && state.authenticated) loadPaper();
    if (name === "forex" && state.authenticated) loadForex();
    if (name === "assistant") els.assistantInput?.focus();
  }

  function openSidebar() {
    els.sidebar.classList.add("open");
    document.getElementById("menu-toggle").setAttribute("aria-expanded","true");
    els.backdrop.hidden = false;
  }
  function closeSidebar() {
    els.sidebar.classList.remove("open");
    document.getElementById("menu-toggle").setAttribute("aria-expanded","false");
    els.backdrop.hidden = true;
  }

  function showHealth(health, status) {
    const source = marketLabel(), lag = health?.lagMs;
    els.dataPill.textContent = source + (lag!=null && Number.isFinite(Number(lag)) ? " · "+lag+" ms" : "");
    els.dataPill.dataset.health = status;
    document.getElementById("status-indicator").dataset.health = status;
    document.getElementById("status-text").textContent = t(status==="ok"?"sourceLive":status==="warn"?"sourceWarn":"connecting");
  }
  function renderMarket(){
    document.querySelectorAll('[data-market]').forEach(b=>{const active=b.dataset.market===state.market;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    document.getElementById('market-description').textContent=state.market==='spot'
      ? L('السوق الفوري — شراء أو انتظار/تجنّب؛ لا صفقات بيع قصير. سجل مستقل.','Cash spot — buy or wait/avoid; no short positions. Independent journal.')
      : L('عقود USD-M الدائمة — بيانات عقود مستقلة وشراء/بيع تجريبي. بدون رافعة؛ التمويل والتصفية غير محسوبة في النتائج.','USD-M perpetual futures — independent data and LONG/SHORT simulation. Unleveraged; funding and liquidation not included.');
    const el=document.getElementById('market-unavailable');el.hidden=state.data?.dataHealth?.ok!==false;
    el.textContent=el.hidden?'':displayText(state.data?.dataHealth?.warning||L('البيانات غير متاحة','Data unavailable'));
  }
  async function switchMarket(market){
    if(!['spot','futures'].includes(market)||market===state.market||state.paperBusy)return;
    state.market=market;state.refreshId++;state.loading=false;state.data=null;state.radar=null;state.performance=null;state.paper=null;state.paperDay=null;state.alerts=[];state.filter='all';state.query='';
    document.getElementById('symbol-search').value='';
    els.adminJson.textContent='';document.getElementById('admin-overview').innerHTML='';
    els.modal.hidden=true;
    renderMarket();renderLists();renderMarkets();renderPerformance();renderAlerts();renderCoverage();renderMarket();
    await refreshAll();if(state.panel==='admin')loadAdmin();
  }
  document.querySelectorAll('[data-market]').forEach(b=>b.addEventListener('click',()=>switchMarket(b.dataset.market)));
  async function refreshAll() {
    renderMarket();
    if (!state.authenticated || state.loading) return;
    state.loading = true;
    const requestId = ++state.refreshId;
    const refreshButton = document.getElementById("refresh-btn");
    refreshButton.disabled=true;
    els.meta.textContent = state.lang === "ar" ? "جارٍ التحديث…" : "Refreshing…";
    if (!state.data) {renderFilters();renderLists();showHealth(null,"pending");}
    try {
      const results = await Promise.allSettled([
        fetchJson("/api/dashboard"),fetchJson("/api/radar"),fetchJson("/api/performance"),fetchJson("/api/alerts")
      ]);
      if (requestId!==state.refreshId || !state.authenticated) return;
      const [dash,radar,perf,alerts] = results.map(r=>r.status==="fulfilled"?r.value:null);
      if(dash)state.data=dash;
      if(radar)state.radar=radar;
      if(perf)state.performance=perf;
      if(alerts)state.alerts=alerts.alerts||[];
      renderFilters();renderLists();renderMarkets();renderRadar();renderPerformance();renderAlerts();renderCoverage();renderMarket();
      if(state.panel==="performance")loadPaper();
      const health = state.data?.dataHealth || {};
      const partialFailure=results.some(r=>r.status==="rejected");
      const status=partialFailure||health.warning||health.ok===false||!dash?"warn":health.ok===true?"ok":"pending";
      showHealth(health,status);
      const stamp=state.data?.updatedAt;
      const date=new Date(stamp);
      const formatted=stamp&&!Number.isNaN(date.valueOf())?date.toLocaleString(state.lang==="ar"?"ar-AE":"en-GB",{dateStyle:"medium",timeStyle:"short"}):stamp||"—";
      els.meta.textContent = `${state.lang==="ar"?"آخر تحديث":"Updated"}: ${formatted}${partialFailure?" · "+t("refreshFailed"):""}`;
      if(!dash&&!state.data){els.dashList.innerHTML=`<div class="notice">${t("refreshFailed")}</div>`;els.oppList.innerHTML=els.dashList.innerHTML;}
      if(partialFailure||health.warning)showToast(health.warning||t("refreshFailed"));
    } catch(err) {
      if(requestId===state.refreshId&&state.authenticated){showHealth(state.data?.dataHealth,"warn");els.meta.textContent=t("refreshFailed");showToast(t("refreshFailed"));}
    } finally {
      if(requestId===state.refreshId){state.loading=false;refreshButton.disabled=false;}
    }
  }

  async function loadAdmin() {
    try {
      const data = await fetchJson("/api/admin/overview");
      if(!state.authenticated)return;
      els.adminJson.textContent = displayText(JSON.stringify(data, null, 2));
      const fields=Object.entries(data||{}).filter(([,v])=>typeof v==="number"||typeof v==="boolean"||typeof v==="string");
      document.getElementById("admin-overview").innerHTML=fields.map(([key,value])=>`<article class="stat"><span>${escapeHtml(key)}</span><strong>${escapeHtml(value)}</strong></article>`).join("");
    } catch (err) {
      if(err.staleMarket)return;
      els.adminJson.textContent = displayText(err.message || err);
    }
  }

  // events
  els.loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    els.loginError.hidden = true;
    const submit=els.loginForm.querySelector("button[type=submit]");submit.disabled=true;
    try {
      await login(els.passwordInput.value || "");
      els.passwordInput.value = "";
      showToast(state.lang === "ar" ? "تم الدخول" : "Signed in");
    } catch (err) {
      els.loginError.textContent = err.message;
      els.loginError.hidden = false;
    } finally {submit.disabled=false;}
  });

  document.getElementById("logout-btn")?.addEventListener("click", () => logout());
  document.getElementById("perf-variant")?.addEventListener("change",e=>{state.paperVariant=e.target.value;state.paper=null;state.paperDay=null;loadPaper();});
  document.getElementById("perf-score")?.addEventListener("change",e=>{state.paperScore=e.target.value;renderPerformance();});
  document.getElementById("perf-reload")?.addEventListener("click", () => loadPaper());
  document.getElementById("perf-tick")?.addEventListener("click", () => paperAction("tick"));
  document.getElementById("perf-activate")?.addEventListener("click", () => paperAction("activate"));
  document.getElementById("perf-day")?.addEventListener("change", (e) => { state.paperDay = e.target.value; loadPaper(e.target.value); });
  document.getElementById("refresh-btn")?.addEventListener("click", () => refreshAll());
  document.getElementById("menu-toggle")?.addEventListener("click", openSidebar);
  els.backdrop?.addEventListener("click", closeSidebar);
  document.getElementById("modal-close")?.addEventListener("click", closeModal);
  els.modal?.addEventListener("click", (e) => {
    if (e.target === els.modal) closeModal();
  });

  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"){if(!els.modal.hidden)closeModal();else closeSidebar();}
    if(e.key==="Tab"&&!els.modal.hidden){e.preventDefault();document.getElementById("modal-close").focus();}
  });
  document.getElementById("symbol-search").addEventListener("input",e=>{state.query=e.target.value.trim().toUpperCase();renderLists();});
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
    renderCoverage();
    renderForex();
    setPanel(state.panel);
    const health=els.dataPill.dataset.health||"pending";showHealth(state.data?.dataHealth,health);
  });
  document.getElementById("view-cards")?.addEventListener("click", () => {
    state.view = "cards";
    localStorage.setItem("stmr_view", "cards");
    document.getElementById("view-cards").classList.add("active");
    document.getElementById("view-table").classList.remove("active");
    document.getElementById("view-cards").setAttribute("aria-pressed","true");document.getElementById("view-table").setAttribute("aria-pressed","false");
    renderLists();
  });
  document.getElementById("view-table")?.addEventListener("click", () => {
    state.view = "table";
    localStorage.setItem("stmr_view", "table");
    document.getElementById("view-table").classList.add("active");
    document.getElementById("view-cards").classList.remove("active");
    document.getElementById("view-table").setAttribute("aria-pressed","true");document.getElementById("view-cards").setAttribute("aria-pressed","false");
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
    if (open) openModal((open.dataset.full==="true"?(state.data?.opportunities||state.data?.strong||[]):filteredOpps())[Number(open.dataset.open)]);
  });

  els.assistantForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = els.assistantInput.value.trim();
    if (!q) return;
    if(!els.assistantLog.querySelector(".bubble")) els.assistantLog.textContent="";
    els.assistantLog.innerHTML += `<div class="bubble user">${escapeHtml(q)}</div>`;
    els.assistantInput.value = "";
    const submit=els.assistantForm.querySelector("button[type=submit]");submit.disabled=true;
    try {
      const res = await fetchJson("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, lang: state.lang }),
      });
      if(!state.authenticated)return;
      els.assistantLog.innerHTML += `<div class="bubble bot">${escapeHtml(res.answer || "—")}</div>`;
      els.assistantLog.scrollTop = els.assistantLog.scrollHeight;
    } catch (err) {
      if(state.authenticated)els.assistantLog.innerHTML += `<div class="bubble bot">${escapeHtml(err.message)}</div>`;
    }finally {submit.disabled=false;}
  });

  applyTheme();
  applyI18n();
  if (state.view === "table") {
    document.getElementById("view-table")?.classList.add("active");
    document.getElementById("view-cards")?.classList.remove("active");
  }
  document.getElementById("view-cards").setAttribute("aria-pressed",String(state.view==="cards"));
  document.getElementById("view-table").setAttribute("aria-pressed",String(state.view==="table"));
  checkSession();
  setInterval(() => {
    if (state.authenticated) refreshAll();
  }, REFRESH_MS);
})();
