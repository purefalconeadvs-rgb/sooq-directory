'use strict';

const {passing}=require('./support/layers');
const test = require('node:test');
const assert = require('node:assert/strict');
const {cycle, metrics, advance} = require('../platform/lib/v3');
const {plan} = require('../platform/lib/entryPlan');

const boundary = Date.parse('2026-12-20T12:15:00Z');
const iso = x => new Date(x).toISOString();
const candle = (openTime, overrides = {}) => ({
  openTime, closeTime: openTime + 59999, open: 100, close: 100,
  high: 100.1, low: 99.9, volume: 20, takerBuy: 11, ...overrides,
});

function scenario({market = 'spot', side = 'LONG', age = 10000, end = boundary} = {}) {
  const now = end + age, down = side === 'SHORT';
  const signal = {
    analysis: passing(side,end), symbol: 'ETHUSDT', baseAsset: 'ETH', quoteAsset: 'USDT', tradeType: market, side,
    score: .81, id: 'candidate-' + now, issuedAt: iso(end + 1000), signalCandleAt: iso(end - 1),
    currentPrice: 100, currentPriceAt: iso(now), entryPrice: 100, stopPrice: down ? 103.2 : 96.8,
    usdVolume24h: 2e7, funding: {available: true, lastFundingRate: 0, observedAt: iso(now)},
    indicators: {atr: 2, volumeRatio: 2, ema21: 100, rsi: down ? 42 : 58, htfBias: side},
    flow: {open: down ? 101 : 99, close: 100, high: 102, low: 99, pressure: down ? -.2 : .2,
      previous: down ? 101 : 99, high48: 108, floor: 102},
  };
  signal.target = plan(signal, signal.entryPrice).targets[0];
  const ref = {...signal, symbol: 'BTCUSDT', baseAsset: 'BTC'};
  const scan = {
    opportunities: [ref, signal], active: [signal], dataHealth: {ok: true}, updatedAt: iso(now),
    tickers: [{baseAsset: 'BTC', quoteAsset: 'USDT', change24h: down ? -1 : 1}],
  };
  const rows = Array.from({length: 1 + Math.floor(age / 60000)}, (_, i) => candle(end + i * 60000));
  const calls = [];
  const rt = {
    market, getFreshCache: async () => scan,
    fetch1m: async (symbol, from, to) => {
      calls.push({symbol, from, to});
      return rows;
    },
  };
  const bid = down ? 100 : 99.99, ask = down ? 100.01 : 100;
  const deps = {
    clock: () => now,
    confirm: async () => ({market, end, checks: [{open: signal.flow.open, close: 100}, {open: signal.flow.open, close: 100}]}),
    depth: async () => ({market, quoteAsset:'USDT', ok:true, at:now,
      books:Array.from({length:3},()=>({bid,ask,bidUsd:10000,askUsd:10000}))}),
    risingInterest: async () => .001,
  };
  return {rt, scan, signal, ref, rows, calls, deps, now, end, run: async (p = metrics()) => {
    await cycle(p, [rt], now, deps);
    return p;
  }};
}

function checkRejection(p, market, reason) {
  assert.equal(p.active.length, 0);
  assert.equal(p.closed.length, 0);
  assert.equal(p.cash, 1000);
  assert.equal(p.decisions[market].ETHUSDT.status, 'rejected');
  assert.equal(p.decisions[market].ETHUSDT.reason, reason);
}

test('new entries validate every minute including the live minute in either market', async () => {
  for (const [market, side, rules] of [['spot','LONG','S12'], ['futures','SHORT','F12']]) {
    for (const age of [10000, 70000]) {
      const x = scenario({market, side, age});
      const p = await x.run();
      assert.equal(p.active.length, 1, JSON.stringify(p.skipped));
      const t = p.active[0];
      assert.equal(t.rules, rules);
      assert.equal(t.start, x.now);
      assert.equal(t.issuedAt, x.signal.issuedAt);
      assert.equal(t.targets.length, 1);
      assert.equal(t.leverage, market === 'spot' ? 1 : 10);
      assert.ok(t.plannedLoss > 0 && t.plannedLoss <= 5 + 1e-8);
      assert.deepEqual(x.calls, [{symbol: x.signal.symbol, from:x.end, to:x.now}]);
    }
  }
});

test('the two-minute entry deadline is exclusive even if the ticker is recent', async () => {
  for (const age of [120000, 121000, 300000]) {
    const x = scenario({age});
    checkRejection(await x.run(), x.rt.market, 'late');
  }
});

test('missing, non-contiguous, malformed or unavailable minute history fails closed', async () => {
  for (const edit of [
    x => x.rows.splice(0),
    x => x.rows.shift(),
    x => x.rows.pop(),
    x => { x.rows[1] = {...x.rows[0]}; },
    x => { x.rows[0].low = 100.05; },
    x => { x.rows[1].high = NaN; },
    x => { x.rows[0].closeTime--; },
    x => { x.rt.fetch1m = async () => { throw Error('unavailable'); }; },
  ]) {
    const x = scenario({age:70000});
    edit(x);
    checkRejection(await x.run(), x.rt.market, 'history_missing');
  }
});

test('a barrier touched after signal close and before entry invalidates even after full reversal', async () => {
  for (const [market, side] of [['spot','LONG'], ['futures','SHORT']]) {
    for (const index of [0,1]) {
      for (const key of ['stopPrice','target']) {
        const x = scenario({market,side,age:70000});
        const level = x.signal[key];
        x.rows[index][level > x.signal.entryPrice ? 'high' : 'low'] = level;
        checkRejection(await x.run(), market, 'invalidated');
      }
    }
  }
});

test('BTC and the candidate must refer to the same closed interval', async () => {
  const x = scenario();
  x.ref.signalCandleAt = iso(x.end - 900000 - 1);
  checkRejection(await x.run(), x.rt.market, 'unsynced');
});

test('an invalidated bar stays rejected across JSON restart but the next bar is eligible', async () => {
  const x = scenario();
  x.rows[0].low = x.signal.stopPrice;
  const p = await x.run();
  checkRejection(p, x.rt.market, 'invalidated');
  const restored = JSON.parse(JSON.stringify(p));
  const retry = scenario({age:70000});
  await retry.run(restored);
  checkRejection(restored, x.rt.market, 'invalidated');
  const next = scenario({end:boundary+900000});
  await next.run(restored);
  assert.equal(restored.active.length,1);
  assert.equal(restored.active[0].signalCandleAt,next.signal.signalCandleAt);
});

test('already-open S6 and F6 positions still fully close once at their original target', () => {
  for (const [market, side, rules] of [['spot','LONG','S6'], ['futures','SHORT','F6']]) {
    const down = side === 'SHORT', p = metrics();
    const t = {
      market, rules, side, symbol:'ETHUSDT', start:boundary-20000, cursor:boundary,
      targets:[down ? 95 : 105], stop:down ? 103 : 97, price:100,
      left:1, hits:0, size:100, net:-.1, fees:.1, funding:0, mark:100,
    };
    p.cash -= t.fees;
    advance(p, t, candle(boundary));
    assert.equal(t.left, 1);
    assert.equal(t.stop, down ? 103 : 97);
    advance(p, t, candle(boundary+60000, down ? {low:94} : {high:106}));
    assert.equal(t.hits, 1);
    assert.equal(t.left, 0);
    assert.equal(t.why, 'target');
    assert.ok(t.net > 0 && Math.abs(p.cash - 1000 - t.net)<1e-8);
  }
});

test('repricing cannot erase an earlier touch of the original target or the nearer live target', async () => {
  for (const [market,side] of [['spot','LONG'],['futures','SHORT']]) {
    const d = side === 'LONG' ? 1 : -1;
    for (const shift of [-.2,.2]) {
      const x = scenario({market,side,age:70000});
      const quote = 100 + d * shift;
      const next = plan(x.signal,quote).targets[0];
      const touched = shift > 0 ? x.signal.target : next;
      const get = x.deps.depth;
      x.deps.depth = async s => {
        const result = await get(s);
        for (const q of result.books) {
          q.ask = d > 0 ? quote : quote + .01;
          q.bid = d > 0 ? quote - .01 : quote;
        }
        return result;
      };
      x.rows[0][d > 0 ? 'high' : 'low'] = touched;
      checkRejection(await x.run(),market,'invalidated');
    }
  }
});

test('crossing the deadline while waiting for liquidity cannot create a late fill', async () => {
  const x = scenario({age:119500});
  let time = x.now;
  x.deps.clock = () => time;
  const get = x.deps.depth;
  x.deps.depth = async s => {
    if (s.symbol === x.signal.symbol) time += 500;
    return {...await get(s),at:time};
  };
  checkRejection(await x.run(),x.rt.market,'late');
});

test('a partial outage between observations does not erase a prior rejection', async () => {
 const x=scenario();
 x.rows[0].low=x.signal.stopPrice;
 const p=await x.run();
 x.scan.dataHealth.ok=false;
 await x.run(p);
 const retry=scenario({age:70000});
 await retry.run(p);
 checkRejection(p,'spot','invalidated');
});
