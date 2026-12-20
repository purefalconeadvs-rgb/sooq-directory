'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {entryMinute} = require('../platform/lib/entryMinute');

const t = Object.freeze({
  market:'spot', symbol:'BTCUSDT', base:'BTC', side:'LONG',
  cursor:60000, start:75000, stop:95, targets:[105], mark:100, price:100.05
});
const bar = Object.freeze({openTime:60000, closeTime:119999, open:93, high:110, low:92, close:101});
const print = (a,T,p) => ({a,T,p:String(p)});
const flat = close => ({...bar,open:close,high:close,low:close,close});

test('entry minute skips trade history when no barrier touched, preserving the mark', async()=>{
  let calls=0;
  const safe={...bar,open:104,low:96,high:104};
  const result=await entryMinute(t,safe,async()=>{calls++;});
  assert.equal(calls,0);
  assert.deepEqual(result,flat(101));
});

test('spot filters strictly after the fill through the final millisecond', async()=>{
  let url, options;
  const result=await entryMinute({...t,symbol:'BTCUSDC'},bar,async(u,opts)=>{
    url=new URL(u); options=opts;
    return [print(30,74000,94),print(31,t.start,106),print(32,t.start+1,102),
      print(33,t.start+2,99),print(34,bar.closeTime,101),print(35,120000,109)];
  });
  assert.equal(url.origin+url.pathname,'https://data-api.binance.vision/api/v3/aggTrades');
  assert.deepEqual(Object.fromEntries(url.searchParams),{symbol:'BTCUSDC',startTime:'75001',endTime:'119999',limit:'1000'});
  assert.equal(options.retries,0);
  assert.ok(options.timeoutMs>0&&options.timeoutMs<=3500);
  assert.deepEqual(result,{...bar,open:102,high:102,low:99,close:101});
});

test('futures short uses actual post-entry opening print, including a stop gap', async()=>{
  let url;
  const result=await entryMinute({...t,market:'futures',side:'SHORT',stop:105,targets:[95]},bar,async u=>{
    url=new URL(u);
    return [print(1,76000,109),print(2,77000,96),print(3,115000,101)];
  });
  assert.equal(url.origin+url.pathname,'https://fapi.binance.com/fapi/v1/aggTrades');
  assert.deepEqual(result,{...bar,open:109,high:109,low:96,close:101,firstTouch:{kind:'stop',at:76000}});
});

test('a full page continues by id without skipping equal timestamps or leaking the next minute', async()=>{
  const urls=[];
  const result=await entryMinute(t,bar,async u=>{
    urls.push(new URL(u));
    if(urls.length===1)return Array.from({length:1000},(_,i)=>print(i,81000,99));
    return [print(1000,81000,105),print(1001,82000,101),print(1002,120000,92)];
  });
  assert.equal(urls.length,2);
  assert.deepEqual(Object.fromEntries(urls[1].searchParams),{symbol:'BTCUSDT',fromId:'1000',limit:'1000'});
  assert.deepEqual(result,{...bar,open:99,high:105,low:99,close:101,firstTouch:{kind:"target",at:81000}});
});

test('invalid, incomplete, stale, out-of-order or failed histories cannot produce immediate exits', async()=>{
  for(const rows of [null,{code:-1},[print(4,74000,110)],[print(1,79000,109),print(3,80000,101)],
    [print(3,81000,110),print(4,80000,101)],[print(1,79000,109)],
    [print(2,77000,111),print(3,82000,101)],[print(1,76000,'0x64'),print(2,77000,101)]]){
    assert.deepEqual(await entryMinute(t,bar,async()=>rows),{...flat(t.mark),entryMinuteUncertain:true});
  }
  for(const close of [94,106]){
    assert.deepEqual(await entryMinute(t,{...bar,close},async()=>{throw Error('unavailable');}),
      {...flat(t.mark),entryMinuteUncertain:true});
  }
});

test('full-page limits discard an optimistic partial result', async()=>{
  let calls=0;
  const out=await entryMinute(t,bar,async()=>{
    const offset=1000*calls++;
    return Array.from({length:1000},(_,i)=>print(i+offset,81000,i===0?107:101));
  });
  assert.equal(calls,4);
  assert.deepEqual(out,{...flat(t.mark),entryMinuteUncertain:true});
});

test('a known empty remaining interval cannot book a stale close as a target', async()=>{
  let calls=0;
  const get=async()=>{calls++;return [];};
  assert.deepEqual(await entryMinute(t,{...bar,close:108},get),flat(t.mark));
  assert.deepEqual(await entryMinute({...t,start:bar.closeTime},{...bar,close:108},get),flat(t.mark));
  assert.equal(calls,1);
});

test('rejects malformed or cross-market requests without contacting a venue', async()=>{
  let calls=0;
  for(const overrides of [{market:'invalid'},{symbol:'BTC&foo=1USDT'},{symbol:'ETHUSDT'},
    {market:'futures',symbol:'BTCUSDC'},{side:'SHORT'},{start:120000}]){
    assert.deepEqual(await entryMinute({...t,...overrides},bar,async()=>{calls++;}),
      {...flat(t.mark),entryMinuteUncertain:true});
  }
  assert.equal(calls,0);
});
