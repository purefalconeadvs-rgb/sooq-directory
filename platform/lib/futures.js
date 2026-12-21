'use strict';
const { fetchJson } = require('./binance');
const { MARKETS } = require('./market');
const BASE = MARKETS.futures.base;
function createFuturesProvider(request = fetchJson) {
  const get = (path, params = {}) => request(`${BASE}/fapi/v1/${path}?${new URLSearchParams(params)}`);
  async function snapshots(path, symbols) {
    if (!symbols) return get(path);
    // This API accepts a single symbol per request. Keep healthy instruments
    // available when one venue response is missing, without any substitution.
    const replies = await Promise.allSettled(symbols.map(symbol => get(path,{symbol})));
    if (replies.every(r=>r.status==='rejected')) throw replies[0].reason;
    return replies.flatMap((r,i)=>r.value?.symbol===symbols[i]?[r.value]:[]);
  }
  function mapRows(rows) {
    if (!Array.isArray(rows)) throw Error('Invalid futures candle response');
    return rows.map(r => ({openTime:Number(r[0]),open:Number(r[1]),high:Number(r[2]),low:Number(r[3]),close:Number(r[4]),volume:Number(r[5]),takerBuy:Number(r[9]),closeTime:Number(r[6])}));
  }
  return {
    source: MARKETS.futures.source,
    async exchangeInfoTrading(symbols) {
      const j = await get('exchangeInfo');
      if (!Array.isArray(j.symbols)) throw Error('Invalid futures exchange metadata');
      return {serverTime:j.serverTime,symbols:j.symbols.filter(s => (!symbols || symbols.includes(s.symbol)) && s.status === 'TRADING' && s.contractType === 'PERPETUAL' && ['USDT','USDC'].includes(s.quoteAsset) && s.marginAsset === s.quoteAsset)};
    },
    ticker24h: symbols => snapshots('ticker/24hr', symbols),
    premiumIndex: symbols => snapshots('premiumIndex', symbols),
    async klines(symbol, interval, limit=80) { return mapRows(await get('klines',{symbol,interval,limit:String(limit)})); },
    async klinesRange(symbol, interval, startTime, endTime, limit=1000) {
      if (interval === '1s') throw Error('USD-M futures does not provide 1s candles');
      return mapRows(await get('klines',{symbol,interval,startTime:String(Math.floor(startTime)),endTime:String(Math.floor(endTime)),limit:String(Math.min(limit,1000))}));
    },
  };
}
module.exports = { ...createFuturesProvider(), createFuturesProvider };
