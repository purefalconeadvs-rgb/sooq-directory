"use strict";

/**
 * Asset classification used at universe ingestion (before analysis/ranking/signals).
 *
 * Matching is on the EXACT exchange asset code (Binance `baseAsset` / `quoteAsset` from
 * /api/v3/exchangeInfo), never on substrings — so "SUSHI", "USUAL", "JUP" or anything
 * containing "USD"/"UP" in its name is NOT misclassified, and BTC/USDT, SOL/USDT etc. stay.
 *
 * Maintenance: add new pegged assets here. Each entry notes its peg. Sources: the issuers'
 * own docs / Binance asset pages. Keep codes uppercase.
 */

// Fiat-pegged stablecoins (USD, EUR, other fiat) as listed on Binance or common quote assets.
const STABLECOINS = Object.freeze({
  USDT: "USD (Tether)",
  USDC: "USD (Circle)",
  DAI: "USD (MakerDAO/Sky)",
  FDUSD: "USD (First Digital)",
  TUSD: "USD (TrueUSD)",
  USDP: "USD (Paxos Pax Dollar)",
  PAX: "USD (old Paxos ticker)",
  BUSD: "USD (Binance USD, legacy)",
  USDS: "USD (Sky USDS / legacy Stably)",
  USDSB: "USD (Stably, legacy)",
  SUSD: "USD (Synthetix)",
  GUSD: "USD (Gemini)",
  PYUSD: "USD (PayPal)",
  USDE: "USD (Ethena synthetic dollar)",
  USDD: "USD (TRON DAO)",
  FRAX: "USD (Frax)",
  LUSD: "USD (Liquity)",
  USD1: "USD (World Liberty)",
  RLUSD: "USD (Ripple)",
  BFUSD: "USD (Binance futures reward-bearing)",
  XUSD: "USD (StraitsX)",
  USDJ: "USD (JUST)",
  USDX: "USD",
  USDB: "USD (Blast)",
  USDQ: "USD",
  CUSD: "USD (Celo)",
  VAI: "USD (Venus)",
  GHO: "USD (Aave)",
  CRVUSD: "USD (Curve)",
  ZUSD: "USD (GMO Z.com)",
  U: "USD (United Stables; Binance quote asset 'U')",
  USDEB: "USD (Ethena-related, Binance asset)",
  RWUSD: "USD (Binance real-world-asset dollar product)",
  KGST: "KGS (Kyrgyz som stablecoin)",
  EURI: "EUR (Banking Circle)",
  AEUR: "EUR (Anchored)",
  EURC: "EUR (Circle)",
  EURT: "EUR (Tether, legacy)",
  IDRT: "IDR (Rupiah Token)",
  BIDR: "IDR (Binance IDR, legacy)",
  BVND: "VND (Binance VND, legacy)",
  BKRW: "KRW (Binance KRW, legacy)",
});

// Fiat currency codes used as Binance assets (fiat on/off-ramp markets). Pairs involving a
// fiat leg are FX-like, not crypto, and are excluded from the crypto signal universe.
const FIAT = Object.freeze(
  new Set([
    "USD", "EUR", "GBP", "TRY", "BRL", "ARS", "JPY", "MXN", "PLN", "RON", "ZAR", "UAH",
    "COP", "CZK", "IDR", "NGN", "RUB", "AUD", "KZT", "AED", "SAR", "INR", "CHF", "CAD",
    "HKD", "SGD", "KRW", "VND", "PHP", "THB", "EGP", "PKR",
  ])
);

// Pegged derivatives that track another crypto 1:1 (wrapped / liquid-staked). A pair of one
// of these against its underlying has no directional market and is excluded like stable/stable.
const PEGGED_TO = Object.freeze({
  WBTC: "BTC", BTCB: "BTC", WBETH: "ETH", BETH: "ETH", STETH: "ETH", WSTETH: "ETH",
  BNSOL: "SOL", WBNB: "BNB",
});

function isPeggedDerivativePair(baseAsset, quoteAsset) {
  const b = norm(baseAsset), q = norm(quoteAsset);
  return PEGGED_TO[b] === q || PEGGED_TO[q] === b;
}

// Binance leveraged tokens (BTCUP/BTCDOWN, ETHBULL/ETHBEAR). Detected only when the prefix
// is itself a listed base asset, so JUP, SUP, etc. are not removed.
const LEVERAGED_SUFFIXES = ["UP", "DOWN", "BULL", "BEAR"];

function norm(a) {
  return String(a || "").trim().toUpperCase();
}

function isStablecoin(asset) {
  return Object.prototype.hasOwnProperty.call(STABLECOINS, norm(asset));
}

function isFiat(asset) {
  return FIAT.has(norm(asset));
}

function classifyAsset(asset) {
  if (isStablecoin(asset)) return "stable";
  if (isFiat(asset)) return "fiat";
  return "crypto";
}

function isStableStablePair(baseAsset, quoteAsset) {
  return isStablecoin(baseAsset) && isStablecoin(quoteAsset);
}

function isLeveragedToken(baseAsset, knownBases) {
  const b = norm(baseAsset);
  for (const suf of LEVERAGED_SUFFIXES) {
    if (b.length > suf.length + 1 && b.endsWith(suf)) {
      const prefix = b.slice(0, -suf.length);
      if (prefix.length >= 2 && knownBases && knownBases.has(prefix)) return true;
    }
  }
  return false;
}

/**
 * Quote assets ordered longest-first, used ONLY to split legacy symbols that were stored
 * without baseAsset/quoteAsset (old cache entries). New data always uses exchange metadata.
 */
const LEGACY_QUOTES = [
  ...Object.keys(STABLECOINS),
  "BTC", "ETH", "BNB", "TRY", "EUR", "BRL", "JPY", "GBP", "AUD",
].sort((a, b) => b.length - a.length);

function splitLegacySymbol(symbol) {
  const s = norm(symbol);
  for (const q of LEGACY_QUOTES) {
    if (s.length > q.length && s.endsWith(q)) return { baseAsset: s.slice(0, -q.length), quoteAsset: q };
  }
  return { baseAsset: null, quoteAsset: null };
}

/**
 * True when a market has no directional crypto exposure: stable/stable, stable/fiat,
 * fiat/fiat, or a pegged derivative against its underlying. Crypto vs anything stays.
 */
function isNonDirectionalPair(baseAsset, quoteAsset) {
  const b = classifyAsset(baseAsset), q = classifyAsset(quoteAsset);
  if (b !== "crypto" && q !== "crypto") return true;
  return isPeggedDerivativePair(baseAsset, quoteAsset);
}

/** Used on cached/legacy rows (old Blobs cache) so stale stable/stable cards are never shown. */
function isExcludedRow(row) {
  if (!row || !row.symbol) return false;
  let { baseAsset, quoteAsset } = row;
  if (!baseAsset || !quoteAsset) ({ baseAsset, quoteAsset } = splitLegacySymbol(row.symbol));
  if (!baseAsset || !quoteAsset) return false;
  return isNonDirectionalPair(baseAsset, quoteAsset);
}

module.exports = {
  STABLECOINS,
  FIAT,
  isStablecoin,
  isFiat,
  classifyAsset,
  isStableStablePair,
  isLeveragedToken,
  isPeggedDerivativePair,
  isNonDirectionalPair,
  PEGGED_TO,
  splitLegacySymbol,
  isExcludedRow,
};
