import { createRequire } from "module";
import { getStore, getDatabase } from "./storage.mjs";

const require = createRequire(import.meta.url);
const { createAuth } = require("../platform/lib/auth.js");
const { screened, qualifiedSignals, eligibleSignal } = require("../platform/lib/screened.js");
import {readV3,readPerformance,readFX} from "./v3.mjs";
async function fxAvailability(ctx) {
  const fx = await readFX(ctx).catch(()=>null);
  return {available:!!fx?.available,connected:!!fx?.connected,symbol:'EURUSD',reason:fx?.reason||'unavailable'};
}
async function dashboard(rt,force=false) {
  const [cache,journal,forex]=await Promise.all([rt.getFreshCache(force),readV3(rt.ctx,rt.market),fxAvailability(rt.ctx)]);
  return screened({...cache, marketsAvailability:{...cache.marketsAvailability,forex}},journal);
}
const binance = require("../platform/lib/binance.js");
const { namespace: experimentNamespace } = require("../platform/lib/experiment.js");
const { marketName } = require("../platform/lib/market.js");
const { createRuntime } = require("../platform/lib/runtime.js");
const { runTick, buildReport, dubaiDay } = require("../platform/lib/paperTracker.js");


const runtimes = new Map();
export function runtimeFor(context, market) {
  const ctx = context?.deploy?.context || process.env["CONTEXT"] || "unknown";
  const key = `${ctx}:${market}`;
  if (!runtimes.has(key)) runtimes.set(key, createRuntime(ctx, { getStore, getDatabase, market, focus:true }));
  return runtimes.get(key);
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
  const now=Date.now();
  const eligible=o=>cache.dataHealth?.ok===true&&o.tradeType===cache.market&&eligibleSignal(o,now);
  const hit = symbol ? pool.find((o) => o.symbol === symbol) : pool.find(eligible) || pool.find(o=>o.selection?.status==="entered") || pool.find(o=>o.selection);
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
  const entered=eligible(hit);
  const score=Math.floor(hit.score*10000)/100;
  const answer=lang==="en"
    ? (entered ? `${hit.symbol} · Simulated ${hit.side} · Entry ${hit.entryPrice} · Stop ${hit.stopPrice} · Target ${hit.target}`
      : `${hit.symbol} · No fresh entry passed the internal test. Screening score ${score}/100.`)
    : (entered ? `${hit.symbol} · ${hit.side==='LONG'?'شراء':'بيع'} تجريبي · الدخول ${hit.entryPrice} · الوقف ${hit.stopPrice} · الهدف ${hit.target}`
      : `${hit.symbol} · لا يوجد دخول جديد اجتاز التقييم الداخلي. درجة الفحص ${score} من 100.`);
  return {ok:true,grounded:true,symbol:hit.symbol,answer,paperOnly:true,signal:entered?hit:null};
}

export default async (request, context) => {
  const url = new URL(request.url);
  let market;
  try {market = marketName(url.searchParams.get("market") || "spot");} catch {return json(400, {ok:false,error:"market must be spot or futures"});}
  const rt = runtimeFor(context, market);
  const { getFreshCache, loadCache, unavailableMarkets } = rt;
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
      dataHealth: cache?.dataHealth || { ok: false, source: rt.source, warning: "not scanned yet" },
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
      const cache = await dashboard(rt,url.searchParams.get("refresh") === "1");
      return json(200, path==="/api/signals" ? qualifiedSignals(cache) : cache);
    }
    if (path === "/api/radar") {
      const cache = await dashboard(rt);
      return json(200, cache.radar);
    }
    if (path === "/api/listings") {
      const cache = await getFreshCache();
      return json(200, { updatedAt: cache.updatedAt, listings: cache.listings });
    }
    if (path === "/api/markets") {
      const cache = await getFreshCache();
      return json(200, {
        availability: { ...unavailableMarkets(), forex: await fxAvailability(rt.ctx) },
        allowSynthetic: false,
        tickers: cache.tickers || [],
      });
    }
    if (path === "/api/performance") {
      // Backwards-compatible shape; numbers now come from the server-side DEMO paper journal.
      const store = rt.getPaperStore();
      if (!store) return json(200, legacyPerformanceBody({ paper: { available: false, error: "database unavailable" } }));
      try {
        const report = await buildReport({ store, env: experimentNamespace(rt.ctx,market), market });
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
    if(path==="/api/v3-report"){
      return json(200,await readPerformance(rt.ctx,market));
    }
    if (path === "/api/paper/legacy") {
      const store=rt.getPaperStore();
      if (!store) return json(503,{ok:false,error:"database unavailable"});
      const report=await buildReport({store,env:rt.ctx});
      return json(200,{...report,legacy:true,readOnly:true,note:"Legacy spot-price simulations; SHORT records are not futures. Not included in the new market journals."});
    }
    if (path === "/api/paper" || path === "/api/paper/status") {
      const store = rt.getPaperStore();
      if (!store) return json(503, { ok: false, demo: true, error: "paper journal database unavailable", detail: rt.paperStoreError() });
      const day = url.searchParams.get("day") || undefined;
      if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return json(400, { ok: false, error: "day must be YYYY-MM-DD (Asia/Dubai)" });
      const variant=url.searchParams.get("variant")||"risk";
      if(!["risk","control","legacy"].includes(variant))return json(400,{error:"Invalid variant"});
      const report = await buildReport({ store, env: experimentNamespace(rt.ctx,market,variant), market, day });
      report.variant=variant;
      report.strategyVersion=variant==="legacy"?"v1":"v2";
      report.readOnly=true;
      report.archiveOnly=true;
      if(variant==="risk"){
        report.assumptions.notionalUsd="variable / متغير";
        report.assumptions.sizing="Planned risk up to $20/trade, $100 total; $10,000 gross notional budget shared across spot/futures. Gaps can exceed planned risk.";
      }
      if(variant!=="legacy")report.assumptions.stop="Initial stop unchanged; gap execution uses worse of stop and candle open.";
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
    if (["/api/paper/activate","/api/paper/tick"].includes(path) && request.method==="POST") {
      return json(410,{ok:false,readOnly:true,error:"The legacy journal is archived."});
    }
    if (path === "/api/forex") {
      return json(200, await readFX(rt.ctx));
    }
    if (path === "/api/alerts") {
      return json(200, { alerts: [] });
    }
    if (path === "/api/klines") {
      const symbol = url.searchParams.get("symbol");
      const interval = url.searchParams.get("interval") || "15m";
      const limit = Math.min(120, Number(url.searchParams.get("limit") || 80));
      if (!symbol) return json(400, { ok: false, error: "symbol required" });
      if (!/^[A-Z0-9]{2,30}$/.test(symbol) || !["1m","3m","5m","15m","30m","1h","2h","4h","6h","8h","12h","1d"].includes(interval) || !Number.isInteger(limit) || limit < 1) return json(400,{ok:false,error:"Invalid candle parameters"});
      const cache = await getFreshCache();
      if (!cache.dataHealth?.ok) return json(503,{ok:false,market,error:cache.dataHealth?.warning});
      if (!(cache.tickers || []).some(t => t.symbol === symbol)) return json(400,{ok:false,error:"Instrument not in current market universe"});
      const candles = await rt.provider.klines(symbol, interval, limit);
      return json(200, {
        symbol,
        interval,
        candles,
        source: rt.source,
        market,
        fetchedAt: new Date().toISOString(),
      });
    }
    if (path === "/api/assistant" && request.method === "POST") {
      const body = await request.json();
      const cache = await dashboard(rt);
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
