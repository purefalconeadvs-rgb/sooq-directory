'use strict';

// Price a simulated round trip using the same costs and partial fills as the journal.
// The ladder is a best-case target scenario, not an estimate of expected profit.
const fee = 0.001, slip = 0.0005;
const spotWeights = Object.freeze([.4,.3,.3]);
const futureWeights = Object.freeze([.5,.25,.25]);
const weights = rules => rules === 'F4' || rules === 'F5' ? futureWeights : spotWeights;
const rulesFor = market => market === 'futures' ? 'F5' : 'S5';

function plan(s, quote) {
  const f = s.tradeType === 'futures', d = s.side === 'LONG' ? 1 : -1;
  if ((!f && s.tradeType !== 'spot') || (d < 0 && (!f || s.side !== 'SHORT'))) return null;
  const {entryPrice,stopPrice,takeProfit1,takeProfit2,takeProfit3} = s;
  if (![quote,entryPrice,stopPrice,takeProfit1,takeProfit2,takeProfit3,s.indicators?.atr]
      .every(x => Number.isFinite(x) && x > 0)) return null;
  const price = quote * (1 + d * slip);
  if (d * (entryPrice - stopPrice) <= 0 ||
      Math.abs(quote-entryPrice) > .25 * Math.abs(entryPrice-stopPrice) ||
      d * (takeProfit1-price) <= price*2*(fee+slip)) return null;
  const first = f ? (price+takeProfit1)/2 : takeProfit1;
  if (f && d*(first-price) < price*.0055) return null;
  if (d*(takeProfit2-takeProfit1) <= 0 || d*(takeProfit3-takeProfit2) <= 0) return null;
  const targets = [first,takeProfit2,takeProfit3], rules = rulesFor(s.tradeType);
  function netAt(level) {
    const fill = level * (1-d*slip);
    return d*(fill-price)/price - fee*(1+fill/price);
  }
  const loss = -netAt(stopPrice);
  const gain = targets.reduce((sum,x,i) => sum + weights(rules)[i]*netAt(x),0);
  if (!(loss > 0 && Number.isFinite(gain/loss))) return null;
  return {price,targets,rules,loss,netR:gain/loss};
}

function comparePicks(a,b) {
  return Math.round(b.score*100)-Math.round(a.score*100) ||
    b.estimatedR-a.estimatedR || a.symbol.localeCompare(b.symbol) || a.tradeType.localeCompare(b.tradeType);
}

function sameWave(p,s) {
  // Also include already closed positions when the scanner repeats within the same candle.
  const overlap = t => t.side === s.side && t.confirmation?.end === s.confirmation.end;
  return p.active.some(overlap) || p.closed.some(overlap);
}

function liquid(s,now,size) {
  const x = s.depth;
  if (!x?.ok || x.market!==s.tradeType || x.quoteAsset!==s.quoteAsset ||
      !(now>=x.at && now-x.at<=5000) || !Array.isArray(x.books) || x.books.length!==3) return false;
  // Require enough displayed liquidity for the full size on either side at each venue.
  return x.books.every(q => Number.isFinite(q.bidUsd) && Number.isFinite(q.askUsd) &&
    Math.min(q.bidUsd,q.askUsd)>=size && q.ask>q.bid && q.bid>0 && q.ask/q.bid<=1.0015) &&
    s.currentPrice === (s.side==='LONG' ? x.books[0].ask : x.books[0].bid);
}

module.exports = {plan,comparePicks,sameWave,liquid,fee,slip,weights,rulesFor};
