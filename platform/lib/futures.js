'use strict';
const { fetchJson } = require('./binance');
const { MARKETS } = require('./market');
const BASE = MARKETS.futures.base;
function createFuturesProvider(request = fetchJson) {
  const get = (path, params = {}) => request(`${BASE}/fapi/v1/${path}?${new URLSearchParams(params)}`);
  function mapRows(rows) {
    if (!Array.isArray(rows)) throw Error('Invalid futures candle response');
    return rows.map(r => ({openTime:Number(r[0]),open:Number(r[1]),high:Number(r[2]),low:Number(r[3]),close:Number(r[4]),volume:Number(r[5]),takerBuy:Number(r[9]),closeTime:Number(r[6])}));
  }
  return {
    source: MARKETS.futures.source,
    async exchangeInfoTrading() {
      const j = await get('exchangeInfo');
      if (!Array.isArray(j.symbols)) throw Error('Invalid futures exchange metadata');
      return {serverTime:j.serverTime,symbols:j.symbols.filter(s => s.status === 'TRADING' && s.contractType === 'PERPETUAL' && ['USDT','USDC'].includes(s.quoteAsset) && s.marginAsset === s.quoteAsset)};
    },
    ticker24h: () => get('ticker/24hr'),
    premiumIndex: () => get('premiumIndex'),
    async klines(symbol, interval, limit=80) { return mapRows(await get('klines',{symbol,interval,limit:String(limit)})); },
    async klinesRange(symbol, interval, startTime, endTime, limit=1000) {
      if (interval === '1s') throw Error('USD-M futures does not provide 1s candles');
      return mapRows(await get('klines',{symbol,interval,startTime:String(Math.floor(startTime)),endTime:String(Math.floor(endTime)),limit:String(Math.min(limit,1000))}));
    },
  };
}
module.exports = { ...createFuturesProvider(), createFuturesProvider };
