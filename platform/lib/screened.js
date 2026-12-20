'use strict';

const {hasSignal} = require('./v3');
const {rulesFor} = require('./entryPlan');

// Join a decision only to the matching instrument, market, side and completed bar.
// A later scan may issue a new ID for the same bar. The journal owns filled levels.
function screened(cache, journal, now = Date.now()) {
  const rules = rulesFor(cache.market);
  const trades = [...journal.open, ...journal.closed].filter(t => t.rules === rules);
  const project = s => {
    const {takeProfit1,takeProfit2,takeProfit3,...row} = s;
    const waiting = !['LONG','SHORT'].includes(s.side);
    const trade = !waiting && s.signalCandleAt && trades.find(t=>hasSignal(t,s));
    if (trade) {
      return {...row, strategyVersion:rules, issuedAt:trade.issuedAt, entryPrice:trade.price,
        entryZone:{low:trade.price,high:trade.price}, stopPrice:trade.initialStop,
        target:trade.targets[0], riskReward:trade.netR, expiresAt:new Date(trade.start+14400000).toISOString(),
        selection:trade.exit!=null ? {status:'closed',at:trade.exit} : {status:'entered',at:trade.start}};
    }
    // No executable prices are advertised for unscreened or rejected candidates.
    const result = {...row, strategyVersion:rules, entryZone:null, entryPrice:null, target:null, stopPrice:null, riskReward:null};
    if (waiting) return result;
    const decision = journal.decisions?.[s.symbol];
    const end = Date.parse(s.signalCandleAt)+1;
    if (!Number.isFinite(s.score) || s.score<.8) result.selection = {status:'rejected',reason:'score'};
    else if (!(now>=end && now-end<900000)) result.selection = {status:'rejected', reason:'stale'};
    else if (decision?.signalCandleAt===s.signalCandleAt && decision.side===s.side && decision.status==='rejected')
      result.selection = {status:'rejected',reason:decision.reason,at:decision.at};
    else result.selection = {status:'pending'};
    return result;
  };
  const mapped = {...cache, radar:{...cache.radar}};
  for (const k of ['opportunities','active','strong','waiting']) mapped[k]=(cache[k]||[]).map(project);
  for (const k of ['topOpportunities','breakouts','unusualVolume']) mapped.radar[k]=(cache.radar?.[k]||[]).map(project);
  return mapped;
}

module.exports={screened};
