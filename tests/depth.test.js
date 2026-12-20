'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {depth} = require('../platform/lib/depth');
const now = 1760000000000;
const clock = () => now;
const signal = (tradeType = 'spot', quoteAsset = 'USDT') =>
  ({tradeType, quoteAsset, symbol: 'BTC' + quoteAsset, baseAsset: 'BTC'});

function fixture(s = signal()) {
  const levels = d => Array.from({length: 20}, (_, i) =>
    [(100 + d * (i + 1) / 100).toFixed(2), d === 1 ? '1' : '2']);
  const spot = s.tradeType === 'spot';
  const a = {lastUpdateId: 42, bids: levels(-1), asks: levels(1), ...(!spot && {E: now, T: now})};
  const b = {retCode: 0, result: {s: s.symbol, b: levels(-1), a: levels(1), ts: now}};
  const c = {code: '0', data: [{ts: String(now), bids: levels(-1), asks: levels(1)}]};
  const meta = {code: '0', data: [{instId: 'BTC-USDT-SWAP', state: 'live', instType: 'SWAP',
    ctType: 'linear', ctVal: '0.01', ctMult: '1', ctValCcy: 'BTC', settleCcy: 'USDT'}]};
  const calls = [];
  const request = async url => {
    calls.push(url);
    if (url.includes('/instruments?')) return meta;
    if (url.includes('/books?')) return c;
    if (url.includes('/orderbook?')) return b;
    if (url.includes('/depth?')) return url.endsWith('limit=5') ? {lastUpdateId: 41} : a;
    throw Error('unexpected URL');
  };
  return {a, b, c, meta, request, calls};
}

test('cash books use exact quote, comparable levels and only liquidity inside the 5bp slippage budget', async () => {
  const s = signal('spot', 'USDC'), {request, calls} = fixture(s);
  const r = await depth(s, request, clock);
  assert.equal(r.ok, true);
  assert.equal(r.market, 'spot');
  assert.equal(r.quoteAsset, 'USDC');
  assert.equal(r.books.length, 3);
  assert.equal(r.books[0].ts, null);
  assert.equal(r.books[0].bid, 99.99);
  assert.equal(r.books[0].ask, 100.01);
  assert.ok(Math.abs(r.books[0].bidUsd - 999.7) < 1e-7);
  assert.ok(Math.abs(r.books[0].askUsd - 600.21) < 1e-7);
  assert.ok(r.books.every(q => q.bidUsd === r.books[0].bidUsd && q.imbalance > 0 && q.spreadBps < 3));
  assert.equal(calls.length, 4);
  assert.ok(calls.every(u => u.includes('USDC') && !u.includes('SWAP')));
  assert.ok(calls.some(u => u.includes('category=spot')));
});

test('swap depth converts contract quantity once, and caches validated metadata per instrument', async () => {
  const s = signal('futures'), {request, calls} = fixture(s);
  const r = await depth(s, request, clock);
  assert.equal(r.ok, true);
  assert.equal(r.books[0].ts, now);
  assert.ok(Math.abs(r.books[2].askUsd - r.books[0].askUsd * 0.01) < 1e-8);
  assert.ok(Math.abs(r.books[2].bidUsd - r.books[0].bidUsd * 0.01) < 1e-8);
  assert.equal((await depth(s, request, clock)).ok, true);
  assert.equal(calls.filter(u => u.includes('/instruments?')).length, 1);
  assert.ok(calls.some(u => u.includes('category=linear')));
  assert.ok(calls.some(u => u.includes('BTC-USDT-SWAP')));
  assert.ok(calls.some(u => u.includes('/fapi/v1/depth')));
});

test('reject incomplete, crossed, unsorted, invalid, stale and inconsistent snapshots', async () => {
  for (const [edit, code] of [
    [f => f.a.asks.pop(), 'invalid'],
    [f => f.a.asks[0][0] = '99.99', 'invalid'],
    [f => f.c.data[0].bids.reverse(), 'invalid'],
    [f => f.a.bids[1][1] = '0', 'invalid'],
    [f => f.b.result.b[1][1] = true, 'invalid'],
    [f => f.b.result.a[1][1] = 'Infinity', 'invalid'],
    [f => f.b.result.s = 'ETHUSDT', 'invalid'],
    [f => f.c.code = '1', 'invalid'],
    [f => f.a.lastUpdateId = 41, 'stale'],
    [f => f.b.result.ts -= 5001, 'stale'],
    [f => f.c.data[0].ts = String(now + 2000), 'stale'],
    [f => f.a.asks.forEach(row => row[0] = +row[0] + 1), 'spread'],
    [f => [...f.a.asks, ...f.a.bids].forEach(row => row[0] = +row[0] + 1), 'divergence'],
  ]) {
    const f = fixture();
    edit(f);
    assert.deepEqual(await depth(signal(), f.request, clock), {ok: false, error: code}, edit.toString());
  }
});

test('reject stale futures and unsupported or unavailable contract metadata', async () => {
  const s = signal('futures');
  const f = fixture(s);
  f.a.T -= 5100;
  assert.equal((await depth(s, f.request, clock)).error, 'stale');
  for (const fields of [{ctType:'inverse'}, {ctValCcy:'USD'}, {ctVal:''}, {instId:'ETH-USDT-SWAP'}, {ctMult:'2'}, {state:'suspend'}]) {
    const x = fixture(s);
    Object.assign(x.meta.data[0], fields);
    assert.equal((await depth(s, x.request, clock)).error, 'contract');
  }
  assert.equal((await depth(signal('futures', 'USDC'), f.request, clock)).error, 'unsupported');
  assert.deepEqual(await depth(s, async () => { throw Error('network detail'); }, clock), {ok:false,error:'unavailable'});
});
