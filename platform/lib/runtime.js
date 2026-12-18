"use strict";

/**
 * Runtime wiring shared by netlify/functions/api.mjs and netlify/functions/paper-monitor.mjs.
 * Keeps deploy-context isolation in one place:
 *   - production       → Blobs store "stmr-cache" (the existing one), paper env "production"
 *   - anything else    → Blobs store "stmr-cache-<context>", paper env "<context>"
 *     (deploy previews also use their own Netlify Database branch)
 * Unknown context is treated as NON-production.
 */

const binance = require("./binance");
const { runScan, sanitizeCache, CACHE_SCHEMA_VERSION } = require("./scan");
const { createSqlStore } = require("./paperStore");

const CACHE_MAX_AGE_MS = 5 * 60 * 1000;

function normalizeContext(raw) {
  const c = String(raw || "").trim();
  if (c === "production") return "production";
  if (c === "deploy-preview" || c === "branch-deploy" || c === "dev") return c;
  return c ? c.replace(/[^a-z0-9-]/gi, "").slice(0, 40) || "unknown" : "unknown";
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

/**
 * deps.getStore    — `getStore` from @netlify/blobs (ESM import in the function file)
 * deps.getDatabase — `getDatabase` from @netlify/database (ESM import in the function file)
 */
function createRuntime(contextName, deps = {}) {
  const { getStore, getDatabase } = deps;
  const ctx = normalizeContext(contextName);
  const isProduction = ctx === "production";
  const cacheStoreName = isProduction ? "stmr-cache" : `stmr-cache-${ctx}`;
  const blob = () => getStore(cacheStoreName);

  async function loadCache() {
    try {
      return (await blob().get("dashboard", { type: "json" })) || null;
    } catch {
      return null;
    }
  }
  async function saveCache(cache) {
    try {
      await blob().setJSON("dashboard", cache);
    } catch (err) {
      console.warn("blob save failed", err?.message || err);
    }
  }
  const exchangeCache = {
    get: async () => {
      try {
        return (await blob().get("exchange-info-v1", { type: "json" })) || null;
      } catch {
        return null;
      }
    },
    set: async (v) => blob().setJSON("exchange-info-v1", v),
  };

  async function refresh() {
    const scan = await runScan({ exchangeCache });
    const cache = {
      ...scan,
      listings: [
        {
          kind: "notice",
          title: "أسواق وإطلاقات",
          items: [{ name: "بيانات الإطلاقات", stage: "غير مفعّل", window: "—", note: "لا تُعرض قوائم وهمية على Netlify." }],
        },
      ],
      marketsAvailability: unavailableMarkets(),
      allowSynthetic: false,
      dataHealth: {
        ok: scan.opportunities.length > 0,
        lagMs: scan.lagMs,
        source: "binance-data-api",
        warning:
          scan.opportunities.length === 0
            ? "no symbols analysed"
            : scan.coverage.analysisFailed || scan.coverage.skippedForTimeBudget
              ? `partial scan: ${scan.coverage.analyzedOk}/${scan.coverage.analyzed} analysed`
              : null,
        futuresNote: "مقاييس Futures اختيارية وقد تُتخطى على Functions.",
        coverage: {
          exchangeTradingSymbols: scan.coverage.exchangeTradingSymbols,
          eligible: scan.coverage.eligible,
          analyzed: scan.coverage.analyzed,
          analyzedOk: scan.coverage.analyzedOk,
          cap: scan.coverage.cap,
        },
      },
      error: null,
      platformName: "صفقات المتداولين الرابحة",
      deployContext: ctx,
    };
    await saveCache(cache);
    return cache;
  }

  async function getFreshCache(force = false) {
    const existing = await loadCache();
    const age = existing?.updatedAt ? Date.now() - new Date(existing.updatedAt).getTime() : Infinity;
    const current = existing && existing.schemaVersion === CACHE_SCHEMA_VERSION;
    if (!force && current && age < CACHE_MAX_AGE_MS) return sanitizeCache(existing);
    try {
      return sanitizeCache(await refresh());
    } catch (err) {
      if (existing) {
        return sanitizeCache({
          ...existing,
          error: String(err.message || err),
          dataHealth: { ...(existing.dataHealth || {}), ok: false, warning: `stale cache: ${String(err.message || err)}` },
        });
      }
      throw err;
    }
  }

  let paperStore = null;
  let paperStoreError = null;
  function getPaperStore() {
    if (paperStore) return paperStore;
    try {
      if (!getDatabase) throw new Error("database client not provided");
      const db = getDatabase();
      paperStore = createSqlStore(db.pool);
      return paperStore;
    } catch (err) {
      paperStoreError = String(err.message || err);
      return null;
    }
  }

  const fetch1m = (symbol, startMs, endMs) => binance.klinesRange(symbol, "1m", startMs, endMs, 1000);
  const fetch1s = (symbol, startMs, endMs) => binance.klinesRange(symbol, "1s", startMs, endMs, 60);

  return {
    ctx,
    isProduction,
    cacheStoreName,
    loadCache,
    getFreshCache,
    refresh,
    getPaperStore,
    paperStoreError: () => paperStoreError,
    fetch1m,
    fetch1s,
    unavailableMarkets,
  };
}

module.exports = { createRuntime, normalizeContext, unavailableMarkets };
