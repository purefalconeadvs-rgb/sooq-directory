"use strict";

/**
 * Paper journal orchestration: capture newly issued actionable signals, then follow them with
 * real Binance 1m candles (1s candles for same-minute ambiguity). DEMO ONLY — no orders.
 */

const crypto = require("crypto");
const { validateSignalLevels, advanceTrade, ceilMinute, PAPER_DEFAULTS, MINUTE, unrealizedPct } = require("./paper");
const { isExcludedRow } = require("./stablecoins");
const { mapLimit } = require("./scan");

const TRACKER_LIMITS = Object.freeze({
  maxSignalAgeMs: 10 * 60 * 1000, // a signal older than this at capture time is not journaled
  maxDataAgeMs: 10 * 60 * 1000, // market data behind the signal must be this fresh
  maxLiveTradesPerTick: 60,
  maxFineFetchesPerTick: 10,
  monitorConcurrency: 6,
  monitorTimeBudgetMs: 9_000,
  leaseMs: 55_000,
  staleAfterMs: 20 * 60 * 1000, // a live trade not observed for this long is flagged stale
});

const ACCEPTED_SOURCES = new Set(["binance-data-api", "binance-usdm-futures"]);

function tradeIdFor(env, signalId) {
  return crypto.createHash("sha256").update(`${env}|${signalId}`).digest("hex").slice(0, 32);
}

/** Pure: decide whether a signal may be journaled. Returns {ok, reason}. */
function eligibility(signal, { now, activatedAt, market = "spot" }) {
  if (!signal || typeof signal !== "object") return { ok: false, reason: "invalid" };
  if (signal.side !== "LONG" && signal.side !== "SHORT") return { ok: false, reason: "not_actionable" };
  if (isExcludedRow(signal)) return { ok: false, reason: "non_directional_pair" };
  if (!ACCEPTED_SOURCES.has(signal.dataSource)) return { ok: false, reason: "unsupported_source" };
  if ((signal.tradeType || "spot") !== market) return {ok:false, reason:"wrong_market"};
  if (market === "spot" && signal.side === "SHORT") return {ok:false, reason:"spot_short_forbidden"};
  if (signal.dataSource !== (market === "futures" ? "binance-usdm-futures" : "binance-data-api")) return {ok:false, reason:"wrong_market_source"};
  if (signal.allowSynthetic === true || signal.synthetic === true) return { ok: false, reason: "synthetic" };
  const issued = Date.parse(signal.issuedAt);
  const expires = Date.parse(signal.expiresAt);
  const dataAt = Date.parse(signal.dataUpdatedAt);
  if (!Number.isFinite(issued) || !Number.isFinite(expires)) return { ok: false, reason: "missing_timestamps" };
  if (!Number.isFinite(dataAt)) return { ok: false, reason: "missing_data_timestamp" };
  if (activatedAt == null || issued < activatedAt) return { ok: false, reason: "before_activation" };
  if (issued > now + 60_000) return { ok: false, reason: "future_timestamp" };
  if (now - issued > TRACKER_LIMITS.maxSignalAgeMs) return { ok: false, reason: "stale_signal" };
  if (now - dataAt > TRACKER_LIMITS.maxDataAgeMs) return { ok: false, reason: "stale_market_data" };
  if (expires <= now) return { ok: false, reason: "already_expired" };
  const bad = validateSignalLevels(signal);
  if (bad) return { ok: false, reason: bad };
  return { ok: true };
}

function tradeFromSignal(signal, { env, now, isTest = false }) {
  const activatedAt = now;
  return {
    id: tradeIdFor(env, signal.id),
    env,
    signalId: signal.id,
    source: signal.dataSource,
    marketType: signal.tradeType || "spot",
    symbol: signal.symbol,
    baseAsset: signal.baseAsset || null,
    quoteAsset: signal.quoteAsset || null,
    side: signal.side,
    score: signal.score ?? null,
    issuedAt: Date.parse(signal.issuedAt),
    activatedAt,
    expiresAt: Date.parse(signal.expiresAt),
    signalDataAt: Date.parse(signal.dataUpdatedAt),
    entry: Number(signal.entryPrice),
    stop: Number(signal.stopPrice),
    tp1: Number(signal.takeProfit1),
    tp2: Number(signal.takeProfit2),
    tp3: Number(signal.takeProfit3),
    riskReward: signal.riskReward ?? null,
    status: "pending",
    outcome: null,
    remaining: 1,
    realizedGrossPct: 0,
    realizedNetPct: 0,
    // Only candles that OPEN at/after the first full minute after activation are used.
    cursorMs: ceilMinute(activatedAt + 1),
    ambiguous: false,
    gapMinutes: 0,
    isTest,
    assumptions: {
      ...PAPER_DEFAULTS,
      ...(signal.simulationParams || {}),
      entryRule: "limit at signal entryPrice; fill when a later 1m candle trades through it",
      stopRule: "initial stop unchanged",
      expiryRule: "pending → expired at expiresAt; open → time exit at first price after expiresAt",
      shortNote: signal.tradeType === "futures" ? "Unleveraged notional futures simulation. Funding, margin, liquidation, spread and slippage are not modelled." : signal.side === "SHORT" ? "Legacy spot SHORT simulation; not a futures position" : null,
    },
    snapshot: {
      primaryTf: signal.primaryTf,
      timeframesAnalyzed: signal.timeframesAnalyzed,
      entryZone: signal.entryZone,
      riskLevel: signal.riskLevel,
      marketDataAt: signal.marketDataAt || null,
      indicators: signal.indicators ? { rsi: signal.indicators.rsi, atr: signal.indicators.atr, htfBias: signal.indicators.htfBias } : null,
    },
  };
}

async function captureSignals({ store, env, signals, now, activatedAt, market = "spot", isTest = false }) {
  const stats = { considered: 0, inserted: 0, skipped: {} };
  const bump = (r) => (stats.skipped[r] = (stats.skipped[r] || 0) + 1);
  const live = await store.liveSymbols(env);
  for (const s of signals || []) {
    stats.considered++;
    const el = eligibility(s, { now, activatedAt, market });
    if (!el.ok) {
      bump(el.reason);
      continue;
    }
    if (live.has(s.symbol)) {
      bump("live_duplicate_symbol");
      continue;
    }
    const res = await store.insertTrade(tradeFromSignal(s, { env, now, isTest }));
    if (res === "inserted") {
      stats.inserted++;
      live.add(s.symbol);
    } else bump(res);
  }
  return stats;
}

/**
 * Follow live trades. fetch1m(symbol, startMs, endMs) and fetch1s(symbol, startMs, endMs) return
 * candle arrays (real exchange data in production; fixtures in unit tests).
 */
async function monitorLive({ store, env, now, fetch1m, fetch1s, market = "spot" }) {
  const stats = { live: 0, advanced: 0, events: 0, fetchErrors: 0, conflicts: 0, fineFetches: 0, gapMinutes: 0, stale: 0, skippedForTime: 0 };
  const trades = await store.listLive(env, TRACKER_LIMITS.maxLiveTradesPerTick);
  stats.live = trades.length;
  const deadline = Date.now() + TRACKER_LIMITS.monitorTimeBudgetMs;
  let fineBudget = TRACKER_LIMITS.maxFineFetchesPerTick;
  const errors = [];

  await mapLimit(trades, TRACKER_LIMITS.monitorConcurrency, async (t) => {
    if (Date.now() > deadline) {
      stats.skippedForTime++;
      return;
    }
    if ((t.marketType || "spot") !== market || t.source !== (market === "futures" ? "binance-usdm-futures" : "binance-data-api")) {
      stats.fetchErrors++; errors.push('Stored trade provenance does not match market'); return;
    }
    // Newly captured trades start at the next full minute; wait for a closed candle.
    if (t.cursorMs + MINUTE > now) return;
    let candles;
    try {
      candles = await fetch1m(t.symbol, t.cursorMs, now);
    } catch (err) {
      stats.fetchErrors++;
      if (errors.length < 5) errors.push(`${t.symbol}: ${String(err.message || err).slice(0, 140)}`);
      return;
    }
    const fineFetcher = fetch1s
      ? async (openMs) => {
          if (fineBudget <= 0) return null;
          fineBudget--;
          stats.fineFetches++;
          return fetch1s(t.symbol, openMs, openMs + MINUTE - 1);
        }
      : null;
    const { trade, events, gaps } = await advanceTrade(t, candles, { now, fineFetcher, maxFineFetches: 3, params: t.assumptions || undefined });
    stats.gapMinutes += gaps;
    if (now - (trade.lastObservedAt || trade.activatedAt) > TRACKER_LIMITS.staleAfterMs && (trade.status === "pending" || trade.status === "open")) stats.stale++;
    if (trade.cursorMs === t.cursorMs && !events.length) return;
    const ok = await store.applyAdvance(trade, t.version, events);
    if (ok) {
      stats.advanced++;
      stats.events += events.length;
    } else stats.conflicts++;
  });
  return { stats, errors };
}

/**
 * One bounded tick: lease → (optional) capture from a fresh scan → monitor → status.
 * getSignals(): Promise<{opportunities, updatedAt}> — the current scan (cached ≤5 min or fresh).
 */
async function runTick({ store, env, now = Date.now(), getSignals, fetch1m, fetch1s, owner, market = "spot", isTest = false }) {
  owner = owner || crypto.randomUUID();
  const st = await store.getState(env);
  if (!st?.activatedAt) {
    return { ran: false, reason: "not_activated", env };
  }
  const got = await store.acquireLease(env, owner, TRACKER_LIMITS.leaseMs, now);
  if (!got) return { ran: false, reason: "another_tick_running", env };
  const result = { ran: true, env, at: new Date(now).toISOString(), capture: null, monitor: null, errors: [] };
  let scannedAt = null;
  let status = "ok";
  try {
    try {
      const scan = await getSignals();
      if (scan?.dataHealth?.ok === false) throw Error(scan.dataHealth.warning || 'Market unavailable');
      scannedAt = scan?.updatedAt ? Date.parse(scan.updatedAt) : null;
      result.capture = await captureSignals({ store, env, signals: scan?.opportunities || [], now: Date.now(), activatedAt: st.activatedAt, market, isTest });
      result.scanCoverage = scan?.coverage ? { eligible: scan.coverage.eligible, analyzed: scan.coverage.analyzed, analyzedOk: scan.coverage.analyzedOk } : null;
    } catch (err) {
      status = "partial";
      result.errors.push(`scan: ${String(err.message || err).slice(0, 200)}`);
    }
    const mon = await monitorLive({ store, env, now: Date.now(), fetch1m, fetch1s, market });
    result.monitor = mon.stats;
    if (mon.errors.length) {
      status = "partial";
      result.errors.push(...mon.errors);
    }
  } catch (err) {
    status = "error";
    result.errors.push(String(err.message || err).slice(0, 300));
  } finally {
    await store.finishTick(env, owner, {
      status,
      error: result.errors.join(" | ").slice(0, 1000) || null,
      stats: { capture: result.capture, monitor: result.monitor },
      scannedAt,
      at: Date.now(),
    });
  }
  result.status = status;
  return result;
}

// ---------------------------------------------------------------- statistics (Asia/Dubai, UTC+4)

const DUBAI_OFFSET_MS = 4 * 60 * 60 * 1000; // Asia/Dubai has no DST.

function dubaiDay(ms) {
  return new Date(ms + DUBAI_OFFSET_MS).toISOString().slice(0, 10);
}
function dubaiDayBounds(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("day must be YYYY-MM-DD");
  const start = Date.parse(`${day}T00:00:00.000+04:00`);
  return { start, end: start + 24 * 60 * 60 * 1000 };
}

const REALIZED = new Set(["fill", "tp1", "tp2", "tp3", "sl", "time_exit"]);

function summarize(trades, events, { notionalUsd = PAPER_DEFAULTS.notionalUsd, dayBounds = null } = {}) {
  const n = (f) => trades.filter(f).length;
  const entered = trades.filter((t) => t.filledAt != null);
  const closed = trades.filter((t) => t.status === "closed");
  const open = trades.filter((t) => t.status === "open");
  const count = {
    issued: trades.length,
    entered: entered.length,
    pending: n((t) => t.status === "pending"),
    expiredUnfilled: n((t) => t.status === "expired"),
    open: open.length,
    closed: closed.length,
    closedProfit: n((t) => t.status === "closed" && t.outcome === "profit"),
    closedLoss: n((t) => t.status === "closed" && t.outcome === "loss"),
    closedBreakeven: n((t) => t.status === "closed" && t.outcome === "breakeven"),
    tp1: n((t) => t.tp1At != null),
    tp2: n((t) => t.tp2At != null),
    tp3: n((t) => t.tp3At != null),
    sl: n((t) => t.slAt != null),
    timeExit: n((t) => t.exitReason === "time_exit"),
    ambiguous: n((t) => t.ambiguous),
    withDataGaps: n((t) => (t.gapMinutes || 0) > 0),
    long: n((t) => t.side === "LONG"),
    short: n((t) => t.side === "SHORT"),
  };
  const rate = (num, den) => ({ num, den, value: den > 0 ? num / den : null });
  const realizedGrossPct = trades.reduce((a, t) => a + (t.realizedGrossPct || 0), 0);
  const realizedNetPct = trades.reduce((a, t) => a + (t.realizedNetPct || 0), 0);
  const unrealized = open.reduce((a, t) => a + unrealizedPct(t), 0);

  const size=t=>t.assumptions?.notionalUsd ?? notionalUsd;
  const usd=(rows,key)=>rows.reduce((sum,t)=>sum+(t[key]||0)*size(t)/100,0);
  const closedNet=usd(closed,'realizedNetPct');
  const closedWins=closed.filter(t=>t.realizedNetPct>0);
  const closedLosses=closed.filter(t=>t.realizedNetPct<0);
  const sizes=new Set(trades.map(size));
  const sizeById=new Map(trades.map(t=>[t.id,size(t)]));
  // P&L booked by event timestamp inside the day (independent of when the signal was issued).
  let byEventDay = null;
  if (dayBounds) {
    const evs = (events || []).filter((e) => REALIZED.has(e.type) && e.at >= dayBounds.start && e.at < dayBounds.end);
    byEventDay = {
      events: evs.length,
      grossPct: evs.reduce((a, e) => a + (e.grossPct || 0), 0),
      netPct: evs.reduce((a, e) => a + (e.netPct || 0), 0),
    };
    byEventDay.grossUsd = evs.reduce((n,e)=>n+(e.grossPct||0)*(sizeById.get(e.tradeId) ?? notionalUsd)/100,0);
    byEventDay.netUsd = evs.reduce((n,e)=>n+(e.netPct||0)*(sizeById.get(e.tradeId) ?? notionalUsd)/100,0);
  }
  return {
    count,
    rates: {
      entryFillRate: rate(count.entered, count.issued),
      tp1HitRate: rate(count.tp1, count.entered),
      tp2HitRate: rate(count.tp2, count.entered),
      tp3HitRate: rate(count.tp3, count.entered),
      slHitRate: rate(count.sl, count.entered),
      winRateClosed: rate(count.closedProfit, count.closed),
    },
    pnl: {
      notionalPerTradeUsd: sizes.size===1 ? [...sizes][0] : null,
      variableSizing: sizes.size>1,
      closedNetUsd: closedNet,
      openRealizedNetUsd: usd(open,'realizedNetPct'),
      feesUsd: usd(trades,'realizedGrossPct')-usd(trades,'realizedNetPct'),
      averageWinUsd: closedWins.length ? usd(closedWins,'realizedNetPct')/closedWins.length : null,
      averageLossUsd: closedLosses.length ? usd(closedLosses,'realizedNetPct')/closedLosses.length : null,
      realizedGrossPctSum: realizedGrossPct,
      realizedNetPctSum: realizedNetPct,
      realizedGrossUsd: usd(trades,'realizedGrossPct'),
      realizedNetUsd: usd(trades,'realizedNetPct'),
      unrealizedGrossPctSum: unrealized,
      unrealizedGrossUsd: open.reduce((n,t)=>n+unrealizedPct(t)*size(t)/100,0),
      note: "Per-trade percentage sums are not portfolio returns. USD values use each trade’s recorded notional. Realized net includes the entry fee of every filled trade (also still-open ones). Unrealized is marked at the last observed 1m close and excludes exit fees.",
    },
    byEventDay,
  };
}

function iso(ms) {
  return ms == null ? null : new Date(ms).toISOString();
}

function publicTrade(t, events) {
  return {
    id: t.id,
    signalId: t.signalId,
    symbol: t.symbol,
    baseAsset: t.baseAsset,
    quoteAsset: t.quoteAsset,
    source: t.source,
    marketType: t.marketType,
    side: t.side,
    score: t.score,
    issuedAt: iso(t.issuedAt),
    activatedAt: iso(t.activatedAt),
    expiresAt: iso(t.expiresAt),
    signalDataAt: iso(t.signalDataAt),
    entry: t.entry,
    stop: t.stop,
    tp1: t.tp1,
    tp2: t.tp2,
    tp3: t.tp3,
    riskReward: t.riskReward,
    status: t.status,
    outcome: t.outcome,
    filledAt: iso(t.filledAt),
    fillPrice: t.fillPrice,
    remaining: t.remaining,
    tp1At: iso(t.tp1At),
    tp2At: iso(t.tp2At),
    tp3At: iso(t.tp3At),
    slAt: iso(t.slAt),
    exitAt: iso(t.exitAt),
    exitReason: t.exitReason,
    realizedGrossPct: t.realizedGrossPct,
    realizedNetPct: t.realizedNetPct,
    unrealizedGrossPct: unrealizedPct(t),
    lastPrice: t.lastPrice,
    lastObservedAt: iso(t.lastObservedAt),
    observedThrough: iso(t.cursorMs),
    ambiguous: !!t.ambiguous,
    gapMinutes: t.gapMinutes || 0,
    isTest: !!t.isTest,
    legacySpotShort: t.marketType !== "futures" && t.side === "SHORT",
    assumptions: t.assumptions,
    activationDayDubai: dubaiDay(t.activatedAt),
    events: (events || [])
      .filter((e) => e.tradeId === t.id)
      .sort((a, b) => a.at - b.at || (a.id || 0) - (b.id || 0))
      .map((e) => ({ type: e.type, at: iso(e.at), price: e.price, fraction: e.fraction, grossPct: e.grossPct, netPct: e.netPct, resolution: e.resolution, detail: e.detail || null })),
  };
}

async function buildReport({ store, env, day, market = "spot", now = Date.now() }) {
  const state = await store.getState(env);
  const selectedDay = day || dubaiDay(now);
  const bounds = dubaiDayBounds(selectedDay);
  const all = await store.listTrades(env, { limit: 5001 });
  const historyTruncated=all.length>5000;
  if(historyTruncated)all.length=5000;
  const dayTrades = all.filter((t) => t.activatedAt >= bounds.start && t.activatedAt < bounds.end);
  const dayEvents = await store.listEvents(env, { tradeIds: dayTrades.map((t) => t.id) });
  const eventsInDay = await store.listEvents(env, { fromMs: bounds.start, toMs: bounds.end });
  const days = [...new Set(all.map((t) => dubaiDay(t.activatedAt)))].sort().reverse();
  const live = all.filter((t) => t.status === "pending" || t.status === "open");
  const lastObs = all.reduce((m, t) => Math.max(m, t.lastObservedAt || 0), 0) || null;
  const staleLive = live.filter((t) => now - (t.lastObservedAt || t.activatedAt) > TRACKER_LIMITS.staleAfterMs).length;
  return {
    demo: true,
    market,
    label: { ar: "ديمو – تداول تجريبي، لا أموال حقيقية", en: "Demo – paper trading, no real money" },
    env,
    timezone: "Asia/Dubai (UTC+4, no DST)",
    day: selectedDay,
    dayStartUtc: iso(bounds.start),
    dayEndUtc: iso(bounds.end),
    availableDays: days,
    tracking: {
      activated: !!state?.activatedAt,
      activatedAt: iso(state?.activatedAt),
      lastTickAt: iso(state?.lastTickAt),
      lastTickStatus: state?.lastTickStatus || null,
      lastTickError: state?.lastTickError || null,
      lastTickStats: state?.lastTickStats || null,
      lastScanAt: iso(state?.lastScanAt),
      lastMarketObservationAt: iso(lastObs),
      liveTrades: live.length,
      staleLiveTrades: staleLive,
    },
    historyTruncated,
    daily: summarize(dayTrades, dayEvents),
    eventDay: summarize(all, eventsInDay, {dayBounds:bounds}).byEventDay,
    highScore: summarize(dayTrades.filter(t=>Math.round(t.score*100)>=80),dayEvents),
    allTime: summarize(all, null),
    trades: dayTrades.map((t) => publicTrade(t, dayEvents)),
    assumptions: {
      ...PAPER_DEFAULTS,
      allocation: "1/3 of the position per TP1/TP2/TP3",
      entry: "Limit at the signal entry price; filled only when a 1m candle that opens after activation trades through it. Fill = entry price.",
      stop: "Initial stop unchanged; after SL the remaining size is closed and unhit targets are not counted.",
      expiry: "Signal expiresAt (4h after issue). Unfilled → expired/missed. Open → time exit at the first observed price after expiry.",
      ambiguity: "If one 1m candle touches several levels, real 1s candles decide the order; if still ambiguous, SL is assumed first and TP is not counted in the fill candle (flagged).",
      fees: "Simulation assumption: 0.10% per side on notional in both markets; NOT a quoted account fee. Funding, leverage, margin, liquidation, spread, slippage, partial fills and queue position are NOT modelled.",
      short: market === "futures" ? "LONG/SHORT on real futures candles, unleveraged notional. No funding, margin or liquidation modelling." : "Cash spot LONG only. Bearish signals are AVOID; no spot short positions.",
      dataSource: market === "futures" ? "Binance USD-M perpetual futures /fapi/v1/klines, 1m. No 1s data: ambiguous bars use conservative stop-first resolution." : "Binance spot public klines (data-api.binance.vision), 1m and 1s.",
    },
  };
}

module.exports = {
  TRACKER_LIMITS,
  tradeIdFor,
  eligibility,
  tradeFromSignal,
  captureSignals,
  monitorLive,
  runTick,
  dubaiDay,
  dubaiDayBounds,
  summarize,
  buildReport,
  publicTrade,
};
