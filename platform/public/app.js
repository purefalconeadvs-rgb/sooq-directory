(() => {
  const REFRESH_MS = 5 * 60 * 1000;

  const els = {
    gate: document.getElementById("gate"),
    app: document.getElementById("app"),
    meta: document.getElementById("meta"),
    topConfidence: document.getElementById("top-confidence"),
    topSymbol: document.getElementById("top-symbol"),
    oppCount: document.getElementById("opp-count"),
    avgConfidence: document.getElementById("avg-confidence"),
    oppBody: document.getElementById("opp-body"),
    marketBody: document.getElementById("market-body"),
    oppCards: document.getElementById("opp-cards"),
    livePrices: document.getElementById("live-prices"),
    alertsList: document.getElementById("alerts-list"),
    alertsListFull: document.getElementById("alerts-list-full"),
    alertBadge: document.getElementById("alert-badge"),
    listingsRoot: document.getElementById("listings-root"),
    sourceSample: document.getElementById("source-sample"),
    accessStatus: document.getElementById("access-status"),
    loginForm: document.getElementById("login-form"),
    loginError: document.getElementById("login-error"),
    passwordInput: document.getElementById("password-input"),
    sidebar: document.getElementById("sidebar"),
    backdrop: document.getElementById("sidebar-backdrop"),
    toast: document.getElementById("toast"),
    tradeModal: document.getElementById("trade-modal"),
    modalTitle: document.getElementById("modal-title"),
    modalBody: document.getElementById("modal-body"),
  };

  const state = {
    authenticated: false,
    signals: [],
    listings: [],
    filter: "all",
    updatedAt: null,
    error: null,
  };

  function applyGate() {
    const on = state.authenticated;
    els.gate.hidden = on;
    els.app.hidden = !on;
    if (els.accessStatus) {
      els.accessStatus.textContent = on ? "مسجّل الدخول" : "غير مسجّل";
    }
    if (on) refresh();
  }

  async function checkSession() {
    try {
      const data = await fetchJson("/api/session");
      state.authenticated = Boolean(data.authenticated);
    } catch {
      state.authenticated = false;
    }
    applyGate();
  }

  async function login(password) {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "فشل الدخول");
    }
    state.authenticated = true;
    applyGate();
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST", credentials: "same-origin" }).catch(() => {});
    state.authenticated = false;
    state.signals = [];
    state.listings = [];
    applyGate();
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      els.toast.hidden = true;
    }, 2800);
  }

  function fmtPrice(n) {
    if (n == null || Number.isNaN(Number(n))) return "—";
    const v = Number(n);
    const abs = Math.abs(v);
    if (abs >= 1000) return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
    if (abs >= 1) return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 5 });
    if (abs >= 0.01) return v.toFixed(5);
    return v.toPrecision(4);
  }

  function fmtPct(n) {
    if (n == null || Number.isNaN(Number(n))) return "—";
    const v = Number(n);
    const sign = v > 0 ? "+" : "";
    return `${sign}${v.toFixed(2)}%`;
  }

  function fmtConf(n) {
    if (n == null) return "—";
    return `${Math.round(Number(n) * 100)}%`;
  }

  function sideLabel(side) {
    if (side === "LONG" || side === "BUY") return "شراء";
    if (side === "SHORT" || side === "SELL") return "بيع";
    return side || "—";
  }

  function marketLabel(m) {
    return (
      {
        crypto: "كريبتو",
        forex: "فوركس",
        gold: "ذهب",
        contracts: "عقود",
      }[m] || m || "—"
    );
  }

  function typeLabel(t) {
    return t === "futures" ? "فيوتشرز" : t === "spot" ? "فوري" : t || "—";
  }

  function sideClass(side) {
    if (side === "LONG" || side === "BUY") return "up";
    if (side === "SHORT" || side === "SELL") return "down";
    return "";
  }

  function normalizeSignal(s) {
    return {
      ...s,
      type: s.type || s.tradeType || "spot",
      entry: s.entry ?? s.entryPrice ?? s.price,
      takeProfit: s.takeProfit ?? s.takeProfitPrice ?? s.tp,
      stopLoss: s.stopLoss ?? s.stopPrice ?? s.sl,
      confidence: s.confidence ?? s.score,
    };
  }

  function filteredSignals() {
    const f = state.filter;
    return state.signals.filter((s) => {
      if (f === "all") return true;
      if (f === "spot" || f === "futures") return s.type === f;
      return s.market === f;
    });
  }

  async function fetchJson(url) {
    const res = await fetch(url, { cache: "no-store", credentials: "same-origin" });
    if (res.status === 401) {
      state.authenticated = false;
      applyGate();
      throw new Error("يلزم تسجيل الدخول");
    }
    if (!res.ok) throw new Error(`${url} → ${res.status}`);
    return res.json();
  }

  async function refresh() {
    if (!state.authenticated) return;
    els.meta.textContent = "جارٍ التحديث…";
    try {
      let dash;
      try {
        dash = await fetchJson("/api/dashboard");
      } catch (err) {
        if (!state.authenticated) return;
        const [signals, listings] = await Promise.all([
          fetchJson("/api/signals"),
          fetchJson("/api/listings").catch(() => ({ listings: [] })),
        ]);
        dash = {
          updatedAt: signals.updatedAt || new Date().toISOString(),
          signals: signals.signals || signals.strong || [],
          listings: listings.listings || [],
          error: signals.error || null,
        };
      }

      const raw = Array.isArray(dash.signals)
        ? dash.signals
        : Array.isArray(dash.strong)
          ? dash.strong
          : Array.isArray(dash.multi)
            ? dash.multi
            : [];
      state.signals = raw.map(normalizeSignal);
      state.listings = Array.isArray(dash.listings) ? dash.listings : [];
      state.updatedAt = dash.updatedAt || null;
      state.error = dash.error || null;
      renderAll();
      const when = state.updatedAt
        ? new Date(state.updatedAt).toLocaleString("ar-AE", { hour12: false })
        : "الآن";
      els.meta.textContent = state.error
        ? `آخر تحديث ${when} · تحذير: ${state.error}`
        : `آخر تحديث ${when} · تحديث تلقائي كل 5 دقائق`;
    } catch (err) {
      els.meta.textContent = `تعذّر التحديث: ${err.message}`;
      showToast("فشل جلب الإشارات");
    }
  }

  function renderStats(list) {
    const top = list[0];
    els.oppCount.textContent = String(list.length);
    if (!top) {
      els.topConfidence.textContent = "—";
      els.topSymbol.textContent = "لا فرص ضمن الفلتر";
      els.avgConfidence.textContent = "—";
      return;
    }
    els.topConfidence.textContent = fmtConf(top.confidence ?? top.score);
    els.topSymbol.textContent = `${top.symbol} · ${sideLabel(top.side)} · ${marketLabel(top.market)}`;
    const avg =
      list.reduce((a, s) => a + Number(s.confidence ?? s.score ?? 0), 0) / list.length;
    els.avgConfidence.textContent = fmtConf(avg);
  }

  function renderOppTable(list) {
    if (!list.length) {
      els.oppBody.innerHTML = `<tr><td colspan="9" class="empty">لا فرص ضمن الفلتر الحالي</td></tr>`;
      return;
    }
    els.oppBody.innerHTML = list
      .map(
        (s, i) => `
      <tr>
        <td><strong>${escapeHtml(s.symbol)}</strong></td>
        <td>${escapeHtml(marketLabel(s.market))}</td>
        <td>${escapeHtml(typeLabel(s.type))}</td>
        <td class="${sideClass(s.side)}">${escapeHtml(sideLabel(s.side))}</td>
        <td class="mono">${fmtPrice(s.entry ?? s.price)}</td>
        <td class="mono up">${fmtPrice(s.takeProfit ?? s.tp)}</td>
        <td class="mono down">${fmtPrice(s.stopLoss ?? s.sl)}</td>
        <td>${fmtConf(s.confidence ?? s.score)}</td>
        <td><button type="button" class="btn cyan small" data-open="${i}">تفاصيل</button></td>
      </tr>`
      )
      .join("");
  }

  function renderMarketTable(list) {
    if (!list.length) {
      els.marketBody.innerHTML = `<tr><td colspan="7" class="empty">لا بيانات</td></tr>`;
      return;
    }
    els.marketBody.innerHTML = list
      .map(
        (s) => `
      <tr>
        <td><strong>${escapeHtml(s.symbol)}</strong></td>
        <td>${escapeHtml(marketLabel(s.market))}</td>
        <td class="mono">${fmtPrice(s.entry ?? s.price)}</td>
        <td class="${Number(s.change24h) >= 0 ? "up" : "down"}">${fmtPct(s.change24h)}</td>
        <td class="${sideClass(s.side)}">${escapeHtml(sideLabel(s.side))}</td>
        <td class="mono down">${fmtPrice(s.stopLoss ?? s.sl)}</td>
        <td class="mono up">${fmtPrice(s.takeProfit ?? s.tp)}</td>
      </tr>`
      )
      .join("");
  }

  function renderOppCards(list) {
    if (!list.length) {
      els.oppCards.innerHTML = `<div class="empty">لا فرص</div>`;
      return;
    }
    els.oppCards.innerHTML = list
      .map(
        (s, i) => `
      <article class="opp-card">
        <div class="opp-card-top">
          <div>
            <h3>${escapeHtml(s.symbol)}</h3>
            <div class="opp-meta">${escapeHtml(marketLabel(s.market))} · ${escapeHtml(typeLabel(s.type))} · ثقة ${fmtConf(s.confidence ?? s.score)}</div>
          </div>
          <span class="${sideClass(s.side)}">${escapeHtml(sideLabel(s.side))}</span>
        </div>
        <div class="opp-levels">
          <div><span>دخول</span>${fmtPrice(s.entry ?? s.price)}</div>
          <div><span>هدف</span>${fmtPrice(s.takeProfit ?? s.tp)}</div>
          <div><span>وقف</span>${fmtPrice(s.stopLoss ?? s.sl)}</div>
        </div>
        <button type="button" class="btn cyan" data-open="${i}">عرض للتنفيذ اليدوي</button>
      </article>`
      )
      .join("");
  }

  function renderLive(list) {
    const top = list.slice(0, 8);
    if (!top.length) {
      els.livePrices.innerHTML = `<div class="empty">لا أسعار بعد</div>`;
      return;
    }
    els.livePrices.innerHTML = top
      .map(
        (s) => `
      <div class="live-row">
        <strong>${escapeHtml(s.symbol)}</strong>
        <span class="mono">${fmtPrice(s.entry ?? s.price)}</span>
        <span class="${Number(s.change24h) >= 0 ? "up" : "down"}">${fmtPct(s.change24h)}</span>
      </div>`
      )
      .join("");
  }

  function renderAlerts(list) {
    const alerts = list.slice(0, 6).map((s) => ({
      title: `${s.symbol} · ${sideLabel(s.side)}`,
      body: `دخول ${fmtPrice(s.entry ?? s.price)} · هدف ${fmtPrice(s.takeProfit ?? s.tp)} · وقف ${fmtPrice(s.stopLoss ?? s.sl)}`,
      conf: fmtConf(s.confidence ?? s.score),
    }));
    els.alertBadge.textContent = String(alerts.length);
    const html = alerts.length
      ? alerts
          .map(
            (a) => `
        <div class="alert-item">
          <strong>${escapeHtml(a.title)}</strong>
          <p>${escapeHtml(a.body)}</p>
          <small>ثقة ${a.conf}</small>
        </div>`
          )
          .join("")
      : `<div class="empty">لا تنبيهات</div>`;
    els.alertsList.innerHTML = html;
    els.alertsListFull.innerHTML = html;
  }

  function renderListings() {
    const groups = state.listings;
    if (!groups.length) {
      els.listingsRoot.innerHTML = `<div class="empty glass" style="padding:1rem">لا إطلاقات معروضة حالياً</div>`;
      return;
    }
    const cards = [];
    for (const group of groups) {
      const kind = group.kind || group.category || "إطلاق";
      const title = group.title || "";
      const items = Array.isArray(group.items) ? group.items : [group];
      for (const item of items) {
        cards.push(`
      <article class="listing-card glass">
        <span class="listing-tag">${escapeHtml(kind)}</span>
        <h3>${escapeHtml(item.name || item.title || item.symbol || title || "—")}</h3>
        <p>${escapeHtml(item.note || item.summary || item.description || title)}</p>
        <p style="margin-top:.5rem"><small>${escapeHtml(
          [item.stage, item.window || item.when].filter(Boolean).join(" · ")
        )}</small></p>
      </article>`);
      }
    }
    els.listingsRoot.innerHTML = cards.join("") || `<div class="empty">لا إطلاقات</div>`;
  }

  function renderSources(list) {
    const top = list[0];
    if (!top) {
      els.sourceSample.textContent = "لا عينة بعد — فعّل الاشتراك وانتظر التحديث.";
      return;
    }
    const bits = [];
    if (top.sources) {
      for (const [k, v] of Object.entries(top.sources)) {
        bits.push(`${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
      }
    }
    if (top.reasons) bits.push(...[].concat(top.reasons));
    if (top.technical) bits.push(...[].concat(top.technical));
    els.sourceSample.innerHTML = `<strong>${escapeHtml(top.symbol)}</strong> — ${escapeHtml(
      bits.slice(0, 8).join(" · ") || "مصادر مدمجة (أخبار / عالمي / شخصي / فني)"
    )}`;
  }

  function renderAll() {
    const list = filteredSignals();
    renderStats(list);
    renderOppTable(list);
    renderMarketTable(list);
    renderOppCards(list);
    renderLive(state.signals);
    renderAlerts(list);
    renderListings();
    renderSources(list);
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function openModal(signal) {
    if (!signal) return;
    els.modalTitle.textContent = `${signal.symbol} · ${sideLabel(signal.side)}`;
    const rows = [
      ["السوق", marketLabel(signal.market)],
      ["النوع", typeLabel(signal.type)],
      ["الاتجاه", sideLabel(signal.side)],
      ["سعر الدخول", fmtPrice(signal.entry ?? signal.price)],
      ["الهدف", fmtPrice(signal.takeProfit ?? signal.tp)],
      ["وقف الخسارة", fmtPrice(signal.stopLoss ?? signal.sl)],
      ["الثقة", fmtConf(signal.confidence ?? signal.score)],
      ["تغيّر 24س", fmtPct(signal.change24h)],
    ];
    els.modalBody.innerHTML =
      rows
        .map(
          ([k, v]) =>
            `<div class="modal-row"><span>${escapeHtml(k)}</span><strong>${escapeHtml(v)}</strong></div>`
        )
        .join("") +
      `<p class="modal-sources">نفّذ يدوياً على أي وسيط تختار. هذه إشارة تحليلية فقط وليست أمراً تنفيذياً.</p>`;
    els.tradeModal.hidden = false;
  }

  function closeModal() {
    els.tradeModal.hidden = true;
  }

  function setPanel(name) {
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.panel === name);
    });
    document.querySelectorAll("[data-panel-view]").forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.panelView === name);
    });
    closeSidebar();
  }

  function openSidebar() {
    els.sidebar.classList.add("open");
    els.backdrop.hidden = false;
  }

  function closeSidebar() {
    els.sidebar.classList.remove("open");
    els.backdrop.hidden = true;
  }

  els.loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (els.loginError) els.loginError.hidden = true;
    const password = els.passwordInput?.value || "";
    try {
      await login(password);
      if (els.passwordInput) els.passwordInput.value = "";
      showToast("تم الدخول");
    } catch (err) {
      if (els.loginError) {
        els.loginError.textContent = err.message || "رقم الدخول غير صحيح";
        els.loginError.hidden = false;
      }
    }
  });

  document.getElementById("logout-btn")?.addEventListener("click", async () => {
    await logout();
    showToast("تم تسجيل الخروج");
  });

  document.getElementById("refresh-btn")?.addEventListener("click", () => refresh());
  document.getElementById("menu-toggle")?.addEventListener("click", openSidebar);
  els.backdrop?.addEventListener("click", closeSidebar);
  document.getElementById("modal-close")?.addEventListener("click", closeModal);
  els.tradeModal?.addEventListener("click", (e) => {
    if (e.target === els.tradeModal) closeModal();
  });

  document.getElementById("ai-ask-btn")?.addEventListener("click", () => {
    const top = filteredSignals()[0] || state.signals[0];
    if (!top) {
      showToast("لا صفقة قوية حالياً");
      return;
    }
    showToast(
      `أقوى الآن: ${top.symbol} ${sideLabel(top.side)} · دخول ${fmtPrice(top.entry ?? top.price)} · ثقة ${fmtConf(top.confidence ?? top.score)}`
    );
    openModal(top);
  });

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => setPanel(btn.dataset.panel));
  });

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      state.filter = chip.dataset.filter || "all";
      renderAll();
    });
  });

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-open]");
    if (!btn) return;
    const idx = Number(btn.dataset.open);
    const list = filteredSignals();
    openModal(list[idx]);
  });

  checkSession();
  setInterval(() => {
    if (state.authenticated) refresh();
  }, REFRESH_MS);
})();
