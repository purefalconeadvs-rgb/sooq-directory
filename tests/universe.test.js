"use strict";
// Universe / stablecoin exclusion / cache sanitising tests. Run: npm test
// All inputs here are SYNTHETIC TEST FIXTURES (not market data) and never touch any store.

const test = require("node:test");
const assert = require("node:assert/strict");
const { isStablecoin, isStableStablePair, isExcludedRow, classifyAsset, splitLegacySymbol } = require("../platform/lib/stablecoins");
const { buildUniverse } = require("../platform/lib/universe");
const { sanitizeCache } = require("../platform/lib/scan");

const sym = (symbol, baseAsset, quoteAsset, status = "TRADING") => ({ symbol, baseAsset, quoteAsset, status, isSpotTradingAllowed: true });
const tick = (symbol, lastPrice, quoteVolume, count = 50_000) => ({ symbol, lastPrice: String(lastPrice), quoteVolume: String(quoteVolume), count, priceChangePercent: "1.0", closeTime: 1 });

test("stablecoin classification uses exact asset codes", () => {
  for (const s of ["USDT", "USDC", "DAI", "FDUSD", "TUSD", "USDP", "BUSD", "PYUSD", "USDE", "EURI", "AEUR", "U", "usdc"]) assert.equal(isStablecoin(s), true, s);
  for (const c of ["BTC", "SOL", "ETH", "SUSHI", "USUAL", "JUP", "UNI", "UMA", "USTC"]) assert.equal(isStablecoin(c), false, c);
  assert.equal(classifyAsset("EUR"), "fiat");
});

test("stable/stable excluded; BTC/USDT, SOL/USDT and crypto crosses retained", () => {
  assert.equal(isStableStablePair("USDC", "USDT"), true);
  assert.equal(isStableStablePair("FDUSD", "USDC"), true);
  assert.equal(isStableStablePair("BTC", "USDT"), false);
  assert.equal(isExcludedRow({ symbol: "USDCUSDT", baseAsset: "USDC", quoteAsset: "USDT" }), true);
  assert.equal(isExcludedRow({ symbol: "BTCUSDT", baseAsset: "BTC", quoteAsset: "USDT" }), false);
  assert.equal(isExcludedRow({ symbol: "ETHBTC", baseAsset: "ETH", quoteAsset: "BTC" }), false);
  assert.equal(isExcludedRow({ symbol: "USUALUSDT", baseAsset: "USUAL", quoteAsset: "USDT" }), false);
  assert.equal(isExcludedRow({ symbol: "WBTCBTC", baseAsset: "WBTC", quoteAsset: "BTC" }), true);
});

test("legacy symbols without metadata split correctly (stale cache)", () => {
  assert.deepEqual(splitLegacySymbol("FDUSDUSDT"), { baseAsset: "FDUSD", quoteAsset: "USDT" });
  assert.deepEqual(splitLegacySymbol("USDCUSDT"), { baseAsset: "USDC", quoteAsset: "USDT" });
  assert.equal(isExcludedRow({ symbol: "TUSDUSDT" }), true);
  assert.equal(isExcludedRow({ symbol: "SUSHIUSDT" }), false);
  assert.equal(isExcludedRow({ symbol: "BTCFDUSD" }), false);
});

test("buildUniverse filters at ingestion using exchange metadata and liquidity", () => {
  const exchangeSymbols = [
    sym("BTCUSDT", "BTC", "USDT"), sym("BTCFDUSD", "BTC", "FDUSD"), sym("SOLUSDT", "SOL", "USDT"),
    sym("ETHBTC", "ETH", "BTC"), sym("USDCUSDT", "USDC", "USDT"), sym("FDUSDUSDT", "FDUSD", "USDT"),
    sym("FDUSDUSDC", "FDUSD", "USDC"), sym("BTCTRY", "BTC", "TRY"), sym("EURUSDT", "EUR", "USDT"),
    sym("BTCUPUSDT", "BTCUP", "USDT"), sym("HALTUSDT", "HALT", "USDT", "BREAK"), sym("TINYUSDT", "TINY", "USDT"),
    sym("ETHUSDT", "ETH", "USDT"), sym("JUPUSDT", "JUP", "USDT"),
  ];
  const tickers = [
    tick("BTCUSDT", 90000, 2e9), tick("BTCFDUSD", 90000, 5e8), tick("SOLUSDT", 150, 4e8), tick("ETHBTC", 0.035, 2000),
    tick("USDCUSDT", 1, 3e9), tick("FDUSDUSDT", 1, 1e9), tick("FDUSDUSDC", 1, 1e8), tick("BTCTRY", 3e6, 1e10),
    tick("EURUSDT", 1.05, 5e7), tick("BTCUPUSDT", 10, 1e7), tick("HALTUSDT", 1, 1e9), tick("TINYUSDT", 1, 1000),
    tick("ETHUSDT", 3000, 1e9), tick("JUPUSDT", 1, 5e7),
  ];
  const u = buildUniverse({ exchangeSymbols, tickers, options: { cap: 50 } });
  const got = u.selected.map((s) => s.symbol);
  assert.ok(got.includes("BTCUSDT"));
  assert.ok(got.includes("SOLUSDT"));
  assert.ok(got.includes("ETHBTC"), "crypto/crypto cross retained (2000 BTC ≈ $180M at ETH/BTC via BTCUSDT)");
  assert.ok(got.includes("JUPUSDT"), "JUP not mistaken for a leveraged token");
  for (const bad of ["USDCUSDT", "FDUSDUSDT", "FDUSDUSDC", "BTCTRY", "EURUSDT", "BTCUPUSDT", "HALTUSDT", "TINYUSDT", "BTCFDUSD"]) {
    assert.ok(!got.includes(bad), `${bad} must be excluded`);
  }
  assert.equal(u.coverage.excluded.stableStable, 3);
  assert.equal(u.coverage.excluded.duplicateBase, 1);
  assert.equal(u.coverage.exchangeTradingSymbols, exchangeSymbols.length);
  assert.equal(u.coverage.cap, 50);
});

test("universe cap is disclosed", () => {
  const ex = [], tk = [];
  for (let i = 0; i < 30; i++) {
    ex.push(sym(`C${i}XUSDT`, `C${i}X`, "USDT"));
    tk.push(tick(`C${i}XUSDT`, 1, 1e7 + i));
  }
  const u = buildUniverse({ exchangeSymbols: ex, tickers: tk, options: { cap: 10 } });
  assert.equal(u.selected.length, 10);
  assert.equal(u.coverage.eligible, 30);
  assert.equal(u.coverage.capped, true);
});

test("stale/old-schema cache is sanitised: stable/stable WAIT cards, radar and heatmap removed", () => {
  const old = {
    updatedAt: "2026-12-17T10:00:00Z",
    opportunities: [{ symbol: "USDCUSDT", side: "WAIT" }, { symbol: "BTCUSDT", side: "LONG" }, { symbol: "FDUSDUSDT", side: "WAIT" }],
    waiting: [{ symbol: "USDCUSDT", side: "WAIT" }, { symbol: "FDUSDUSDT", side: "WAIT" }],
    active: [{ symbol: "BTCUSDT", side: "LONG" }],
    tickers: [{ symbol: "USDCUSDT" }, { symbol: "BTCUSDT" }, { symbol: "SOLUSDT" }],
    radar: { heatmap: [{ symbol: "USDCUSDT" }, { symbol: "SOLUSDT" }], topMovers: [{ symbol: "TUSDUSDT" }], waitingCount: 2 },
  };
  const s = sanitizeCache(old);
  assert.deepEqual(s.opportunities.map((o) => o.symbol), ["BTCUSDT"]);
  assert.equal(s.waiting.length, 0);
  assert.deepEqual(s.tickers.map((o) => o.symbol), ["BTCUSDT", "SOLUSDT"]);
  assert.deepEqual(s.radar.heatmap.map((o) => o.symbol), ["SOLUSDT"]);
  assert.equal(s.radar.topMovers.length, 0);
  assert.equal(s.radar.waitingCount, 0);
  assert.equal(old.opportunities.length, 3, "input (stored record) not mutated");
});
