'use strict';

const {hasSignal} = require('./v3');
const {rulesFor,minGrade} = require('./entryPlan');
const {entryWindow} = require('./quality');
const {layerReason}=require('./analysis');

// Join a decision only to the matching instrument, market, side and completed bar.
// A later scan may issue a new ID for the same bar. The journal owns filled levels.
function screened(cache, journal, now = Date.now()) {
  const rules = rulesFor(cache.market);
  const trades = [...journal.open, ...journal.closed].filter(t => t.rules === rules);
  const project = s => {
    const {takeProfit1,takeProfit2,takeProfit3,...row} = s;
    const waiting = !['LONG','SHORT'].includes(s.side);
    const end = Date.parse(s.signalCandleAt)+1;
    const fresh = now>=end && now-end<(s.version12?300000:900000);
    const trade = !waiting && fresh && cache.market===s.tradeType && trades.find(t=>hasSignal(t,s));
    if (trade) {
      return {...row, strategyVersion:rules,analysis:trade.analysis??null,
        latestScan:{id:s.id,score:s.score,issuedAt:s.issuedAt},
        id:trade.signalId ?? row.id, issuedAt:trade.issuedAt,
        score:trade.rawScore ?? trade.score/100, scoreMaximum:trade.scoreMaximum ?? row.scoreMaximum,
        signalPrice:trade.signalPrice ?? row.signalPrice, entryPrice:trade.price,
        entryZone:{low:trade.price,high:trade.price}, stopPrice:trade.initialStop,
        target:trade.targets[0], riskReward:trade.netR, expiresAt:new Date(trade.start+14400000).toISOString(),
        selection:{status:trade.exit!=null?'closed':'entered',at:trade.exit??trade.start,
          qualifiedAtEntry:trade.qualifiedAtEntry===true,entryDelayMs:trade.entryDelayMs}};
    }
    // No executable prices are advertised for unscreened or rejected candidates.
    const result = {...row, strategyVersion:rules, entryZone:null, entryPrice:null, target:null, stopPrice:null, riskReward:null};
    if (waiting) return result;
    const decision = journal.decisions?.[s.symbol];
    if (!Number.isFinite(s.score) || s.score<minGrade(s) || s.score>1) result.selection = {status:'rejected',reason:'score'};
    else if (!fresh) result.selection = {status:'rejected', reason:'stale'};
    else if (decision?.rules===rules&&decision.signalCandleAt===s.signalCandleAt && decision.side===s.side && decision.status==='rejected')
      result.selection = {status:'rejected',reason:decision.reason,at:decision.at};
    else if(now-end>=entryWindow) result.selection = {status:'rejected',reason:'late'};
    else {
      const blocked=layerReason(s,now);
      result.selection=blocked?{status:'rejected',reason:blocked}:{status:'pending'};
    }
    return result;
  };
  const mapped = {...cache, paperOnly:true, entryWindowMs:entryWindow, radar:{...cache.radar}};
  for (const k of ['opportunities','active','strong','waiting']) mapped[k]=(cache[k]||[]).map(project);
  for (const k of ['topOpportunities','breakouts','unusualVolume']) mapped.radar[k]=(cache.radar?.[k]||[]).map(project);
  return mapped;
}

// The full journal and dashboard remain inspectable. The signals feed must
// never promote an untested trial or a stale fill into a new entry.
function eligibleSignal(row,now=Date.now()){
 const end=Date.parse(row.signalCandleAt)+1;
 const sel=row.selection;
 return sel?.status==='entered'&&sel.qualifiedAtEntry===true&&sel.at>=end&&sel.at<=now&&
  now-end<entryWindow&&Number.isFinite(row.score)&&row.score>=minGrade(row)&&row.score<=1&&
  (!row.focus || (row.analysis?.fundamental?.status==='pass' && (row.version12 || row.analysis?.candles?.status==='pass')))&&
  (row.side==='LONG'||(row.tradeType==='futures'&&row.side==='SHORT'))&&
  row.strategyVersion===rulesFor(row.tradeType)&&!layerReason(row,now)&&
  [row.entryPrice,row.target,row.stopPrice].every(v=>Number.isFinite(v)&&v>0);
}

function qualifiedSignals(cache,now=Date.now()){
 const keep=row=>cache.dataHealth?.ok===true&&cache.market===row.tradeType&&eligibleSignal(row,now);
 const opportunities=cache.opportunities.filter(keep);
 const result={...cache,opportunities,active:opportunities,strong:opportunities.slice(0,12),
   paperOnly:true,entryWindowMs:entryWindow,waiting:[],radar:{...cache.radar,waitingCount:0}};
 for(const k of ['topOpportunities','breakouts','unusualVolume'])result.radar[k]=(cache.radar?.[k]||[]).filter(keep);
 return result;
}

module.exports={screened,eligibleSignal,qualifiedSignals};
