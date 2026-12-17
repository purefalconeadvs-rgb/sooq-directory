import { createRequire } from "module";
import { getStore } from "@netlify/blobs";

const require = createRequire(import.meta.url);
const { createAuth } = require("../../platform/lib/auth.js");
const { analyzeSymbol, buildRadar } = require("../../platform/lib/analyze.js");
const binance = require("../../platform/lib/binance.js");

const SITE_PASSWORD = (Netlify.env.get("SITE_PASSWORD") || "").trim();
const SESSION_SECRET =
  Netlify.env.get("SESSION_SECRET") || "stmr-netlify-rotate-me";
const SECURE_COOKIES = true;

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

function unavailableMarkets() {
  return {
    forex: { available: false, reason: "يتطلب مزوّد بيانات مدفوع/مرخّص" },
    metals: { available: false, reason: "يتطلب مزوّد بيانات مدفوع/مرخّص" },
    oil: { available: false, reason: "يتطلب مزوّد بيانات مدفوع/مرخّص" },
    stocks: { available: false, reason: "يتطلب مزوّد بيانات مدفوع/مرخّص" },
    crypto: { available: true, source: "binance-data-api" },
  };
}

async function getCacheStore() {
  return getStore("stmr-cache");
}

async function loadCache() {
  try {
    const store = await getCacheStore();
    const raw = await store.get("dashboard", { type: "json" });
    return raw ? binance.withoutStablecoins(raw) : null;
  } catch {
    return null;
  }
}

async function saveCache(cache) {
  try {
    const store = await getCacheStore();
    await store.setJSON("dashboard", cache);
  } catch (err) {
    console.warn("blob save failed", err);
  }
}

async function refresh() {
  const started = Date.now();
  const tickers = await binance.topUsdtTickers(12);
  const opportunities = [];
  const tfs = ["15m", "1h"];

  for (const t of tickers) {
    try {
      const candlesByTf = {};
      await Promise.all(
        tfs.map(async (tf) => {
          candlesByTf[tf] = await binance.klines(t.symbol, tf, 80);
        })
      );
      const signal = analyzeSymbol({
        symbol: t.symbol,
        candlesByTf,
        meta: {
          change24h: t.change24h,
          volume24h: t.quoteVolume,
          tradeType: "spot",
          dataUpdatedAt: new Date().toISOString(),
        },
      });
      if (signal) opportunities.push(signal);
    } catch (err) {
      console.warn("skip", t.symbol, err.message || err);
    }
  }

  opportunities.sort((a, b) => {
    const rank = (s) => (s.side === "WAIT" ? 0 : 1) * 10 + (s.score || 0);
    return rank(b) - rank(a);
  });

  const active = opportunities.filter((o) => o.side === "LONG" || o.side === "SHORT");
  const waiting = opportunities.filter((o) => o.side === "WAIT");
  const radar = buildRadar(opportunities, tickers);

  const cache = {
    updatedAt: new Date().toISOString(),
    opportunities,
    active,
    waiting,
    strong: active.slice(0, 12),
    tickers,
    radar,
    listings: [
      {
        kind: "notice",
        title: "أسواق وإطلاقات",
        items: [
          {
            name: "بيانات الإطلاقات",
            stage: "غير مفعّل",
            window: "—",
            note: "لا تُعرض قوائم وهمية على Netlify.",
          },
        ],
      },
    ],
    marketsAvailability: unavailableMarkets(),
    allowSynthetic: false,
    dataHealth: {
      ok: true,
      lagMs: Date.now() - started,
      source: "binance-data-api",
      warning: null,
      futuresNote: "مقاييس Futures اختيارية وقد تُتخطى على Functions.",
    },
    error: null,
    platformName: "صفقات المتداولين الرابحة",
  };
  const cleaned = binance.withoutStablecoins(cache);
  await saveCache(cleaned);
  return cleaned;
}

async function getFreshCache(force = false) {
  const existing = await loadCache();
  const age = existing?.updatedAt
    ? Date.now() - new Date(existing.updatedAt).getTime()
    : Infinity;
  // Force refresh when cache still contains stablecoin leftovers
  const hasStable =
    existing &&
    [...(existing.opportunities || []), ...(existing.tickers || [])].some((o) =>
      binance.isStableUsdtPair(o.symbol)
    );
  if (!force && !hasStable && existing && age < 5 * 60 * 1000) return existing;
  try {
    return await refresh();
  } catch (err) {
    if (existing) {
      return binance.withoutStablecoins({
        ...existing,
        error: String(err.message || err),
        dataHealth: {
          ...(existing.dataHealth || {}),
          ok: false,
          warning: String(err.message || err),
        },
      });
    }
    throw err;
  }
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

export default async (request) => {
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
      host: "netlify-functions",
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
      return json(200, {
        total: 0,
        byOutcome: { open: 0, win: 0, loss: 0 },
        closed: 0,
        winRate: null,
        winRateCalibrated: false,
        note: {
          ar: "سجل الأداء الكامل على Functions يعتمد Blobs لاحقاً؛ لا تُعرض نسب وهمية.",
          en: "Full performance ledger on Functions uses Blobs later; no fake win rates.",
        },
        byMarket: {},
        sampleSize: 0,
      });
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
        host: "netlify-functions",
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
