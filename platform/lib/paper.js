"use strict";

/**
 * Paper-trading (DEMO) simulation engine — pure logic, no I/O.
 *
 * It replays REAL, timestamped Binance 1-minute candles that start strictly AFTER a signal's
 * activation and decides fills / TP / SL events. It never places orders and never uses data
 * from before activation (no hindsight entry).
 *
 * Simulation assumptions (all adjustable, all disclosed to the user as assumptions):
 *   - Entry: a limit order at the signal's `entryPrice`. Filled only when a later 1m candle trades
 *     through it (LONG: low <= entry, SHORT: high >= entry). Fill price = entry (no price
 *     improvement assumed, no slippage modelled).
 *   - Size: one standard notional per trade, split equally 1/3 per target (TP1/TP2/TP3).
 *   - Stop: the initial stop is never moved (no breakeven / trailing rule exists in the signal
 *     methodology). After SL hits, all remaining size is closed; unhit targets are not counted.
 *   - Expiry: the signal's own `expiresAt` (issuedAt + 4h, from analyze.js "cancel conditions").
 *     Pending entries are recorded as expired/missed. Open positions are closed at the first
 *     observed price at/after expiry (open of that 1m candle) — a "time exit".
 *   - Fees: `feePctPerSide` of the traded notional on entry and on each exit (default 0.10%,
 *     Binance spot base taker rate). Spread and slippage are NOT modelled.
 *   - SHORT: simulated on the spot price series. Real shorting needs margin/futures; borrow
 *     interest and funding are not modelled.
 *   - Same-candle ambiguity (a candle touching more than one of entry/SL/TP): resolved with real
 *     1-second candles when available; otherwise (or if a 1-second candle is still ambiguous) the
 *     conservative order is assumed — SL before any TP, TP not counted in the fill candle — and the
 *     trade is flagged `ambiguous`.
 */

const MINUTE = 60_000;

const PAPER_DEFAULTS = Object.freeze({
  notionalUsd: 1000,
  feePctPerSide: 0.1,
  allocation: [1 / 3, 1 / 3, 1 / 3],
  breakevenEpsPct: 0.01,
});

function ceilMinute(ms) {
  return Math.ceil(ms / MINUTE) * MINUTE;
}

function isLong(trade) {
  return trade.side === "LONG";
}

/** Gross % of notional for closing `fraction` of the position at `price`. */
function grossPct(trade, price, fraction) {
  const fill = trade.fillPrice;
  const move = isLong(trade) ? (price - fill) / fill : (fill - price) / fill;
  return move * 100 * fraction;
}

function exitFeePct(trade, price, fraction, params) {
  return (params.feePctPerSide * fraction * price) / trade.fillPrice;
}

function touchesEntry(trade, c) {
  return isLong(trade) ? c.low <= trade.entry : c.high >= trade.entry;
}
function touchesStop(trade, c) {
  return isLong(trade) ? c.low <= trade.stop : c.high >= trade.stop;
}
function touchesLevel(trade, c, level) {
  return isLong(trade) ? c.high >= level : c.low <= level;
}

function tpLevels(trade) {
  return [
    { key: "tp1", price: trade.tp1, idx: 0 },
    { key: "tp2", price: trade.tp2, idx: 1 },
    { key: "tp3", price: trade.tp3, idx: 2 },
  ];
}

function unhitTargetsTouched(trade, c) {
  return tpLevels(trade).filter((l) => !trade[`${l.key}At`] && touchesLevel(trade, c, l.price));
}

/** Validate signal geometry before it may enter the journal. Returns null if OK, else reason. */
function validateSignalLevels(s) {
  const nums = [s.entryPrice, s.stopPrice, s.takeProfit1, s.takeProfit2, s.takeProfit3];
  if (!nums.every((n) => Number.isFinite(Number(n)) && Number(n) > 0)) return "non_finite_levels";
  const [e, sl, t1, t2, t3] = nums.map(Number);
  if (s.side === "LONG" && !(sl < e && e < t1 && t1 < t2 && t2 < t3)) return "bad_long_geometry";
  if (s.side === "SHORT" && !(sl > e && e > t1 && t1 > t2 && t2 > t3)) return "bad_short_geometry";
  if (s.side !== "LONG" && s.side !== "SHORT") return "not_actionable";
  return null;
}

function cloneTrade(t) {
  return { ...t, events: undefined };
}

function closeIfDone(trade, at, reason) {
  if (trade.remaining <= 1e-9) {
    trade.remaining = 0;
    trade.status = "closed";
    trade.exitAt = at;
    trade.exitReason = trade.exitReason || reason;
  }
}

function finalizeOutcome(trade, params) {
  if (trade.status !== "closed") return;
  const net = trade.realizedNetPct;
  trade.outcome =
    net > params.breakevenEpsPct ? "profit" : net < -params.breakevenEpsPct ? "loss" : "breakeven";
}

/**
 * Apply ONE candle to the trade (mutates `trade`, pushes to `events`).
 * Returns true when the candle was ambiguous at this granularity and was resolved conservatively.
 * `resolution` labels how the order of events inside the candle was determined.
 */
function applyCandle(trade, c, events, params, resolution) {
  let ambiguous = false;
  const at = c.openTime;

  const emit = (type, price, extra = {}) =>
    events.push({ type, at, price, resolution, candleOpenMs: c.openTime, ...extra });

  if (trade.status === "pending") {
    if (!touchesEntry(trade, c)) return false;
    // Fill
    trade.status = "open";
    trade.fillPrice = trade.entry;
    trade.filledAt = at;
    const fee = params.feePctPerSide;
    trade.realizedNetPct -= fee;
    emit("fill", trade.entry, { fraction: 1, grossPct: 0, netPct: -fee });

    const slToo = touchesStop(trade, c);
    const tpsToo = unhitTargetsTouched(trade, c);
    if (slToo || tpsToo.length) {
      ambiguous = true;
      if (slToo) hitStop(trade, c, events, params, resolution, true);
      // Targets touched inside the fill candle are NOT counted (order unknown).
    }
    return ambiguous;
  }

  if (trade.status !== "open") return false;

  const slTouched = touchesStop(trade, c);
  const tps = unhitTargetsTouched(trade, c);
  if (slTouched && tps.length) {
    ambiguous = true;
    hitStop(trade, c, events, params, resolution, true);
    return ambiguous;
  }
  if (slTouched) {
    hitStop(trade, c, events, params, resolution, false);
    return false;
  }
  for (const l of tps) {
    const fraction = Math.min(params.allocation[l.idx], trade.remaining);
    if (fraction <= 0) continue;
    const g = grossPct(trade, l.price, fraction);
    const n = g - exitFeePct(trade, l.price, fraction, params);
    trade.remaining -= fraction;
    trade.realizedGrossPct += g;
    trade.realizedNetPct += n;
    trade[`${l.key}At`] = at;
    emit(l.key, l.price, { fraction, grossPct: g, netPct: n });
    closeIfDone(trade, at, "tp3");
  }
  return false;
}

function hitStop(trade, c, events, params, resolution, ambiguous) {
  const fraction = trade.remaining;
  const execution = params.engineVersion === "v2"
    ? (isLong(trade) ? Math.min(trade.stop,c.open) : Math.max(trade.stop,c.open)) : trade.stop;
  const g = grossPct(trade, execution, fraction);
  const n = g - exitFeePct(trade, execution, fraction, params);
  trade.remaining = 0;
  trade.realizedGrossPct += g;
  trade.realizedNetPct += n;
  trade.slAt = c.openTime;
  events.push({
    type: "sl",
    at: c.openTime,
    price: execution,
    fraction,
    grossPct: g,
    netPct: n,
    resolution: ambiguous ? `${resolution}_conservative` : resolution,
    candleOpenMs: c.openTime,
  });
  closeIfDone(trade, c.openTime, "sl");
}

function needsFinerData(trade, c) {
  if (trade.status === "pending") {
    return touchesEntry(trade, c) && (touchesStop(trade, c) || unhitTargetsTouched(trade, c).length > 0);
  }
  if (trade.status === "open") return touchesStop(trade, c) && unhitTargetsTouched(trade, c).length > 0;
  return false;
}

/**
 * Advance a trade through ordered, CLOSED 1m candles.
 *
 * @param {object} tradeIn  persisted trade (ms timestamps): status pending|open, cursorMs, levels...
 * @param {Array}  candles  1m candles {openTime, open, high, low, close, closeTime} ascending
 * @param {object} opts
 * @param {number} opts.now
 * @param {(openTimeMs:number)=>Promise<Array|null>} [opts.fineFetcher]  1s candles for that minute
 * @param {number} [opts.maxFineFetches]
 * @returns {Promise<{trade, events, fineFetches:number, gaps:number}>}
 */
async function advanceTrade(tradeIn, candles, opts = {}) {
  const params = { ...PAPER_DEFAULTS, ...(opts.params || {}) };
  const now = opts.now ?? Date.now();
  const trade = cloneTrade(tradeIn);
  const events = [];
  let fineFetches = 0;
  let gaps = 0;
  const maxFine = opts.maxFineFetches ?? 5;

  const sorted = [...(candles || [])]
    .filter((c) => Number.isFinite(c.openTime) && c.openTime >= trade.cursorMs && c.closeTime < now)
    .sort((a, b) => a.openTime - b.openTime);

  for (const c of sorted) {
    if (trade.status !== "pending" && trade.status !== "open") break;
    if (c.openTime < trade.cursorMs) continue; // duplicate / out-of-order safety

    // Missing minutes between cursor and this candle are recorded; nothing is assumed for them.
    if (c.openTime > trade.cursorMs) {
      const missing = Math.round((c.openTime - trade.cursorMs) / MINUTE);
      gaps += missing;
      trade.gapMinutes = (trade.gapMinutes || 0) + missing;
      events.push({
        type: "gap",
        at: trade.cursorMs,
        seqKey: String(trade.cursorMs),
        detail: { missingMinutes: missing, from: trade.cursorMs, to: c.openTime },
        resolution: "data_gap",
      });
    }

    // Expiry: checked on the first candle that opens at/after expiresAt.
    if (c.openTime >= trade.expiresAt) {
      if (trade.status === "pending") {
        trade.status = "expired";
        trade.outcome = "missed";
        trade.exitAt = trade.expiresAt;
        trade.exitReason = "expired_unfilled";
        events.push({ type: "expire", at: trade.expiresAt, price: null, resolution: "1m" });
      } else {
        const fraction = trade.remaining;
        const g = grossPct(trade, c.open, fraction);
        const n = g - exitFeePct(trade, c.open, fraction, params);
        trade.realizedGrossPct += g;
        trade.realizedNetPct += n;
        trade.remaining = 0;
        trade.status = "closed";
        trade.exitAt = c.openTime;
        trade.exitReason = "time_exit";
        events.push({
          type: "time_exit",
          at: c.openTime,
          price: c.open,
          fraction,
          grossPct: g,
          netPct: n,
          resolution: "1m_open_after_expiry",
          candleOpenMs: c.openTime,
        });
        finalizeOutcome(trade, params);
      }
      trade.lastPrice = c.open;
      trade.lastObservedAt = c.openTime;
      trade.cursorMs = c.openTime + MINUTE;
      break;
    }

    if (needsFinerData(trade, c)) {
      let fine = null;
      if (opts.fineFetcher && fineFetches < maxFine) {
        fineFetches++;
        try {
          fine = await opts.fineFetcher(c.openTime);
        } catch {
          fine = null;
        }
      }
      const fineRows = (fine || [])
        .filter((f) => f.openTime >= c.openTime && f.openTime < c.openTime + MINUTE)
        .sort((a, b) => a.openTime - b.openTime);
      const completeFine = fineRows.length === 60 && fineRows.every((f,i)=>
        f.openTime===c.openTime+i*1000 && f.closeTime===f.openTime+999 &&
        ['open','high','low','close'].every(k=>Number.isFinite(f[k]) && f[k]>0) &&
        f.high>=Math.max(f.open,f.close,f.low) && f.low<=Math.min(f.open,f.close,f.high)) &&
        Math.abs(Math.max(...fineRows.map(f=>f.high))-c.high)<=c.high*1e-8 &&
        Math.abs(Math.min(...fineRows.map(f=>f.low))-c.low)<=c.high*1e-8;
      if (completeFine) {
        let amb = false;
        for (const f of fineRows) {
          if (trade.status !== "pending" && trade.status !== "open") break;
          if (applyCandle(trade, f, events, params, "1s")) amb = true;
        }
        if (amb) trade.ambiguous = true;
      } else {
        if (applyCandle(trade, c, events, params, "1m")) trade.ambiguous = true;
      }
    } else {
      applyCandle(trade, c, events, params, "1m");
    }

    finalizeOutcome(trade, params);
    trade.lastPrice = c.close;
    trade.lastObservedAt = c.closeTime;
    trade.cursorMs = c.openTime + MINUTE;
  }

  // Ambiguity flag also on individual events, for the audit trail.
  for (const e of events) if (e.resolution && e.resolution.endsWith("_conservative")) trade.ambiguous = true;
  return { trade, events, fineFetches, gaps };
}

/** Unrealized % of notional for the remaining open size, marked at the last observed 1m close. */
function unrealizedPct(trade) {
  if (trade.status !== "open" || !trade.fillPrice || trade.lastPrice == null) return 0;
  return grossPct(trade, trade.lastPrice, trade.remaining);
}

module.exports = {
  MINUTE,
  PAPER_DEFAULTS,
  ceilMinute,
  validateSignalLevels,
  advanceTrade,
  unrealizedPct,
  grossPct,
};
