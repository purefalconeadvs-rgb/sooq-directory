import { createRequire } from "module";
import { getStore, getDatabase } from "./storage.mjs";

const require = createRequire(import.meta.url);
const { createAuth } = require("../platform/lib/auth.js");
const { analyzeSymbol, buildRadar } = require("../platform/lib/analyze.js");
const binance = require("../platform/lib/binance.js");
const { createRuntime } = require("../platform/lib/runtime.js");
const { runTick, buildReport, dubaiDay } = require("../platform/lib/paperTracker.js");
const { forexStatus } = require("../platform/lib/forex.js");

const runtimes = new Map();
function runtimeFor(context) {
  const ctx = context?.deploy?.context || process.env["CONTEXT"] || "unknown";
  if (!runtimes.has(ctx)) runtimes.set(ctx, createRuntime(ctx, { getStore, getDatabase }));
  return runtimes.get(ctx);
}

function legacyPerformanceBody(extra = {}) {
  return {
    total: 0,
    byOutcome: { open: 0, win: 0, loss: 0 },
    closed: 0,
    winRate: null,
    winRateCalibrated: false,
    note: {
      ar: "لا توجد نتائج تداول تجريبي بعد؛ لا تُعرض نسب وهمية.",
      en: "No paper-trading results yet; no fake win rates.",
    },
    byMarket: {},
    sampleSize: 0,
    ...extra,
  };
}

const SITE_PASSWORD = (process.env["SITE_PASSWORD"] || "").trim();
const SESSION_SECRET =
  process.env["SESSION_SECRET"] || "";
const SECURE_COOKIES = process.env.SECURE_COOKIES !== "false";

const auth = createAuth({
  password: SITE_PASSWORD,
  sessionSecret: SESSION_SECRET,
  secureCookies: SECURE_COOKIES,
});

function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function cookieHeaderFromSetCookie(setCookie) {
  return { "Set-Cookie": setCookie };
}

function reqFromWeb(request) {
  const cookie = request.headers.get("cookie") || "";
  const ip =
    request.headers.get("x-nf-client-connection-ip") ||
    request.headers.get("x-forwarded-for") ||
    "unknown";
  return {
    headers: { cookie, "x-forwarded-for": ip },
    socket: { remoteAddress: ip },
  };
}

function assistantReply(question, lang, cache) {
  const q = String(question || "").toUpperCase();
  const symbolMatch = q.match(/[A-Z]{2,10}USDT|[A-Z]{2,10}/);
  let symbol = symbolMatch ? symbolMatch[0] : null;
  if (symbol && !symbol.endsWith("USDT") && symbol.length <= 5) symbol = `${symbol}USDT`;
  const pool = [...(cache.opportunities || [])];
  let hit = symbol ? pool.find((o) => o.symbol === symbol) : pool.find((o) => o.side !== "WAIT");
  if (!hit) {
    return {
      ok: true,
      grounded: true,
      answer:
        lang === "en"
          ? "No matching opportunity in cache. I will not invent prices."
          : "لا توجد فرصة مطابقة في المخزن. لن أخترع أسعاراً.",
      dataUpdatedAt: cache.updatedAt,
    };
  }
  if (lang === "en") {
    return {
      ok: true,
      grounded: true,
      symbol: hit.symbol,
      answer: `${hit.symbol} side=${hit.side} price=${hit.currentPrice} SL=${hit.stopPrice} TP1/2/3=${hit.takeProfit1}/${hit.takeProfit2}/${hit.takeProfit3} strength=${Math.round(hit.score * 100)}% (not calibrated win probability). Source=${hit.dataSource} @ ${hit.dataUpdatedAt}`,
      signal: hit,
    };
  }
  return {
    ok: true,
    grounded: true,
    symbol: hit.symbol,
    answer: `${hit.symbol} الاتجاه=${hit.side} السعر=${hit.currentPrice} الوقف=${hit.stopPrice} الأهداف=${hit.takeProfit1}/${hit.takeProfit2}/${hit.takeProfit3} القوة=${Math.round(hit.score * 100)}٪ (ليست احتمال نجاح معاير). المصدر=${hit.dataSource} @ ${hit.dataUpdatedAt}`,
    signal: hit,
  };
}

export default async (request, context) => {
  const rt = runtimeFor(context);
  const { getFreshCache, loadCache, unavailableMarkets } = rt;
  const url = new URL(request.url);
  const path = url.pathname;
  const fakeReq = reqFromWeb(request);

  if (path === "/api/health") {
    const cache = await loadCache();
    return json(200, {
      ok: true,
      private: true,
      authenticated: auth.isAuthed(fakeReq),
      passwordConfigured: auth.passwordConfigured,
      updatedAt: cache?.updatedAt || null,
      dataHealth: cache?.dataHealth || { ok: true, source: "binance-data-api" },
      platform: "صفقات المتداولين الرابحة",
      host: "railway",
    });
  }

  if (path === "/api/session" && request.method === "GET") {
    return json(200, {
      authenticated: auth.isAuthed(fakeReq),
      passwordConfigured: auth.passwordConfigured,
    });
  }

  if (path === "/api/login" && request.method === "POST") {
    if (!auth.passwordConfigured) {
      return json(503, { ok: false, error: "لم يُضبط رقم الدخول بعد" });
    }
    const limit = auth.checkRateLimit(fakeReq);
    if (!limit.ok) {
      return json(429, {
        ok: false,
        error: "محاولات كثيرة — انتظر ثم أعد المحاولة",
        retryAfterSec: limit.retryAfterSec,
      });
    }
    try {
      const body = await request.json();
      if (!auth.passwordsMatch(body.password, auth.password)) {
        auth.recordFailedLogin(fakeReq);
        return json(401, { ok: false, error: "رقم الدخول غير صحيح" });
      }
      auth.clearLoginFailures(fakeReq);
      const token = auth.issueSession();
      return json(200, { ok: true }, cookieHeaderFromSetCookie(auth.sessionCookie(token)));
    } catch {
      return json(400, { ok: false, error: "طلب غير صالح" });
    }
  }

  if (path === "/api/logout" && request.method === "POST") {
    return json(200, { ok: true }, cookieHeaderFromSetCookie(auth.clearSessionCookie()));
  }

  const publicPaths = ["/api/health", "/api/session", "/api/login", "/api/logout"];
  if (!publicPaths.includes(path) && !auth.isAuthed(fakeReq)) {
    return json(401, { ok: false, error: "يلزم تسجيل الدخول" });
  }

  try {
    if (path === "/api/dashboard" || path === "/api/signals") {
      const cache = await getFreshCache(url.searchParams.get("refresh") === "1");
      return json(200, cache);
    }
    if (path === "/api/radar") {
      const cache = await getFreshCache();
      return json(200, cache.radar || buildRadar([], []));
    }
    if (path === "/api/listings") {
      const cache = await getFreshCache();
      return json(200, { updatedAt: cache.updatedAt, listings: cache.listings });
    }
    if (path === "/api/markets") {
      const cache = await getFreshCache();
      return json(200, {
        availability: unavailableMarkets(),
        allowSynthetic: false,
        tickers: cache.tickers || [],
      });
    }
    if (path === "/api/performance") {
      // Backwards-compatible shape; numbers now come from the server-side DEMO paper journal.
      const store = rt.getPaperStore();
      if (!store) return json(200, legacyPerformanceBody({ paper: { available: false, error: "database unavailable" } }));
      try {
        const report = await buildReport({ store, env: rt.ctx });
        const a = report.allTime;
        return json(200, legacyPerformanceBody({
          total: a.count.issued,
          byOutcome: { open: a.count.open + a.count.pending, win: a.count.closedProfit, loss: a.count.closedLoss, breakeven: a.count.closedBreakeven, expired: a.count.expiredUnfilled },
          closed: a.count.closed,
          winRate: a.rates.winRateClosed.value,
          sampleSize: a.count.issued,
          byMarket: a.count.issued ? { crypto: { total: a.count.issued, win: a.count.closedProfit, loss: a.count.closedLoss } } : {},
          note: {
            ar: "ديمو – تداول تجريبي، لا أموال حقيقية. نسبة الربح من الصفقات المغلقة التي دخلت فقط؛ درجة القوة ليست احتمال نجاح.",
            en: "Demo – paper trading, no real money. Win rate uses closed entered trades only; strength score is not a win probability.",
          },
          paper: { available: true, env: report.env, tracking: report.tracking, today: report.day, daily: report.daily },
        }));
      } catch (err) {
        return json(200, legacyPerformanceBody({ paper: { available: false, error: String(err.message || err).slice(0, 200) } }));
      }
    }
    if (path === "/api/paper" || path === "/api/paper/status") {
      const store = rt.getPaperStore();
      if (!store) return json(503, { ok: false, demo: true, error: "paper journal database unavailable", detail: rt.paperStoreError() });
      const day = url.searchParams.get("day") || undefined;
      if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return json(400, { ok: false, error: "day must be YYYY-MM-DD (Asia/Dubai)" });
      const report = await buildReport({ store, env: rt.ctx, day });
      return json(200, {
        ok: true,
        deployContext: rt.ctx,
        scheduler: {
          cadence: "*/5 * * * * (every 5 minutes, UTC)",
          host: "railway",
          activeHere: rt.isProduction && process.env.PAPER_MONITOR_ENABLED === "true",
          note: rt.isProduction
            ? "Railway monitor runs only when PAPER_MONITOR_ENABLED is true."
            : "Automatic monitoring is disabled in this context; use the manual bounded tick.",
        },
        ...report,
      });
    }
    if (path === "/api/paper/activate" && request.method === "POST") {
      const store = rt.getPaperStore();
      if (!store) return json(503, { ok: false, error: "paper journal database unavailable" });
      const st = await store.activate(rt.ctx, Date.now());
      return json(200, { ok: true, env: rt.ctx, activatedAt: new Date(st.activatedAt).toISOString(), startDayDubai: dubaiDay(st.activatedAt) });
    }
    if (path === "/api/paper/tick" && request.method === "POST") {
      // Manual, bounded, lease-protected tick (same code path the scheduled monitor uses).
      const store = rt.getPaperStore();
      if (!store) return json(503, { ok: false, error: "paper journal database unavailable" });
      const result = await runTick({ store, env: rt.ctx, getSignals: () => getFreshCache(), fetch1m: rt.fetch1m, fetch1s: rt.fetch1s, owner: `manual-${Date.now()}` });
      return json(200, { ok: true, trigger: "manual", ...result });
    }
    if (path === "/api/forex") {
      return json(200, forexStatus());
    }
    if (path === "/api/alerts") {
      return json(200, { alerts: [] });
    }
    if (path === "/api/klines") {
      const symbol = url.searchParams.get("symbol");
      const interval = url.searchParams.get("interval") || "15m";
      const limit = Math.min(120, Number(url.searchParams.get("limit") || 80));
      if (!symbol) return json(400, { ok: false, error: "symbol required" });
      const candles = await binance.klines(symbol, interval, limit);
      return json(200, {
        symbol,
        interval,
        candles,
        source: "binance-data-api",
        fetchedAt: new Date().toISOString(),
      });
    }
    if (path === "/api/assistant" && request.method === "POST") {
      const body = await request.json();
      const cache = await getFreshCache();
      return json(200, assistantReply(body.question || body.q, body.lang || "ar", cache));
    }
    if (path === "/api/admin/overview") {
      const cache = await getFreshCache();
      return json(200, {
        dataHealth: cache.dataHealth,
        lastRefresh: cache.updatedAt,
        opportunityCounts: {
          active: (cache.active || []).length,
          waiting: (cache.waiting || []).length,
        },
        host: "railway",
        deployContext: rt.ctx,
        cacheStore: rt.cacheStoreName,
        cacheSchemaVersion: cache.schemaVersion || 1,
        coverage: cache.coverage || null,
        binanceUsage: binance.usage,
      });
    }
    return json(404, { ok: false, error: "not found" });
  } catch (err) {
    return json(500, { ok: false, error: String(err.message || err) });
  }
};

export const config = {
  path: ["/api/*"],
  preferStatic: false,
};
