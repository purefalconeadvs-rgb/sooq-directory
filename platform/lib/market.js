'use strict';
const MARKETS = Object.freeze({
  spot: { source: 'binance-data-api', label: 'Binance Spot', base: 'https://data-api.binance.vision', prefix: '/api/v3' },
  futures: { source: 'binance-usdm-futures', label: 'Binance USD-M Perpetual', base: 'https://fapi.binance.com', prefix: '/fapi/v1' },
});
function marketName(value = 'spot') {
  if (!Object.hasOwn(MARKETS, value)) throw new Error('market must be spot or futures');
  return value;
}
// New independent journals; the original env remains a read-only legacy journal.
function journalNamespace(context, market) { return `${context}:${marketName(market)}`; }
module.exports = { MARKETS, marketName, journalNamespace };
