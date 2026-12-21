'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {fetchForex,forexHistory,forexMinuteHistory,weekend} = require('../platform/lib/forex');
const at = Date.parse('2026-12-21T05:50:10Z');
const M15 = 900000, steps = {'5m':M15/3,'15m':M15,'4h':16*M15};
const iso = t=>new Date(t).toISOString();
const row = t=>({openTime:iso(t),open:1.02,low:1.01,high:1.05,close:1.04,
  volume:0,tickVolume:452,isOpen:false});

function fixture(now=at) {
  const q = {symbol:'EURUSD',exchange:'FOREX',marketState:'open',stale:false,
    timestamp:iso(now-5000),quoteAgeSeconds:5,bid:1.03996,ask:1.04004,mid:1.04};
  const data = {}, calls = [];
  for (const [interval,step] of Object.entries(steps)) {
    const boundary = Math.floor(now/step)*step;
    const bars = Array.from({length:interval==='5m'?900:405},(_,i)=>row(boundary-i*step));
    bars[0].isOpen = true;
    data[interval] = {symbol:q.symbol,interval,bars};
  }
  const get = async url=>{
    calls.push(url);
    const tf = new URL(url).searchParams.get('interval');
    return tf ? data[tf] : q;
  };
  return {q,data,calls,get};
}

test('FX exposes only completed UTC candles, in ascending order, with tick activity and a timestamped mid',async()=>{
  const {data,get,calls} = fixture();
  // Even if the upstream open flag is wrong, never use an unfinished bar.
  data['5m'].bars[0].isOpen = false;
  data['15m'].bars.unshift(row(at-at%M15+M15));
  const feed = await fetchForex(at,get);
  assert.equal(feed.ok,true);
  assert.equal(calls.length,4);
  assert.deepEqual(Object.keys(feed.candles),['5m','15m','4h']);
  assert.deepEqual([feed.market,feed.symbol,feed.source,feed.price,feed.asOf,feed.volumeType],
    ['forex','EURUSD','forex',1.04,at-5000,'ticks']);
  for (const [tf,step] of Object.entries(steps)) {
    const bars = feed.candles[tf];
    assert.equal(bars.length,{'5m':288,'15m':192,'4h':180}[tf]);
    assert.equal(bars.at(-1).closeTime,at-at%step-1);
    assert.ok(bars.every((b,i)=>b.openTime%step===0 && b.closeTime===b.openTime+step-1 &&
      b.volume===452 && (!i || b.openTime>bars[i-1].closeTime)));
  }
  assert.equal(iso(feed.candles['4h'].at(-2).openTime),'2026-12-18T16:00:00.000Z');
});

test('FX weekends honor New York local time, independently of provider status',async()=>{
  const {get,calls} = fixture();
  for (const time of ['2026-07-03T21:00Z','2026-07-05T20:59Z','2026-12-18T22:00Z','2026-12-20T21:59Z']) {
    const quote = await fetchForex(Date.parse(time),get);
    assert.equal(weekend(Date.parse(time)),true);
    assert.equal(quote.closed,true);
    assert.equal(quote.price,null);
  }
  assert.equal(calls.length,0);
  for (const time of ['2026-07-05T21:20:10Z','2026-12-18T21:25:10Z']) {
    const t = Date.parse(time);
    assert.equal((await fetchForex(t,fixture(t).get)).ok,true);
  }
});

test('FX initial M1 history never includes the partly observed entry or latest unclosed minute',async()=>{
  const minute = 60000, open = at-at%M15;
  const bars = Array.from({length:6},(_,i)=>row(open+i*minute));
  const get = async url=>{
    const params = new URL(url).searchParams;
    assert.equal(params.get('interval'),'1m');
    assert.equal(params.get('from'),iso(open+minute));
    assert.equal(params.get('to'),iso(open+5*minute-1));
    return {symbol:'EURUSD',interval:'1m',bars};
  };
  const rows = await forexMinuteHistory(open+500,at,get);
  assert.equal(rows.length,4);
  assert.equal(rows[0].openTime,open+minute);
  assert.equal(rows.at(-1).closeTime,open+5*minute-1);
  bars[3].isOpen=true;
  await assert.rejects(forexMinuteHistory(open+500,at,get),/history_missing/);
  await assert.rejects(forexMinuteHistory(open+500,at,()=>{throw Error('network')}),/unavailable/);
  await assert.rejects(forexMinuteHistory(open-301*minute,open,get),/history_missing/);
});

test('FX fails closed on feed outages, bad spreads, inconsistent mids, stale or future ticks',async()=>{
  const {q,get} = fixture();
  const original = {...q};
  for (const [change,reason] of [
    [{symbol:'EURGBP'},'invalid_quote'],[{marketState:'closed'},'closed'],
    [{bid:1.05},'invalid_quote'],[{mid:1.04002},'invalid_quote'],[{stale:true},'delayed'],
    [{quoteAgeSeconds:121},'delayed'],[{timestamp:iso(at-121000)},'delayed'],
    [{timestamp:iso(at+10000)},'invalid_quote'],
  ]) {
    Object.assign(q,original,change);
    const result = await fetchForex(at,get);
    assert.equal(result.ok,false);
    assert.equal(result.reason,reason);
    assert.equal(result.price,null);
    assert.deepEqual(result.candles['15m'],[]);
  }
  const justAfter = at-at%steps['5m']+2000;
  assert.equal((await fetchForex(justAfter,fixture(justAfter).get)).delayed,true);
  assert.equal((await fetchForex(at,async()=>{throw Error('network')})).reason,'unavailable');
});

test('FX rejects duplicate, malformed or missing recent bars and never borrows a different frame',async()=>{
  for (const [change,reason] of [
    [data=>data['15m'].bars.splice(1,1),'history_missing'],
    [data=>{data['5m'].bars[3].isOpen=true},'history_missing'],
    [data=>data['4h'].bars.push(data['4h'].bars[1]),'invalid_candles'],
    [data=>{data['15m'].bars[1].high=1.015},'invalid_candles'],
    [data=>{data['5m'].bars[2].tickVolume=0},'invalid_candles'],
    [data=>{data['4h'].interval='1h'},'invalid_candles'],
    [data=>{data['5m'].bars[1].openTime=iso(at)},'invalid_candles'],
  ]) {
    const {data,get} = fixture();
    change(data);
    assert.equal((await fetchForex(at,get)).reason,reason);
  }
});

test('FX retries only a failed transport once, never a rate limit or malformed payload',async()=>{
  const {get} = fixture();
  for (const [status,reason,count] of [[502,'ok',2],[429,'unavailable',1],[200,'invalid_candles',1]]) {
    let attempts=0;
    const snapshot=await fetchForex(at,async url=>{
      if(url.includes('interval=5m') && ++attempts===1) {
        if(status===200)return {};
        throw Object.assign(Error('feed'),{status});
      }
      return get(url);
    });
    assert.equal(snapshot.reason,reason);
    assert.equal(attempts,count);
  }
  let attempts=0;
  const result=await fetchForex(at,async url=>{
    if(url.includes('interval=15m')){
      attempts++;
      throw Object.assign(Error('timeout'),{name:'TimeoutError'});
    }
    return get(url);
  });
  assert.equal(attempts,2);
  assert.equal(result.reason,'unavailable');
  assert.deepEqual(result.candles,{'5m':[],'15m':[],'4h':[]});
});

test('FX keeps only contiguous recent observations, allowing minimum warmup after a feed gap',async()=>{
  const now=Date.parse('2026-12-18T08:10:10Z');
  for(const [tf,n] of Object.entries({'5m':21,'15m':34,'4h':21})) {
    const {get,data}=fixture(now);
    data[tf].bars.splice(n+1,1);
    const snapshot=await fetchForex(now,get);
    assert.equal(snapshot.ok,true);
    assert.equal(snapshot.candles[tf].length,n);
    data[tf].bars.splice(n,1);
    assert.equal((await fetchForex(now,get)).reason,'history_missing');
  }
});

test('FX history includes only whole requested M15 intervals, fails on gaps and expired windows',async()=>{
  const {get,calls,data} = fixture();
  const end = at-at%M15, start = end-3*M15;
  const bars = await forexHistory(start-1,at,get);
  assert.deepEqual(bars.map(x=>x.openTime),[start,start+M15,start+2*M15]);
  const params = new URL(calls[0]).searchParams;
  assert.equal(params.get('from'),iso(start));
  assert.equal(params.get('to'),iso(end-1));
  data['15m'].bars.splice(2,1);
  await assert.rejects(forexHistory(start,end,get),/history_missing/);
  await assert.rejects(forexHistory(end-6*86400000,end,get),/history_missing/);
  await assert.rejects(forexHistory(at,start,get),/invalid_range/);
  assert.deepEqual(await forexHistory(end+1,at,get),[]);
  assert.equal(calls.length,2);
});

test('FX history omits 47 and 49 hour DST weekends without fabricating prices',async()=>{
  for (const [fri,sun] of [['2026-03-06T22:00Z','2026-03-08T21:00Z'],['2026-10-30T21:00Z','2026-11-01T22:00Z']]) {
    const close = Date.parse(fri), reopen = Date.parse(sun), expected = [close-M15,reopen];
    const get = async()=>({symbol:'EURUSD',interval:'15m',bars:expected.map(row)});
    assert.deepEqual(await forexHistory(close,reopen,assert.fail),[]);
    const bars = await forexHistory(close-M15,reopen+M15,get);
    assert.deepEqual(bars.map(b=>b.openTime),expected);
  }
});
