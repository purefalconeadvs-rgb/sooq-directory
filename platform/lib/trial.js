'use strict';

const {atr, ema, rsi, volumeRatio} = require('./indicators');
const {rulesFor} = require('./entryPlan');
const period = 4 * 3600000;
const bases = new Set(['BTC','ETH','SOL','XRP','DOGE','BNB','LINK','ADA']);

// Only market observations go in the scanner cache. Neither a trial score nor a
// proposed direction or trade level is part of a public screening snapshot.
function fourHourFeatures(rows) {
  if (!Array.isArray(rows) || rows.length < 79) return null;
  const bars = rows.slice(-79);
  const b = bars.at(-1), prev = bars.at(-2), prior = bars.slice(-21,-1);
  const closes = bars.map(c => c.close);
  const fast = ema(closes,9).at(-1), slow = ema(closes,21);
  return {
    closeTime: b.closeTime, open: b.open, high: b.high, low: b.low, close: b.close,
    previousOpen: prev.open, previousClose: prev.close,
    ema9: fast, ema21: slow.at(-1), slope: slow.at(-1)-slow.at(-5),
    atr: atr(bars,14).at(-1), rsi: rsi(closes,14).at(-1),
    volumeRatio: volumeRatio(bars.map(c => c.volume),20),
    priorHigh: Math.max(...prior.map(c => c.high)),
  };
}

function aligned(row,market,end) {
  const x = row?.indicators?.fourHour;
  return row?.tradeType === market && bases.has(row.baseAsset) &&
    row.quoteAsset === 'USDT' && row.symbol === row.baseAsset+'USDT' &&
    Date.parse(row.signalCandleAt)+1 === end && x?.closeTime === end-1 &&
    x.close === row.flow?.close && Number.isFinite(x.ema9) && Number.isFinite(x.ema21) &&
    Number.isFinite(x.slope);
}

function screen(scan,market,skip) {
  const btc = scan.opportunities.find(s => s.symbol === 'BTCUSDT');
  const end = Date.parse(btc?.signalCandleAt)+1;
  if (!Number.isSafeInteger(end)) { skip('unsynced'); return []; }
  if (end % period !== 0) return [];
  if (!aligned(btc,market,end)) { skip('unsynced'); return []; }
  const reference = btc.indicators.fourHour;
  const candidates = [];
  // A WAIT under the primary model can still be a valid independent setup.
  for (const row of scan.opportunities) {
    if (!bases.has(row.baseAsset) || row.quoteAsset !== 'USDT') continue;
    if (!aligned(row,market,end)) { skip('unsynced'); continue; }
    const x = row.indicators.fourHour, f = row.flow;
    const d = Math.sign(x.close-x.open);
    const spot = market === 'spot';
    if (!d || (spot && d < 0)) continue;
    if (!(Number.isFinite(row.usdVolume24h) && row.usdVolume24h >= 1e7 &&
        Number.isFinite(x.volumeRatio) && x.volumeRatio > 0 &&
        x.atr > 0 && x.atr/x.close < .0275 &&
        x.high > x.low && x.close >= x.low && x.close <= x.high)) {
      skip('liquidity'); continue;
    }
    if (!(d*(f.close-f.open) > 0 && Number.isFinite(f.pressure) &&
        d*f.pressure > 0 && Math.abs(f.pressure) <= 1)) { skip('flow'); continue; }
    if (!spot && !(row.funding?.available && Number.isFinite(row.funding.lastFundingRate) &&
        d*row.funding.lastFundingRate <= .0003)) { skip('funding'); continue; }
    if (!(d*(x.ema9-x.ema21) > 0 && d*x.slope > 0 &&
        d*(reference.ema9-reference.ema21) > 0 && d*(x.close-x.previousClose) > 0)) {
      skip('market'); continue;
    }

    const strength = (d > 0 ? x.close-x.low : x.high-x.close)/(x.high-x.low);
    const alignedSlope = d*reference.slope > 0;
    let score;
    if (spot) {
      if (!(x.close > x.priorHigh && x.volumeRatio >= 1.25)) { skip('resistance'); continue; }
      score = 70 + (strength > .75 ? 10 : 0) + (x.volumeRatio >= 2 ? 10 : 0) + (alignedSlope ? 10 : 0);
    } else {
      const dip = d > 0 ? x.low <= x.ema9 : x.high >= x.ema9;
      if (!(dip && d*(x.previousClose-x.previousOpen) < 0 && d*(x.close-x.ema9) > 0 &&
          Number.isFinite(x.rsi))) { skip('retest'); continue; }
      score = 60 + (strength >= .7 ? 10 : 0) + (x.volumeRatio >= 1 ? 10 : 0) +
        (alignedSlope ? 10 : 0) + (d*(x.rsi-50) > 0 ? 10 : 0);
    }
    // The common execution path enforces the unrounded 80-point threshold.
    candidates.push({
      id: 'X8:'+market+':'+row.symbol+':'+x.closeTime,
      tradeType: market, symbol: row.symbol, baseAsset: row.baseAsset, quoteAsset: row.quoteAsset,
      issuedAt: row.issuedAt, signalCandleAt: row.signalCandleAt, currentPriceAt: row.currentPriceAt,
      currentPrice: row.currentPrice, side: d > 0 ? 'LONG' : 'SHORT',
      score: score/100, scoreMaximum: 100, entryPrice: x.close, stopPrice: x.close-d*1.6*x.atr,
      indicators: {atr:x.atr}, flow: {...f},
    });
  }
  return candidates;
}

async function runTrial(p,runtimes,now=Date.now(),deps={}) {
  // Resolve lazily: the primary paper tracker imports the scanner.
  const {cycle} = require('./v3');
  if (p.active.some(t => t.rules !== 'X8') || p.closed.some(t => t.rules !== 'X8'))
    throw Error('Trial requires a separate journal');
  p.startedAt ??= now;
  return cycle(p,runtimes,now,deps,screen);
}

function trialReport(trial,primary,market) {
  // After a primary rule change compare only fills observed under both versions.
  const startedAt = trial?.startedAt == null ? null : Math.max(trial.startedAt,primary?.assessmentStartedAt??0);
  function summarize(journal,rules) {
    const match = t => startedAt !== null && t.market === market && t.rules === rules && t.start >= startedAt;
    const active = (journal?.active || []).filter(match);
    const closed = (journal?.closed || []).filter(match).sort((a,b)=>a.exit-b.exit);
    let net = 0, fees = 0, wins = 0, peak = 0, drawdown = 0;
    for (const t of closed) {
      net += t.net;
      if (t.net > 0) wins++;
      fees += t.fees;
      peak = Math.max(peak,net);
      drawdown = Math.max(drawdown,peak-net);
    }
    return {active,closed,summary:{n:closed.length,wins,net,fees,drawdown,open:active.length}};
  }
  const {active,closed,summary} = summarize(trial,'X8');
  return {
    label: {ar:'مقارنة التجربة المستقلة X8',en:'Independent X8 trial'},
    startedAt, last:trial?.last || null,
    baseline:summarize(primary,rulesFor(market)).summary,candidate:summary,
    active:active.map(({symbol,side,start,score,price,stop,targets,issuedAt})=>
      ({symbol,side,start,score,price,stop,targets:[...targets],issuedAt})),
    recent:closed.slice(-10).reverse().map(({symbol,side,start,exit,net,why,targets,issuedAt,score})=>
      ({symbol,side,start,exit,net,why,targets:[...targets],issuedAt,score})),
    skipped:{...trial?.skippedByMarket?.[market]},
  };
}

module.exports = {fourHourFeatures,runTrial,trialReport};
