"use strict";
// Paper-trading engine/journal tests. Run: npm test
// Candles here are SYNTHETIC TEST FIXTURES used only to exercise the logic; they are stored in
// a temporary file store (never in Netlify Database) and are never shown as performance.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { advanceTrade, MINUTE } = require("../platform/lib/paper");
const { createFileStore } = require("../platform/lib/paperStore");
const T = require("../platform/lib/paperTracker");

const T0 = Date.parse("2026-12-17T08:00:00.000Z"); // 12:00 Dubai
const candle = (i, o, h, l, c, base = T0) => ({ openTime: base + i * MINUTE, open: o, high: h, low: l, close: c, closeTime: base + i * MINUTE + MINUTE - 1 });
const sec = (minuteStart, s, o, h, l, c) => ({ openTime: minuteStart + s * 1000, open: o, high: h, low: l, close: c, closeTime: minuteStart + s * 1000 + 999 });

function signal(over = {}) {
  const side = over.side || "LONG";
  const L = side === "LONG";
  return {
    id: `${over.symbol || "BTCUSDT"}-${new Date(T0 - 60_000).toISOString()}`,
    symbol: "BTCUSDT",
    baseAsset: "BTC",
    quoteAsset: "USDT",
    side,
    score: 0.7,
    dataSource: "binance-data-api",
    tradeType: "spot",
    issuedAt: new Date(T0 - 60_000).toISOString(),
    expiresAt: new Date(T0 - 60_000 + 4 * 3600_000).toISOString(),
    dataUpdatedAt: new Date(T0 - 60_000).toISOString(),
    entryPrice: 100,
    stopPrice: L ? 95 : 105,
    takeProfit1: L ? 105 : 95,
    takeProfit2: L ? 109 : 91,
    takeProfit3: L ? 113 : 87,
    ...over,
  };
}
const NOW_CAPTURE = T0 - 30_000; // captured 30 s before T0 → first usable candle opens at T0
const trade = (over) => T.tradeFromSignal(signal(over), { env: "test", now: NOW_CAPTURE, isTest: true });
const LATER = T0 + 6 * 3600_000;
const types = (evs) => evs.filter((e) => e.type !== "gap").map((e) => e.type);

test("activation: first usable candle opens strictly after capture (no hindsight entry)", async () => {
  const t = trade();
  assert.equal(t.cursorMs, T0);
  // A candle from BEFORE activation that touched entry and TP must be ignored.
  const { trade: out, events } = await advanceTrade(t, [candle(-1, 101, 120, 90, 110)], { now: LATER });
  assert.equal(out.status, "pending");
  assert.equal(events.length, 0);
});

test("LONG: fill, TP1, then SL closes the remaining 2/3; TP2/TP3 not counted", async () => {
  const t = trade();
  const cs = [candle(0, 101, 101, 99.9, 100.5), candle(1, 100.5, 105.5, 100.2, 105), candle(2, 104, 104, 94, 95)];
  const { trade: out, events } = await advanceTrade(t, cs, { now: LATER });
  assert.deepEqual(types(events), ["fill", "tp1", "sl"]);
  assert.equal(out.status, "closed");
  assert.equal(out.tp2At, undefined);
  assert.equal(out.outcome, "loss");
  assert.ok(Math.abs(out.realizedGrossPct - (5 / 3 - 10 / 3)) < 1e-9);
  assert.ok(out.realizedNetPct < out.realizedGrossPct, "fees reduce net");
});

test("SHORT: fill then TP1/TP2/TP3 → profit, exactly one event per level", async () => {
  const t = trade({ side: "SHORT" });
  const cs = [candle(0, 99, 100.2, 98.8, 99.5), candle(1, 99.5, 99.6, 94.5, 95), candle(2, 95, 95, 90.5, 91), candle(3, 91, 91, 86, 87)];
  const { trade: out, events } = await advanceTrade(t, cs, { now: LATER });
  assert.deepEqual(types(events), ["fill", "tp1", "tp2", "tp3"]);
  assert.equal(out.status, "closed");
  assert.equal(out.outcome, "profit");
  assert.ok(Math.abs(out.realizedGrossPct - (5 + 9 + 13) / 3) < 1e-9);
});

test("pending never entered → expired/missed; later TP touches are not counted", async () => {
  const t = trade();
  const exp = t.expiresAt;
  const cs = [candle(0, 101, 106, 100.5, 105.8), candle(1, 105.8, 114, 105, 113)];
  const after = { openTime: Math.ceil(exp / MINUTE) * MINUTE, open: 113, high: 113, low: 99, close: 100, closeTime: Math.ceil(exp / MINUTE) * MINUTE + MINUTE - 1 };
  const { trade: out, events } = await advanceTrade(t, [...cs, after], { now: LATER });
  assert.equal(out.status, "expired");
  assert.equal(out.outcome, "missed");
  assert.equal(out.filledAt, undefined);
  assert.deepEqual(types(events), ["expire"]);
});

test("open position at expiry → time exit at first observed price after expiry", async () => {
  const t = trade();
  const exp = t.expiresAt;
  const em = Math.ceil(exp / MINUTE) * MINUTE;
  const cs = [candle(0, 101, 101, 99.9, 100.5), { openTime: em, open: 102, high: 103, low: 101, close: 102, closeTime: em + MINUTE - 1 }];
  const { trade: out, events } = await advanceTrade(t, cs, { now: LATER });
  assert.deepEqual(types(events), ["fill", "time_exit"]);
  assert.equal(out.exitReason, "time_exit");
  assert.ok(Math.abs(out.realizedGrossPct - 2) < 1e-9);
});

test("ambiguity: SL and TP in one 1m candle without finer data → SL assumed, flagged", async () => {
  const t = trade();
  const cs = [candle(0, 101, 101, 99.9, 100.5), candle(1, 100, 106, 94, 100)];
  const { trade: out, events } = await advanceTrade(t, cs, { now: LATER });
  assert.deepEqual(types(events), ["fill", "sl"]);
  assert.equal(out.ambiguous, true);
  assert.equal(events.find((e) => e.type === "sl").resolution, "1m_conservative");
});

test("ambiguity resolved with real-order 1s data: TP1 first, then SL", async () => {
  const t = trade();
  const m1 = T0 + MINUTE;
  const cs = [candle(0, 101, 101, 99.9, 100.5), candle(1, 100, 106, 94, 100)];
  const fine = async (openMs) => (openMs === m1 ? Array.from({length:60},(_,i)=>i===10?sec(m1,i,101,106,101,105.5):i===40?sec(m1,i,99,99,94,95):sec(m1,i,100,100.5,99.8,100.3)) : []);
  const { trade: out, events, fineFetches } = await advanceTrade(t, cs, { now: LATER, fineFetcher: fine });
  assert.equal(fineFetches, 1);
  assert.deepEqual(types(events), ["fill", "tp1", "sl"]);
  assert.equal(events.find((e) => e.type === "tp1").resolution, "1s");
  assert.equal(out.ambiguous, false);
});

test("fill candle that also touches TP1: TP not counted (order unknown), flagged", async () => {
  const t = trade();
  const { trade: out, events } = await advanceTrade(t, [candle(0, 101, 105.2, 99.9, 104)], { now: LATER });
  assert.deepEqual(types(events), ["fill"]);
  assert.equal(out.status, "open");
  assert.equal(out.tp1At, undefined);
  assert.equal(out.ambiguous, true);
});

test("unclosed candle is ignored; gaps are recorded and never filled in", async () => {
  const t = trade();
  const now = T0 + 5 * MINUTE + 10_000; // candle 5 is still forming
  const cs = [candle(0, 101, 101, 99.9, 100.5), candle(3, 100.5, 101, 100, 100.6), candle(5, 100, 120, 90, 100)];
  const { trade: out, events, gaps } = await advanceTrade(t, cs, { now });
  assert.equal(gaps, 2);
  assert.equal(out.gapMinutes, 2);
  assert.equal(out.cursorMs, T0 + 4 * MINUTE);
  assert.ok(events.some((e) => e.type === "gap" && e.detail.missingMinutes === 2));
  assert.equal(out.status, "open");
});

test("re-running the same candles produces no duplicate events", async () => {
  const t = trade();
  const cs = [candle(0, 101, 101, 99.9, 100.5), candle(1, 100.5, 105.5, 100.2, 105)];
  const first = await advanceTrade(t, cs, { now: LATER });
  const second = await advanceTrade(first.trade, cs, { now: LATER });
  assert.equal(second.events.length, 0);
});

test("eligibility: WAIT, stable/stable, unsupported/synthetic source, stale and invalid signals rejected", () => {
  const ctx = { now: NOW_CAPTURE, activatedAt: T0 - 3600_000 };
  assert.equal(T.eligibility(signal(), ctx).ok, true);
  assert.equal(T.eligibility(signal({ side: "WAIT" }), ctx).reason, "not_actionable");
  assert.equal(T.eligibility(signal({ symbol: "USDCUSDT", baseAsset: "USDC", quoteAsset: "USDT" }), ctx).reason, "non_directional_pair");
  assert.equal(T.eligibility(signal({ dataSource: "synthetic" }), ctx).reason, "unsupported_source");
  assert.equal(T.eligibility(signal({ synthetic: true }), ctx).reason, "synthetic");
  assert.equal(T.eligibility(signal({ dataUpdatedAt: undefined }), ctx).reason, "missing_data_timestamp");
  assert.equal(T.eligibility(signal(), { ...ctx, now: T0 + 20 * MINUTE }).reason, "stale_signal");
  assert.equal(T.eligibility(signal(), { ...ctx, activatedAt: T0 }).reason, "before_activation");
  assert.equal(T.eligibility(signal(), { ...ctx, activatedAt: null }).reason, "before_activation");
  assert.equal(T.eligibility(signal({ takeProfit1: 90 }), ctx).reason, "bad_long_geometry");
  assert.equal(T.eligibility(signal({ stopPrice: NaN }), ctx).reason, "non_finite_levels");
});

test("UTC ↔ Asia/Dubai day boundaries", () => {
  assert.equal(T.dubaiDay(Date.parse("2026-12-17T19:59:59.999Z")), "2026-12-17");
  assert.equal(T.dubaiDay(Date.parse("2026-12-17T20:00:00.000Z")), "2026-12-18");
  assert.equal(T.dubaiDay(Date.parse("2026-12-16T20:00:00.000Z")), "2026-12-17");
  const b = T.dubaiDayBounds("2026-12-17");
  assert.equal(new Date(b.start).toISOString(), "2026-12-16T20:00:00.000Z");
  assert.equal(new Date(b.end).toISOString(), "2026-12-17T20:00:00.000Z");
  assert.throws(() => T.dubaiDayBounds("17-12-2026"));
});

function tmpStore() {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "paper-")), "store.json");
  return { file, store: createFileStore(file) };
}

test("capture dedup: same signal twice and second signal for a live symbol are not journaled", async () => {
  const { store } = tmpStore();
  await store.activate("test", T0 - 3600_000);
  const a = await T.captureSignals({ store, env: "test", signals: [signal(), signal()], now: NOW_CAPTURE, activatedAt: T0 - 3600_000, isTest: true });
  assert.equal(a.inserted, 1);
  const b = await T.captureSignals({ store, env: "test", signals: [signal({ id: "BTCUSDT-new", side: "LONG" }), signal({ id: "WAIT1", side: "WAIT" })], now: NOW_CAPTURE, activatedAt: T0 - 3600_000, isTest: true });
  assert.equal(b.inserted, 0);
  assert.equal(b.skipped.live_duplicate_symbol, 1);
  assert.equal(b.skipped.not_actionable, 1);
  assert.equal((await store.listTrades("test")).length, 1);
});

test("race: concurrent optimistic updates — exactly one wins; lease blocks a second tick", async () => {
  const { store } = tmpStore();
  const t = trade();
  await store.insertTrade(t);
  const [cur] = await store.listLive("test");
  const r1 = await store.applyAdvance({ ...cur, cursorMs: cur.cursorMs + MINUTE }, cur.version, [{ type: "fill", at: T0, price: 100 }]);
  const r2 = await store.applyAdvance({ ...cur, cursorMs: cur.cursorMs + MINUTE }, cur.version, [{ type: "fill", at: T0, price: 100 }]);
  assert.deepEqual([r1, r2], [true, false]);
  assert.equal((await store.listEvents("test")).length, 1);
  assert.equal(await store.acquireLease("test", "a", 55_000, T0), true);
  assert.equal(await store.acquireLease("test", "b", 55_000, T0 + 1000), false);
  assert.equal(await store.acquireLease("test", "b", 55_000, T0 + 56_000), true, "expired lease can be taken over");
});

test("restart persistence: ticks resume from the stored cursor without duplicates", async () => {
  const { file, store } = tmpStore();
  const cs = [candle(0, 101, 101, 99.9, 100.5), candle(1, 100.5, 105.5, 100.2, 105), candle(2, 105, 109.5, 104, 109), candle(3, 109, 109, 94, 95)];
  let calls = 0;
  const fetch1m = async (symbol, start, end) => {
    calls++;
    return cs.filter((c) => c.openTime >= start && c.closeTime < end);
  };
  await store.activate("test", T0 - 3600_000);
  const sigs = { opportunities: [signal()], updatedAt: new Date(T0 - 60_000).toISOString() };
  // First process: capture only (now before candles close)
  const realNow = Date.now;
  Date.now = () => NOW_CAPTURE;
  try {
    const r1 = await T.runTick({ store, env: "test", now: NOW_CAPTURE, getSignals: async () => sigs, fetch1m, isTest: true });
    assert.equal(r1.capture.inserted, 1);
    // "Restart": a brand-new store instance on the same file, time moves on to after candle 1.
    const store2 = createFileStore(file);
    Date.now = () => T0 + 2 * MINUTE + 1000;
    const r2 = await T.runTick({ store: store2, env: "test", now: T0 + 2 * MINUTE + 1000, getSignals: async () => sigs, fetch1m, isTest: true });
    assert.equal(r2.capture.inserted, 0, "same signal not re-journaled after restart");
    const store3 = createFileStore(file);
    Date.now = () => LATER;
    await T.runTick({ store: store3, env: "test", now: LATER, getSignals: async () => ({ opportunities: [] }), fetch1m, isTest: true });
    await T.runTick({ store: store3, env: "test", now: LATER, getSignals: async () => ({ opportunities: [] }), fetch1m, isTest: true });
  } finally {
    Date.now = realNow;
  }
  const final = createFileStore(file);
  const [t] = await final.listTrades("test");
  const evs = (await final.listEvents("test")).map((e) => e.type);
  assert.deepEqual(evs, ["fill", "tp1", "tp2", "sl"]);
  assert.equal(t.status, "closed");
  assert.ok(calls >= 2);
  const rep = await T.buildReport({ store: final, env: "test", day: "2026-12-17", now: LATER });
  assert.equal(rep.daily.count.issued, 1);
  assert.equal(rep.daily.count.tp1, 1);
  assert.equal(rep.daily.count.tp2, 1);
  assert.equal(rep.daily.count.tp3, 0);
  assert.equal(rep.daily.count.sl, 1);
  assert.deepEqual(rep.daily.rates.tp1HitRate, { num: 1, den: 1, value: 1 });
  assert.equal(rep.trades[0].events.length, 4);
  assert.equal(rep.trades[0].isTest, true);
});

test("runTick: not activated → does nothing; fetch errors leave trades untouched", async () => {
  const { store } = tmpStore();
  const r0 = await T.runTick({ store, env: "test", getSignals: async () => ({ opportunities: [signal()] }), fetch1m: async () => [] });
  assert.equal(r0.ran, false);
  assert.equal(r0.reason, "not_activated");
  assert.equal((await store.listTrades("test")).length, 0);

  await store.activate("test", T0 - 3600_000);
  await store.insertTrade(trade());
  const r1 = await T.runTick({
    store,
    env: "test",
    now: LATER,
    getSignals: async () => { throw new Error("binance down"); },
    fetch1m: async () => { throw new Error("HTTP 503"); },
  });
  assert.equal(r1.status, "partial");
  assert.equal(r1.monitor.fetchErrors, 1);
  const [t] = await store.listLive("test");
  assert.equal(t.cursorMs, T0);
  const st = await store.getState("test");
  assert.equal(st.lastTickStatus, "partial");
  assert.match(st.lastTickError, /binance down/);
});

test("summary: win rate uses closed entered trades only, with denominators", () => {
  const base = { activatedAt: T0, side: "LONG" };
  const trades = [
    { ...base, status: "closed", outcome: "profit", filledAt: T0, tp1At: T0, realizedGrossPct: 3, realizedNetPct: 2.8 },
    { ...base, status: "closed", outcome: "loss", filledAt: T0, slAt: T0, realizedGrossPct: -5, realizedNetPct: -5.2 },
    { ...base, status: "open", filledAt: T0, fillPrice: 100, lastPrice: 102, remaining: 1, realizedGrossPct: 0, realizedNetPct: -0.1 },
    { ...base, status: "pending", realizedGrossPct: 0, realizedNetPct: 0 },
    { ...base, status: "expired", outcome: "missed", realizedGrossPct: 0, realizedNetPct: 0 },
  ];
  const s = T.summarize(trades, []);
  assert.deepEqual(s.rates.winRateClosed, { num: 1, den: 2, value: 0.5 });
  assert.deepEqual(s.rates.tp1HitRate, { num: 1, den: 3, value: 1 / 3 });
  assert.equal(s.count.pending, 1);
  assert.equal(s.count.expiredUnfilled, 1);
  assert.ok(Math.abs(s.pnl.unrealizedGrossPctSum - 2) < 1e-9);
  assert.ok(Math.abs(s.pnl.realizedNetPctSum - (2.8 - 5.2 - 0.1)) < 1e-9);
});
