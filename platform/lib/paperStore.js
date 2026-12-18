"use strict";

/**
 * Paper-journal storage. Two implementations with the same async interface:
 *   - createSqlStore(pool): Netlify Database (Postgres). Used by the deployed functions.
 *   - createFileStore(file): JSON file. Used ONLY by the automated tests (restart persistence,
 *     dedup, races) — never by the deployed site.
 *
 * Every row carries `env` (deploy context namespace). Deploy previews additionally run on an
 * isolated Netlify Database branch, so preview/test activity never writes production rows.
 *
 * Trades use millisecond timestamps in JS; SQL stores timestamptz.
 */

const fs = require("fs");

const TS_FIELDS = [
  "issuedAt", "activatedAt", "expiresAt", "signalDataAt", "filledAt", "tp1At", "tp2At", "tp3At",
  "slAt", "exitAt", "lastObservedAt",
];

const COLS = {
  id: "id", env: "env", signalId: "signal_id", source: "source", marketType: "market_type",
  symbol: "symbol", baseAsset: "base_asset", quoteAsset: "quote_asset", side: "side", score: "score",
  issuedAt: "issued_at", activatedAt: "activated_at", expiresAt: "expires_at",
  signalDataAt: "signal_data_at", entry: "entry", stop: "stop", tp1: "tp1", tp2: "tp2", tp3: "tp3",
  riskReward: "risk_reward", status: "status", outcome: "outcome", filledAt: "filled_at",
  fillPrice: "fill_price", remaining: "remaining", realizedGrossPct: "realized_gross_pct",
  realizedNetPct: "realized_net_pct", tp1At: "tp1_at", tp2At: "tp2_at", tp3At: "tp3_at",
  slAt: "sl_at", exitAt: "exit_at", exitReason: "exit_reason", cursorMs: "cursor_ms",
  lastPrice: "last_price", lastObservedAt: "last_observed_at", ambiguous: "ambiguous",
  gapMinutes: "gap_minutes", isTest: "is_test", assumptions: "assumptions", snapshot: "snapshot",
  version: "version",
};

const MUTABLE = [
  "status", "outcome", "filledAt", "fillPrice", "remaining", "realizedGrossPct", "realizedNetPct",
  "tp1At", "tp2At", "tp3At", "slAt", "exitAt", "exitReason", "cursorMs", "lastPrice",
  "lastObservedAt", "ambiguous", "gapMinutes",
];

const LIVE = ["pending", "open"];

function toDbValue(key, v) {
  if (v == null) return null;
  if (TS_FIELDS.includes(key)) return new Date(v).toISOString();
  if (key === "assumptions" || key === "snapshot") return JSON.stringify(v);
  return v;
}

function rowToTrade(r) {
  const t = {};
  for (const [k, col] of Object.entries(COLS)) {
    let v = r[col];
    if (v != null && TS_FIELDS.includes(k)) v = new Date(v).getTime();
    if (v != null && ["score", "entry", "stop", "tp1", "tp2", "tp3", "riskReward", "fillPrice", "remaining", "realizedGrossPct", "realizedNetPct", "lastPrice"].includes(k)) v = Number(v);
    if (k === "cursorMs" && v != null) v = Number(v);
    t[k] = v;
  }
  return t;
}

function rowToEvent(r) {
  return {
    id: Number(r.id),
    tradeId: r.trade_id,
    env: r.env,
    type: r.type,
    seqKey: r.seq_key,
    at: new Date(r.at).getTime(),
    price: r.price == null ? null : Number(r.price),
    fraction: r.fraction == null ? null : Number(r.fraction),
    grossPct: r.gross_pct == null ? null : Number(r.gross_pct),
    netPct: r.net_pct == null ? null : Number(r.net_pct),
    resolution: r.resolution,
    detail: r.detail,
  };
}

function rowToState(r) {
  if (!r) return null;
  const ts = (v) => (v == null ? null : new Date(v).getTime());
  return {
    env: r.env,
    activatedAt: ts(r.activated_at),
    leaseUntil: ts(r.lease_until),
    lastTickAt: ts(r.last_tick_at),
    lastTickStatus: r.last_tick_status,
    lastTickError: r.last_tick_error,
    lastTickStats: r.last_tick_stats,
    lastScanAt: ts(r.last_scan_at),
  };
}

function createSqlStore(pool) {
  const q = (text, params) => pool.query(text, params);

  return {
    kind: "netlify-database",

    async getState(env) {
      const r = await q(`select * from paper_state where env = $1`, [env]);
      return rowToState(r.rows[0]);
    },

    /** Sets activated_at once; later calls never move the start time. */
    async activate(env, at) {
      await q(
        `insert into paper_state (env, activated_at, updated_at) values ($1, $2, now())
         on conflict (env) do update set activated_at = coalesce(paper_state.activated_at, excluded.activated_at), updated_at = now()`,
        [env, new Date(at).toISOString()]
      );
      return this.getState(env);
    },

    async acquireLease(env, owner, ms, now) {
      const until = new Date(now + ms).toISOString();
      const r = await q(
        `insert into paper_state (env, lease_until, lease_owner, updated_at) values ($1, $2, $3, now())
         on conflict (env) do update set lease_until = excluded.lease_until, lease_owner = excluded.lease_owner, updated_at = now()
         where paper_state.lease_until is null or paper_state.lease_until < $4
         returning env`,
        [env, until, owner, new Date(now).toISOString()]
      );
      return r.rows.length === 1;
    },

    async finishTick(env, owner, { status, error, stats, scannedAt, at }) {
      await q(
        `update paper_state set lease_until = case when lease_owner = $2 then null else lease_until end,
           last_tick_at = $3, last_tick_status = $4, last_tick_error = $5, last_tick_stats = $6,
           last_scan_at = coalesce($7, last_scan_at), updated_at = now()
         where env = $1`,
        [env, owner, new Date(at).toISOString(), status, error || null, JSON.stringify(stats || {}),
          scannedAt ? new Date(scannedAt).toISOString() : null]
      );
    },

    /** Returns "inserted" | "duplicate_signal" | "live_duplicate_symbol". Race-safe via unique indexes. */
    async insertTrade(trade) {
      const keys = Object.keys(COLS).filter((k) => trade[k] !== undefined);
      const cols = keys.map((k) => COLS[k]);
      const vals = keys.map((k) => toDbValue(k, trade[k]));
      const ph = keys.map((_, i) => `$${i + 1}`);
      try {
        const r = await q(
          `insert into paper_trades (${cols.join(",")}) values (${ph.join(",")}) on conflict (id) do nothing returning id`,
          vals
        );
        return r.rows.length ? "inserted" : "duplicate_signal";
      } catch (err) {
        if (err && err.code === "23505") {
          return String(err.constraint || err.message).includes("one_live") ? "live_duplicate_symbol" : "duplicate_signal";
        }
        throw err;
      }
    },

    async liveSymbols(env) {
      const r = await q(`select symbol from paper_trades where env = $1 and status = any($2)`, [env, LIVE]);
      return new Set(r.rows.map((x) => x.symbol));
    },

    async listLive(env, limit = 100) {
      const r = await q(
        `select * from paper_trades where env = $1 and status = any($2) order by cursor_ms asc limit $3`,
        [env, LIVE, limit]
      );
      return r.rows.map(rowToTrade);
    },

    async listTrades(env, { fromMs, toMs, limit = 2000 } = {}) {
      const r = await q(
        `select * from paper_trades where env = $1
           and ($2::timestamptz is null or activated_at >= $2) and ($3::timestamptz is null or activated_at < $3)
         order by activated_at desc limit $4`,
        [env, fromMs != null ? new Date(fromMs).toISOString() : null, toMs != null ? new Date(toMs).toISOString() : null, limit]
      );
      return r.rows.map(rowToTrade);
    },

    async listEvents(env, { tradeIds, fromMs, toMs, limit = 5000 } = {}) {
      const r = await q(
        `select * from paper_events where env = $1
           and ($2::text[] is null or trade_id = any($2))
           and ($3::timestamptz is null or at >= $3) and ($4::timestamptz is null or at < $4)
         order by at asc, id asc limit $5`,
        [env, tradeIds || null, fromMs != null ? new Date(fromMs).toISOString() : null, toMs != null ? new Date(toMs).toISOString() : null, limit]
      );
      return r.rows.map(rowToEvent);
    },

    /** Atomic optimistic update + once-only event insert. Returns false if another worker won. */
    async applyAdvance(trade, expectedVersion, events) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const sets = MUTABLE.map((k, i) => `${COLS[k]} = $${i + 1}`);
        const vals = MUTABLE.map((k) => toDbValue(k, trade[k]));
        vals.push(trade.id, expectedVersion);
        const r = await client.query(
          `update paper_trades set ${sets.join(", ")}, version = version + 1, updated_at = now()
           where id = $${vals.length - 1} and version = $${vals.length} returning id`,
          vals
        );
        if (r.rows.length !== 1) {
          await client.query("rollback");
          return false;
        }
        for (const e of events) {
          await client.query(
            `insert into paper_events (trade_id, env, type, seq_key, at, price, fraction, gross_pct, net_pct, resolution, detail)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict (trade_id, type, seq_key) do nothing`,
            [trade.id, trade.env, e.type, e.seqKey || "", new Date(e.at).toISOString(), e.price ?? null,
              e.fraction ?? null, e.grossPct ?? null, e.netPct ?? null, e.resolution || null,
              JSON.stringify({ ...(e.detail || {}), candleOpenMs: e.candleOpenMs ?? null })]
          );
        }
        await client.query("commit");
        return true;
      } catch (err) {
        try { await client.query("rollback"); } catch {}
        throw err;
      } finally {
        client.release();
      }
    },
  };
}

/** Test-only file store mirroring the SQL semantics (unique indexes, versions, once-only events). */
function createFileStore(file) {
  const load = () => {
    try {
      return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      return { state: {}, trades: {}, events: [], nextEventId: 1 };
    }
  };
  const save = (db) => fs.writeFileSync(file, JSON.stringify(db));

  return {
    kind: "file-test-store",
    async getState(env) {
      return load().state[env] || null;
    },
    async activate(env, at) {
      const db = load();
      const s = db.state[env] || { env };
      if (s.activatedAt == null) s.activatedAt = at;
      db.state[env] = s;
      save(db);
      return s;
    },
    async acquireLease(env, owner, ms, now) {
      const db = load();
      const s = db.state[env] || { env };
      if (s.leaseUntil != null && s.leaseUntil >= now) return false;
      s.leaseUntil = now + ms;
      s.leaseOwner = owner;
      db.state[env] = s;
      save(db);
      return true;
    },
    async finishTick(env, owner, { status, error, stats, scannedAt, at }) {
      const db = load();
      const s = db.state[env] || { env };
      if (s.leaseOwner === owner) s.leaseUntil = null;
      Object.assign(s, { lastTickAt: at, lastTickStatus: status, lastTickError: error || null, lastTickStats: stats });
      if (scannedAt) s.lastScanAt = scannedAt;
      db.state[env] = s;
      save(db);
    },
    async insertTrade(trade) {
      const db = load();
      if (db.trades[trade.id]) return "duplicate_signal";
      const all = Object.values(db.trades).filter((t) => t.env === trade.env);
      if (all.some((t) => t.signalId === trade.signalId)) return "duplicate_signal";
      if (all.some((t) => t.symbol === trade.symbol && LIVE.includes(t.status))) return "live_duplicate_symbol";
      db.trades[trade.id] = { remaining: 1, realizedGrossPct: 0, realizedNetPct: 0, ambiguous: false, gapMinutes: 0, version: 0, ...trade };
      save(db);
      return "inserted";
    },
    async liveSymbols(env) {
      return new Set(Object.values(load().trades).filter((t) => t.env === env && LIVE.includes(t.status)).map((t) => t.symbol));
    },
    async listLive(env, limit = 100) {
      return Object.values(load().trades)
        .filter((t) => t.env === env && LIVE.includes(t.status))
        .sort((a, b) => a.cursorMs - b.cursorMs)
        .slice(0, limit);
    },
    async listTrades(env, { fromMs, toMs, limit = 2000 } = {}) {
      return Object.values(load().trades)
        .filter((t) => t.env === env && (fromMs == null || t.activatedAt >= fromMs) && (toMs == null || t.activatedAt < toMs))
        .sort((a, b) => b.activatedAt - a.activatedAt)
        .slice(0, limit);
    },
    async listEvents(env, { tradeIds, fromMs, toMs } = {}) {
      return load().events.filter(
        (e) => e.env === env && (!tradeIds || tradeIds.includes(e.tradeId)) && (fromMs == null || e.at >= fromMs) && (toMs == null || e.at < toMs)
      );
    },
    async applyAdvance(trade, expectedVersion, events) {
      const db = load();
      const cur = db.trades[trade.id];
      if (!cur || cur.version !== expectedVersion) return false;
      for (const k of MUTABLE) cur[k] = trade[k];
      cur.version += 1;
      for (const e of events) {
        const seqKey = e.seqKey || "";
        if (db.events.some((x) => x.tradeId === trade.id && x.type === e.type && x.seqKey === seqKey)) continue;
        db.events.push({ id: db.nextEventId++, tradeId: trade.id, env: trade.env, ...e, seqKey });
      }
      save(db);
      return true;
    },
  };
}

module.exports = { createSqlStore, createFileStore, LIVE };
