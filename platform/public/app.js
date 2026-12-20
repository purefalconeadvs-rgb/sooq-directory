(() => {
  const REFRESH_MS = 5 * 60 * 1000;
  const I18N = {
    ar: {
      brand: "صفقات المتداولين الرابحة",
      openingPlatform: "جارٍ فتح المنصة…",
      dataConnection: "اتصال البيانات", connecting: "جارٍ الاتصال", marketOverview: "نظرة عامة على السوق", overviewPending: "تُعرض ملخصات السوق عند اكتمال تحديث البيانات.", marketAverage: "متوسط الحركة خلال 24 ساعة", searchSymbol: "ابحث عن عملة", allOpportunities: "جميع الفرص", technicalDetails: "التفاصيل التقنية", priceLevels: "مستويات الأسعار — ليست شموعاً تاريخية", currentPrice: "السعر الحالي", scoreGrade: "درجة الإشارة", risk: "المخاطر", sourceLive: "تم تحديث البيانات", sourceWarn: "تحذير في البيانات", refreshFailed: "تعذر تحديث البيانات", loading: "جارٍ تحميل البيانات…", noAlerts: "لا توجد تنبيهات حالياً", emptyOpps: "لا توجد فرص مطابقة للفلاتر الحالية.", emptyMarkets: "لا توجد بيانات أسعار متاحة.", emptyAssistant: "اكتب اسم العملة أو سؤالك لعرض تحليل البيانات المتوفرة.", scoreNote: "الدرجة تقيس قوة الإشارة ولا تمثل احتمال الربح. مستويات الدخول تخص المحاكاة فقط.",
      issuedUae: "صدور الإشارة بتوقيت الإمارات",
      comparisonTitle: "سجلات المقارنة بالقواعد السابقة · V2 وV1",
      comparisonNote: "هذا الأرشيف مغلق أمام الصفقات الجديدة. يخص اختيار اليوم والدرجة سجلات المقارنة فقط.",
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
      statActive: "دخول تجريبي في هذا المسح",
      statWait: "انتظار",
      statTop: "أعلى درجة دخول في المسح",
      statSource: "السوق",
      colSymbol: "الأصل",
      colSide: "الاتجاه",
      colEntry: "دخول",
      colStop: "وقف",
      colRR: "صافي العائد للمخاطرة", colTarget: "الهدف", selection: "حالة الفحص",
      colScore: "القوة",
      colPrice: "السعر",
      colVol: "الحجم",
      radarTitle: "رادار السوق الذكي",
      radarTop: "الإشارات وحالة الفحص",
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
      filterLong: "اتجاه صاعد",
      filterShort: "اتجاه هابط",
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
      dataConnection: "Data connection", connecting: "Connecting", marketOverview: "Market overview", overviewPending: "Market summaries appear after the data refresh.", marketAverage: "Average 24h change", searchSymbol: "Search assets", allOpportunities: "All opportunities", technicalDetails: "Technical details", priceLevels: "Price levels — not historical candles", currentPrice: "Current price", scoreGrade: "Signal score", risk: "Risk", sourceLive: "Data updated", sourceWarn: "Data warning", refreshFailed: "Refresh failed", loading: "Loading data…", noAlerts: "No alerts at the moment", emptyOpps: "No opportunities match the current filters.", emptyMarkets: "No market prices available.", emptyAssistant: "Enter an asset or question to analyze the available data.", scoreNote: "Scores measure signal strength. They do not predict win probability. Entry levels are for paper trading only.",
      issuedUae: "Signal issued (UAE)",
      comparisonTitle: "Legacy comparison journals · V2 and V1",
      comparisonNote: "This archive accepts no new positions. Date and score filters apply only to these journals.",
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
      statActive: "Paper entries this scan",
      statWait: "Waiting",
      statTop: "Top entry score this scan",
      statSource: "Market",
      colSymbol: "Symbol",
      colSide: "Side",
      colEntry: "Entry",
      colStop: "Stop",
      colRR: "Net reward / risk", colTarget: "Target", selection: "Screening",
      colScore: "Strength",
      colPrice: "Price",
      colVol: "Volume",
      radarTitle: "Smart market radar",
      radarTop: "Signals and screening",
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
      filterLong: "Bullish",
      filterShort: "Bearish",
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

  function fmt(n, digits = 6) {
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
      document.getElementById("v3").replaceChildren(); document.getElementById("dashboard-entries").replaceChildren();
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

  function signalRank(o) {
    if (isEntered(o)) return o.selection.qualifiedAtEntry === true ? 0 : 1;
    if (hasFill(o)) return 2;
    return o.selection?.status === "pending" ? 3 : 4;
  }
  function rankedOpportunities() {
    return [...(state.data?.opportunities || state.data?.strong || [])].sort((a,b) => signalRank(a) - signalRank(b));
  }
  function filteredOpps() {
    const list = rankedOpportunities();
    return list.filter((o) => {
      if (state.query && !String(o.symbol || "").toUpperCase().includes(state.query)) return false;
      if (state.filter === "all") return true;
      if (state.filter === "entered") return isEntered(o);
      if (state.filter === "qualified") return isEntered(o) && o.selection.qualifiedAtEntry === true;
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
      ["qualified", L("اجتازت التقييم عند الدخول", "Passed at entry")],
      ["entered", L("دخول تجريبي في المسح", "Paper entries in scan")],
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
    return Math.floor(Number(o.score) * 10000) / 100;
  }
  const gradeLabel = (o) => grade(o) == null ? "—" : String(grade(o)) + "/100";
  const rr = (v) => v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v).toFixed(2) : "—";
  const riskLabel = (v) => ({high: t("filterHigh"), medium: t("filterMed"), low: t("filterLow")}[v] || "—");
  const hasFill = o => ["LONG","SHORT"].includes(o.side) && ["entered", "closed"].includes(o.selection?.status)
    && [o.entryPrice, o.target, o.stopPrice].every(v => Number.isFinite(v) && v > 0);
  const isEntered = o => hasFill(o) && o.selection.status === "entered";
  function signalDirection(o) {
    if (!hasFill(o) && o.side === "LONG") return L("صاعد", "Bullish");
    if (!hasFill(o) && o.side === "SHORT") return L("هابط", "Bearish");
    return sideLabel(o.side);
  }
  function signalReference(o) {
    const known = Number.isFinite(o.signalPrice);
    return `<span class="signal-reference">${known ? L("سعر إغلاق الإشارة", "Signal close") : t("currentPrice")} <bdi dir="ltr">${fmt(known ? o.signalPrice : o.currentPrice)}</bdi></span>`;
  }
  function cardHtml(o, idx, full = false) {
    const score = grade(o), symbol = String(o.symbol || "—"), color = Number(o.change24h) > 0 ? "up" : Number(o.change24h) < 0 ? "down" : "";
    const levels = [[t("colEntry"), fmt(o.entryPrice), ""], [t("colTarget"), fmt(o.target), "profit"],
      [t("colStop"), fmt(o.stopPrice), "stop"], [t("colRR"), rr(o.riskReward), ""]];
    const levelCells = levels.map(([name, value, cls]) => `<div class="level-cell ${cls}"><span>${escapeHtml(name)}</span><div class="level-value">${value}</div></div>`).join("");
    return `<article class="card${hasFill(o) ? " filled-signal" : ""}">
      <div class="card-top">
        <div class="asset-identity"><span class="asset-icon" aria-hidden="true">${escapeHtml(symbol.replace(/USDT$/,"").slice(0,3))}</span><div><h3>${escapeHtml(symbol)}</h3><div class="meta-line">${escapeHtml("STMR")} · ${marketLabel()}</div></div></div>
        <span class="side ${hasFill(o) ? sideClass(o.side) : "candidate-side"}">${signalDirection(o)}</span>
      </div>
      <div class="signal-info">${selectionHtml(o)}<div class="meta-line">${issuedLine(o.issuedAt)}</div></div>
      <div class="asset-price"><div><div class="asset-price-label">${t("currentPrice")}</div><div class="price-amount">${fmt(o.currentPrice)}</div></div><span class="change-badge ${color}">${fmtPct(o.change24h)}</span></div>
      ${hasFill(o) ? `<div class="level-grid">${levelCells}</div>` : Number.isFinite(o.signalPrice) ? signalReference(o) : ""}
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
    const all = rankedOpportunities();
    const active = all.filter(isEntered);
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
          <td>${timeStamp(o.issuedAt)}</td>
          <td>${selectionHtml(o)}</td>
          <td class="${hasFill(o) ? sideClass(o.side) : "candidate-side"}">${signalDirection(o)}</td>
          ${hasFill(o) ? `<td class="mono">${fmt(o.entryPrice)}</td>
          <td class="mono">${fmt(o.target)}</td>
          <td class="mono">${fmt(o.stopPrice)}</td>
          <td class="mono">${rr(o.riskReward)}</td>` : `<td colspan="4">${signalReference(o)}</td>`}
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
    if (!r) {
      els.radarBias.textContent=t("loading");
      [els.radarTop,els.radarVol,els.radarMovers,els.heatmap].forEach(el => el.replaceChildren());
      document.getElementById("market-average").textContent = document.getElementById("market-bias").textContent = "—";
      document.getElementById("overview-summary").textContent = t("overviewPending");
      return;
    }
    const avg = document.getElementById("market-average");
    avg.textContent = fmtPct(r.avgChange24h);
    avg.classList.toggle("up", Number(r.avgChange24h)>0);
    avg.classList.toggle("down", Number(r.avgChange24h)<0);
    const bias = lbl({risk_on:["إقبال على المخاطرة","Risk on"], risk_off:["عزوف عن المخاطرة","Risk off"], neutral:["محايد","Neutral"]},r.marketBias);
    document.getElementById("market-bias").textContent = bias;
    document.getElementById("overview-summary").textContent = L("الأرقام تخص المسح الأخير. تتابع المحاكاة الصفقات المفتوحة من المسوحات السابقة حتى الإغلاق. راجع تقييم الإشارات في الأداء.", "These figures cover the latest scan. Earlier paper trades remain tracked until they close. See Performance for the signal assessment.");
    els.radarBias.textContent =
      state.lang === "ar"
        ? `حالة السوق: ${bias} · متوسط 24س ${fmtPct(r.avgChange24h)} · انتظار ${r.waitingCount ?? "—"}`
        : `Bias: ${bias} · avg 24h ${fmtPct(r.avgChange24h)} · waiting ${r.waitingCount ?? "—"}`;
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
    const mini = (arr, signal = false) =>
      (signal ? [...(arr || [])].sort((a,b)=>signalRank(a)-signalRank(b)) : (arr || []))
        .slice(0, 6)
        .map((o) => `<div class="radar-mini"><strong>${escapeHtml(o.symbol)}</strong><span class="mono ${Number(o.change24h)>0?"up":Number(o.change24h)<0?"down":""}">${fmtPct(o.change24h)}</span><span class="mono">${fmt(o.currentPrice ?? o.lastPrice)}</span>${signal ? `<div class="radar-screen">${selectionHtml(o)}</div><div class="meta-line">${issuedLine(o.issuedAt)}</div>` : ""}</div>`)
        .join("") || "—";
    els.radarTop.innerHTML = mini(r.topOpportunities, true);
    els.radarVol.innerHTML = mini(r.unusualVolume, true);
    els.radarMovers.innerHTML = mini(r.topMovers);
  }

  const L = (ar, en) => (state.lang === "ar" ? ar : en);
  const uaeClock = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai", day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  function dubaiTime(value) {
    if (value == null || value === "") return "—";
    const date = new Date(value);
    return Number.isNaN(date.valueOf()) ? "—" : uaeClock.format(date);
  }
  function timeStamp(value) {
    const text = dubaiTime(value);
    if (text === "—") return L("غير متاح", "Unavailable");
    return `<time dir="ltr" datetime="${new Date(value).toISOString()}">${text}</time>`;
  }
  const issuedLine = value => `${t("issuedUae")} ${timeStamp(value)}`;
  function tradeTimes(issuedAt, filledAt, exitAt, status) {
    const unfilled = status === "pending" || status === "expired";
    const fill = unfilled ? L("لم يتم", "Unfilled") : timeStamp(filledAt);
    const finalLabel = status === "expired" ? L("انتهاء الصلاحية", "Expired") : L("وقت الخروج", "Exit time");
    return `<div class="trade-times">
      <span>${issuedLine(issuedAt)}</span>
      <span>${L("وقت الدخول", "Fill time")} ${fill}</span>
      ${status === "closed" || status === "expired" ? `<span>${finalLabel} ${timeStamp(exitAt)}</span>` : ""}
    </div>`;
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
    fill: ["دخول (محاكاة)", "Fill (simulated)"], partial: ["خروج جزئي", "Partial close"], sl: ["وقف الخسارة", "Stop loss"],
    expire: ["انتهاء دون دخول", "Expired"], time_exit: ["خروج بانتهاء الصلاحية", "Time exit"], gap: ["فجوة بيانات", "Data gap"],
  };
  const lbl = (map, k) => (map[k] ? L(map[k][0], map[k][1]) : k || "—");

  function renderPerformance() {
    const p = state.paper;
    const legacy = state.performance;
    if (!p) {
      // Fallback to the backwards-compatible /api/performance summary.
      document.getElementById("perf-trades").replaceChildren();
      document.getElementById("perf-rates").replaceChildren();
      document.getElementById("perf-assumptions").replaceChildren();
      els.perfCards.replaceChildren();
      els.perfNote.textContent = "";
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
    const variants=document.getElementById("perf-variant").options;
    variants[0].text=L("V2 — مخاطرة محدودة (تجربة)","V2 — bounded risk experiment");
    variants[1].text=L("V2 — نفس الإشارات بحجم ثابت","V2 — same signals, fixed size");
    variants[2].text=L("V1 — السجل السابق؛ متابعة فقط","V1 — previous journal; exits only");

    const statusLines = [
      p.variant==="risk" ? L("تجربة V2: ميزانية افتراضية مشتركة 10,000$؛ مخاطرة مخططة حتى 20$ للصفقة و100$ إجمالاً؛ الفجوات قد تتجاوزها. دخول 80 فأعلى فقط. ليست نتائج مثبتة.","V2 experiment: shared virtual $10,000 budget; planned risk up to $20 per trade / $100 total; gaps can exceed it. Entry score 80+. Unproven results.") : p.variant==="control" ? L("مقارنة: نفس إشارات V2 بحجم 1000$ ثابت؛ ليست محفظة مقيدة بنفس رأس المال.","Control: same V2 signals at fixed $1,000 size; not an equally capital-constrained portfolio.") : L("السجل السابق محفوظ؛ لا إشارات جديدة، وتستمر متابعة المفتوحة حتى الخروج.","Previous journal preserved; no new entries; open positions continue to exit."),
      `<strong>${tr.activated ? L("بداية السجل", "Journal started") + " " + escapeHtml(dubaiTime(tr.activatedAt)) + " " + L("(توقيت الإمارات)", "(UAE)") : L("لا توجد نتائج لهذه النسخة.", "No results for this version.")}</strong>`,
      `${L("البيئة", "Environment")}: <span class="mono">${escapeHtml(p.deployContext || p.env)}</span> · ${L("آخر فحص", "Last monitor tick")}: ${escapeHtml(dubaiTime(tr.lastTickAt))} · ${L("الحالة", "Status")}: <span class="mono">${escapeHtml(tr.lastTickStatus || "—")}</span>`,
      `${L("آخر مسح للإشارات", "Last signal scan")}: ${escapeHtml(dubaiTime(tr.lastScanAt))} · ${L("آخر شمعة سوق مرصودة", "Last market candle observed")}: ${escapeHtml(dubaiTime(tr.lastMarketObservationAt))} · ${L("صفقات قيد المتابعة", "Tracked trades")}: ${escapeHtml(tr.liveTrades ?? 0)}${tr.staleLiveTrades ? ` · <span class="down">${L("بيانات متأخرة", "stale")}: ${escapeHtml(tr.staleLiveTrades)}</span>` : ""}`,
      tr.lastTickError ? `<span class="down">${L("خطأ", "Error")}: ${escapeHtml(tr.lastTickError)}</span>` : "",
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
      card(L("وقف الخسارة", "Stop losses"), c.sl ?? 0),
    ].join("");
    const r = d.rates || {};
    const net = pnl.realizedNetUsd, gross = pnl.realizedGrossUsd, unr = pnl.unrealizedGrossUsd;
    document.getElementById("perf-rates").innerHTML = [
      card(L("نسبة ربح المغلقة (التي دخلت فقط)", "Win rate (closed entered only)"), rateText(r.winRateClosed)),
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

    const trades = (p.trades || []).filter(t=>state.paperScore!=="80"||t.score>=.8);
    document.getElementById("perf-trades").innerHTML = trades.length
      ? trades.map((t) => {
          const evs = (t.events || []).map((e) => `<li><span class="mono">${escapeHtml(dubaiTime(e.at))}</span> · <strong>${escapeHtml(lbl(EVENT_LABEL, /^tp[123]$/.test(e.type) ? "partial" : e.type))}</strong>${e.price != null ? ` @ <span class="mono">${fmt(e.price)}</span>` : ""}${e.fraction != null && e.type !== "fill" ? ` · ${(e.fraction * 100).toFixed(0)}%` : ""}${e.netPct != null ? ` · ${L("صافي", "net")} <span class="mono">${signed(e.netPct, 3, "%")}</span>` : ""}${e.resolution ? ` · <span class="muted mono">${escapeHtml(e.resolution)}</span>` : ""}${e.type === "gap" && e.detail?.missingMinutes ? ` · ${escapeHtml(e.detail.missingMinutes)} ${L("دقيقة", "min")}` : ""}</li>`).join("");
          const res = t.status === "open" ? `${L("غير محقق", "unrealized")} ${signed(t.unrealizedGrossPct, 2, "%")}` : `${L("صافي محقق", "net realized")} ${signed(t.realizedNetPct, 2, "%")}`;
          return `<article class="paper-trade">
            <header><strong>${escapeHtml(t.symbol)}</strong>${assessmentBadge(false)}<span class="side-tag ${sideClass(t.side)}">${escapeHtml(sideLabel(t.side))}</span><span class="status-tag status-${escapeHtml(t.status)}">${escapeHtml(lbl(STATUS_LABEL, t.status))}${t.outcome ? " · " + escapeHtml(lbl(OUTCOME_LABEL, t.outcome)) : ""}</span>${t.ambiguous ? `<span class="status-tag warn">${L("ترتيب غامض", "ambiguous")}</span>` : ""}${t.gapMinutes ? `<span class="status-tag warn">${L("فجوة", "gap")} ${escapeHtml(t.gapMinutes)}m</span>` : ""}${t.isTest ? `<span class="status-tag warn">TEST</span>` : ""}</header>
            ${tradeTimes(t.issuedAt, t.filledAt, t.exitAt, t.status)}
            <div class="meta-line">${L("الحجم التجريبي","Simulated size")}: ${fmt(t.assumptions?.notionalUsd)}$ · ${L("الدرجة","Score")}: ${gradeLabel(t)}</div><div class="paper-levels mono"><span>${L("دخول", "Entry")} ${fmt(t.entry)}</span><span>SL ${fmt(t.stop)}</span><span>${L("قواعد خروج سابقة", "Legacy exits")}</span></div>
            <div class="meta-line">${L("التفعيل", "Activated")}: ${escapeHtml(dubaiTime(t.activatedAt))} · ${L("الصلاحية حتى", "Expires")}: ${escapeHtml(dubaiTime(t.expiresAt))} · ${escapeHtml(res)}</div>
            <details><summary>${L("سجل الأحداث", "Event trail")} (${(t.events || []).length})</summary><ul class="event-trail">${evs || `<li class="muted">${L("لا أحداث بعد — لم تصل الأسعار لأي مستوى.", "No events yet — price has not reached any level.")}</li>`}</ul>
            <p class="muted mono">${escapeHtml(t.source)} · ${escapeHtml(t.marketType)} · ${L("بيانات الإشارة", "signal data")} ${escapeHtml(dubaiTime(t.signalDataAt))} · ${L("مرصود حتى", "observed through")} ${escapeHtml(dubaiTime(t.observedThrough))} · id ${escapeHtml(String(t.signalId))}</p></details>
          </article>`;
        }).join("")
      : `<div class="notice">${tr.activated ? L("لا توجد صفقات تجريبية لهذا اليوم بعد.", "No paper trades for this day yet.") : L("لا توجد نتائج لهذه النسخة.", "No results for this version.")}</div>`;
    const as = p.assumptions || {};
    document.getElementById("perf-assumptions").innerHTML = ["sizing", "entry", "stop", "expiry", "ambiguity", "fees", "short", "dataSource"]
      .filter((k) => as[k])
      .map((k) => `<li><strong>${escapeHtml(k)}</strong>: ${escapeHtml(as[k])}</li>`)
      .join("") + `<li><strong>notional</strong>: ${escapeHtml(as.notionalUsd)} USD · <strong>fee/side</strong>: ${escapeHtml(as.feePctPerSide)}%</li>`;
  }

  const ruleLabel = version => !version || version === "legacy" ? L("قبل ترقيم القواعد", "Unversioned") : escapeHtml(version);
  const amount = value => Number.isFinite(value) ? `<bdi dir="ltr">${signed(value, 2, "$")}</bdi>` : "—";
  const netColor = value => value > 0 ? "up" : value < 0 ? "down" : "";

  function rulesBreakdown(rows) {
    if (!rows?.length) return "";
    return `<h3>${L("أداء كل نسخة من قواعد الدخول", "Performance by entry rules")}</h3>
      <div class="rule-grid">${rows.map(row => `
        <section class="rule-summary">
          <header><strong>${ruleLabel(row.rules)}</strong><span class="muted">${L("مفتوحة", "Open")} ${escapeHtml(row.open)}</span></header>
          <div>${L("صافي المغلقة", "Closed net")} <strong class="${netColor(row.net)}">${row.count ? amount(row.net) : "—"}</strong></div>
          <div class="muted">${L("مغلقة", "Closed")} ${escapeHtml(row.count)} · ${L("رابحة", "Winners")} ${escapeHtml(row.wins)}</div>
        </section>`).join("")}</div>`;
  }

  const currentVersion = market => market === "futures" ? "F9" : "S9";
  const isCurrentTrade = trade => trade.rules === currentVersion(trade.market) && trade.targets?.length === 1;
  const assessmentLabel = passed => passed === true
    ? L("اجتازت التقييم التجريبي", "Passed the paper assessment") : L("تجربة فقط", "Paper only");
  const assessmentBadge = passed => `<span title="${L("حالة التقييم عند الدخول", "Assessment at entry")}" class="assessment-badge${passed === true ? " assessed" : ""}">${assessmentLabel(passed)}</span>`;
  const exitReasons = {stop: ["تفعيل الوقف", "Stop triggered"], target: ["تحقق الهدف", "Target reached"], time: ["انتهاء المدة", "Time limit"]};
  function v3Trade(trade) {
    const single = trade.targets?.length === 1;
    const current = isCurrentTrade(trade);
    const score = Number.isFinite(trade.rawScore) ? gradeLabel({score:trade.rawScore})
      : Number.isFinite(trade.score) ? trade.score + "/100" : "—";
    const floating = (trade.side === "LONG" ? 1 : -1) * trade.size * trade.left * (trade.mark / trade.price - 1);
    const status = trade.exit != null ? "closed" : "open";
    const books = trade.depth?.books;
    const hasBooks = Array.isArray(books) && books.length > 0;
    const maxSpread = hasBooks && books.every(book => Number.isFinite(book.spreadBps))
      ? Math.max(...books.map(book => book.spreadBps)) : null;
    const depthNote = hasBooks ? `
      <span>${L("دفاتر الأوامر المفحوصة عند الدخول", "Order books checked at entry")} ${books.length}</span>
      ${maxSpread != null ? `<span>${L("أوسع فرق بين العرض والطلب", "Widest bid–ask spread")} ${maxSpread.toFixed(2)} ${L("نقطة أساس", "bps")}</span>` : ""}` : "";
    return `<article class="paper-trade">
      <header>
        <strong dir="ltr">${escapeHtml(trade.symbol)}</strong>
        ${assessmentBadge(trade.qualifiedAtEntry)}
        <span class="side-tag ${sideClass(trade.side)}">${sideLabel(trade.side)}</span>
        <span class="status-tag status-${status}">${lbl(STATUS_LABEL, status)}</span>
        <span>${ruleLabel(trade.rules)}</span>
        ${current ? "" : `<span class="muted">${single ? L("هدف واحد سابق", "Earlier single target") : L("خروج جزئي بالقواعد السابقة", "Legacy partial exits")}</span>`}
        <bdi dir="ltr">${score}</bdi>
        <strong class="row-net ${netColor(trade.net)}">${L("الصافي المحقق", "Realized net")} ${amount(trade.net)}</strong>
      </header>
      ${tradeTimes(trade.issuedAt, trade.start, trade.exit, status)}
      ${current && trade.analysis ? `<details class="entry-analysis" data-entry="${escapeHtml(trade.symbol)}-${escapeHtml(trade.start)}">
        <summary>${L("التحليل عند الدخول", "Analysis at entry")}${analysisStrip(trade.analysis)}</summary>
        ${analysisDetail(trade.analysis)}
      </details>` : ""}
      ${trade.entryMinuteUncertain ? `<p class="journal-warning entry-warning">${L("تعذّر التحقق من تسلسل الأسعار خلال دقيقة الدخول. قد يتأثر توقيت الخروج أو صافي النتيجة.", "The price sequence during the entry minute is uncertain. This may affect the exit time or result.")}</p>` : ""}
      <div class="trade-facts">
        <span>${L("سعر الدخول", "Fill price")} ${fmt(trade.price)}</span>
        ${trade.initialStop != null && trade.initialStop !== trade.stop ? `<span>${L("الوقف الأولي","Initial SL")} ${fmt(trade.initialStop)}</span>` : ""}
        ${single ? `<span class="up">${t("colTarget")} <bdi>${fmt(trade.targets[0])}</bdi></span>` : ""}
        <span class="down">${t("colStop")} <bdi>${fmt(trade.stop)}</bdi></span>
        ${status === "closed" && Number.isFinite(trade.exitPrice) ? `<span>${L("سعر الخروج", "Exit fill")} <bdi>${fmt(trade.exitPrice)}</bdi></span>` : ""}
        ${status === "closed"
          ? `<span>${L("سبب الخروج", "Exit reason")} · ${escapeHtml(lbl(exitReasons, trade.why))}</span>`
          : Number.isFinite(floating) ? `<span>${L("الربح أو الخسارة غير المحققة قبل تكاليف الخروج", "Unrealized P/L before exit costs")} ${amount(floating)}</span>` : ""}
        ${single && Number.isFinite(trade.netR) ? `<span>${t("colRR")} <bdi dir="ltr">${trade.netR.toFixed(2)}×</bdi></span>` : ""}
      </div>
      <details class="execution-details"><summary>${L("تفاصيل التنفيذ والتكاليف", "Execution and costs")}</summary>
      <div class="trade-facts">
        ${Number.isFinite(trade.entryDelayMs) ? `<span class="entry-delay">${L("من إغلاق الشمعة إلى الدخول", "Candle close to fill")} <bdi dir="ltr">${(trade.entryDelayMs/1000).toFixed(1)}</bdi> ${L("ثانية", "s")}</span>` : ""}
        ${(current || trade.rules === "F7") && trade.market === "futures" ? `<span class="exhaustion-note">${L("اختبار تجنّب مطاردة السعر", "No-chasing test")} · ${trade.exhaustion === true ? L("كانت ستُستبعد", "Would be excluded") : trade.exhaustion === false ? L("كانت ستبقى", "Would be kept") : L("غير محسوم", "Unknown")}</span>` : ""}
        ${depthNote}
        ${single && Number.isFinite(trade.plannedLoss) ? `<span>${L("المخاطرة المخططة قبل التمويل والفجوات", "Planned risk before funding and gaps")} <bdi dir="ltr">$${trade.plannedLoss.toFixed(2)}</bdi></span>` : ""}
        <span>${L("حجم الصفقة", "Initial size")} <bdi dir="ltr">$${fmt(trade.size, 2)}</bdi></span>
        <span>${L("الرافعة", "Leverage")} <bdi dir="ltr">${escapeHtml(trade.leverage)}×</bdi></span>
        <span>${L("الرسوم", "Fees")} <bdi dir="ltr">$${Number(trade.fees).toFixed(2)}</bdi></span>
        ${trade.market === "futures" ? `<span>${L("التمويل", "Funding")} ${amount(trade.funding)}</span>` : ""}
      </div></details>
    </article>`;
  }

  const analysisLayers = {
    technical:["فني","Technical"], candles:["شموع","Candles"], fundamental:["أساسي","Fundamentals"]
  };
  const analysisStates = {
    pass:["اجتاز","Pass"], neutral:["محايد","Neutral"], conflict:["متعارض","Conflict"], unavailable:["غير متاح","Unavailable"]
  };
  const analysisReasons = {
    aligned:["الاتجاه يدعم الإشارة","Trend supports the signal"],
    weak_trend:["قوة الاتجاه غير كافية","Trend strength is too low"],
    mixed_trend:["الاتجاهات غير متفقة بين الأطر الزمنية","Trends differ across timeframes"],
    opposing_trend:["الاتجاه يعاكس الإشارة","Trend opposes the signal"],
    no_direction:["لا يوجد اتجاه محدد للفحص","No direction to evaluate"],
    bad_candles:["بيانات الشموع غير كافية أو غير صالحة","Insufficient or invalid candle data"],
    supporting_pattern:["نموذج شموع يدعم الاتجاه","Pattern supports the trend"],
    continuation:["الشموع تؤكد استمرار الاتجاه","Candles confirm continuation"],
    conflicting_pattern:["نموذج شموع يعاكس الاتجاه","Pattern opposes the trend"],
    indecision:["الشموع تشير إلى تردد","Candles show indecision"],
    no_confirmation:["لم تؤكد الشموع الاتجاه","Candles did not confirm the trend"],
    network_ok:["اجتاز فحص مخاطر الشبكة","Passed the network risk check"],
    network_weak:["تراجع نشاط الشبكة يعارض الشراء","Weak network activity conflicts with a long"],
    network_strong:["نمو نشاط الشبكة يعارض البيع","Strong network activity conflicts with a short"],
    dilution:["نمو المعروض تجاوز حد الشراء","Supply growth exceeds the long entry limit"],
    small_cap:["القيمة السوقية دون الحد","Market cap is below the threshold"],
    float_low:["نسبة المعروض المتداول دون الحد","Circulating share is below the threshold"],
    supply_ok:["اجتاز فحص مخاطر المعروض","Passed the supply risk check"],
    unavailable:["تعذّر الحصول على البيانات","Data unavailable"],
    stale:["انتهت صلاحية البيانات","Data is out of date"],
    mismatch:["تعذّر مطابقة بيانات الأصل","Asset data could not be matched"]
  };
  const patternNames = {
    bullish_engulfing:["ابتلاع شرائي","Bullish engulfing"], bearish_engulfing:["ابتلاع بيعي","Bearish engulfing"],
    hammer:["المطرقة","Hammer"], shooting_star:["الشهاب","Shooting star"],
    morning_star:["نجمة الصباح","Morning star"], evening_star:["نجمة المساء","Evening star"],
    doji:["دوجي","Doji"], bullish_marubozu:["ماروبوزو صاعد","Bullish marubozu"],
    bearish_marubozu:["ماروبوزو هابط","Bearish marubozu"]
  };
  const trendNames = {LONG:["صاعد","Bullish"],SHORT:["هابط","Bearish"],FLAT:["عرضي","Flat"]};
  const analysisState = status => Object.hasOwn(analysisStates,status) ? status : "unavailable";
  const analysisLabel = status => L(...analysisStates[analysisState(status)]);
  const analysisName = (names,key) => Object.hasOwn(names,key) ? L(...names[key]) : "—";
  const analysisPair = (name,value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;

  function analysisStrip(analysis) {
    const layers = Object.entries(analysisLayers).map(([key,label]) => {
      const status = analysisState(analysis?.[key]?.status);
      return `<span class="analysis-chip" data-layer="${key}" data-status="${status}">
        <span>${L(...label)}</span><strong>${analysisLabel(status)}</strong></span>`;
    });
    return `<span class="analysis-strip" role="group" aria-label="${L("نتائج التحليل","Analysis checks")}">${layers.join("")}</span>`;
  }

  function analysisDetail(analysis,atEntry=false) {
    const {technical:tech,candles,fundamental} = analysis || {};
    const trend = key => analysisName(trendNames,tech?.[key]);
    const strength = key => Number.isFinite(tech?.[key]) ? `<bdi dir="ltr">${tech[key].toFixed(2)}</bdi>` : "—";
    const patterns = arr => !Array.isArray(arr) || candles?.status === "unavailable" ? "—" :
      arr.map(name=>analysisName(patternNames,name)).join(L("، ",", ")) || L("لا نموذج","No pattern");
    const block = (key,heading,fields) => {
      const layer = analysis?.[key], status = analysisState(layer?.status);
      const reason = analysisName(analysisReasons,layer?.reason);
      return `<section class="analysis-block" data-layer="${key}" data-status="${status}">
        <header><strong>${heading}</strong><span>${analysisLabel(status)}</span></header>
        ${reason !== "—" ? `<p>${reason}</p>` : ""}
        ${fields ? `<dl>${fields}</dl>` : ""}
        ${key==="technical" && status!=="unavailable" ? `<p class="analysis-note">${L("يقيس ADX قوة الاتجاه على إطار الساعة. يلزم بلوغ 20 وتوافق مؤشري الاتجاه مع الإشارة.", "Hourly ADX measures trend strength. It must reach 20, and directional indicators must support the signal.")}</p>` : ""}
        ${key==="fundamental" ? `<p class="analysis-note">${fundamentalNote(layer?.kind)}</p>` : ""}
      </section>`;
    };
    const techFields = [
      analysisPair(L("15 دقيقة","15 min"),trend("trend15m")),
      analysisPair(L("ساعة","1 hour"),trend("trend1h")),
      analysisPair(L("4 ساعات","4 hours"),trend("trend4h")),
      ...[["ADX","adx"],["+DI","plusDI"],["−DI","minusDI"]].map(([name,key])=>analysisPair(`<bdi dir="ltr">${name}</bdi>`,strength(key))),
    ].join("");
    const candleFields = [
      analysisPair(L("آخر 15 دقيقة","Latest 15 min"),patterns(candles?.patterns)),
      analysisPair(L("الـ15 دقيقة السابقة","Previous 15 min"),patterns(candles?.previousPatterns)),
      analysisPair(L("آخر ساعة","Latest hour"),patterns(candles?.hourPatterns)),
    ].join("");
    return `<div class="analysis-detail">
      <header><strong>${atEntry ? L("نتيجة الفحوص عند الدخول","Checks at entry") : L("نتيجة الفحوص الثلاثة","Combined checks")}</strong>
        <span data-status="${analysisState(analysis?.status)}">${analysisLabel(analysis?.status)}</span>
      </header>
      ${block("technical",L("التحليل الفني","Technical analysis"),techFields)}
      ${block("candles",L("الشموع اليابانية","Japanese candlesticks"),candleFields)}
      ${block("fundamental",L("التحليل الأساسي","Fundamental analysis"),fundamentalFields(fundamental))}
    </div>`;
  }

  function fundamentalFields(f) {
    const pct = (v,change=true) => Number.isFinite(v) ? `<bdi dir="ltr">${change && v>0 ? "+" : ""}${v.toFixed(2)}%</bdi>` : "—";
    const cap = Number.isFinite(f?.marketCapUsd)
      ? `<bdi dir="ltr">$${f.marketCapUsd.toLocaleString("en-US",{maximumFractionDigits:0})}</bdi>` : "—";
    const data = [];
    if (f?.kind === "network" || f?.kind === "supply") {
      data.push(analysisPair(L("القيمة السوقية","Market cap"),cap));
      if (f.kind === "network") {
        data.push(analysisPair(L("تغيّر العناوين النشطة","Active address change"),pct(f.activityPct)),
          analysisPair(L("تغيّر عدد المعاملات","Transaction count change"),pct(f.txPct)),
          analysisPair(L("تغيّر المعروض خلال 30 يومًا","30-day supply change"),pct(f.supplyChangePct)));
      } else {
        data.push(analysisPair(L("المتداول من إجمالي المعروض","Circulating share of total supply"),pct(f.circulatingPct,false)));
      }
    }
    data.push(analysisPair(f?.kind === "network" ? L("بداية يوم البيانات بتوقيت الإمارات","Data day starts (UAE)") : L("توقيت البيانات في الإمارات","Data as of (UAE)"),timeStamp(f?.asOf)));
    return data.join("");
  }

  function fundamentalNote(kind) {
    if (kind==="network") return L("نقارن نشاط 7 أيام بالـ28 يومًا السابقة. التوقيت بداية آخر يوم محسوب، وننتظر يومًا إضافيًا بعد إغلاقه حتى تكتمل البيانات. القيمة السوقية محسوبة على إجمالي المعروض الحالي.", "We compare 7 days of activity with the preceding 28 days. Time marks the start of the last day used, with an extra day after close for processing. Valuation uses current total supply.");
    if (kind==="supply") return L("يفحص المعروض والقيمة السوقية لتقدير المخاطر فقط، ولا يتنبأ باتجاه السعر.", "Market cap and circulating share screen for risk only. They do not forecast price direction.");
    return L("لا تدخل المحاكاة عند نقص البيانات الأساسية.", "Missing fundamental data blocks paper entry.");
  }

  function analysisStats(stats,compact = false) {
    if (!stats || !Number.isInteger(stats.total)) return "";
    const value = key => `<bdi data-stat="${key}">${Number.isInteger(stats[key]) ? stats[key] : "—"}</bdi>`;
    const scope = L("إشارات باتجاه محدد ودرجة 80 فأعلى في آخر مسح","Directional signals scoring 80 or higher in the latest scan");
    const passed = L("اجتازت الفحوص الثلاثة","Passed all three checks");
    const summary = stats.total > 0
      ? `<strong>${passed}</strong><bdi class="mono" dir="ltr">${value("aligned")}/${value("total")}</bdi><span>${scope}</span>`
      : `<strong>${scope}</strong><bdi class="mono">${value("total")}</bdi><span>${passed} · ${value("aligned")}</span>`;
    return `<section class="analysis-stats">
      <div>${summary}</div>
      ${compact ? "" : `<dl>
        ${analysisPair(L("بيانات مكتملة","Complete data"),value("complete"))}
        ${analysisPair(L("بيانات ناقصة","Missing data"),value("missing"))}
        ${analysisPair(L("اجتازت الفني","Technical passes"),value("technical"))}
        ${analysisPair(L("اجتازت الشموع","Candle passes"),value("candles"))}
        ${analysisPair(L("اجتازت الأساسي","Fundamental passes"),value("fundamental"))}
      </dl>
      <p class="muted">${L("تُفحص شروط الدخول الأخرى بشكل منفصل. قد تتوافق التحليلات من دون فتح صفقة.", "Additional entry checks apply. Agreement alone does not open a trade.")}</p>`}
    </section>`;
  }

  function screeningReason(reason) {
    const labels = {
      technical: ["لم يتأكد الاتجاه الفني", "Technical trend unconfirmed"], candles: ["لا تأكيد من الشموع", "Candles did not confirm"],
      fundamental: ["لم يجتز الفحص الأساسي", "Fundamental check failed"], fundamental_missing: ["البيانات الأساسية ناقصة", "Missing fundamental data"],
      late: ["تأخر الدخول", "Late entry"], invalidated: ["فقدت الإشارة شروطها قبل الدخول", "Signal invalidated before entry"],
      history_missing: ["سجل الأسعار غير مكتمل", "Incomplete price history"], duplicate: ["إشارة مكررة", "Duplicate signal"],
      unsynced: ["اختلاف توقيت البيانات", "Unsynchronised data"],
      market: ["اتجاه السوق", "Market direction"], liquidity: ["السيولة أو التذبذب", "Liquidity or volatility"],
      flow: ["ضغط التداول", "Trade flow"], resistance: ["زخم أو مقاومة", "Momentum or resistance"],
      retest: ["تأكيد الكسر", "Breakdown check"], funding: ["التمويل", "Funding"], oi: ["العقود المفتوحة", "Open interest"],
      same_wave: ["تكرار الاتجاه في الشمعة", "Same direction in one candle"],
      net_reward: ["الهدف بعيد بعد التكاليف", "Target too far after costs"], levels: ["ابتعاد السعر أو مستويات الصفقة", "Price drift or levels"],
      score: ["الدرجة دون الحد الأدنى", "Below minimum score"], stale: ["سعر قديم", "Stale price"],
      quote: ["عملة تسعير غير مدعومة", "Unsupported quote"], unsupported: ["زوج غير مدعوم", "Unsupported pair"], cooldown: ["فترة الانتظار", "Cooldown"], invalid_signal: ["إشارة غير صالحة", "Invalid signal"],
      paused: ["توقف مؤقت", "Entries paused"], capacity: ["حد الصفقات المفتوحة", "Open trade limit"],
      risk: ["حدود المخاطر", "Risk limits"], depth: ["دفاتر الأوامر أو عمقها", "Order book or depth"],
      confirmation: ["توافق المصادر", "Source agreement"], offline: ["البيانات غير متاحة", "Data unavailable"]
    };
    const code = String(reason || "");
    const key = code.startsWith("depth_") ? "depth" : code.startsWith("confirmation_") ? "confirmation" : code;
    return Object.hasOwn(labels, key) ? L(...labels[key]) : L("شروط الدخول", "Entry requirements");
  }

  function selectionInfo(o) {
    const decision = o.selection;
    const labels = {
      entered: L("دخول تجريبي", "Simulated entry"),
      closed: L("صفقة تجريبية مغلقة", "Simulated trade closed"),
      pending: L("بانتظار الفحص", "Awaiting review"),
      rejected: L("مستبعدة", "Rejected")
    };
    if (!decision || !Object.hasOwn(labels, decision.status) ||
        (["entered", "closed"].includes(decision.status) && !hasFill(o))) {
      return {status:"candidate", label:["LONG", "SHORT"].includes(o.side) ? L("فرصة أولية", "Candidate") : L("دون دخول", "No entry")};
    }
    const reason = decision.status === "rejected" && decision.reason ? " · " + screeningReason(decision.reason) : "";
    return {status:decision.status, label:labels[decision.status] + reason};
  }

  function selectionHtml(o) {
    const {status, label} = selectionInfo(o);
    return `<div class="signal-assessment"><span class="selection selection-${status}">${escapeHtml(label)}</span>${hasFill(o) ? assessmentBadge(o.selection.qualifiedAtEntry) : ""}</div>${analysisStrip(o.analysis)}${o.selection?.at ? `<div class="meta-line">${L("القرار بتوقيت الإمارات", "Decision (UAE)")} ${timeStamp(o.selection.at)}</div>` : ""}`;
  }

  function screeningSummary(skipped) {
    const totals = new Map();
    for(const [reason,n] of Object.entries(skipped || {})){
      const label = screeningReason(reason);
      totals.set(label,(totals.get(label)||0)+Number(n));
    }
    if(!totals.size) return "";
    return `<p class="muted">${L("أسباب الاستبعاد في آخر دورة","Exclusions in the last scan")} · ${[...totals].map(([label,n])=>label+" ("+n+")").join(" · ")}</p>`;
  }

  function assessmentReason(row) {
    const labels = {
      sample: ["العينة غير مكتملة", "Collecting trades"],
      uncertain: ["توقيت دخول غير مؤكد", "Uncertain entry timing"],
      net: ["صافي العينة غير موجب", "Sample net is not positive"],
      outlier: ["النتيجة تعتمد على أفضل صفقة", "Result depends on the best trade"],
      fills: ["بيانات التنفيذ ناقصة", "Missing fill data"],
      costs: ["الربح لا يغطي تكلفة التنفيذ الإضافية", "Insufficient net after extra costs"],
      unstable: ["الربح غير ثابت بين النصفين", "Inconsistent across both halves"],
    };
    if (row.qualified === true) return L("اجتاز الاختبار الداخلي", "Passed internal test");
    return Object.hasOwn(labels,row.reason) ? L(...labels[row.reason]) : L("لم يجتز التقييم", "Assessment pending");
  }

  function evidenceView(report, market, compact = false) {
    const title = L("تقييم الإشارات", "Signal assessment");
    const sides = market === "spot" ? ["LONG"] : ["LONG","SHORT"];
    const rows = sides.map(side => {
      const row = report.evidence?.find(x => x.side === side);
      const label = sideLabel(side);
      if (!row || !Number.isInteger(row.n) || !(row.minimum > 0))
        return `<div class="muted">${label} · ${L("التقييم غير متاح", "Assessment unavailable")}</div>`;
      const status = assessmentReason(row);
      const sample = `<bdi class="sample-count" dir="ltr">${row.n}/${row.minimum}</bdi>`;
      const tag = `<span class="sample-status${row.qualified === true ? " assessed" : ""}">${status}</span>`;
      if (compact) return `<div class="evidence-brief" data-side="${side}"><strong>${label}</strong>${sample}${tag}</div>`;
      const total = (caption,value,show = true) => {
        const known = row.n > 0 && show && Number.isFinite(value);
        return `<div><dt>${caption}</dt><dd class="${known ? netColor(value) : ""}">${known ? amount(value) : "—"}</dd></div>`;
      };
      return `<article class="evidence-side" data-side="${side}">
        <header><strong>${label}</strong>${tag}${sample}</header>
        <progress value="${row.n}" max="${row.minimum}" aria-label="${label} · ${L("حجم العينة", "Sample size")}"></progress>
        ${row.n > 0 ? `<dl class="evidence-stats">
          ${total(L("صافي العينة", "Sample net"),row.net)}
          ${total(L("دون أفضل صفقة", "Excluding best trade"),row.withoutBest,row.n > 1)}
          ${total(L("النصف الأول", "First half"),row.firstHalf,row.n > 1)}
          ${total(L("النصف الثاني", "Second half"),row.secondHalf,row.n > 1)}
          ${total(L("الصافي بعد تكلفة إضافية", "Net after extra costs"),row.stressedNet)}
        </dl>
        <p class="muted">${L("صفقات رابحة", "Profitable trades")} ${escapeHtml(row.wins)} · ${L("صفقات غير مؤكدة", "Uncertain trades")} ${escapeHtml(row.uncertain)}</p>`
        : `<p class="muted">${L("بانتظار أول إغلاق بهذا الاتجاه.", "Awaiting the first close on this side.")}</p>`}
      </article>`;
    }).join("");
    if (compact) return `<div class="evidence-strip">
      <button type="button" class="evidence-link">${title} <span aria-hidden="true">${L("←","→")}</span></button>
      ${rows}
    </div>`;
    return `<section class="evidence-panel">
      <h3>${title} · <bdi>${currentVersion(market)}</bdi></h3>
      <p class="muted">${L("يُقيَّم كل اتجاه على آخر 30 صفقة محاكاة مغلقة في هذا السوق والإصدار. تحتفظ كل صفقة بحالة التقييم عند دخولها.", "Each side uses the latest 30 closed paper trades for this market and version. Each trade keeps its assessment at entry.")}</p>
      <div class="evidence-sides">${rows}</div>
      <details class="execution-details"><summary>${L("شروط اجتياز التقييم", "How the assessment works")}</summary>
        <p class="muted">${L("تحتاج العينة إلى 30 إغلاقًا بنتائج مؤكدة. يجب أن يكون الصافي موجبًا في كل نصف من 15 صفقة، وأن يظل صافي المجموعة موجبًا بعد استبعاد أفضل صفقة.", "The test needs 30 closes with reliable results. Each group of 15 must have positive net P/L. The full sample must also stay positive after removing its best trade.")}</p>
        <p class="muted">${L("نختبر أيضًا تحمّل تكاليف تنفيذ أعلى. نخصم من صافي العينة الأصلية 0.05% إضافية من قيمة كل دخول وكل خروج، ويجب أن يبقى الناتج موجبًا. نحافظ في هذا التقدير على الصفقات وأحجامها كما سُجّلت.", "A separate stress check subtracts another 0.05% of the value of every entry and exit from the original sample net. The result must stay positive. This estimate keeps trades and quantities fixed.")}</p>
      </details>
      <p class="muted">${L("اجتياز الاختبار يخص المحاكاة فقط ولا يضمن الربح أو يشكّل توصية بالتداول.", "Passing the internal test applies only to this simulation. It offers no guarantee of profit or recommendation to trade.")}</p>
    </section>`;
  }

  function comparisonView(comparison) {
    const heading = L("ماذا لو تجنّبنا مطاردة السعر؟", "What if we avoided chasing price?");
    if (!comparison?.kept || !comparison?.removed)
      return `<section class="exhaustion-panel"><h3>${heading}</h3><p class="muted">${L("المقارنة غير متاحة حاليًا.", "Comparison unavailable.")}</p></section>`;
    const row = (name,data) => `<div class="comparison-row">
      <strong>${name}</strong>
      <bdi dir="ltr">${escapeHtml(data.n)}</bdi>
      <bdi dir="ltr">${escapeHtml(data.wins ?? "—")}</bdi>
      <strong class="${netColor(data.net)}">${data.n > 0 && Number.isFinite(data.net) ? amount(data.net) : "—"}</strong>
      <span>${data.n > 0 && Number.isFinite(data.drawdown) ? amount(-Math.abs(data.drawdown)) : "—"}</span>
    </div>`;
    return `<section class="exhaustion-panel">
      <h3>${heading}</h3>
      <p class="muted">${L("مقارنة افتراضية لصفقات العقود المغلقة على أساس استبعاد شموع استنفاد الزخم.", "Hypothetical comparison of closed futures trades with a filter for exhausted candles.")}</p>
      <div class="comparison-row comparison-head">
        <span>${L("المجموعة", "Group")}</span><span>${L("العدد", "Trades")}</span><span>${L("رابحة", "Wins")}</span>
        <span>${L("الصافي", "Net")}</span><span>${L("أكبر تراجع", "Max drawdown")}</span>
      </div>
      ${row(L("قبل الاستبعاد", "Unfiltered"),comparison)}
      ${row(L("بعد الاستبعاد", "Kept"),comparison.kept)}
      ${row(L("المستبعدة", "Removed"),comparison.removed)}
      <p class="muted">${L("يشمل الإجمالي صفقات غير مصنّفة عددها", "Unclassified trades included only in the total")} ${escapeHtml(comparison.unknown)} · ${L("نستخدم أسعار التنفيذ والأحجام المسجّلة دون إعادة دخول أو محاكاة محفظة مستقلة. لا تتغير أرصدة المحاكاة بهذه المقارنة.", "Recorded fills and sizes stay fixed. We do not model re-entry or a separate portfolio. This comparison has no impact on the simulated balance.")}</p>
    </section>`;
  }

  const carryStatus = {
    open: ["مركز مفتوح","Position open"], low: ["العائد دون الحد","Below threshold"],
    basis: ["فارق السعر خارج النطاق","Basis out of range"], cooldown: ["فترة انتظار","Cooldown"],
    liquidity: ["السيولة غير كافية","Low liquidity"], unavailable: ["البيانات غير متاحة","Data unavailable"],
    ready: ["مستوفٍ لشروط الفحص","Screen passed"], depth: ["عمق السوق غير كافٍ","Insufficient depth"],
    waiting: ["بانتظار الفحص","Awaiting check"], closed: ["أُغلق المركز","Position closed"],
  };
  const carryExits = {...exitReasons, collateral:["حماية الضمان","Collateral guard"], rate:["متوسط التمويل غير موجب","Non-positive funding mean"]};
  function fundingView(carry) {
    if (!carry) return "";
    const stamp = value => Number.isFinite(value) && value > 0 ? timeStamp(value) : "—";
    const cash = value => Number.isFinite(value) ? `<bdi dir="ltr">$${value.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}</bdi>` : "—";
    const pnl = value => Number.isFinite(value) ? `<bdi dir="ltr">${signed(value,Math.abs(value)>0 && Math.abs(value)<.01 ? 4 : 2,"$")}</bdi>` : "—";
    const fees = value => Number.isFinite(value) ? pnl(-Math.abs(value)) : "—";
    const open = carry.active ?? [], recent = carry.recent ?? [];
    const metric = (key,label,value,cls="") => `<div data-carry="${key}"><dt>${label}</dt><dd class="${cls}">${value}</dd></div>`;
    const journal = (rows,title,closed) => !rows.length ? "" : `<h4>${title} (${rows.length})</h4><ul>${rows.map(trade => {
      const net = !closed && carry.stale ? null : trade.net;
      return `<li class="carry-position">
        <div class="trade-facts">
          <strong dir="ltr">${escapeHtml(trade.asset)}</strong><span class="assessment-badge">${L("تجربة فقط","Paper only")}</span>
          ${closed ? `<span>${escapeHtml(lbl(carryExits,trade.why))}</span>` : ""}
          <strong class="${netColor(net)}">${closed ? L("الصافي", "Net") : L("الصافي التقديري", "Estimated net")} ${pnl(net)}</strong>
        </div>
        <div class="trade-times">
          <span>${L("الدخول","Entry")} ${stamp(trade.start)}</span>
          ${closed ? `<span>${L("الخروج","Exit")} ${stamp(trade.exit)}</span>` : ""}
        </div>
        <div class="trade-facts">
          <span>${L("التمويل", "Funding")} ${pnl(trade.funding)}</span>
          <span>${L("الرسوم", "Fees")} ${fees(trade.fees)}</span>
        </div>
      </li>`;
    }).join("")}</ul>`;
    const observations = (carry.observations || []).map(o => `<div class="funding-observation">
      <strong dir="ltr">${escapeHtml(o.asset)}</strong>
      <bdi dir="ltr">${Number.isFinite(o.avg) ? signed(o.avg*100,5,"%") : "—"}</bdi>
      <span>${escapeHtml(lbl(carryStatus,o.reason))}</span>
    </div>`).join("");
    return `<section class="funding-panel" aria-labelledby="funding-title">
      <header><h3 id="funding-title">${L("تجربة عائد التمويل", "Funding experiment")}</h3>
        <span class="assessment-badge">${L("تجربة فقط", "Paper only")}</span></header>
      <p class="muted">${L("حساب تجريبي مستقل بقيمة 1,000 دولار، يظهر نفسه في تبويبي الفوري والعقود. لا تُرسل أوامر فعلية.", "One independent $1,000 paper account appears in both the spot and futures tabs. No orders are sent.")}</p>
      <div class="trade-times">
        <span>${L("البداية بتوقيت الإمارات", "Started (UAE)")} ${stamp(carry.startedAt)}</span>
        <span>${L("آخر فحص", "Last check")} ${stamp(carry.last)}</span>
      </div>
      ${carry.stale ? `<p class="journal-warning funding-stale" role="status">${L("البيانات متأخرة أو غير مكتملة. لا يتوفر تقييم محدّث للمراكز المفتوحة.", "Funding or market data is stale or incomplete. Updated valuations for open positions are unavailable.")}</p>` : ""}
      <dl class="funding-metrics">
        ${metric("cash",L("الرصيد النقدي", "Cash balance"),cash(carry.cash))}
        ${metric("equity",L("قيمة الحساب التقديرية","Estimated equity"),cash(carry.equity))}
        ${metric("net",L("صافي المغلقة", "Closed net"),carry.n ? pnl(carry.net) : "—",netColor(carry.net))}
        ${metric("funding",L("تمويل المغلقة", "Closed funding"),carry.n ? pnl(carry.funding) : "—",netColor(carry.funding))}
        ${metric("fees",L("رسوم المغلقة", "Closed fees"),carry.n ? fees(carry.fees) : "—")}
      </dl>
      <p class="muted">${L("مفتوحة","Open")} ${open.length} · ${L("مغلقة","Closed")} ${escapeHtml(carry.n ?? "—")} · ${L("رابحة من المغلقة","Profitable closes")} ${carry.n ? escapeHtml(carry.wins ?? "—") : "—"}</p>
      ${observations ? `<div class="funding-observations">
        <p class="muted">${L("متوسط معدل التمويل لكل تسوية خلال 14 يومًا", "Mean funding rate per settlement over 14 days")}</p>
        ${observations}</div>` : ""}
      <details class="execution-details funding-log">
        <summary>${L("آلية التجربة والسجل بتوقيت الإمارات", "Method and journal (UAE)")}</summary>
        <p class="muted">${L("لكل من BTC وETH، تحاكي التجربة شراءً فوريًا بقيمة 100 دولار وبيع الكمية نفسها بعقد دائم. الحجم ثابت من دون إعادة استثمار الأرباح أو رافعة 10×.", "For BTC and ETH, the simulation pairs a $100 spot purchase with a short perpetual of the same asset quantity. Sizing stays fixed, without compounding or 10× leverage.")}</p>
        <p class="muted">${L("عند 04:15 يوميًا تُفحص الأسعار والسيولة للدخول، ويُفحص الخروج إذا كان متوسط التمويل صفرًا أو أقل. كل 15 دقيقة يُفحص الخروج عند صافي ربح أو خسارة 5 دولارات أو تفعيل حماية الضمان.", "At 04:15 each day the simulation checks prices and liquidity for entry and tests for exit if mean funding is zero or negative. Every 15 minutes it checks for a $5 net gain or loss or a collateral guard trigger.")}</p>
        <p class="muted">${L("يشمل الرصيد النقدي صافي المغلقة فقط. تضيف قيمة الحساب صافي المفتوحة بعد تقدير تكاليف الإغلاق.", "Cash includes closed net results. Estimated equity also includes open P/L after estimated exit costs.")}</p>
        ${journal(open,L("المراكز المفتوحة","Open positions"),false)}
        ${journal(recent,L("آخر الإغلاقات","Recent closes"),true)}
      </details>
    </section>`;
  }

  function trialTrade(trade, closed) {
    return `<li class="trial-trade">
      <div class="trade-facts">
        <strong dir="ltr">${escapeHtml(trade.symbol)}</strong>
        <span>${sideLabel(trade.side)}</span>
        <span class="assessment-badge">${L("تجربة فقط","Paper only")}</span>
        ${closed ? `<span>${escapeHtml(lbl(exitReasons, trade.why))}</span><strong class="${netColor(trade.net)}">${L("الصافي", "Net")} ${amount(trade.net)}</strong>`
          : Number.isFinite(trade.score) ? `<span>${t("scoreGrade")} <bdi dir="ltr">${trade.score}/100</bdi></span>` : ""}
      </div>
      <div class="trade-times">
        <span>${L("الدخول", "Entry")} ${timeStamp(trade.start)}</span>
        ${closed ? `<span>${L("الخروج", "Exit")} ${timeStamp(trade.exit)}</span>` : ""}
      </div>
      <div class="trade-facts trial-levels">
        ${!closed ? `<span>${L("سعر الدخول", "Fill price")} <bdi dir="ltr">${fmt(trade.price)}</bdi></span>
          <span>${t("colStop")} <bdi dir="ltr">${fmt(trade.stop)}</bdi></span>` : ""}
        ${trade.targets?.length === 1 ? `<span>${t("colTarget")} <bdi dir="ltr">${fmt(trade.targets[0])}</bdi></span>` : ""}
      </div>
    </li>`;
  }

  function trialView(trial, version) {
    if (!trial) return "";
    const label = trial.label?.[state.lang] || L("التجربة الموازية", "Parallel trial");
    const columns = [trial.baseline, trial.candidate];
    const row = (caption, key, render) => `<tr data-metric="${key}"><th scope="row">${caption}</th>${columns.map(group => {
      const value = group?.[key];
      const known = Number.isFinite(value) && (key === "n" || key === "open" || group.n > 0);
      return `<td>${known ? render(value) : "—"}</td>`;
    }).join("")}</tr>`;
    const journal = (records, title, closed) => records?.length
      ? `<h4>${title} (${records.length})</h4><ul>${records.map(trade=>trialTrade(trade,closed)).join("")}</ul>` : "";
    const skipped = screeningSummary(trial.skipped);
    const stamp = value => Number.isFinite(value) && value > 0 ? timeStamp(value) : "—";
    return `<section class="trial-panel" aria-labelledby="trial-title">
      <header><h3 id="trial-title">${escapeHtml(label)}</h3><span class="assessment-badge">${L("تجربة فقط", "Paper only")}</span></header>
      <div class="trade-times">
        <span>${L("بداية المقارنة بتوقيت الإمارات", "Comparison start (UAE)")} ${stamp(trial.startedAt)}</span>
        <span>${L("آخر فحص", "Last check")} ${stamp(trial.last)}</span>
      </div>
      <p class="muted trial-method">${version === currentVersion("spot") ? L("اختراق على إطار 4 ساعات في السوق الفوري.", "Spot uses a four-hour breakout.") : L("تراجع على إطار 4 ساعات في العقود الآجلة.", "Futures use a four-hour pullback.")} ${L("تراعي التجربة ضغط التداول عند إغلاق شمعة 15 دقيقة. الحد الأقصى للمدة 48 ساعة. تشترط درجة تجريبية مستقلة من 80 فأعلى ولا تدخل صفقاتها في السجل الأساسي.", "The trial checks trading pressure at the 15-minute close and caps holding time at 48 hours. It uses an independent score of at least 80. Its trades stay outside the baseline journal.")}</p>
      <table class="trial-table" aria-labelledby="trial-title">
        <thead><tr><th scope="col">${L("منذ بدء المقارنة", "Since trial start")}</th>
          <th scope="col">${L("السجل الأساسي", "Baseline")} <bdi>${version}</bdi></th>
          <th scope="col">${L("التجربة الموازية", "Trial")}</th></tr></thead>
        <tbody>
          ${row(L("صافي المغلقة بعد التكاليف", "Closed net after costs"), "net", value => `<strong class="${netColor(value)}">${amount(value)}</strong>`)}
          ${row(L("مغلقة", "Closed"), "n", String)}
          ${row(L("رابحة", "Winners"), "wins", String)}
          ${row(L("مفتوحة", "Open"), "open", String)}
          ${row(L("رسوم المغلقة", "Closed trade fees"), "fees", value => amount(-Math.abs(value)))}
          ${row(L("أكبر تراجع عند الإغلاق", "Max closed drawdown"), "drawdown", value => amount(-Math.abs(value)))}
        </tbody>
      </table>
      <p class="muted">${L("تقتصر المقارنة على صفقات هذا السوق منذ بدء التجربة. قد تختلف أحجام الصفقات. للتجربة رصيد مستقل ولا تُصدر إشارات مؤهلة.", "Only trades in this market since the trial started are compared. Position sizes may differ. The trial has a separate balance and issues no qualified signals.")}</p>
      ${trial.active?.length || trial.recent?.length || skipped ? `<details class="execution-details trial-log">
        <summary>${L("سجل التجربة الموازية بتوقيت الإمارات", "Trial log (UAE)")}</summary>
        ${journal(trial.active,L("مفتوحة", "Open"),false)}
        ${journal(trial.recent,L("آخر الإغلاقات", "Recent closes"),true)}
        ${skipped}
      </details>` : ""}
    </section>`;
  }

  function v3Summary(r, market) {
    const version = currentVersion(market);
    const row = r.byRules?.find(item => item.rules === version);
    const entries = r.open.filter(isCurrentTrade), exits = r.closed.filter(isCurrentTrade);
    const legacy = [...r.open, ...r.closed].filter(trade => !isCurrentTrade(trade));
    const earlier = (r.byRules || []).filter(item => item.rules !== version);
    const metric = (label, value, cls = "") => `<div class="journal-metric"><span>${label}</span><strong class="${cls}">${value}</strong></div>`;
    const group = (title, trades, empty) => `<section class="journal-group">
      <h3>${title}</h3>
      ${trades.length ? `<div class="paper-list">${trades.map(v3Trade).join("")}</div>` : `<p class="journal-empty">${empty}</p>`}
    </section>`;
    const stats = r.results;
    const qualified = r.qualifiedClosed;
    const details = stats && row?.count ? `<div class="journal-metrics">
        ${metric(L("المتوسط الصافي للصفقة", "Average net per trade"), amount(stats.mean), netColor(stats.mean))}
        ${metric(L("متوسط الربح", "Average win"), stats.wins ? amount(stats.averageWin) : "—")}
        ${metric(L("متوسط الخسارة", "Average loss"), stats.losses ? amount(stats.averageLoss) : "—")}
        ${metric(L("أكبر تراجع عند الإغلاق", "Max closed drawdown"), amount(-stats.drawdown))}
      </div>
      <p class="muted">${L("صفقات خاسرة", "Losing closes")} ${stats.losses} · ${L("نسبة مجموع الأرباح إلى مجموع الخسائر", "Profit factor")} ${stats.profitFactor?.toFixed(2) ?? "—"} · ${L("رسوم المغلقة", "Closed trade fees")} ${amount(-stats.fees)}
      ${stats.uncertain ? " · "+L("دقيقة دخول غير مؤكدة", "Uncertain entry minutes")+" "+stats.uncertain : ""}</p>` : "";
    const openNet = entries.reduce((sum, trade) => sum + trade.net, 0);
    const capital = market === "futures"
      ? L("هامش يصل إلى 100 دولار برافعة 10×. تشمل النتائج التمويل عند التسوية. التصفية غير محسوبة.", "Up to $100 margin at 10×. Results include settled funding. Liquidation is not simulated.")
      : L("شراء فوري بمبلغ يصل إلى 100 دولار للصفقة دون رافعة.", "Spot purchases up to $100 per trade without leverage.");
    return `<header class="journal-header">
        <div><span class="journal-tag">V3 · ${version}</span>
          <h2>${marketLabel()} · ${L("هدف واحد", "Single target")}</h2></div>
        <span class="muted">${L("آخر دورة بتوقيت الإمارات", "Last cycle (UAE)")} ${r.last ? timeStamp(r.last) : "—"}</span>
      </header>
      ${staleWarning(r.last)}
      ${analysisStats(r.analysisStats)}
      ${evidenceView(r,market)}
      ${qualified ? `<section class="journal-group assessed-outcomes">
        <h3>${L("نتيجة الصفقات التي اجتازت التقييم عند الدخول", "Trades that passed at entry")}</h3>
        <p class="muted">${qualified.n ? `${L("مغلقة", "Closed")} ${qualified.n} · ${L("رابحة", "Profitable")} ${qualified.wins} · ${L("الصافي بعد التكاليف", "Net after costs")} <strong class="${netColor(qualified.net)}">${amount(qualified.net)}</strong>` : L("ما زلنا ننتظر أول إغلاق لصفقة اجتازت التقييم عند دخولها.", "Awaiting the first close of a trade assessed positively at entry.")}</p>
        <p class="muted">${L("هذه الصفقات جزء من إجمالي المحاكاة أدناه.", "These trades are included in the full simulation totals below.")}</p>
      </section>` : ""}
      ${r.paused ? `<p class="status-tag warn">${L("الدخول متوقف مؤقتًا", "Entries paused")}</p>` : ""}
      <div class="journal-metrics">
        ${metric(L("صافي المغلقة بعد التكاليف", "Closed net after costs"), row?.count ? amount(row.net) : "—", netColor(row?.net))}
        ${metric(L("مفتوحة", "Open"), entries.length)}
        ${metric(L("مغلقة", "Closed"), row?.count ?? exits.length)}
        ${metric(L("رابحة من المغلقة", "Profitable closes"), row?.count ? row.wins : "—")}
      </div>
      ${details}
      <p class="muted">${L("الأرقام أعلاه لصفقات", "Figures above cover")} ${version} ${L("فقط. يخرج كامل الحجم عند الهدف أو الوقف أو انتهاء المدة.", "only. The entire position exits at the target, stop or time limit.")}
      ${entries.length ? `${L("الصافي المحقق من المفتوحة", "Realized net on open positions")} ${amount(openNet)}` : ""}</p>
      <p class="muted">${L("المخاطرة المخططة حتى 5 دولارات للصفقة قبل التمويل وفجوات الأسعار. قد تتجاوز الخسارة هذا المبلغ. حد المدة 4 ساعات، ثم يتم الخروج مع أول افتتاح دقيقة متاح.", "Planned risk up to $5 per trade before funding and price gaps. Actual losses may be higher. The four-hour time limit triggers exit at the next available minute open.")}</p>
      ${fundingView(r.carry)}
      ${trialView(r.trial, version)}
      ${market === "futures" ? comparisonView(r.comparison) : ""}
      ${group(L("الصفقات المفتوحة", "Open trades"), entries, L("لا توجد صفقات مفتوحة بهذه القواعد.", "No open trades under these rules."))}
      ${group(L("الصفقات المغلقة", "Closed trades"), exits, row?.count ? L("لا توجد صفقات بهذه القواعد ضمن آخر الإغلاقات المعروضة.", "No matching trades in the latest closes.") : L("لم تُغلق أي صفقة بهذه القواعد بعد.", "No trades have closed under these rules yet."))}
      ${r.count > r.closed.length ? `<p class="muted">${L("يشمل الملخص كامل السجل، وتعرض القوائم آخر", "Totals use the full journal. Lists include the last")} ${r.closed.length} ${L("إغلاق في هذا السوق عبر جميع النسخ.", "closes across all versions in this market.")}</p>` : ""}
      ${screeningSummary(r.marketSkipped)}
      <details class="journal-fold"><summary>${L("قواعد الدخول واحتساب التكاليف", "Entry rules and costs")}</summary>
        <p>${L("تشترط النسخة الحالية اتفاق اتجاهات 15 دقيقة وساعة و4 ساعات مع قوة اتجاه ADX لا تقل عن 20 على الساعة وتأكيد الشموع واجتياز الفحص الأساسي. لا يرفع التوافق درجة الإشارة ولا يضمن الربح.", "Entry requires aligned 15-minute, hourly and four-hour trends, hourly ADX of at least 20, candlestick confirmation and a passing fundamental check. Agreement does not raise the score or guarantee a profit.")}</p>
        <p>${L("يشترط الفحص الأساسي قيمة سوقية لا تقل عن 250 مليون دولار. في فحص المعروض فقط، يلزم تداول نصف المعروض الإجمالي على الأقل.", "The risk check requires a market cap of at least $250 million. Supply-only assessments also require at least 50% of total supply in circulation.")}</p>
        <p>${L("في فحص الشبكة يُستبعد الشراء عند زيادة المعروض بأكثر من 2% خلال 30 يومًا أو تراجع كل من العناوين النشطة والمعاملات بنسبة 15% على الأقل. ويُستبعد البيع إذا نما كلا المؤشرين بنسبة 15% على الأقل.", "The network check rules out longs if supply rose more than 2% in 30 days or if both active addresses and transactions fell at least 15%. It rules out shorts when both activity measures grew at least 15%.")}</p>
        <p>${L("هذه الفحوص تخص سجل المحاكاة الحالي. تجربتا التمويل والتداول على إطار 4 ساعات مستقلتان ولا ترسلان أوامر فعلية.", "These checks apply to the current paper journal. The funding and four-hour trials run independently and send no orders.")}</p>
        <p>${L("يتطلب الدخول درجة 80 فأعلى وتوافق ثلاثة مصادر وفحص السيولة في كل دفتر ضمن 5 نقاط أساس من أفضل سعر لكل جانب. يستهدف النظام صافي عائد يساوي 1.25 ضعف المخاطرة المخططة قبل التمويل. الدرجة تقيس قوة الإشارة ولا تمثل احتمال الربح.", "Entry requires a score of at least 80, agreement across three sources and sufficient depth within 5 bps of the best price on each side of each book. The planned target is 1.25 times the risk after fees and slippage, before funding. The score measures signal strength, not win probability.")}</p>
        <p>${L("تبدأ مهلة الدخول عند إغلاق شمعة الإشارة وتستمر أقل من دقيقتين. تُستبعد الإشارة إذا سبق أن لمس السعر الهدف أو الوقف أو تعذّر التحقق من حركة السعر قبل الدخول.", "The entry window closes two minutes after the signal candle closes. A prior target or stop touch, or an incomplete price history, rules out entry.")}</p>
        <p>${capital} ${L("تُحتسب رسوم 0.1% وانزلاق 0.05% لكل جانب. يُقاس العائد مقابل المخاطرة بعدهما وقبل التمويل. وقت الخروج تقديري بدقة دقيقة، ولا يسبق وقت الدخول.", "Each side incurs 0.1% fees and 0.05% slippage. Reward to risk accounts for both before funding. Exit times use minute resolution and cannot precede the fill.")}</p>
      </details>
      <p class="journal-equity">${L("قيمة المحفظة المشتركة لكل نسخ V3 في السوقين", "Combined equity across both markets and all V3 versions")} <strong><bdi dir="ltr">$${Number(r.equity).toFixed(2)} / $1,000</bdi></strong></p>
      ${earlier.length || legacy.length ? `<details class="journal-fold" id="legacy-v3">
        <summary>${L("صفقات V3 بالقواعد السابقة", "V3 trades under earlier rules")} · ${L("مفتوحة", "Open")} ${r.open.length - entries.length} · ${L("مغلقة", "Closed")} ${r.count - (row?.count ?? exits.length)}</summary>
        <p class="muted">${L("يحتفظ كل إصدار بقواعد خروجه. استخدمت نسخ S6 وF6 وS7 وF7 هدفًا واحدًا، والإصدارات الأقدم خروجًا جزئيًا. نتائج الأرشيف منفصلة عن الإصدار الحالي.", "Each version retains its exit rules. S6, F6, S7 and F7 used one target. Earlier versions used partial exits. The current summary excludes this archive.")}</p>
        ${rulesBreakdown(earlier)}
        <div class="paper-list">${legacy.map(v3Trade).join("")}</div>
      </details>` : ""}`;
  }

  const staleLimit = 12 * 60000;
  function staleWarning(last) {
    const message = !last
      ? L("لم تتوفر دورة مكتملة بعد.", "No completed cycle yet.")
      : L("مرّت أكثر من 12 دقيقة على آخر دورة. قد تكون حالة الصفقات والأسعار المعروضة قديمة.", "The last cycle is over 12 minutes old. Displayed prices and trade status may be stale.");
    return `<p class="journal-warning stale-warning" role="status"${last && Date.now() - last <= staleLimit ? " hidden" : ""}>${message}</p>`;
  }
  let journalRequest = 0, staleTimer;
  async function loadV3() {
    const market = state.market, el = document.getElementById("v3"), overview = document.getElementById("dashboard-entries");
    const request = ++journalRequest;
    try {
      const r = await fetchJson("/api/v3-report");
      if (request !== journalRequest || market !== state.market || !state.authenticated) return;
      const currentOpen = r.open.filter(isCurrentTrade);
      const expandedEntries = [overview,el].map(view=>new Set(
        Array.from(view.querySelectorAll(".entry-analysis[open]"),node=>node.dataset.entry)
      ));
      overview.innerHTML = `<div class="section-heading"><h2>${L("صفقات المحاكاة المفتوحة", "Open simulated trades")} · ${currentVersion(market)} (${currentOpen.length})</h2>
        <span class="meta-line">${L("آخر دورة بتوقيت الإمارات", "Last cycle (UAE)")} ${r.last ? timeStamp(r.last) : "—"}</span></div>
        ${staleWarning(r.last)}
        ${analysisStats(r.analysisStats,true)}
        ${evidenceView(r,market,true)}
        ${currentOpen.length ? `<div class="paper-list">${currentOpen.map(v3Trade).join("")}</div>` : `<p class="muted">${L("لا توجد صفقات مفتوحة بالقواعد الحالية.", "No open trades under current rules.")}</p>`}`;
      const expanded = document.getElementById("legacy-v3")?.open;
      const openLogs = [".trial-log",".funding-log"].filter(selector=>el.querySelector(selector)?.open);
      el.innerHTML = v3Summary(r, market);
      [overview,el].forEach((view,i)=>view.querySelectorAll(".entry-analysis").forEach(node=>{
        if (expandedEntries[i].has(node.dataset.entry)) node.open = true;
      }));
      for (const selector of openLogs) {
        const details = el.querySelector(selector);
        if (details) details.open = true;
      }
      clearTimeout(staleTimer);
      const delay = r.last + staleLimit - Date.now();
      if (delay >= 0) staleTimer = setTimeout(() => {
        document.querySelectorAll(".stale-warning").forEach(note => { note.hidden = false; });
      }, delay + 1);
      const legacy = document.getElementById("legacy-v3");
      if (expanded && legacy) legacy.open = true;
    } catch {
      if (request === journalRequest && market === state.market && state.authenticated) {
        overview.textContent = el.textContent = L("تعذر تحميل صفقات المحاكاة.", "Could not load simulated trades.");
      }
    }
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
            (a) => `<div class="alert-item"><strong>${escapeHtml(a.symbol || a.type)}</strong><div class="meta-line">${escapeHtml(state.lang === "ar" ? a.messageAr || a.type : a.messageEn || a.type)}</div><div class="meta-line">${L("وقت التنبيه بتوقيت الإمارات", "Alert time (UAE)") + " " + timeStamp(a.createdAt)}</div></div>`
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
      .replace(/https?:\/\/[^\s"<>]*(?:binance|netlify|railway|okx|bybit)[^\s"<>]*/gi, state.lang === 'ar' ? 'اتصال بيانات السوق' : 'market data connection')
      .replace(/binance-usdm-futures/gi, state.lang === 'ar' ? 'بيانات العقود الآجلة' : 'futures market data')
      .replace(/binance-data-api/gi, state.lang === 'ar' ? 'بيانات السوق الفوري' : 'spot market data')
      .replace(/(?:data-api\.)?binance\.(?:vision|com)/gi, state.lang === 'ar' ? 'مزود بيانات السوق' : 'market data provider')
      .replace(/binance|bybit|okx/gi, state.lang === 'ar' ? 'السوق' : 'market')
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
    ctx.textAlign = "left";
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--input");
    ctx.fillRect(0, 0, w, h);
    const vals = [signal.entryPrice, signal.target, signal.stopPrice, signal.currentPrice]
      .filter((v) => v != null)
      .map(Number).filter(Number.isFinite);
    if (vals.length < 2) {ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--muted");ctx.font="16px sans-serif";ctx.fillText(state.lang==="ar"?"لا توجد مستويات كافية":"No price levels available",20,100);return;}
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const pad = (max - min) * 0.08 || 1;
    const yOf = (v) => h - ((v - (min - pad)) / (max - min + 2 * pad)) * (h - 20) - 10;
    const theme = getComputedStyle(document.documentElement);
    const levels = [["SL",signal.stopPrice,"--red"],["IN",signal.entryPrice,"--accent"],[t("colTarget"),signal.target,"--green"],["NOW",signal.currentPrice,"--muted"]].filter(([,v])=>v!=null && Number.isFinite(Number(v))).sort((a,b)=>Number(b[1])-Number(a[1]));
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
    els.modalTitle.textContent = `${signal.symbol} · ${signalDirection(signal)}`;
    const filled = hasFill(signal);
    els.chart.hidden = !filled;
    document.querySelector(".chart-caption").hidden = !filled;
    if (filled) drawLevels(signal);
    const reasons = (signal.reasons || []).map((r) => (state.lang === "ar" ? r.ar : r.en)).join(" · ");
    const fails = (signal.failFactors || []).map((r) => (state.lang === "ar" ? r.ar : r.en)).join(" · ");
    const decision = [
      [t("issuedUae"), dubaiTime(signal.issuedAt) === "—" ? L("غير متاح", "Unavailable") : dubaiTime(signal.issuedAt)],
      [t("selection"), selectionInfo(signal).label],
      ...(filled ? [[L("التقييم عند الدخول", "Assessment at entry"), assessmentLabel(signal.selection.qualifiedAtEntry)]] : []),
      ...(signal.selection?.at ? [[L("وقت القرار بتوقيت الإمارات", "Decision time (UAE)"), dubaiTime(signal.selection.at)]] : []),
    ];
    const rows = [
      ...(filled ? [
        [L("سعر الدخول التجريبي", "Simulated fill price"), fmt(signal.entryPrice)],
        [t("colTarget"), fmt(signal.target)],
        [t("colStop"), fmt(signal.stopPrice)],
        [t("colRR"), rr(signal.riskReward)],
      ] : [[t("currentPrice"), fmt(signal.currentPrice)]]),
      [t("colScore"), `${gradeLabel(signal)} · ${L("حد المعادلة","Formula maximum")} ${signal.scoreMaximum || "—"} · ${L("ليس احتمال نجاح","not a win probability")}`],
      ...(Number.isFinite(signal.signalPrice) ? [[L("سعر الإشارة عند إغلاق الشمعة","Signal candle close price"), fmt(signal.signalPrice)]] : []),
      [L("إغلاق شمعة الإشارة","Signal candle close time"), dubaiTime(signal.signalCandleAt)],
      [state.lang === "ar" ? "معايرة احتمالية؟" : "Calibrated probability?", signal.scoreIsCalibratedProbability ? (state.lang==="ar"?"نعم":"Yes") : (state.lang==="ar"?"لا":"No")],
      ...(filled && signal.selection?.status !== "closed" ? [[L("انتهاء المدة", "Time limit"), dubaiTime(signal.expiresAt)]] : []),
      ...(signal.tradeType === "futures" ? [
        [L("معدل التمويل المبلّغ", "Reported funding rate"), signal.funding?.available ? `${(signal.funding.lastFundingRate*100).toFixed(4)}% · ${dubaiTime(signal.funding.observedAt)}` : L("غير متاح", "Unavailable")],
        [L("موعد التمويل القادم", "Next funding time"), dubaiTime(signal.funding?.nextFundingTime)],
        [L("افتراض المحاكاة", "Simulation assumption"), L("تعتمد مستويات التنفيذ على سعر الدخول التجريبي. تُحتسب تكاليف التمويل دون محاكاة التصفية.", "Execution levels depend on the simulated fill price. Funding is included. Liquidation is not simulated.")]
      ] : []),
      [state.lang === "ar" ? "بيانات السوق" : "Market data", `${marketLabel()} · ${dubaiTime(signal.dataUpdatedAt)}`],
    ];
    const renderRows = pairs => pairs.map(([k,v]) => `<div class="modal-row"><span>${escapeHtml(k)}</span><strong class="mono">${escapeHtml(v)}</strong></div>`).join("");
    els.modalBody.innerHTML = renderRows(decision) + analysisDetail(signal.analysis,filled) + renderRows(rows) +
      `<p class="meta-line"><strong>${L("أسباب آخر مسح", "Latest scan factors")}</strong> · ${escapeHtml(reasons || "—")}</p>` +
      `<p class="meta-line"><strong>${state.lang === "ar" ? "عوامل الفشل" : "Fail factors"}:</strong> ${escapeHtml(fails || "—")}</p>` +
      `<p class="meta-line">${escapeHtml(state.lang === "ar" ? signal.strengthMethod?.ar : signal.strengthMethod?.en || "")}</p>`;
    els.modal.querySelector(".modal-card").scrollTop = 0;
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
      ? L("السوق الفوري · شراء فقط في المحاكاة، دون رافعة مالية.", "Spot · long only in the simulation, without leverage.")
      : L("العقود الدائمة · شراء وبيع تجريبي. تستخدم صفقات V3 الجديدة رافعة 10× وتحتسب التمويل دون محاكاة التصفية.", "Perpetual futures · simulated longs and shorts. New V3 trades use 10× leverage and account for funding. Liquidation is not simulated.");
    const el=document.getElementById('market-unavailable');el.hidden=state.data?.dataHealth?.ok!==false;
    el.textContent=el.hidden?'':displayText(state.data?.dataHealth?.warning||L('البيانات غير متاحة','Data unavailable'));
  }
  async function switchMarket(market){
    if(!['spot','futures'].includes(market)||market===state.market)return;
    document.getElementById("v3").replaceChildren(); document.getElementById("dashboard-entries").replaceChildren();
    document.getElementById("perf-status").replaceChildren();
    state.market=market;state.refreshId++;state.loading=false;state.data=null;state.radar=null;state.performance=null;state.paper=null;state.paperDay=null;state.alerts=[];state.filter='all';state.query='';
    document.getElementById('symbol-search').value='';
    els.adminJson.textContent='';document.getElementById('admin-overview').innerHTML='';
    els.modal.hidden=true;
    renderMarket();renderLists();renderMarkets();renderRadar();renderPerformance();renderAlerts();renderCoverage();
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
      state.data = dash;
      state.radar = dash?.radar ?? radar;
      if(perf)state.performance=perf;
      if(alerts)state.alerts=alerts.alerts||[];
      renderFilters();renderLists();renderMarkets();renderRadar();renderPerformance();renderAlerts();renderCoverage();renderMarket();
      if(state.panel==="performance")loadPaper(); else loadV3();
      const health = state.data?.dataHealth || {};
      const partialFailure=results.some(r=>r.status==="rejected");
      const status=partialFailure||health.warning||health.ok===false||!dash?"warn":health.ok===true?"ok":"pending";
      showHealth(health,status);
      const stamp=state.data?.updatedAt;
      const formatted=dubaiTime(stamp)+" "+L("بتوقيت الإمارات","UAE");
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
    renderMarket();
    renderFilters();
    renderLists();
    renderMarkets();
    renderRadar();
    renderPerformance();
    renderAlerts();
    renderCoverage();
    renderForex();
    setPanel(state.panel);
    if(state.authenticated && state.panel !== "performance")loadV3();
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
    if (e.target.closest(".evidence-link")) {
      setPanel("performance");
      document.getElementById("v3").scrollIntoView({block:"start"});
      return;
    }
    if (chip) {
      state.filter = chip.dataset.filter;
      renderFilters();
      renderLists();
      return;
    }
    const open = e.target.closest("[data-open]");
    if (open) openModal((open.dataset.full==="true"?rankedOpportunities():filteredOpps())[Number(open.dataset.open)]);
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
      els.assistantLog.innerHTML += `<div class="bubble bot">${res.signal ? selectionHtml(res.signal) : ""}${escapeHtml(res.answer || "—")}${res.signal?.issuedAt ? `<div class="meta-line">${issuedLine(res.signal.issuedAt)}</div>` : ""}</div>`;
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
  // Sync visible dashboards to server scans. Do not let a tab opened mid-bar
  // miss the entire short evaluation window while it waits for its next poll.
  function scheduleRefresh() {
    const now = Date.now(), phase = now % 900000;
    const slot = [35000, 75000, 120000, REFRESH_MS + 35000, 2 * REFRESH_MS + 35000, 935000]
      .find(at => at > phase);
    setTimeout(() => {
      scheduleRefresh();
      if (state.authenticated && !document.hidden) refreshAll();
    }, slot - phase);
  }
  scheduleRefresh();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && state.authenticated) refreshAll();
  });
})();
