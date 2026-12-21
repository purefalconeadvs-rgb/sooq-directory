'use strict';

// New trades use one exit. Only pre-migration positions use the historical weights.
const targetR = 1.25, maxRiskUsd = 5;
const fee = 0.001, slip = 0.0005;
const spotWeights = Object.freeze([.4,.3,.3]);
const futureWeights = Object.freeze([.5,.25,.25]);
const weights = rules => rules === 'F4' || rules === 'F5' ? futureWeights : spotWeights;
const rulesFor = market => market === 'futures' ? 'F11' : 'S11';
const minGrade = s => s.version11 === true ? .60 : s.focus === true ? .70 : .80;
const maxDistance = s => s.focus === true ? 3.25 : 2;

// Solve the complete round trip for a *net* payoff before any funding.
// d*(fill - price)/price - fee*(1 + fill/price) = targetR * loss
function plan(s, quote) {
  const f = s.tradeType === 'futures', d = s.side === 'LONG' ? 1 : -1;
  if ((!f && s.tradeType !== 'spot') || (d < 0 && (!f || s.side !== 'SHORT'))) return null;
  const {entryPrice,stopPrice} = s;
  if (![quote,entryPrice,stopPrice,s.indicators?.atr].every(x => Number.isFinite(x) && x > 0)) return null;
  const price = quote * (1 + d * slip);
  const distance = d * (entryPrice - stopPrice);
  if (!(distance > 0 && d * (price - stopPrice) > 0) || Math.abs(quote-entryPrice) > .25*distance) return null;
  const exitFactor = (d-fee)*(1-d*slip);
  const loss = d + fee - exitFactor*stopPrice/price;
  const target = price*(d + fee + targetR*loss)/exitFactor;
  if (!(loss>0 && target>0 && Number.isFinite(target) && d*(target-price)>0)) return null;
  // Reject an expensive/delayed fill rather than stretching the target indefinitely.
  // Use the original stop distance so slippage cannot expand the allowed budget.
  const requiredMove = Math.abs(target-entryPrice)/distance;
  return {price,targets:[target],rules:rulesFor(s.tradeType),loss,netR:targetR,requiredMove};
}

function comparePicks(a,b) {
  return b.score-a.score || a.requiredMove-b.requiredMove ||
    a.symbol.localeCompare(b.symbol) || a.tradeType.localeCompare(b.tradeType);
}

function sameWave(p,s) {
  // Also include already closed positions when the scanner repeats within the same candle.
  const overlap = t => t.side === s.side && t.confirmation?.end === s.confirmation.end;
  return p.active.some(overlap) || p.closed.some(overlap);
}

function liquid(s,now,size) {
  const x = s.depth;
  if (!x?.ok || x.market!==s.tradeType || x.quoteAsset!==s.quoteAsset ||
      !(now>=x.at && now-x.at<=5000) || !Array.isArray(x.books)) return false;
  if (s.version11 ? x.books.length!==1 : x.books.length!==3 && !(s.focus===true && x.books.length===2)) return false;
  if (s.focus === true && !s.version11) {
    const sites = s.confirmation?.venues;
    if (!Array.isArray(sites) || !Array.isArray(x.venues) ||
        x.venues.length!==x.books.length-1 || new Set(x.venues).size!==x.venues.length ||
        !x.venues.every(site=>sites.includes(site))) return false;
  }
  // Require enough displayed liquidity for the full size on either side at each venue.
  return x.books.every(q => Number.isFinite(q.bidUsd) && Number.isFinite(q.askUsd) &&
    Math.min(q.bidUsd,q.askUsd)>=size && q.ask>q.bid && q.bid>0 && q.ask/q.bid<=1.0015) &&
    s.currentPrice === (s.side==='LONG' ? x.books[0].ask : x.books[0].bid);
}

module.exports = {minGrade,maxDistance,plan,comparePicks,sameWave,liquid,fee,slip,weights,rulesFor,maxRiskUsd,targetR};
