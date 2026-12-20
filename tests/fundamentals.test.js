'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {networkRisk,supplyRisk,fundamentals,makeLoader} = require('../platform/lib/fundamentals');

const minute=60000, day=1440*minute, at=Date.parse('2026-12-20T12:00:00Z');
const end=Date.parse('2026-12-18T00:00:00Z'), iso=t=>new Date(t).toISOString();
function series(activity=100,tx=100) {
  return Array.from({length:35},(_,i)=>{
    const time=end-(34-i)*day;
    return {time,AssetEODCompletionTime:(time+day+minute)/1000,
      SplyCur:100,CapMrktCurUSD:250000000,AdrActCnt:i<28?100:activity,TxCnt:i<28?100:tx};
  });
}
const snapshot={id:'solana',symbol:'sol',current_price:100,market_cap:250000000,
  circulating_supply:2500000,total_supply:5000000,last_updated:iso(at)};
const supply=changes=>supplyRisk({...snapshot,...changes},'SOL',100,at);

test('daily analysis uses only 35 lagged UTC dates and compares disjoint 7-day and 28-day means',()=>{
  const a=series(120,90);
  a.at(-31).SplyCur=80;
  const expected=networkRisk(a,'SHORT',at);
  assert.equal(expected.asOf,iso(end));
  assert.ok(Math.abs(expected.activityPct-20)<1e-10 && Math.abs(expected.txPct+10)<1e-10);
  assert.equal(expected.supplyChangePct,25);
  const extra=[{time:end-35*day},...a,{time:end+day},{time:end+2*day}];
  assert.deepEqual(networkRisk(extra,'SHORT',at+12*60*minute-1),expected);
  assert.equal(networkRisk(a,'SHORT',at+12*60*minute).reason,'stale');
});

test('a gap, duplicate, off-grid timestamp or unavailable edition vetoes the entire daily window',()=>{
  for(const change of [
    a=>a.splice(9,1),a=>{a[10]=a[9];},a=>{a[5].time++;},
    a=>{a[0].AssetEODCompletionTime=at/1000+1;},
    a=>{a[6].AssetEODCompletionTime=(a[6].time+day)/1000-1;},
    a=>{a[22].AssetEODCompletionTime=null;},
  ]) {
    const a=series();change(a);
    const result=networkRisk(a,'LONG',at);
    assert.equal(result.status,'unavailable');assert.equal(result.reason,'stale');
  }
  const a=series();a[0].AssetEODCompletionTime=at/1000;
  assert.equal(networkRisk(a,'LONG',at).status,'pass');
  a[1].TxCnt=NaN;assert.equal(networkRisk(a,'LONG',at).status,'unavailable');
});

test('both activity metrics must oppose the side at the 15% boundary, dilution applies only to buys',()=>{
  const reason=(a,side='LONG')=>networkRisk(a,side,at).reason;
  assert.equal(reason(series(85,85)),'network_weak');
  assert.equal(reason(series(85.01,75)),'network_ok');
  assert.equal(reason(series(75,75),'SHORT'),'network_ok');
  for(const side of ['SHORT','AVOID']){
    assert.equal(reason(series(115,115),side),'network_strong');
    assert.equal(reason(series(120,114.99),side),'network_ok');
  }
  const a=series();a.at(-1).SplyCur=102;
  assert.equal(reason(a),'network_ok');
  a.at(-1).SplyCur=102.01;
  assert.equal(reason(a),'dilution');assert.equal(reason(a,'SHORT'),'network_ok');
  a.at(-1).CapMrktCurUSD--;assert.equal(reason(a,'SHORT'),'small_cap');
});

test('supply requires exact slug and ticker, coherent valuation, sufficient float and a timely observation',()=>{
  assert.equal(supply({last_updated:iso(at-30*minute)}).status,'pass');
  for(const p of [95,105])assert.equal(supplyRisk(snapshot,'SOL',p,at).status,'pass');
  assert.equal(supplyRisk(snapshot,'SOL',105.01,at).reason,'mismatch');
  for(const time of [at+1,at-30*minute-1,NaN])
    assert.equal(supply({last_updated:Number.isNaN(time)?'bad':iso(time)}).reason,'stale');
  for(const change of [{symbol:'sol2'},{id:'wrapped-solana'},{current_price:110},
    {market_cap:300000000},{total_supply:2100000}])assert.equal(supply(change).reason,'mismatch');
  assert.equal(supply({total_supply:5000001}).reason,'float_low');
  assert.equal(supply({market_cap:249999999}).reason,'small_cap');
  assert.equal(supply({total_supply:null}).status,'unavailable');
});

test('concurrent markets share requests, normalize network rows, and refresh each source independently',async()=>{
  const calls={network:0,supply:0};
  const load=makeLoader(async url=>{
    if(url.includes('asset-metrics')){
      calls.network++;
      return {data:series().reverse().map(x=>({...x,time:iso(x.time),asset:'btc',TxCnt:String(x.TxCnt)}))};
    }
    calls.supply++;return [snapshot];
  });
  const [a,b]=await Promise.all([load(at),load(at)]);
  assert.equal(a.network,b.network);assert.equal(a.supply,b.supply);
  assert.equal(fundamentals('BTC','LONG',100,at,a).reason,'network_ok');
  assert.equal(fundamentals('SOL','LONG',100,at,b).reason,'supply_ok');
  assert.equal(fundamentals('SOL','LONG',100,at+31*minute,b).reason,'stale');
  await load(at+10*minute);assert.deepEqual(calls,{network:1,supply:2});
  await load(at+60*minute);assert.deepEqual(calls,{network:2,supply:3});
});

test('failed or paginated network feeds cannot downgrade to supply; duplicates and unknowns stay unavailable',async()=>{
  let requests=0;
  const load=makeLoader(async url=>{
    if(!url.includes('asset-metrics'))return [snapshot,snapshot,{...snapshot,symbol:'btc',id:'bitcoin'}];
    if(++requests===1)throw Error('offline');
    return {next_page_url:'more',data:[{asset:'btc'}]};
  });
  for(const t of [at,at+4*minute,at+5*minute]){
    const feeds=await load(t);
    const result=fundamentals('BTC','LONG',100,t,feeds);
    assert.equal(result.kind,'network');assert.equal(result.status,'unavailable');
    assert.equal(feeds.network.size,0);
    assert.equal(fundamentals('SOL','SHORT',100,t,feeds).status,'unavailable');
    assert.equal(fundamentals('1000SOL','LONG',100,t,feeds).kind,null);
  }
  assert.equal(requests,2);
});
