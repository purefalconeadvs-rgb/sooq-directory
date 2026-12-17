"use strict";

const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const LEDGER_FILE = path.join(DATA_DIR, "signals-ledger.jsonl");
const ALERTS_FILE = path.join(DATA_DIR, "alerts.jsonl");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(LEDGER_FILE)) fs.writeFileSync(LEDGER_FILE, "");
  if (!fs.existsSync(ALERTS_FILE)) fs.writeFileSync(ALERTS_FILE, "");
}

function appendJsonl(file, row) {
  ensureDir();
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`, "utf8");
}

function readJsonl(file, limit = 500) {
  ensureDir();
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean);
  const slice = lines.slice(-limit);
  const out = [];
  for (const line of slice) {
    try {
      out.push(JSON.parse(line));
    } catch {
      // skip corrupt
    }
  }
  return out;
}

function recordSignal(signal) {
  const row = {
    recordedAt: new Date().toISOString(),
    ...signal,
    outcome: signal.outcome || "open",
  };
  appendJsonl(LEDGER_FILE, row);
  return row;
}

function listSignals(limit = 300) {
  return readJsonl(LEDGER_FILE, limit);
}

function performanceSummary(limit = 500) {
  const rows = listSignals(limit);
  const total = rows.length;
  const byOutcome = { open: 0, win: 0, loss: 0, expired: 0, cancelled: 0 };
  for (const r of rows) {
    const o = r.outcome || "open";
    byOutcome[o] = (byOutcome[o] || 0) + 1;
  }
  const closed = byOutcome.win + byOutcome.loss;
  const winRate = closed > 0 ? byOutcome.win / closed : null;
  const byMarket = {};
  for (const r of rows) {
    const m = r.market || "unknown";
    byMarket[m] = byMarket[m] || { total: 0, win: 0, loss: 0 };
    byMarket[m].total += 1;
    if (r.outcome === "win") byMarket[m].win += 1;
    if (r.outcome === "loss") byMarket[m].loss += 1;
  }
  return {
    total,
    byOutcome,
    closed,
    winRate,
    winRateCalibrated: false,
    note: {
      ar: "نسبة النجاح تُحسب فقط من الإشارات المغلقة؛ لا تُعرض درجة القوة كاحتمال نجاح.",
      en: "Win rate uses closed signals only; strength score is not a win probability.",
    },
    byMarket,
    sampleSize: total,
  };
}

function recordAlert(alert) {
  const row = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    ...alert,
  };
  appendJsonl(ALERTS_FILE, row);
  return row;
}

function listAlerts(limit = 100) {
  return readJsonl(ALERTS_FILE, limit).reverse();
}

/** Deduplicate alerts by type+symbol within windowMs */
function shouldEmitAlert(type, symbol, windowMs = 15 * 60 * 1000) {
  const recent = listAlerts(50);
  const now = Date.now();
  return !recent.some(
    (a) =>
      a.type === type &&
      a.symbol === symbol &&
      now - new Date(a.createdAt).getTime() < windowMs
  );
}

module.exports = {
  recordSignal,
  listSignals,
  performanceSummary,
  recordAlert,
  listAlerts,
  shouldEmitAlert,
  DATA_DIR,
};
