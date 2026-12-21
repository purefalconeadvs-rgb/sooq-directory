'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {weekend} = require('../platform/lib/forex');
const {initial,calendar,analyzeFx,entryReason,openTrade,settle,update,view} = require('../platform/lib/fxPaper');

const minute = 60000, end = Date.parse('2026-12-17T08:00Z'), at = end+10000;
const iso = t=>new Date(t).toISOString();
const closeTo = (x,y)=>assert.ok(Math.abs(x-y)<1e-9, x+' differs from '+y);
const macro = {status:'pass',kind:'calendar',asOf:iso(at)};
const outage = {ok:false,closed:false,delayed:true,price:null,asOf:null,reason:'delayed'};
const bar = (t,level=1.1)=>({openTime:t,closeTime:t+minute-1,open:level,close:level,
  high:level+.00001,low:level-.00001,volume:20});
const deps = (q,t=at,history=assert.fail)=>({quote:async()=>q,macro:async()=>macro,clock:()=>t,history});

function fixture(d=1) {
  const candles = {};
  for (const [tf,step] of Object.entries({'15m':15*minute,'1h':60*minute,'4h':240*minute})) {
    const bars = [];
    for (let t=end-step;bars.length<80;t-=step) {
      if (weekend(t)||weekend(t+step-1)) continue;
      const i = bars.length, close = 1.1-d*(i*.00007+(i%3===2 ? .00025 : 0)), open = close-d*.00006;
      bars.unshift({openTime:t,closeTime:t+step-1,open,close,
        high:Math.max(open,close)+.0001,low:Math.min(open,close)-.0001,volume:300});
    }
    candles[tf] = bars;
  }
  const q = {ok:true,reason:'ok',symbol:'EURUSD',market:'forex',source:'forex',
    closed:false,delayed:false,asOf:at-2000,price:1.1,bid:1.09995,ask:1.10005,candles};
  return {q,s:analyzeFx(candles,macro,at),p:initial()};
}

test('FX calendar blocks high-impact scheduled US/EU events within 15 minutes and marks missing feeds',async()=>{
  const event = delta=>({countryCode:'US',importance:'high',timeMode:'exact',time:iso(at+delta*minute)});
  for (const delta of [-15,0,15]) {
    const r = await calendar(at,async()=>[event(50),event(delta)]);
    assert.equal(r.status,'conflict');
    assert.equal(r.eventAt,event(delta).time);
  }
  assert.equal((await calendar(at,async()=>[event(16)])).status,'pass');
  const nonExact = {...event(0),timeMode:'tentative'};
  assert.equal((await calendar(at,async()=>[nonExact])).status,'unavailable');
  assert.equal((await calendar(at,async()=>[nonExact,event(0)])).status,'conflict');
  assert.equal((await calendar(at,async()=>[{...event(0),countryCode:'CA'}])).status,'unavailable');
  assert.equal((await calendar(at,async()=>{throw Error('offline')})).status,'unavailable');
});

test('FX rejects delayed, post-window, wide-spread, drifted, conflicted or weak entries',()=>{
  const {s,q,p} = fixture();
  assert.equal(entryReason(p,s,q,at),null);
  assert.equal(entryReason(p,s,{...q,asOf:end-1},at),'delayed');
  assert.equal(entryReason(p,s,{...q,asOf:at+5000},at),'delayed');
  assert.equal(entryReason(p,s,{...q,asOf:NaN},at),'delayed');
  assert.equal(entryReason(p,s,{...q,price:NaN},at),'delayed');
  assert.equal(entryReason(p,s,{...q,asOf:end+2*minute},end+2*minute),'late');
  assert.equal(entryReason(p,s,{...q,ask:1.1002,bid:1.0998},at),'spread');
  assert.equal(entryReason(p,s,{...q,price:1.11,bid:1.10995,ask:1.11005},at),'gap');
  assert.equal(entryReason(p,{...s,score:.69},q,at),'score');
  for (const key of ['fundamental','technical','candles']) {
    const analysis = {...s.analysis,[key]:{status:'conflict'}};
    assert.equal(entryReason(p,{...s,analysis},q,at),key);
  }
});

test('FX update persists both entries and vetoes across same-candle retries and restarts',async()=>{
  const {p,q} = fixture();
  await update(p,at,deps(outage));
  assert.equal(view(p,at).available,false);
  assert.equal(p.active.length,0);
  await update(p,at+1,deps(q,at+1));
  assert.equal(p.decision.signal.selection.status,'entered');
  const restored = structuredClone(p);
  await update(restored,at+2000,deps(q,at+2000));
  assert.deepEqual(restored.decision,p.decision);
  assert.equal(restored.active.length,1);
  assert.equal(view(restored,at+7*minute).available,false);
  assert.equal(view(restored,at+7*minute).signal,null);
  const stopped = {...q,asOf:at+3000,price:1.095,bid:1.09495,ask:1.09505};
  await update(restored,at+3200,deps(stopped,at+3200));
  assert.equal(restored.decision.signal.selection.status,'closed');
  await update(restored,at+4000,deps({...q,asOf:at+4000},at+4000));
  assert.equal(restored.active.length,0);
  assert.equal(restored.closed.length,1);
  const blocked = initial();
  await update(blocked,at,deps({...q,bid:1.0998,ask:1.1002}));
  assert.equal(blocked.decision.signal.selection.reason,'spread');
  await update(blocked,at+2000,deps(q,at+2000));
  assert.equal(blocked.active.length,0);
  assert.equal(blocked.decision.signal.selection.reason,'spread');
});

test('FX uses bid/ask once on entry, opposite side for mark and no pre-entry minute extrema',async()=>{
  for (const d of [1,-1]) {
    const {s,q,p} = fixture(d);
    assert.equal(s.side,d>0?'LONG':'SHORT');
    assert.equal(openTrade(p,s,q,at),true);
    const t = p.active[0];
    assert.equal(t.price,d>0?q.ask:q.bid);
    assert.equal(t.mark,d>0?q.bid:q.ask);
    closeTo(view(p,at).journal.equity,1000-t.size*(q.ask-q.bid)/t.price);
    assert.ok(t.plannedLoss<=5 && t.size<=1000);
    assert.equal(t.cursor,end+minute);
    await settle(p,outage,end+minute,assert.fail);
    const target = t.targets[0];
    await settle(p,outage,end+2*minute,async(from,to)=>{
      assert.deepEqual([from,to],[end+minute,end+2*minute]);
      return [{...bar(from),[d>0?'high':'low']:target}];
    });
    // The mid reached the target but the exit side of the spread did not.
    assert.equal(p.active.length,1);
    await settle(p,outage,end+3*minute,async from=>[{...bar(from),[d>0?'high':'low']:target+d*.0001}]);
    assert.equal(p.active.length,0);
    assert.equal(p.closed[0].why,'target');
    closeTo(p.cash-1000,t.plannedLoss*1.25);
    await settle(p,outage,end+4*minute,assert.fail);
    assert.equal(p.closed.length,1);
  }
});

test('FX ambiguous bar stops first and fresh same-minute executable quote can close a position',async()=>{
  for (const d of [1,-1]) {
    const {s,q,p} = fixture(d);
    openTrade(p,s,q,at);
    const t = p.active[0];
    await settle(p,outage,end+2*minute,async from=>[{...bar(from),high:1.11,low:1.09}]);
    assert.equal(t.why,'stop');
    closeTo(t.net,-t.plannedLoss);
    const other = initial();
    openTrade(other,s,q,at);
    await settle(other,{...q,asOf:at+2000,price:1.1-d*.005,bid:q.bid-d*.005,ask:q.ask-d*.005},
      at+2500,assert.fail);
    assert.equal(other.closed[0].why,'stop');
    assert.ok(other.closed[0].net < -t.plannedLoss);
  }
});

test('FX history gaps preserve the whole position, including cursor, marks and accounting',async()=>{
  const {s,q,p} = fixture();
  openTrade(p,s,q,at);
  const before = structuredClone(p.active);
  const now = end+4*minute;
  await update(p,now,deps(outage,now,async from=>[bar(from),bar(from+2*minute)]));
  assert.deepEqual(p.active,before);
  assert.equal(p.cash,1000);
  assert.equal(p.snapshot.reason,'history_missing');
  assert.equal(view(p,now).available,false);
});

test('FX weekend skips inactive minutes and books an adverse reopen gap beyond planned loss',async()=>{
  const {s,q,p} = fixture();
  const fri = Date.parse('2026-12-18T22:00Z'), sun = Date.parse('2026-12-20T22:00Z');
  const stale = view({...p,last:fri-5000,snapshot:{...q,asOf:fri-6000}},fri);
  assert.equal(stale.closed,true);
  assert.equal(stale.available,false);
  openTrade(p,s,q,fri-2*minute+10000);
  await settle(p,outage,sun+minute,async()=>[bar(fri-minute),bar(sun,1.095)]);
  const t = p.closed[0];
  assert.equal(t.why,'stop');
  assert.equal(t.exit,sun);
  closeTo(t.exitPrice,1.095-t.spread/2);
  assert.ok(t.net < -t.plannedLoss);
  closeTo(p.days['2026-12-21'],t.net);
});

test('FX time exit after 240 complete trading minutes prices the spread and settles once',async()=>{
  const {s,q,p} = fixture(-1);
  openTrade(p,s,q,at);
  await settle(p,outage,end+350*minute,async (from,to)=>{
    assert.equal(to-from,240*minute);
    return Array.from({length:240},(_,i)=>bar(from+i*minute));
  });
  const t = p.closed[0];
  assert.equal(t.why,'time');
  assert.equal(t.minutes,240);
  closeTo(t.exitPrice,q.ask);
  closeTo(t.net,-t.size*(q.ask-q.bid)/q.bid);
  assert.equal(p.active.length,0);
});
