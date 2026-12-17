"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URL } = require("url");

const { createAuth } = require("./lib/auth");
const { analyzeSymbol, buildRadar, TIMEFRAMES } = require("./lib/analyze");
const binance = require("./lib/binance");
const store = require("./lib/store");

const PORT = Number(process.env.PORT || 4055);
const PUBLIC_DIR = path.join(__dirname, "public");
const REFRESH_MS = Number(process.env.REFRESH_MS || 5 * 60 * 1000);
const ALLOW_SYNTHETIC = String(process.env.ALLOW_SYNTHETIC || "false").toLowerCase() === "true";
const SECURE_COOKIES = String(process.env.SECURE_COOKIES || "false").toLowerCase() === "true";

function loadDotEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadDotEnv();

const SITE_PASSWORD = String(process.env.SITE_PASSWORD || "").trim();
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

const auth = createAuth({
  password: SITE_PASSWORD,
  sessionSecret: SESSION_SECRET,
  secureCookies: SECURE_COOKIES,
});

let cache = {
  updatedAt: null,
  opportunities: [],
  active: [],
  waiting: [],
  tickers: [],
  radar: null,
  listings: [],
  dataHealth: { ok: true, lagMs: 0, source: "binance-data-api", warning: null },
  error: null,
  platformName: "صفقات المتداولين الرابحة",
};

function contentType(filePath) {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".js")) return "application/javascript; charset=utf-8";
  if (filePath.endsWith(".json")) return "application/json; charset=utf-8";
  return "application/octet-stream";
}

function sendJson(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function readBody(req, maxBytes = 8192) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > maxBytes) {
        reject(new Error("body_too_large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function buildListingsUnavailable() {
  return [
    {
      kind: "notice",
      title: "أسواق وإطلاقات",
      items: [
        {
          name: "بيانات الإطلاقات",
          stage: "غير مفعّل",
          window: "—",
          note: "لا تُعرض قوائم وهمية. سيُربط مصدر موثوق لاحقاً بموافقة المالك.",
        },
      ],
    },
  ];
}

function unavailableMarkets() {
  return {
    forex: { available: false, reason: "يتطلب مزوّد بيانات مدفوع/مرخّص" },
    metals: { available: false, reason: "يتطلب مزوّد بيانات مدفوع/مرخّص" },
    oil: { available: false, reason: "يتطلب مزوّد بيانات مدفوع/مرخّص" },
    stocks: { available: false, reason: "يتطلب مزوّد بيانات مدفوع/مرخّص" },
    crypto: { available: true, source: "binance-data-api" },
  };
}

async function refresh() {
  const started = Date.now();
  try {
    const tickers = await binance.topUsdtTickers(20);
    const opportunities = [];
    const tfs = ["5m", "15m", "1h", "4h"];

    for (const t of tickers) {
      try {
        const candlesByTf = {};
        await Promise.all(
          tfs.map(async (tf) => {
            candlesByTf[tf] = await binance.klines(t.symbol, tf, 100);
          })
        );
        const extras = await binance.futuresExtras(t.symbol);
        const signal = analyzeSymbol({
          symbol: t.symbol,
          candlesByTf,
          meta: {
            change24h: t.change24h,
            volume24h: t.quoteVolume,
            fundingRate: extras.fundingRate,
            openInterest: extras.openInterest,
            tradeType: extras.tradeType,
            dataUpdatedAt: new Date().toISOString(),
            futuresError: extras.futuresError,
          },
        });
        if (!signal) continue;
        opportunities.push(signal);
      } catch (err) {
        console.warn(`[platform] skip ${t.symbol}`, err.message || err);
      }
    }

    opportunities.sort((a, b) => {
      const rank = (s) => (s.side === "WAIT" ? 0 : 1) * 10 + (s.score || 0);
      return rank(b) - rank(a);
    });

    const active = opportunities.filter((o) => o.side === "LONG" || o.side === "SHORT");
    const waiting = opportunities.filter((o) => o.side === "WAIT");
    const radar = buildRadar(opportunities, tickers);

    // Persist newly active signals + alerts (deduped)
    for (const sig of active.slice(0, 12)) {
      store.recordSignal(sig);
      if (store.shouldEmitAlert("new_opportunity", sig.symbol)) {
        store.recordAlert({
          type: "new_opportunity",
          symbol: sig.symbol,
          side: sig.side,
          score: sig.score,
          messageAr: `فرصة جديدة: ${sig.symbol} ${sig.side}`,
          messageEn: `New opportunity: ${sig.symbol} ${sig.side}`,
        });
      }
    }

    cache = binance.withoutStablecoins({
      updatedAt: new Date().toISOString(),
      opportunities,
      active,
      waiting,
      strong: active.slice(0, 12),
      tickers,
      radar,
      listings: buildListingsUnavailable(),
      marketsAvailability: unavailableMarkets(),
      allowSynthetic: ALLOW_SYNTHETIC,
      dataHealth: {
        ok: true,
        lagMs: Date.now() - started,
        source: "binance-data-api",
        warning: null,
        futuresNote:
          "مقاييس Futures (OI/Funding) تُجلب عند التوفر؛ قد تفشل جغرافياً دون إيقاف تحليل Spot.",
      },
      error: null,
      platformName: "صفقات المتداولين الرابحة",
    });
    console.log(
      `[platform] refreshed active=${active.length} wait=${waiting.length} tickers=${tickers.length}`
    );
  } catch (err) {
    cache = {
      ...cache,
      error: String(err.message || err),
      dataHealth: {
        ok: false,
        lagMs: Date.now() - started,
        source: "binance-data-api",
        warning: String(err.message || err),
      },
    };
    console.error("[platform] refresh failed", err);
  }
}

function assistantReply(question, lang = "ar") {
  const q = String(question || "").toUpperCase();
  const symbolMatch = q.match(/[A-Z]{2,10}USDT|[A-Z]{2,10}/);
  let symbol = symbolMatch ? symbolMatch[0] : null;
  if (symbol && !symbol.endsWith("USDT") && symbol.length <= 5) symbol = `${symbol}USDT`;

  const pool = [...(cache.opportunities || [])];
  let hit = symbol ? pool.find((o) => o.symbol === symbol) : pool.find((o) => o.side !== "WAIT");
  if (!hit && symbol) {
    return {
      ok: true,
      grounded: true,
      answer:
        lang === "en"
          ? `No analyzed opportunity for ${symbol} in the current cache. I will not invent prices. Try Refresh or another liquid USDT pair.`
          : `لا توجد فرصة محلَّلة حالياً لـ ${symbol} في الذاكرة. لن أخترع أسعاراً. حدّث البيانات أو جرّب زوج USDT أكثر سيولة.`,
      dataUpdatedAt: cache.updatedAt,
      source: cache.dataHealth?.source,
    };
  }
  if (!hit) {
    return {
      ok: true,
      grounded: true,
      answer:
        lang === "en"
          ? "No active opportunities in cache right now (WAIT-only or empty). This is intentional — the engine does not force signals."
          : "لا توجد فرص نشطة في الذاكرة حالياً (انتظار فقط أو فارغ). هذا مقصود — المحرك لا يفرض إشارات.",
      dataUpdatedAt: cache.updatedAt,
    };
  }

  const ind = hit.indicators || {};
  if (lang === "en") {
    return {
      ok: true,
      grounded: true,
      symbol: hit.symbol,
      answer: `${hit.symbol} side=${hit.side}. Price=${hit.currentPrice}. Entry zone ${hit.entryZone?.low}–${hit.entryZone?.high}. SL=${hit.stopPrice}. TP1/2/3=${hit.takeProfit1}/${hit.takeProfit2}/${hit.takeProfit3}. Strength=${(hit.score * 100).toFixed(0)}% (NOT a calibrated win probability). RSI=${ind.rsi?.toFixed?.(1)}. HTF=${ind.htfBias}. Reasons: ${(hit.reasons || []).map((r) => r.en).join("; ")}. Fail risks: ${(hit.failFactors || []).map((r) => r.en).join("; ") || "n/a"}. Source=${hit.dataSource} @ ${hit.dataUpdatedAt}.`,
      signal: hit,
    };
  }
  return {
    ok: true,
    grounded: true,
    symbol: hit.symbol,
    answer: `${hit.symbol} الاتجاه=${hit.side}. السعر=${hit.currentPrice}. الدخول ${hit.entryZone?.low}–${hit.entryZone?.high}. الوقف=${hit.stopPrice}. الأهداف=${hit.takeProfit1} / ${hit.takeProfit2} / ${hit.takeProfit3}. قوة الإشارة=${(hit.score * 100).toFixed(0)}٪ (ليست احتمال نجاح معاير). RSI=${ind.rsi?.toFixed?.(1)}. إطار أعلى=${ind.htfBias}. الأسباب: ${(hit.reasons || []).map((r) => r.ar).join("؛ ")}. عوامل الفشل: ${(hit.failFactors || []).map((r) => r.ar).join("؛ ") || "لا يوجد"}. المصدر=${hit.dataSource} @ ${hit.dataUpdatedAt}.`,
    signal: hit,
  };
}

function requireAuth(req, res) {
  if (!auth.isAuthed(req)) {
    sendJson(res, 401, { ok: false, error: "يلزم تسجيل الدخول" });
    return false;
  }
  return true;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === "/api/health") {
    return sendJson(res, 200, {
      ok: true,
      private: true,
      authenticated: auth.isAuthed(req),
      passwordConfigured: auth.passwordConfigured,
      updatedAt: cache.updatedAt,
      dataHealth: cache.dataHealth,
      platform: cache.platformName,
    });
  }

  if (url.pathname === "/api/session" && req.method === "GET") {
    return sendJson(res, 200, {
      authenticated: auth.isAuthed(req),
      passwordConfigured: auth.passwordConfigured,
    });
  }

  if (url.pathname === "/api/login" && req.method === "POST") {
    if (!auth.passwordConfigured) {
      return sendJson(res, 503, { ok: false, error: "لم يُضبط رقم الدخول بعد" });
    }
    const limit = auth.checkRateLimit(req);
    if (!limit.ok) {
      return sendJson(res, 429, {
        ok: false,
        error: "محاولات كثيرة — انتظر ثم أعد المحاولة",
        retryAfterSec: limit.retryAfterSec,
      });
    }
    try {
      const raw = await readBody(req);
      const body = raw ? JSON.parse(raw) : {};
      if (!auth.passwordsMatch(body.password, auth.password)) {
        auth.recordFailedLogin(req);
        return sendJson(res, 401, { ok: false, error: "رقم الدخول غير صحيح" });
      }
      auth.clearLoginFailures(req);
      const token = auth.issueSession();
      return sendJson(res, 200, { ok: true }, { "Set-Cookie": auth.sessionCookie(token) });
    } catch {
      return sendJson(res, 400, { ok: false, error: "طلب غير صالح" });
    }
  }

  if (url.pathname === "/api/logout" && req.method === "POST") {
    return sendJson(res, 200, { ok: true }, { "Set-Cookie": auth.clearSessionCookie() });
  }

  if (url.pathname.startsWith("/api/") && !auth.isAuthed(req) && req.method !== "OPTIONS") {
    // public endpoints already handled
    if (
      ![
        "/api/health",
        "/api/session",
        "/api/login",
        "/api/logout",
      ].includes(url.pathname)
    ) {
      return sendJson(res, 401, { ok: false, error: "يلزم تسجيل الدخول" });
    }
  }

  if (url.pathname === "/api/dashboard" || url.pathname === "/api/signals") {
    if (!requireAuth(req, res)) return;
    return sendJson(res, 200, cache);
  }

  if (url.pathname === "/api/radar") {
    if (!requireAuth(req, res)) return;
    return sendJson(res, 200, cache.radar || buildRadar([], []));
  }

  if (url.pathname === "/api/listings") {
    if (!requireAuth(req, res)) return;
    return sendJson(res, 200, {
      updatedAt: cache.updatedAt,
      listings: cache.listings || buildListingsUnavailable(),
    });
  }

  if (url.pathname === "/api/performance") {
    if (!requireAuth(req, res)) return;
    return sendJson(res, 200, store.performanceSummary());
  }

  if (url.pathname === "/api/alerts") {
    if (!requireAuth(req, res)) return;
    return sendJson(res, 200, { alerts: store.listAlerts(80) });
  }

  if (url.pathname === "/api/markets") {
    if (!requireAuth(req, res)) return;
    return sendJson(res, 200, {
      availability: unavailableMarkets(),
      allowSynthetic: ALLOW_SYNTHETIC,
      tickers: cache.tickers || [],
    });
  }

  if (url.pathname === "/api/klines") {
    if (!requireAuth(req, res)) return;
    const symbol = url.searchParams.get("symbol");
    const interval = url.searchParams.get("interval") || "15m";
    const limit = Math.min(200, Number(url.searchParams.get("limit") || 100));
    if (!symbol) return sendJson(res, 400, { ok: false, error: "symbol required" });
    try {
      const candles = await binance.klines(symbol, interval, limit);
      return sendJson(res, 200, {
        symbol,
        interval,
        candles,
        source: "binance-data-api",
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      return sendJson(res, 502, { ok: false, error: String(err.message || err) });
    }
  }

  if (url.pathname === "/api/assistant" && req.method === "POST") {
    if (!requireAuth(req, res)) return;
    try {
      const raw = await readBody(req);
      const body = raw ? JSON.parse(raw) : {};
      return sendJson(res, 200, assistantReply(body.question || body.q, body.lang || "ar"));
    } catch {
      return sendJson(res, 400, { ok: false, error: "طلب غير صالح" });
    }
  }

  if (url.pathname === "/api/admin/overview") {
    if (!requireAuth(req, res)) return;
    return sendJson(res, 200, {
      dataHealth: cache.dataHealth,
      lastRefresh: cache.updatedAt,
      opportunityCounts: {
        active: (cache.active || []).length,
        waiting: (cache.waiting || []).length,
      },
      performance: store.performanceSummary(200),
      marketsAvailability: unavailableMarkets(),
      alertsRecent: store.listAlerts(10),
      note: {
        ar: "لوحة المالك الأولية — إدارة مستخدمين متعددة وخطط الاشتراك لاحقاً.",
        en: "Owner overview stub — multi-user admin and billing later.",
      },
    });
  }

  let filePath = url.pathname === "/" ? "/index.html" : url.pathname;
  filePath = path.normalize(filePath).replace(/^(\.\.[/\\])+/, "");
  const abs = path.join(PUBLIC_DIR, filePath);
  if (!abs.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.readFile(abs, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": contentType(abs) });
    res.end(data);
  });
});

async function boot() {
  if (!SITE_PASSWORD) {
    console.error("[platform] SITE_PASSWORD missing");
    process.exit(1);
  }
  console.log(`صفقات المتداولين الرابحة (pro) → http://127.0.0.1:${PORT}`);
  console.log(`TIMEFRAMES=${TIMEFRAMES.join(",")} synthetic=${ALLOW_SYNTHETIC}`);
  server.listen(PORT, "0.0.0.0");
  await refresh();
  setInterval(refresh, REFRESH_MS);
}

boot().catch((err) => {
  console.error(err);
  process.exit(1);
});
