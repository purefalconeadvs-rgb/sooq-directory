(() => {
  const REFRESH_MS = 5 * 60 * 1000;
  const I18N = {
    ar: {
      brand: "صفقات المتداولين الرابحة",
      openingPlatform: "جارٍ فتح المنصة…",
      dataConnection: "اتصال البيانات", connecting: "جارٍ الاتصال", marketOverview: "نظرة عامة على السوق", overviewPending: "تُعرض ملخصات السوق عند اكتمال تحديث البيانات.", searchSymbol: "ابحث عن عملة", allOpportunities: "تحليل الأصلين", technicalDetails: "التفاصيل التقنية", priceLevels: "مستويات الأسعار — ليست شموعاً تاريخية", currentPrice: "السعر الحالي", scoreGrade: "درجة الفحص", risk: "المخاطر", sourceLive: "تم تحديث البيانات", sourceWarn: "تحذير في البيانات", refreshFailed: "تعذر تحديث البيانات", loading: "جارٍ تحميل البيانات…", noAlerts: "لا توجد تنبيهات حالياً", emptyOpps: "لا توجد فرص مطابقة للفلاتر الحالية.", emptyMarkets: "لا توجد بيانات أسعار متاحة.", emptyAssistant: "اكتب اسم العملة أو سؤالك لعرض تحليل البيانات المتوفرة.", scoreNote: "درجة الفحص لا تمثل احتمال الربح. يكفي استيفاء شروط الدخول لفتح صفقة تجريبية. تقييم آخر 30 إغلاقًا للمقارنة فقط.",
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
      tabSpot: "الفوري", tabFutures: "العقود الآجلة", tabForex: "الفوركس",
      decisionTitle: "فحص آخر شمعة", paperTag: "محاكاة فقط",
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
      radarVol: "اتجاه 4 ساعات و15 دقيقة",
      radarMovers: "اتجاه 5 دقائق",
      askPlaceholder: "اسأل عن BTCUSDT أو PAXGUSDT",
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
      dataConnection: "Data connection", connecting: "Connecting", marketOverview: "Market overview", overviewPending: "Market summaries appear after the data refresh.", searchSymbol: "Search assets", allOpportunities: "Asset analysis", technicalDetails: "Technical details", priceLevels: "Price levels — not historical candles", currentPrice: "Current price", scoreGrade: "Screening score", risk: "Risk", sourceLive: "Data updated", sourceWarn: "Data warning", refreshFailed: "Refresh failed", loading: "Loading data…", noAlerts: "No alerts at the moment", emptyOpps: "No opportunities match the current filters.", emptyMarkets: "No market prices available.", emptyAssistant: "Enter an asset or question to analyze the available data.", scoreNote: "Screening scores are not win probabilities. Paper entries can open before the 30-close historical check is complete.",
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
      tabSpot: "Spot", tabFutures: "Futures", tabForex: "Forex",
      decisionTitle: "Latest candle check", paperTag: "Paper only",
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
      radarVol: "4-hour and 15-minute trends",
      radarMovers: "5-minute trend",
      askPlaceholder: "Ask about BTCUSDT or PAXGUSDT",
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
    fills: document.getElementById("paper-fills"),
    dashList: document.getElementById("dash-list"),
    dashTable: document.getElementById("dash-table"),
    dashTableWrap: document.getElementById("dash-table-wrap"),
    oppList: document.getElementById("opp-list"),
    marketsBody: document.getElementById("markets-body"),
    marketsAvailability: document.getElementById("markets-availability"),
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
  };

  const state = {
    market: "spot",
    authenticated: false,
    lang: localStorage.getItem("stmr_lang") === "en" ? "en" : "ar",
    theme: localStorage.getItem("stmr_theme") === "light" ? "light" : "dark",
    view: localStorage.getItem("stmr_view") === "table" ? "table" : "cards",
    filter: "all",
    refreshId: 0,
    loading: false,
    panel: "dashboard",
    data: null,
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
    document.querySelector(".market-switch").setAttribute("aria-label",L("السوق","Market"));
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
    if (side === "AVOID") return state.lang === "ar" ? "هابط" : "Bearish";
    return t("wait");
  }

  function sideClass(side) {
    if (side === "LONG") return "long";
    if (side === "SHORT") return "short";
    return "wait";
  }

  async function fetchJson(url, opts = {}) {
    const selectedMarket=state.market;
    if(url.startsWith('/api/') && url!=="/api/forex" && !/\/api\/(login|session|logout)/.test(url)) {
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
    if(url!=="/api/forex" && selectedMarket!==state.market){const error=new Error('market changed');error.staleMarket=true;throw error;}
    return data;
  }

  function applyGate() {
    document.getElementById("boot").hidden = true;
    els.gate.hidden = state.authenticated;
    els.app.hidden = !state.authenticated;
    if (state.authenticated) refreshAll();
    else {
      state.refreshId++; state.loading = false; state.data = null; state.performance = null; state.alerts = []; state.paper = null; state.paperDay = null; state.forex = null;
      document.getElementById("refresh-btn").disabled=false;
      document.getElementById("fx-body").replaceChildren();
      document.getElementById("scope-warning").hidden=true;
      els.meta.textContent="—"; els.alertBadge.textContent="0"; showHealth(null,"pending");
      els.modal.hidden = true; closeSidebar(); els.assistantLog.textContent = t("emptyAssistant");
      document.getElementById("v3").replaceChildren(); document.getElementById("dashboard-entries").replaceChildren();
      showPaperFills([]);
      els.adminJson.textContent = ""; document.getElementById("admin-overview").replaceChildren();
      [els.dashList, els.dashTable, els.oppList, els.marketsBody, els.radarTop, els.radarVol, els.radarMovers, els.perfCards, els.alertsList, document.getElementById("perf-rates"), document.getElementById("perf-trades"), document.getElementById("perf-status"), document.getElementById("coverage-line")].forEach(el=>el&&el.replaceChildren());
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

  const instruments = new Set(["BTCUSDT","PAXGUSDT"]);
  function focused(rows) {
    return (rows || []).filter(row=>instruments.has(row.symbol) && (!row.tradeType || row.tradeType===state.market));
  }
  function signalRank(o) {
    if (isEntered(o)) return o.selection.qualifiedAtEntry === true ? 0 : 1;
    if (hasFill(o)) return 2;
    return o.selection?.status === "pending" ? 3 : 4;
  }
  function rankedOpportunities() {
    return focused(state.data?.opportunities || state.data?.strong).sort((a,b) => signalRank(a) - signalRank(b));
  }
  function filteredOpps() {
    const list = rankedOpportunities();
    return list.filter((o) => {
      if (state.filter === "entered") return isEntered(o);
      if (state.filter === "qualified") return isEntered(o) && o.selection.qualifiedAtEntry === true;
      return true;
    });
  }

  function renderFilters() {
    const items = [
      ["all", t("all")],
      ["entered", L("دخول تجريبي", "Paper fills")],
      ["qualified", L("اجتازت التقييم", "History passed")],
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
    const score = grade(o), symbol = String(o.symbol || "—");
    const levels = [[t("colEntry"), fmt(o.entryPrice), ""], [t("colTarget"), fmt(o.target), "profit"],
      [t("colStop"), fmt(o.stopPrice), "stop"], [t("colRR"), rr(o.riskReward), ""]];
    const levelCells = levels.map(([name, value, cls]) => `<div class="level-cell ${cls}"><span>${escapeHtml(name)}</span><div class="level-value">${value}</div></div>`).join("");
    const gold = symbol === "PAXGUSDT";
    const asset = gold ? L("ذهب مرمّز", "Tokenized gold") : L("بيتكوين","Bitcoin");
    return `<article class="card${hasFill(o) ? " filled-signal" : ""}" data-symbol="${escapeHtml(symbol)}">
      <div class="card-top">
        <div class="asset-identity"><span class="asset-icon" aria-hidden="true">${gold ? "Au" : "₿"}</span><div><h3>${escapeHtml(symbol)}</h3><div class="meta-line">${asset} · ${marketLabel()}</div></div></div>
        <span class="side ${hasFill(o) ? sideClass(o.side) : "candidate-side"}">${signalDirection(o)}</span>
      </div>
      <div class="signal-info">${selectionHtml(o)}<div class="meta-line">${issuedLine(o.issuedAt)}</div></div>
      <div class="asset-price"><div><div class="asset-price-label">${t("currentPrice")}</div><div class="price-amount">${fmt(o.currentPrice)}</div></div>${Number.isFinite(o.signalPrice) ? signalReference(o) : ""}</div>
      ${hasFill(o) ? `<div class="level-grid">${levelCells}</div>` : ""}
      <div class="card-footer">
      <div class="score-row" title="${t("scoreNote")}"><span>${t("scoreGrade")}</span><strong class="score-value">${gradeLabel(o)}</strong></div>
      <div class="score-track" role="presentation"><i style="width:${Math.max(0,Math.min(100,score??0))}%"></i></div>
      <div class="card-actions"><span class="risk-text">${L("حد الدخول 60 من 100", "Paper entry minimum 60/100")}${o.riskLevel ? " · " + t("risk") + " " + riskLabel(o.riskLevel) : ""}</span><button type="button" class="btn ghost small" data-open="${idx}" data-full="${full}">${t("details")} <span aria-hidden="true">↗</span></button></div>
      </div>
    </article>`;
  }

  function renderLists() {
    const list = filteredOpps();
    const all = rankedOpportunities();
    const count = all.filter(isEntered).length;
    document.getElementById("result-count").textContent = state.data ? L(`دخول في المسح · ${count}`,`Entered this scan · ${count}`) : "—";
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

  function trendPill(o,key) {
    const value = o?.analysis?.technical?.[key];
    return `<span class="trend-pill ${value==="LONG"?"up":value==="SHORT"?"down":""}">${analysisName(trendNames,value)}</span>`;
  }
  function renderMarkets() {
    const entries = rankedOpportunities();
    const tickers = focused(state.data?.tickers);
    const available = new Map(tickers.map(t=>[t.symbol,t.lastPrice]));
    for(const row of entries)available.set(row.symbol,row.currentPrice??available.get(row.symbol));
    els.marketsAvailability.textContent = L("آخر سعر متاح واتجاه المتوسطات المتحركة في الأطر الثلاثة.", "Latest available price and moving-average trends across the three timeframes.");
    els.marketsBody.innerHTML = Array.from(available,([symbol,price])=>{
      const entry = entries.find(o=>o.symbol===symbol);
      return `<tr>
        <td><strong>${escapeHtml(symbol)}</strong></td>
        <td class="mono">${fmt(price)}</td>
        ${["trend4h","trend15m","trend5m"].map(key=>`<td>${trendPill(entry,key)}</td>`).join("")}
      </tr>`;
    }).join("") || `<tr><td colspan="5">${t("emptyMarkets")}</td></tr>`;
  }

  function renderRadar() {
    const entries = rankedOpportunities();
    els.radarBias.textContent = entries.length
      ? L("اتجاه كل إطار يصف علاقة المتوسطين 9 و21. قرار الدخول يعتمد أيضًا على الشمعة والدرجة والفحص الأساسي.", "Each trend compares the 9 and 21 period moving averages. Entry also considers the candle, score and fundamental check.")
      : state.data ? t("emptyOpps") : t("loading");
    const mini = fields => entries.map(o=>`<div class="radar-mini">
      <strong dir="ltr">${escapeHtml(o.symbol)}</strong>
      ${fields(o)}
      <div class="meta-line">${issuedLine(o.issuedAt)}</div>
      </div>`).join("");
    els.radarTop.innerHTML = mini(o=>`<span class="mono">${gradeLabel(o)}</span><div class="radar-screen">${selectionHtml(o)}</div>`);
    els.radarVol.innerHTML = mini(o=>`<span><bdi dir="ltr">4h</bdi> ${trendPill(o,"trend4h")}</span><span><bdi dir="ltr">15m</bdi> ${trendPill(o,"trend15m")}</span>`);
    els.radarMovers.innerHTML = mini(o=>`<span><bdi dir="ltr">5m</bdi> ${trendPill(o,"trend5m")}</span>
      <div class="meta-line">${analysisName(analysisReasons,o.analysis?.candles?.reason)}</div>`);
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

  const currentVersion = market => market === "futures" ? "F11" : "S11";
  const isCurrentTrade = trade => instruments.has(trade.symbol) && trade.rules === currentVersion(trade.market) && trade.targets?.length === 1;
  const assessmentLabel = passed => passed === true
    ? L("اجتاز الأداء السابق التقييم", "Historical check passed") : L("تجربة فقط", "Paper only");
  const assessmentBadge = passed => `<span title="${L("تقييم الأداء السابق عند الدخول", "Historical assessment at entry")}" class="assessment-badge${passed === true ? " assessed" : ""}">${assessmentLabel(passed)}</span>`;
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
    const primary = books?.[0];
    const depthNote = current && primary
      ? `<span>${L("سعر البيع عند الدخول", "Bid at entry")} <bdi>${fmt(primary.bid)}</bdi></span>
          <span>${L("سعر الشراء عند الدخول", "Ask at entry")} <bdi>${fmt(primary.ask)}</bdi></span>`
      : hasBooks ? `
      <span>${L("دفاتر الأوامر المفحوصة عند الدخول", "Order books checked at entry")} ${books.length}</span>
      ${maxSpread != null ? `<span>${L("أوسع فرق بين العرض والطلب", "Widest bid–ask spread")} ${maxSpread.toFixed(2)} ${L("نقطة أساس", "bps")}</span>` : ""}` : "";
    return `<article class="paper-trade">
      <header>
        <strong dir="ltr">${escapeHtml(trade.symbol)}</strong>
        ${assessmentBadge(trade.qualifiedAtEntry)}
        <span class="side-tag ${sideClass(trade.side)}">${sideLabel(trade.side)}</span>
        <span class="status-tag status-${status}">${lbl(STATUS_LABEL, status)}</span>
        <span dir="ltr">${ruleLabel(trade.rules)}</span>
        ${current ? "" : `<span class="muted">${single ? L("هدف واحد سابق", "Earlier single target") : L("خروج جزئي بالقواعد السابقة", "Legacy partial exits")}</span>`}
        <span>${t("scoreGrade")} <bdi dir="ltr">${score}</bdi></span>
        <strong class="row-net ${netColor(trade.net)}">${L("الصافي المحقق", "Realized net")} ${amount(trade.net)}</strong>
      </header>
      ${tradeTimes(trade.issuedAt, trade.start, trade.exit, status)}
      ${(current || ["S9","F9","S10","F10"].includes(trade.rules)) && trade.analysis ? `<details class="entry-analysis" data-entry="${escapeHtml(trade.symbol)}-${escapeHtml(trade.start)}">
        <summary>${L("التحليل عند الدخول", "Analysis at entry")}${analysisStrip(trade.analysis)}</summary>
        ${analysisDetail(trade.analysis,true, !current)}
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
        ${["F7","F9"].includes(trade.rules) && trade.market === "futures" ? `<span class="exhaustion-note">${L("اختبار تجنّب مطاردة السعر", "No-chasing test")} · ${trade.exhaustion === true ? L("كانت ستُستبعد", "Would be excluded") : trade.exhaustion === false ? L("كانت ستبقى", "Would be kept") : L("غير محسوم", "Unknown")}</span>` : ""}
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
    technical:["الاتجاه","Trend"], candles:["الشموع","Candles"], fundamental:["أساسي","Fundamentals"]
  };
  const analysisStates = {
    pass:["اجتاز","Pass"], neutral:["محايد","Neutral"], conflict:["متعارض","Conflict"], unavailable:["غير متاح","Unavailable"]
  };
  const analysisReasons = {
    aligned:["الاتجاه يدعم الإشارة","Trend supports the signal"],
    focused_alignment:["اتجاه 15 دقيقة يوافق ساعة أو 4 ساعات","15-minute trend aligns with one or both higher timeframes"],
    calendar_clear:["لا يظهر حدث عالي التأثير ضمن النافذة","No high-impact event in the check window"],
    calendar_event:["حدث اقتصادي عالي التأثير قرب موعد الدخول","High-impact economic event near entry"],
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
        <span>${key==="fundamental" && analysis?.fundamental?.kind==="calendar" ? L("الأحداث","Calendar") : L(...label)}</span><strong>${analysisLabel(status)}</strong></span>`;
    });
    return `<span class="analysis-strip" role="group" aria-label="${L("نتائج التحليل","Analysis checks")}">${layers.join("")}</span>`;
  }

  function scoreBreakdown(points) {
    if (!points) return "";
    const weights = [
      ["trend4h",20,L("اتجاه 4 ساعات","4h trend")],
      ["trend15m",25,L("اتجاه 15 دقيقة","15m trend")],
      ["rsi15m",10,"RSI · 15m"],
      ["macd15m",10,"MACD · 15m"],
      ["momentum5m",15,L("مقارنة آخر إغلاقين على 5 دقائق","5m close vs previous")],
      ["price5m",10,L("الإغلاق مقابل المتوسط السريع على 5 دقائق","5m close vs fast average")],
      ["pattern",5,L("نموذج شموع مؤيّد","Supporting pattern")],
      ["fundamental",5,L("الفحص الأساسي","Fundamentals")],
    ];
    if (!weights.every(([key])=>Number.isFinite(points[key]))) return "";
    const total = weights.reduce((sum,[key])=>sum+points[key],0);
    return `<details class="score-breakdown">
      <summary>${L("تفصيل درجة الفحص","Screening score breakdown")} <bdi dir="ltr">${total} / 100</bdi></summary>
      <dl>${weights.map(([key,max,name])=>analysisPair(`<bdi>${name}</bdi>`,`<bdi dir="ltr">${points[key]} / ${max}</bdi>`)).join("")}</dl>
      <p>${L("تبدأ المحاكاة من 60 نقطة عند استيفاء بقية الشروط. الدرجة لا تقيس احتمال الربح.", "Simulation starts at 60 points if other conditions are met. The score is not a win probability.")}</p>
    </details>`;
  }

  function timingRule(side) {
    return side==="SHORT"
      ? L("ننتظر أن تسجّل الشمعة السابقة أعلى قمة بين آخر 12 شمعة قبل شمعة الإشارة، ثم تُغلق شمعة الإشارة دون قاع الشمعة السابقة.", "The previous candle must have the highest high of the 12 bars before the signal. The signal must close below that candle’s low.")
      : L("ننتظر أن تسجّل الشمعة السابقة أدنى قاع بين آخر 12 شمعة قبل شمعة الإشارة، ثم تُغلق شمعة الإشارة فوق قمة الشمعة السابقة.", "The previous candle must have the lowest low of the 12 bars before the signal. The signal must close above that candle’s high.");
  }
  function timingCheck(analysis) {
    const {side,candles}=analysis||{};
    if (!["LONG","SHORT"].includes(side) || typeof candles?.trigger!=="boolean") return "";
    const levelLabel=side==="SHORT" ? L("قاع الشمعة السابقة","Previous low") : L("قمة الشمعة السابقة","Previous high");
    const level=Number.isFinite(candles.triggerLevel) ? `<span>${levelLabel} <bdi dir="ltr">${fmt(candles.triggerLevel)}</bdi></span>` : "";
    return `<div class="timing-check" data-status="${candles.trigger?"pass":"neutral"}">
      <strong>${L("توقيت 5 دقائق","5m timing")} · ${candles.trigger ? L("تحقّق الشرط","Met") : L("بانتظار الكسر","Waiting for break")}</strong>
      ${level}<p>${timingRule(side)}</p>
    </div>`;
  }
  function analysisDetail(analysis,atEntry=false,legacy=false,forex=false) {
    const {technical:tech,candles,fundamental} = analysis || {};
    const trend = key => analysisName(trendNames,tech?.[key]);
    const strength = (key,digits=2) => Number.isFinite(tech?.[key]) ? `<bdi dir="ltr">${tech[key].toFixed(digits)}</bdi>` : "—";
    const priceDigits = fundamental?.kind==="calendar" ? 5 : 2;
    const patterns = arr => !Array.isArray(arr) || candles?.status === "unavailable" ? "—" :
      arr.map(name=>analysisName(patternNames,name)).join(L("، ",", ")) || L("لا نموذج","No pattern");
    const block = (key,heading,fields) => {
      const layer = analysis?.[key], status = analysisState(layer?.status);
      const reason = !legacy && layer?.reason==="mixed_trend" && status==="pass"
        ? L("أحد الاتجاهين على 4 ساعات أو 15 دقيقة يؤيد الإشارة","One of the 4-hour or 15-minute trends supports the signal")
        : analysisName(analysisReasons,layer?.reason);
      return `<section class="analysis-block" data-layer="${key}" data-status="${status}">
        <header><strong>${heading}</strong><span>${analysisLabel(status)}</span></header>
        ${reason !== "—" ? `<p>${reason}</p>` : ""}
        ${key==="technical"&&!legacy&&Number.isFinite(tech?.macdHist) ? `<p><bdi dir="ltr">MACD · 15m &nbsp; ${strength("macdHist",priceDigits+1)}</bdi></p>` : ""}
        ${fields ? `<dl>${fields}</dl>` : ""}
        ${key==="candles" && !legacy && !forex ? timingCheck(analysis) : ""}
        ${key==="technical" && !legacy && status!=="unavailable" ? `<p class="analysis-note">${L("يُحدّد اتجاه الإشارة جسم شمعة 5 دقائق المغلقة ما لم تكن دوجي. يجب أن يوافقه اتجاه 15 دقيقة أو 4 ساعات. تعرض القيم أعلاه المتوسطات والزخم على 15 دقيقة.", "The latest closed 5-minute candle sets the direction unless it is a doji. The 15-minute or 4-hour trend must agree. Averages and momentum use 15-minute candles.")}</p>` : ""}
        ${key==="fundamental" ? `<p class="analysis-note">${!legacy && status==="unavailable" && layer?.reason!=="mismatch" ? L("لم يتوفر هذا الفحص. غيابه وحده لا يمنع دخول المحاكاة.", "This check was unavailable. Its absence alone does not block paper entry.") : layer?.reason==="mismatch" ? L("عدم تطابق الأصل يمنع الدخول.", "Asset mismatch blocks entry.") : fundamentalNote(layer?.kind)}</p>` : ""}
      </section>`;
    };
    const techFields = legacy ? [
      analysisPair(L("4 ساعات","4 hours"),trend("trend4h")),
      analysisPair(L("ساعة","1 hour"),trend("trend1h")),
      analysisPair(L("15 دقيقة","15 min"),trend("trend15m")),
      ...[["ADX","adx"],["+DI","plusDI"],["−DI","minusDI"]].map(([name,key])=>analysisPair(`<bdi dir="ltr">${name}</bdi>`,strength(key))),
    ].join("") : [
      analysisPair(L("4 ساعات","4 hours"),trend("trend4h")),
      analysisPair(L("15 دقيقة","15 min"),trend("trend15m")),
      analysisPair(L("5 دقائق","5 min"),trend("trend5m")),
      analysisPair('<bdi dir="ltr">RSI · 15m</bdi>',strength("rsi15m")),
      analysisPair('<bdi dir="ltr">EMA 9 · 15m</bdi>',strength("ema9",priceDigits)),
      analysisPair('<bdi dir="ltr">EMA 21 · 15m</bdi>',strength("ema21",priceDigits)),
    ].join("");
    const candleFields = [
      analysisPair(legacy ? L("آخر 15 دقيقة","Latest 15 min") : L("آخر 5 دقائق","Latest 5 min"),patterns(candles?.patterns)),
      analysisPair(legacy ? L("الـ15 دقيقة السابقة","Previous 15 min") : L("الـ5 دقائق السابقة","Previous 5 min"),patterns(candles?.previousPatterns)),
      analysisPair(legacy ? L("آخر ساعة","Latest hour") : L("آخر 15 دقيقة","Latest 15 min"),patterns(legacy ? candles?.hourPatterns : candles?.quarterPatterns)),
    ].join("");
    return `<div class="analysis-detail">
      <header><strong>${atEntry ? L("توافق الفحوص عند الدخول","Agreement at entry") : L("التحليل الفني والأساسي","Technical and fundamental review")}</strong>
        ${analysis?.status ? `<span data-status="${analysisState(analysis.status)}">${analysisLabel(analysis.status)}</span>` : ""}
      </header>
      ${legacy?"":scoreBreakdown(analysis?.points)}
      ${block("technical",L("التحليل الفني","Technical analysis"),techFields)}
      ${block("candles",L("الشموع اليابانية","Japanese candlesticks"),candleFields)}
      ${block("fundamental",fundamental?.kind==="calendar" ? L("الأحداث الاقتصادية","Economic events") : L("التحليل الأساسي","Fundamental analysis"),fundamentalFields(fundamental))}
    </div>`;
  }

  function fundamentalFields(f) {
    const pct = (v,change=true) => Number.isFinite(v) ? `<bdi dir="ltr">${change && v>0 ? "+" : ""}${v.toFixed(2)}%</bdi>` : "—";
    const cap = Number.isFinite(f?.marketCapUsd)
      ? `<bdi dir="ltr">$${f.marketCapUsd.toLocaleString("en-US",{maximumFractionDigits:0})}</bdi>` : "—";
    const data = [];
    if (f?.kind === "calendar" && f.eventAt) data.push(analysisPair(L("موعد الحدث بتوقيت الإمارات","Event time (UAE)"),timeStamp(f.eventAt)));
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
    if (kind==="calendar") return L("يمنع الحدث عالي التأثير الدخول خلال 15 دقيقة قبله وبعده.", "A high-impact event blocks entry for 15 minutes before and after it.");
    if (kind==="network") return L("نقارن نشاط 7 أيام بالـ28 يومًا السابقة. التوقيت بداية آخر يوم محسوب، وننتظر يومًا إضافيًا بعد إغلاقه حتى تكتمل البيانات. القيمة السوقية محسوبة على إجمالي المعروض الحالي.", "We compare 7 days of activity with the preceding 28 days. Time marks the start of the last day used, with an extra day after close for processing. Valuation uses current total supply.");
    if (kind==="supply") return L("يقيس الفحص مخاطر المعروض والقيمة السوقية. لا يقيس احتياطي الذهب ولا يتنبأ باتجاه السعر.", "Market cap and circulating supply screen for risk only. The check does not measure gold reserves or predict the price.");
    return L("لم تتوفر معلومات عن نوع الفحص.", "The type of check is unavailable.");
  }

  function analysisStats(stats) {
    if (!stats || !Number.isInteger(stats.total)) return "";
    const value = key => `<bdi data-stat="${key}">${Number.isInteger(stats[key]) ? stats[key] : "—"}</bdi>`;
    const scope = L("إشارات باتجاه محدد ودرجة 60 فأعلى في آخر مسح","Directional signals scoring 60 or higher in the latest scan");
    const passed = L("توافق الاتجاه والشمعة والفحص الأساسي","Trend, candle and fundamental checks aligned");
    const summary = stats.total > 0
      ? `<strong>${passed}</strong><bdi class="mono" dir="ltr">${value("aligned")}/${value("total")}</bdi><span>${scope}</span>`
      : `<strong>${scope}</strong><bdi class="mono">${value("total")}</bdi><span>${passed} · ${value("aligned")}</span>`;
    return `<section class="analysis-stats">
      <div>${summary}</div>
      <dl>
        ${analysisPair(L("بيانات مكتملة","Complete data"),value("complete"))}
        ${analysisPair(L("بيانات ناقصة","Missing data"),value("missing"))}
        ${analysisPair(L("اجتازت الفني","Technical passes"),value("technical"))}
        ${analysisPair(L("اجتازت الشموع","Candle passes"),value("candles"))}
        ${analysisPair(L("اجتازت الأساسي","Fundamental passes"),value("fundamental"))}
      </dl>
      <p class="muted">${L("تتأثر نتيجة الدخول أيضًا بتوفر سعر مناسب وحدود المخاطرة.", "Paper entry also depends on the available quote and risk limits.")}</p>
    </section>`;
  }

  function screeningReason(reason) {
    const labels = {
      technical: ["الاتجاه أو الزخم لا يدعم الدخول", "Trend or momentum does not support entry"],
      trigger: ["بانتظار كسر على 5 دقائق", "Waiting for a 5m swing break"],
      candles: ["شمعة 5 دقائق لم تؤكد الاتجاه", "No confirmation from the 5-minute candle"],
      open: ["صفقة قيد المتابعة", "Existing position"], closed: ["السوق مغلق","Market closed"],
      spread: ["فارق الأسعار واسع", "Spread too wide"], delayed: ["بيانات متأخرة", "Delayed quote"],
      gap: ["فجوة سعرية", "Price gap"], waiting: ["انتظار اتجاه واضح","Waiting for direction"],
      no_direction: ["لا اتجاه واضح", "No clear direction"], calendar_event:["حدث اقتصادي قريب","Economic event nearby"],
      fundamental: ["لم يجتز الفحص الأساسي", "Fundamental check failed"], fundamental_missing: ["البيانات الأساسية ناقصة", "Missing fundamental data"],
      late: ["تأخر الدخول", "Late entry"], invalidated: ["فقدت الإشارة شروطها قبل الدخول", "Signal invalidated before entry"],
      history_missing: ["سجل الأسعار غير مكتمل", "Incomplete price history"], duplicate: ["إشارة مكررة", "Duplicate signal"],
      unsynced: ["اختلاف توقيت البيانات", "Unsynchronised data"],
      market: ["اتجاه السوق", "Market direction"], liquidity: ["السيولة أو التذبذب", "Liquidity or volatility"],
      flow: ["ضغط التداول", "Trade flow"], resistance: ["زخم أو مقاومة", "Momentum or resistance"],
      retest: ["تأكيد الكسر", "Breakdown check"], funding: ["التمويل", "Funding"], oi: ["العقود المفتوحة", "Open interest"],
      same_wave: ["تكرار الاتجاه في الشمعة", "Same direction in one candle"],
      net_reward: ["الهدف بعيد بعد التكاليف", "Target too far after costs"], levels: ["ابتعاد السعر أو مستويات الصفقة", "Price drift or levels"],
      score: ["الدرجة أقل من 60 نقطة", "Score below 60"],
      stale: ["انتهت صلاحية القراءة", "Reading is out of date"],
      stale_quote: ["تسعير التنفيذ قديم", "Execution quote is stale"],
      invalid_quote: ["تعذّر التحقق من سعر التنفيذ", "Execution quote could not be verified"],
      quote: ["تسعير التنفيذ غير متاح", "Execution quote unavailable"], unsupported: ["زوج غير مدعوم", "Unsupported pair"], cooldown: ["انتظار 15 دقيقة بعد الإغلاق", "15-minute cooldown after close"], invalid_signal: ["إشارة غير صالحة", "Invalid signal"],
      paused: ["توقف مؤقت", "Entries paused"], capacity: ["حد الصفقات المفتوحة", "Open trade limit"],
      risk: ["صفقة مفتوحة أو حد المخاطرة", "Open position or risk limit"], depth: ["تعذّر تنفيذ الحجم بالسعر المتاح", "Insufficient size at the available price"],
      confirmation: ["توافق المصادر", "Source agreement"], offline: ["البيانات غير متاحة", "Data unavailable"]
    };
    const code = String(reason || "");
    const depthCodes = {
      depth_stale:"stale_quote", depth_invalid:"invalid_quote", depth_unavailable:"quote",
      depth_spread:"spread", depth_unsupported:"unsupported", depth_size:"depth",
    };
    const key = Object.hasOwn(depthCodes,code) ? depthCodes[code] : code.startsWith("confirmation_") ? "confirmation" : code;
    return Object.hasOwn(labels, key) ? L(...labels[key]) : L("شروط الدخول", "Entry requirements");
  }

  function selectionInfo(o) {
    const decision = o.selection;
    const labels = {
      entered: L("تم الدخول التجريبي", "Paper entry filled"),
      closed: L("صفقة تجريبية مغلقة", "Simulated trade closed"),
      pending: L("بانتظار الفحص", "Awaiting review"),
      rejected: L("لا دخول جديد", "No new entry")
    };
    if (!decision || !Object.hasOwn(labels, decision.status) ||
        (["entered", "closed"].includes(decision.status) && !hasFill(o))) {
      if (o.side==="AVOID") return {status:"candidate",label:L("لا دخول جديد · السوق الفوري للشراء فقط","No new entry · spot is long only")};
      if (o.side==="WAIT" && o.analysis?.candles?.reason==="indecision")
        return {status:"candidate",label:L("انتظار · شمعة 5 دقائق بلا اتجاه واضح","Waiting · indecisive 5-minute candle")};
      return {status:"candidate", label:["LONG", "SHORT"].includes(o.side) ? L("فرصة أولية", "Candidate") : L("لا دخول جديد", "No new entry")};
    }
    if (decision.status === "rejected" && decision.reason === "trigger" && ["LONG","SHORT"].includes(o.side)) {
      const waiting=o.side==="SHORT" ? L("انتظار كسر القاع (5د)","Awaiting 5m break below the low")
        : L("انتظار اختراق القمة (5د)","Awaiting 5m break above the high");
      return {status:decision.status,label:labels.rejected + " · " + waiting};
    }
    const check = o.analysis?.[decision.reason];
    const message = check && ["technical","candles","fundamental"].includes(decision.reason) && check.status!=="pass"
      ? analysisName(analysisReasons,check.reason) : "—";
    const reason = decision.status === "rejected" && decision.reason
      ? " · " + (message!=="—" ? message : screeningReason(decision.reason)) : "";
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
    const title = L("تقييم الأداء السابق", "Historical assessment");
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
      <p class="muted">${L("يُقيَّم كل اتجاه على آخر 30 صفقة محاكاة مغلقة في هذا السوق والإصدار. هذا تقييم منفصل عن درجة الفحص ولا يشترط اجتيازه لفتح صفقة تجريبية.", "Each side uses the latest 30 closed paper trades for this market and version. This assessment is separate from the screening score. Paper trades may open before it passes.")}</p>
      <div class="evidence-sides">${rows}</div>
      <details class="execution-details"><summary>${L("شروط اجتياز التقييم", "How the assessment works")}</summary>
        <p class="muted">${L("تحتاج العينة إلى 30 إغلاقًا بنتائج مؤكدة. يجب أن يكون الصافي موجبًا في كل نصف من 15 صفقة، وأن يظل صافي المجموعة موجبًا بعد استبعاد أفضل صفقة.", "The test needs 30 closes with reliable results. Each group of 15 must have positive net P/L. The full sample must also stay positive after removing its best trade.")}</p>
        <p class="muted">${L("نختبر أيضًا تحمّل تكاليف تنفيذ أعلى. نخصم من صافي العينة الأصلية 0.05% إضافية من قيمة كل دخول وكل خروج، ويجب أن يبقى الناتج موجبًا. نحافظ في هذا التقدير على الصفقات وأحجامها كما سُجّلت.", "A separate stress check subtracts another 0.05% of the value of every entry and exit from the original sample net. The result must stay positive. This estimate keeps trades and quantities fixed.")}</p>
      </details>
      <p class="muted">${L("اجتياز الاختبار يخص المحاكاة فقط ولا يضمن الربح أو يشكّل توصية بالتداول.", "Passing the internal test applies only to this simulation. It offers no guarantee of profit or recommendation to trade.")}</p>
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
        <div><span class="journal-tag">${version}</span>
          <h2>${marketLabel()} · ${L("هدف واحد", "Single target")}</h2></div>
        <span class="muted">${L("آخر دورة بتوقيت الإمارات", "Last cycle (UAE)")} ${r.last ? timeStamp(r.last) : "—"}</span>
      </header>
      ${staleWarning(r.last)}
      ${qualified?.n ? `<section class="journal-group assessed-outcomes">
        <h3>${L("نتيجة الصفقات التي اجتازت التقييم عند الدخول", "Trades that passed at entry")}</h3>
        <p class="muted">${L("مغلقة", "Closed")} ${qualified.n} · ${L("رابحة", "Profitable")} ${qualified.wins} · ${L("الصافي بعد التكاليف", "Net after costs")} <strong class="${netColor(qualified.net)}">${amount(qualified.net)}</strong></p>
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
      ${group(L("الصفقات المفتوحة", "Open trades"), entries, L("لا توجد صفقات مفتوحة بهذه القواعد.", "No open trades under these rules."))}
      ${group(L("الصفقات المغلقة", "Closed trades"), exits, row?.count ? L("لا توجد صفقات بهذه القواعد ضمن آخر الإغلاقات المعروضة.", "No matching trades in the latest closes.") : L("لم تُغلق أي صفقة بهذه القواعد بعد.", "No trades have closed under these rules yet."))}
      ${r.count > r.closed.length ? `<p class="muted">${L("يشمل الملخص كامل السجل، وتعرض القوائم آخر", "Totals use the full journal. Lists include the last")} ${r.closed.length} ${L("إغلاق في هذا السوق عبر جميع النسخ.", "closes across all versions in this market.")}</p>` : ""}
      ${evidenceView(r,market)}
      <details class="journal-fold" id="scan-checks"><summary>${L("نتائج الفحص الأخير", "Latest screening results")}</summary>
        ${analysisStats(r.analysisStats)}
        ${screeningSummary(r.marketSkipped)}
      </details>
      <details class="journal-fold" id="entry-rules"><summary>${L("قواعد الدخول واحتساب التكاليف", "Entry rules and costs")}</summary>
        <p>${L("يحدّد جسم شمعة 5 دقائق المغلقة اتجاه الإشارة. ننتظر عند الدوجي أو وجود نموذج معاكس. يجب أن يؤيد اتجاه 15 دقيقة أو 4 ساعات الإشارة. الحد الأدنى للدخول التجريبي 60 من 100.", "Each closed 5-minute candle sets the signal direction. A doji or opposing pattern blocks entry. Either the 15-minute or 4-hour trend must agree. The minimum paper entry score is 60/100.")}</p>
        <p><strong>${L("توقيت الشراء على 5 دقائق","5m long timing")}</strong> · ${timingRule("LONG")}</p>
        ${market==="futures" ? `<p><strong>${L("توقيت البيع على 5 دقائق","5m short timing")}</strong> · ${timingRule("SHORT")}</p>` : ""}
        <p>${L("يراجع التحليل الأساسي نشاط شبكة بيتكوين أو معروض الذهب المرمّز. يمنع التعارض الدخول. لا تضيف ضوابط التنفيذ والمخاطرة نقاطًا إلى الدرجة.", "Fundamental checks cover Bitcoin network activity or tokenized gold supply. A conflict blocks entry. Execution and risk controls do not add points to the score.")}</p>
        <p>${L("تعتمد المحاكاة على سعر الشراء أو البيع المتاح في السوق المحدد. مسافة الوقف هي الأكبر بين 3 أضعاف متوسط المدى الحقيقي على 15 دقيقة و0.8% من إغلاق شمعة الإشارة. الهدف الصافي 1.25 ضعف المخاطرة بعد التكاليف وقبل التمويل.", "The simulation uses the available ask or bid in the selected market. The stop uses the larger of 3 times the 15-minute ATR and 0.8% of the signal candle close. The net target is 1.25 times risk after costs and before funding.")}</p>
        <p>${L("لكل أصل صفقة واحدة مفتوحة بين السوقين. ننتظر 15 دقيقة بعد إغلاقها قبل إعادة الدخول على الأصل نفسه.", "Only one position per asset can be open across both markets. The simulation waits 15 minutes after closing it before re-entry.")}</p>
        <p>${L("تبدأ مهلة الدخول عند إغلاق شمعة الإشارة وتستمر أقل من دقيقتين. تُستبعد الإشارة إذا سبق أن لمس السعر الهدف أو الوقف أو تعذّر التحقق من حركة السعر قبل الدخول.", "The entry window closes two minutes after the signal candle closes. A prior target or stop touch, or an incomplete price history, rules out entry.")}</p>
        <p>${capital} ${L("تُحتسب رسوم 0.1% وانزلاق 0.05% لكل جانب. يُقاس العائد مقابل المخاطرة بعدهما وقبل التمويل. وقت الخروج تقديري بدقة دقيقة، ولا يسبق وقت الدخول.", "Each side incurs 0.1% fees and 0.05% slippage. Reward to risk accounts for both before funding. Exit times use minute resolution and cannot precede the fill.")}</p>
      </details>
      <p class="journal-equity">${L("قيمة المحفظة المشتركة لكل نسخ V3 في السوقين", "Combined equity across both markets and all V3 versions")} <strong><bdi dir="ltr">$${Number(r.equity).toFixed(2)} / $1,000</bdi></strong></p>
      ${earlier.length || legacy.length ? `<details class="journal-fold" id="legacy-v3">
        <summary>${L("أرشيف V3 بالقواعد والأصول السابقة", "V3 archive · earlier rules and assets")} · ${L("مفتوحة", "Open")} ${r.open.length - entries.length} · ${L("مغلقة", "Closed")} ${r.count - (row?.count ?? exits.length)}</summary>
        <p class="muted">${L("يحتفظ كل إصدار بقواعد خروجه. استخدمت نسخ S6 وF6 وS7 وF7 وS9 وF9 وS10 وF10 هدفًا واحدًا، والإصدارات الأقدم خروجًا جزئيًا. نتائج الأرشيف منفصلة عن الإصدار الحالي.", "Each version retains its exit rules. S6, F6, S7, F7, S9, F9, S10 and F10 used one target. Earlier versions used partial exits. The current summary excludes this archive.")}</p>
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
  function showPaperFills(entries,last) {
    els.fills.hidden = !entries.length;
    if (!entries.length) {
      els.fills.replaceChildren();
      return;
    }
    const rows = entries.map(trade => `<article class="fill-strip" data-symbol="${escapeHtml(trade.symbol)}">
      <header>
        <strong dir="ltr">${escapeHtml(trade.symbol)}</strong>
        <span class="side-tag ${sideClass(trade.side)}">${sideLabel(trade.side)}</span>
        ${assessmentBadge(trade.qualifiedAtEntry)}
      </header>
      <dl>
        ${analysisPair(t("colEntry"),fmt(trade.price))}
        ${analysisPair(t("colTarget"),`<span class="up">${fmt(trade.targets[0])}</span>`)}
        ${analysisPair(t("colStop"),`<span class="down">${fmt(trade.stop)}</span>`)}
      </dl>
      <div class="meta-line">${L("وقت الدخول بتوقيت الإمارات","Filled (UAE)")} ${timeStamp(trade.start)}</div>
    </article>`).join("");
    els.fills.innerHTML = `<div class="section-heading">
      <h2>${L("صفقات تجريبية مفتوحة","Open paper positions")} · ${entries.length}</h2>
      <button type="button" class="jump-to-entries">${L("التفاصيل","Details")} ↓</button>
    </div>${staleWarning(last)}<div class="fill-list">${rows}</div>`;
  }

  let journalRequest = 0, staleTimer;
  async function loadV3() {
    const market = state.market, el = document.getElementById("v3"), overview = document.getElementById("dashboard-entries");
    const request = ++journalRequest;
    try {
      const r = await fetchJson("/api/v3-report");
      if (request !== journalRequest || market !== state.market || !state.authenticated) return;
      if (r.current!==currentVersion(market)) {
        showPaperFills([]);
        overview.textContent = el.textContent = L("بانتظار تحديث سجل المحاكاة لهذا الإصدار.","Awaiting a journal update for this version.");
        return;
      }
      const currentOpen = r.open.filter(isCurrentTrade);
      showPaperFills(currentOpen,r.last);
      const expandedEntries = [overview,el].map(view=>new Set(
        Array.from(view.querySelectorAll(".entry-analysis[open]"),node=>node.dataset.entry)
      ));
      overview.innerHTML = `<div class="section-heading"><h2>${L("صفقات المحاكاة المفتوحة", "Open simulated trades")} · ${currentVersion(market)} (${currentOpen.length})</h2>
        <span class="meta-line">${L("آخر دورة بتوقيت الإمارات", "Last cycle (UAE)")} ${r.last ? timeStamp(r.last) : "—"}</span></div>
        ${staleWarning(r.last)}
        <p class="muted score-explainer">${t("scoreNote")}</p>
        ${evidenceView(r,market,true)}
        ${currentOpen.length ? `<div class="paper-list">${currentOpen.map(v3Trade).join("")}</div>` : `<p class="muted">${L("لا توجد صفقات مفتوحة بالقواعد الحالية.", "No open trades under current rules.")}</p>`}`;
      const expanded = document.getElementById("legacy-v3")?.open;
      const openLogs = ["#scan-checks","#entry-rules"].filter(selector=>el.querySelector(selector)?.open);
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
        showPaperFills([]);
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

  const fxHealth = {
    ok:["تسعير متاح","Quote available"], closed:["السوق مغلق","Market closed"],
    delayed:["تأخّر التسعير","Delayed quote"], unavailable:["التسعير غير متاح","Quote unavailable"],
    invalid_quote:["تعذّر التحقق من السعر","Quote could not be verified"],
    invalid_candles:["بيانات شموع غير صالحة","Invalid candle data"],
    history_missing:["سجل الأسعار غير مكتمل","Price history incomplete"],
  };
  const fxPrice = price => Number.isFinite(price) && price>0 ? price.toFixed(5) : "—";
  let fxRequest = 0;
  async function loadForex() {
    const request = ++fxRequest;
    if (!state.authenticated || state.panel!=="forex") return;
    renderForex();
    try {
      const data = await fetchJson("/api/forex");
      if (request !== fxRequest || state.panel!=="forex" || !state.authenticated) return;
      state.forex = data.symbol==="EURUSD" && data.market==="forex" ? data : {reason:"unavailable"};
    } catch {
      if (request !== fxRequest || state.panel!=="forex" || !state.authenticated) return;
      state.forex = {reason:"unavailable"};
    }
    renderForex();
  }

  function fxTrade(trade) {
    const closed = trade.exit!=null;
    const score = Number.isFinite(trade.rawScore) ? gradeLabel({score:trade.rawScore}) :
      Number.isFinite(trade.score) ? trade.score+"/100" : "—";
    return `<article class="paper-trade fx-trade">
      <header><strong dir="ltr">EUR/USD</strong><span class="journal-tag">${ruleLabel(trade.rules)}</span>
        <span class="side-tag ${sideClass(trade.side)}">${sideLabel(trade.side)}</span>
        <span class="status-tag ${closed ? "status-closed" : "status-open"}">${closed ? L("مغلقة","Closed") : L("مفتوحة","Open")}</span>
        <span>${t("scoreGrade")} <bdi dir="ltr">${score}</bdi></span>
        ${closed ? `<strong class="row-net ${netColor(trade.net)}">${L("الصافي","Net")} ${amount(trade.net)}</strong>` : ""}
      </header>
      <div class="trade-facts">
        <span>${t("colEntry")} <bdi>${fxPrice(trade.price)}</bdi></span>
        <span class="up">${t("colTarget")} <bdi>${fxPrice(trade.targets?.[0])}</bdi></span>
        <span class="down">${t("colStop")} <bdi>${fxPrice(trade.stop)}</bdi></span>
        ${closed ? `<span>${L("الخروج","Exit")} <bdi>${fxPrice(trade.exitPrice)}</bdi> · ${analysisName(exitReasons,trade.why)}</span>` : ""}
      </div>
      <div class="trade-facts">
        ${Number.isFinite(trade.size) ? `<span>${L("الحجم","Size")} <bdi dir="ltr">$${trade.size.toFixed(2)}</bdi></span>` : ""}
        ${Number.isFinite(trade.plannedLoss) ? `<span>${L("المخاطرة المخططة","Planned risk")} <bdi dir="ltr">$${trade.plannedLoss.toFixed(2)}</bdi></span>` : ""}
      </div>
      ${tradeTimes(trade.issuedAt,trade.start,trade.exit,closed?"closed":"open")}
      ${trade.analysis ? `<details class="entry-analysis" data-entry="fx-${escapeHtml(trade.start)}"><summary>${L("التحليل عند الدخول","Analysis at entry")}</summary>${analysisDetail(trade.analysis,true,trade.rules==="FX10",true)}</details>` : ""}
    </article>`;
  }

  function fxJournal(journal) {
    if (!journal || journal.current!=="FX11") return `<p class="journal-warning">${L("سجل محاكاة الفوركس غير متاح.","Forex journal unavailable.")}</p>`;
    const rows = items => (items || []).filter(x=>x.symbol==="EURUSD" && x.rules==="FX11");
    const open=rows(journal.open), closed=rows(journal.closed);
    const summary=journal.byRules?.find(x=>x.rules==="FX11");
    const legacy=journal.byRules?.find(x=>x.rules==="FX10");
    const previous=[...(journal.open||[]),...(journal.closed||[])].filter(t=>t.symbol==="EURUSD" && t.rules==="FX10");
    const usd = x => Number.isFinite(x) ? `<bdi dir="ltr">$${x.toFixed(2)}</bdi>` : "—";
    const stat = (label,value,css="") => `<div class="journal-metric"><span>${label}</span><strong class="${css}">${value}</strong></div>`;
    return `<section id="fx-journal" class="block">
      <header class="journal-header"><h2>${L("سجل محاكاة الفوركس","Forex paper journal")}</h2><span class="journal-tag">FX11</span></header>
      <p class="muted">${L("رصيد الفوركس مستقل بدأ بألف دولار ويشمل الإصدارات السابقة. أرقام الإغلاقات تخص FX11 فقط.","The separate $1,000 forex account includes prior versions. Closing figures cover FX11 only.")}</p>
      <div class="journal-metrics">
        ${stat(L("قيمة الحساب","Equity"),usd(journal.equity))}
        ${stat(L("الرصيد النقدي","Cash"),usd(journal.cash))}
        ${stat(L("صافي المغلقة","Closed net"),summary?.count ? amount(summary.net) : "—",netColor(summary?.net))}
        ${stat(L("الصفقات المغلقة","Closed trades"),Number.isInteger(summary?.count)?summary.count:"—")}
      </div>
      <h3>${L("الصفقات المفتوحة","Open trades")} · FX11 · ${open.length}</h3>
      ${open.length ? `<div id="fx-open" class="paper-list">${open.map(fxTrade).join("")}</div>` : `<p class="journal-empty">${L("لا توجد صفقة مفتوحة حاليًا.","No open position.")}</p>`}
      ${journal.open?.length ? `<p class="meta-line">${L("تعتمد قيمة الحساب على آخر سعر متاح للمركز المفتوح.", "Equity uses the last available mark for the open position.")}</p>` : ""}
      ${closed.length ? `<details id="fx-history" class="journal-fold"><summary>${L("آخر الصفقات المغلقة","Recent closes")} · ${closed.length}</summary>
        <div class="paper-list">${closed.map(fxTrade).join("")}</div></details>` : ""}
      ${previous.length || legacy?.count || legacy?.open ? `<details id="fx-legacy" class="journal-fold">
        <summary>${L("أرشيف الفوركس","Forex archive")} · FX10 · ${L("مفتوحة","Open")} ${legacy?.open ?? previous.filter(t=>!t.exit).length}</summary>
        ${legacy ? rulesBreakdown([legacy]) : ""}
        <div class="paper-list">${previous.map(fxTrade).join("")}</div>
      </details>` : ""}
    </section>`;
  }

  function fxDecision(f,signal) {
    const selection = signal?.selection;
    const match = trade=>trade.symbol==="EURUSD" && trade.rules==="FX11" && trade.side===signal.side &&
      trade.signalCandleAt===signal.signalCandleAt;
    const filled = selection?.status==="entered" && f.journal?.open?.some(match);
    const closed = selection?.status==="entered" && f.journal?.closed?.some(match);
    const statuses = {
      entered:filled ? L("دخول تجريبي","Paper entry") : closed ? L("صفقة تجريبية مغلقة","Closed paper trade") : L("انتظار تأكيد السجل","Awaiting journal confirmation"),
      closed:L("صفقة تجريبية مغلقة","Closed paper trade"),
      pending:L("بانتظار الفحص","Pending checks"), rejected:L("لا دخول جديد","No new entry"),
      waiting:L("انتظار","Waiting"), open:L("صفقة قيد المتابعة","Tracking a position")
    };
    const label = Object.hasOwn(statuses,selection?.status) ? statuses[selection.status] : L("لا دخول جديد","No new entry");
    const note = selection?.reason==="fundamental" && signal?.analysis?.fundamental?.reason==="calendar_event"
      ? "calendar_event" : selection?.reason;
    const layer = ["technical","candles"].includes(note) ? signal?.analysis?.[note] : null;
    const message = signal?.side==="WAIT" && signal?.analysis?.candles?.reason==="indecision"
      ? analysisName(analysisReasons,"indecision") : layer ? analysisName(analysisReasons,layer.reason) : "—";
    const reason = !filled && note && note!=="ok" ? " · "+(message==="—" ? screeningReason(note) : message) : "";
    return `<div class="signal-assessment"><strong class="selection ${filled?"selection-entered":"selection-candidate"}">${label}${reason}</strong>
      <span class="side ${filled?sideClass(signal.side):"candidate-side"}">${filled ? sideLabel(signal.side) : signalDirection(signal)}</span></div>`;
  }

  function renderForex() {
    if (state.panel!=="forex") return;
    const root=document.getElementById("fx-body"), f=state.forex;
    if (!f) {
      root.textContent = els.meta.textContent = t("loading");
      els.dataPill.textContent = "EUR/USD";
      els.dataPill.dataset.health = "pending";
      return;
    }
    const usable = f.ok===true && f.available===true && !f.closed && !f.delayed && f.reason==="ok" &&
      [f.price,f.bid,f.ask,f.asOf].every(v=>Number.isFinite(v) && v>0) && f.ask>=f.bid;
    const reason = usable ? "ok" : f.closed ? "closed" : f.delayed ? "delayed" :
      (Object.hasOwn(fxHealth,f.reason) && f.reason!=="ok" ? f.reason : "unavailable");
    const status = L(...fxHealth[reason]);
    const signal = usable ? f.signal : null;
    const openDetails = [...root.querySelectorAll("details[open]")].map(n=>n.id || n.dataset.entry);
    els.dataPill.textContent = "EUR/USD · "+status;
    els.dataPill.dataset.health = usable ? "ok" : "warn";
    els.meta.textContent = f.last ? L("آخر فحص","Last check")+" · "+dubaiTime(f.last)+" "+L("الإمارات","UAE") : status;
    const pair = (name,value) => analysisPair(name,`<bdi dir="ltr">${value}</bdi>`);
    const decimal = n => Number.isFinite(n) ? n.toFixed(2) : "—";
    root.innerHTML = `<article id="fx-decision" class="block forex-block" data-health="${reason}">
      <header class="forex-head"><div class="asset-identity"><span class="asset-icon" aria-hidden="true">€</span>
        <div><h2 dir="ltr">EUR/USD</h2><p class="meta-line">${L("اليورو مقابل الدولار","Euro / US dollar")}</p></div></div>
        <strong id="forex-badge" class="status-tag ${usable?"status-open":"warn"}">${status}</strong></header>
      ${signal ? fxDecision(f,signal) : `<p class="journal-warning">${L("لا يوجد قرار دخول جديد. تستمر متابعة السجل بشكل مستقل.","No new entry decision. The journal is tracked separately.")}</p>`}
      ${usable ? `<dl class="fx-quotes">
        ${pair(L("منتصف السعر","Mid"),fxPrice(f.price))}
        ${pair(L("سعر بيع اليورو","Bid"),fxPrice(f.bid))}
        ${pair(L("سعر شراء اليورو","Ask"),fxPrice(f.ask))}
        ${pair(L("الفارق بالنقاط","Spread (pips)"),decimal(f.spreadPips))}
      </dl>
      <p class="meta-line">${L("وقت التسعير بتوقيت الإمارات","Quote time (UAE)")} ${timeStamp(f.asOf)}</p>` : ""}
      ${signal ? `<div class="fx-readings"><strong>${t("scoreGrade")} <bdi dir="ltr">${gradeLabel(signal)}</bdi></strong>
        <span>RSI · 15m <bdi>${decimal(signal.analysis?.technical?.rsi15m)}</bdi></span>
        <span>ATR · 15m <bdi>${fxPrice(signal.indicators?.atr)}</bdi></span></div>
        ${analysisStrip(signal.analysis)}
        <p class="meta-line">${L("حد الدخول 60 من 100. الدرجة لا تعني احتمال الربح.", "Paper entry threshold 60/100. This score is not a win probability.")}</p>
        <div class="trade-times"><span>${issuedLine(signal.issuedAt)}</span>${signal.selection?.at && signal.selection.at!==Date.parse(signal.issuedAt) ? `<span>${L("وقت القرار","Decision time")} ${timeStamp(signal.selection.at)}</span>` : ""}<span>${L("إغلاق شمعة 5 دقائق","5-minute candle close")} ${timeStamp(signal.signalCandleAt)}</span></div>
        <details id="fx-analysis" class="journal-fold"><summary>${L("تفاصيل التحليل والأحداث","Analysis and calendar")}</summary>${analysisDetail(signal.analysis,false,false,true)}</details>` : ""}
    </article>
    ${fxJournal(f.journal)}
    <details class="block journal-fold" id="fx-rules"><summary>${L("قواعد محاكاة الفوركس","Forex simulation rules")}</summary>
      <p>${L("يُفحص السوق كل 5 دقائق. الأسعار المعروضة لقطة إرشادية لها توقيت محدد. عند الدخول، يجب أن يقل عمر التسعير عن دقيقتين وألا يتجاوز الفارق 3 نقاط.", "A check runs every 5 minutes. Quotes are timestamped, indicative snapshots. Entry requires a quote less than two minutes old with a spread of at most 3 pips.")}</p>
      <p>${L("الحد الأدنى 60 نقطة للدخول التجريبي. يحدّد جسم شمعة 5 دقائق المغلقة اتجاه الإشارة. ننتظر عند الدوجي أو وجود نموذج معاكس. يجب أن يؤيد اتجاه 15 دقيقة أو 4 ساعات الإشارة. يتوقف الدخول حول الأحداث الاقتصادية عالية التأثير من 15 دقيقة قبل الحدث إلى 15 دقيقة بعده عند توفر التقويم. بعد إغلاق صفقة، ننتظر 15 دقيقة قبل الدخول التالي.", "Paper entry requires 60 points. A closed 5-minute candle sets the direction. The 15-minute or 4-hour trend must agree. A doji or opposing pattern blocks entry. Where calendar data is available, entry is blocked within 15 minutes of a high-impact event. There is a 15-minute cooldown after each close.")}</p>
      <p>${L("تفتح المحاكاة صفقات الشراء بسعر شراء اليورو، وصفقات البيع بسعر بيعه. عند التحقق من الخروج بشموع منتصف السعر نستخدم نصف فارق الدخول لتقدير السعر المتاح.", "Longs open at the ask and shorts at the bid. For exits checked against mid-price candles, the simulation estimates the executable price using half of the opening spread.")}</p>
      <p>${L("الهامش حتى 100 دولار برافعة 10×. المخاطرة المخططة حتى 5 دولارات قبل الفجوات. الوقف عند الأكبر بين 1.6 ضعف متوسط المدى الحقيقي على 15 دقيقة و3 أضعاف الفارق. الهدف 1.25 ضعف المخاطرة، وحد المدة 4 ساعات تداول.", "Up to $100 margin at 10× leverage. Planned risk is at most $5 before gaps. The stop uses the larger of 1.6 times 15-minute ATR and three spreads. The target is 1.25 times risk. Time limit is four trading hours.")}</p>
    </details>`;
    root.querySelectorAll("details[id],details[data-entry]").forEach(node=>{ if (openDetails.includes(node.id || node.dataset.entry)) node.open=true; });
  }

  function renderCoverage() {
    const scanned = new Set(rankedOpportunities().map(o=>o.symbol));
    const missing = [...instruments].filter(symbol=>!scanned.has(symbol));
    const warning=document.getElementById("scope-warning");
    document.getElementById("coverage-line").textContent = state.data
      ? L(`تم فحص ${scanned.size} من 2`, `${scanned.size} of 2 screened`) : "";
    warning.hidden = !state.data || !missing.length;
    warning.textContent = warning.hidden ? "" : L("لا تتوفر بيانات فحص كافية لـ ", "Insufficient screening data for ") + missing.join(" · ");
  }

  function renderAlerts() {
    const alerts = focused(state.alerts);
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
      .replace(/https?:\/\/[^\s"<>]*(?:binance|netlify|railway|okx|bybit|coinmetrics|coingecko|biquote)[^\s"<>]*/gi, state.lang === 'ar' ? 'اتصال بيانات السوق' : 'market data connection')
      .replace(/binance-usdm-futures/gi, state.lang === 'ar' ? 'بيانات العقود الآجلة' : 'futures market data')
      .replace(/binance-data-api/gi, state.lang === 'ar' ? 'بيانات السوق الفوري' : 'spot market data')
      .replace(/(?:data-api\.)?binance\.(?:vision|com)/gi, state.lang === 'ar' ? 'مزود بيانات السوق' : 'market data provider')
      .replace(/binance|bybit|okx|coinmetrics|coingecko|biquote/gi, state.lang === 'ar' ? 'السوق' : 'market')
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
      ...(filled ? [[L("التقييم عند الدخول", "Historical assessment at entry"), assessmentLabel(signal.selection.qualifiedAtEntry)]] : []),
      ...(signal.selection?.at ? [[L("وقت القرار بتوقيت الإمارات", "Decision time (UAE)"), dubaiTime(signal.selection.at)]] : []),
    ];
    const rows = [
      ...(filled ? [
        [L("سعر الدخول التجريبي", "Simulated fill price"), fmt(signal.entryPrice)],
        [t("colTarget"), fmt(signal.target)],
        [t("colStop"), fmt(signal.stopPrice)],
        [t("colRR"), rr(signal.riskReward)],
      ] : [[t("currentPrice"), fmt(signal.currentPrice)]]),
      [t("colScore"), `${gradeLabel(signal)} · ${L("ليست احتمال ربح","not a win probability")}`],
      ...(Number.isFinite(signal.signalPrice) ? [[L("سعر الإشارة عند إغلاق الشمعة","Signal candle close price"), fmt(signal.signalPrice)]] : []),
      [L("إغلاق شمعة 5 دقائق","5-minute candle close time"), dubaiTime(signal.signalCandleAt)],
      ...(filled && signal.selection?.status !== "closed" ? [[L("انتهاء المدة", "Time limit"), dubaiTime(signal.expiresAt)]] : []),
      ...(signal.tradeType === "futures" && signal.funding?.available ? [
        [L("معدل التمويل المبلّغ", "Reported funding rate"), signal.funding?.available ? `${(signal.funding.lastFundingRate*100).toFixed(4)}% · ${dubaiTime(signal.funding.observedAt)}` : L("غير متاح", "Unavailable")],
        [L("موعد التمويل القادم", "Next funding time"), dubaiTime(signal.funding?.nextFundingTime)],
      ] : []),
      ...(filled && signal.tradeType==="futures" ? [
        [L("افتراض المحاكاة","Simulation assumption"),L("تُحتسب تسويات التمويل في نتائج العقود الآجلة. لا تؤثر في درجة الإشارة. التصفية غير محسوبة.","Funding settlements affect futures results, with no impact on the screening score. Liquidation is not simulated.")]
      ] : []),
      ...(signal.currentPriceAt ? [[L("وقت التسعير بتوقيت الإمارات","Quote time (UAE)"), dubaiTime(signal.currentPriceAt)]] : []),
      [state.lang === "ar" ? "بيانات السوق" : "Market data", `${marketLabel()} · ${dubaiTime(signal.dataUpdatedAt)}`],
    ];
    const renderRows = pairs => pairs.map(([k,v]) => `<div class="modal-row"><span>${escapeHtml(k)}</span><strong class="mono">${escapeHtml(v)}</strong></div>`).join("");
    els.modalBody.innerHTML = renderRows(decision) + analysisDetail(signal.analysis,filled) + renderRows(rows) +
      (reasons ? `<p class="meta-line"><strong>${L("عوامل الفحص","Screening factors")}</strong> · ${escapeHtml(reasons)}</p>` : "") +
      (fails ? `<p class="meta-line"><strong>${L("أسباب الاستبعاد","Reasons for exclusion")}</strong> · ${escapeHtml(fails)}</p>` : "");
    els.modal.querySelector(".modal-card").scrollTop = 0;
    modalOpener=document.activeElement;
    els.modal.hidden = false;
    document.getElementById("modal-close").focus();
  }

  function setPanel(name,refreshCrypto=true) {
    const changed = state.panel!==name;
    const returningFromFx = state.panel==="forex" && name!=="forex";
    state.panel = name;
    if (changed) window.scrollTo(0,0);
    if (name!=="forex" && state.authenticated && (returningFromFx || changed)) {
      const health=state.data?.dataHealth;
      showHealth(health,health?.ok===true?"ok":health?"warn":"pending");
      els.meta.textContent = state.data?.updatedAt ? L("آخر تحديث","Updated")+" · "+dubaiTime(state.data.updatedAt)+" "+L("الإمارات","UAE") : t("loading");
    }
    renderMarket();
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
    if (returningFromFx && refreshCrypto && state.authenticated && !state.loading) refreshAll();
    if (name === "admin" && state.authenticated) loadAdmin();
    if (name === "performance" && state.authenticated && !returningFromFx) loadPaper();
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
    if (state.panel==="forex") return;
    const source = marketLabel(), lag = health?.lagMs;
    els.dataPill.textContent = source + (lag!=null && Number.isFinite(Number(lag)) ? " · "+lag+" ms" : "");
    els.dataPill.dataset.health = status;
    document.getElementById("status-indicator").dataset.health = status;
    document.getElementById("status-text").textContent = t(status==="ok"?"sourceLive":status==="warn"?"sourceWarn":"connecting");
  }
  function renderMarket(){
    const fx=state.panel==="forex";
    document.querySelectorAll(".market-switch .chip").forEach(b=>{
      const active=fx ? b.id==="fx-tab" : b.dataset.market===state.market;
      b.classList.toggle("active",active);
      b.setAttribute("aria-pressed",String(active));
    });
    document.getElementById("market-description").textContent = fx
      ? L("فوركس مستقل · يورو مقابل دولار", "Independent forex account · EUR/USD")
      : state.market==="spot" ? L("بيتكوين والذهب المرمّز · شراء دون رافعة","Bitcoin and tokenized gold · unleveraged longs")
      : L("بيتكوين والذهب المرمّز · شراء وبيع برافعة 10×", "Bitcoin and tokenized gold · 10× longs and shorts");
    const warning=document.getElementById("market-unavailable");
    warning.hidden=fx || state.data?.dataHealth?.ok!==false;
    warning.textContent=warning.hidden?"":displayText(state.data?.dataHealth?.warning||L("البيانات غير متاحة","Data unavailable"));
  }
  document.getElementById("fx-tab").addEventListener("click",()=>setPanel("forex"));
  async function switchMarket(market){
    if(!["spot","futures"].includes(market))return;
    if (state.panel==="forex") {
      setPanel("dashboard",market===state.market);
      if (market===state.market) return;
    }
    if (market===state.market) return;
    document.getElementById("v3").replaceChildren(); document.getElementById("dashboard-entries").replaceChildren();
      showPaperFills([]);
    document.getElementById("perf-status").replaceChildren();
    state.market=market;state.refreshId++;state.loading=false;state.data=null;state.performance=null;state.paper=null;state.paperDay=null;state.alerts=[];state.filter='all';
    els.adminJson.textContent='';document.getElementById('admin-overview').innerHTML='';
    els.modal.hidden=true;
    renderMarket();renderLists();renderMarkets();renderRadar();renderPerformance();renderAlerts();renderCoverage();
    await refreshAll();if(state.panel==='admin')loadAdmin();
  }
  document.querySelectorAll('[data-market]').forEach(b=>b.addEventListener('click',()=>switchMarket(b.dataset.market)));
  async function refreshAll() {
    if (state.panel==="forex") return loadForex();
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
        fetchJson("/api/dashboard"),fetchJson("/api/performance"),fetchJson("/api/alerts")
      ]);
      if (requestId!==state.refreshId || !state.authenticated) return;
      const [dash,perf,alerts] = results.map(r=>r.status==="fulfilled"?r.value:null);
      state.data = dash;
      if(perf)state.performance=perf;
      if(alerts)state.alerts=alerts.alerts||[];
      renderFilters();renderLists();renderMarkets();renderRadar();renderPerformance();renderAlerts();renderCoverage();renderMarket();
      if(state.panel==="performance")loadPaper(); else loadV3();
      if (state.panel==="forex") return;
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
      if(requestId===state.refreshId&&state.authenticated && state.panel!=="forex"){showHealth(state.data?.dataHealth,"warn");els.meta.textContent=t("refreshFailed");showToast(t("refreshFailed"));}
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
    if(state.authenticated && !["performance","forex"].includes(state.panel))loadV3();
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
    if (e.target.closest(".jump-to-entries")) {
      document.getElementById("dashboard-entries").scrollIntoView({block:"start"});
      return;
    }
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
      els.assistantLog.innerHTML += `<div class="bubble bot">${instruments.has(res.signal?.symbol) ? selectionHtml(res.signal) : ""}${escapeHtml(res.answer || "—")}${res.signal?.issuedAt ? `<div class="meta-line">${issuedLine(res.signal.issuedAt)}</div>` : ""}</div>`;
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
    const now = Date.now(), phase = now % REFRESH_MS;
    const slot = [35000, 75000, 120000, REFRESH_MS + 35000]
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
