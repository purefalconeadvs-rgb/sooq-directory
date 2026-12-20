'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {assessTechnicals} = require('../platform/lib/technicals');

const minute = 60000, end = Date.parse('2026-12-20T13:15:00Z');
const intervals = {'15m':15*minute,'1h':60*minute,'4h':240*minute};
function bars(tf,make,n=50,cutoff=end) {
  const step = intervals[tf], boundary = Math.floor(cutoff/step)*step;
  return Array.from({length:n},(_,i)=>{
    const openTime = boundary-(n-i)*step;
    const close = 100+i;
    return {openTime,closeTime:openTime+step-1,volume:10,
      ...(make ? make(i) : {open:close-.5,high:close+1,low:close-1,close})};
  });
}
const sample = cutoff => Object.fromEntries(Object.keys(intervals).map(tf=>[tf,bars(tf,null,50,cutoff)]));
function replaceTail(a,rows) {
  rows.forEach(([open,high,low,close],i)=>Object.assign(a.at(i-rows.length),{open,high,low,close}));
}
function invert(data) {
  const result = structuredClone(data);
  for(const a of Object.values(result)) for(const b of a) {
    const {open,high,low,close} = b;
    Object.assign(b,{open:400-open,close:400-close,high:400-low,low:400-high});
  }
  return result;
}
const evaluate = (s,side='LONG') => assessTechnicals(s,side);
const close = (actual,expected) => assert.ok(Math.abs(actual-expected)<1e-10,actual+' vs '+expected);

test('Wilder DX seeds with 14 changes, then ADX14 seeds at candle 28 and smooths subsequent DX',()=>{
  // Fixed values calculated separately with rational-number Wilder averages.
  for(const [n,adx,plus,minus] of [
    [28,35.82216829284761,42.026534388470786,19.023002115946852],
    [50,29.693223095281116,35.52944936171853,19.675674802271068],
    [79,22.939740704681896,35.41763537889118,24.103374100615405],
  ]) {
    const data=sample();
    data['1h']=bars('1h',i=>{
      const c=1000+(i*17)%23+2*i;
      return {open:c,high:c+3+(i*2)%5,low:c-2-(i*5)%7,close:c};
    },n);
    const x=evaluate(data).technical;
    close(x.adx,adx);close(x.plusDI,plus);close(x.minusDI,minus);
  }
});

test('directional assessment is symmetric, respects the 4h EMA and treats AVOID as analysis only',()=>{
  const up=sample(),down=invert(up);
  const x=evaluate(up).technical;
  assert.equal(x.status,'pass');assert.equal(x.reason,'aligned');
  assert.deepEqual([x.trend15m,x.trend1h,x.trend4h],['LONG','LONG','LONG']);
  assert.equal(x.adx,100);assert.equal(x.plusDI,50);assert.equal(x.minusDI,0);
  const y=evaluate(down,'SHORT').technical;
  assert.equal(y.status,'pass');assert.equal(y.minusDI,50);assert.equal(y.plusDI,0);
  assert.deepEqual(evaluate(down,'AVOID'),evaluate(down,'SHORT'));
  up['4h']=down['4h'];
  assert.equal(evaluate(up).technical.reason,'opposing_trend');
  assert.equal(evaluate(up).technical.status,'conflict');
  assert.equal(evaluate(up).score,undefined);
});

test('hourly DMI can veto aligned EMA trends, flat movement and tied directional moves give no evidence',()=>{
  const data=sample();
  data['1h'].at(-1).low=1;
  const x=evaluate(data).technical;
  assert.equal(x.trend1h,'LONG');assert.ok(x.minusDI>x.plusDI);
  assert.equal(x.reason,'opposing_trend');
  for(const make of [
    ()=>({open:100,high:100,low:100,close:100}),
    i=>({open:100,high:101+i,low:99-i,close:100}),
  ]){
    data['1h']=bars('1h',make);
    const y=evaluate(data).technical;
    assert.equal(y.adx,0);assert.equal(y.plusDI,0);assert.equal(y.minusDI,0);
    assert.equal(y.status,'neutral');assert.equal(y.reason,'weak_trend');
  }
});

test('closed 15m boundary excludes developing, stale, missing, duplicate, short and malformed input',()=>{
  const cases=[
    s=>{s['1h'].pop();},
    s=>{s['15m'].splice(12,1);},
    s=>{s['4h'][6]=s['4h'][5];},
    s=>{s['1h']=s['1h'].slice(-27);},
    s=>{s['15m']=s['15m'].slice(-20);},
    s=>{s['4h']=s['4h'].slice(-20);},
    s=>{s['1h']=bars('1h',null,50,end+60*minute);},
    s=>{s['1h'].at(-1).closed=false;},
    s=>{s['15m'].at(-1).openTime+=1;},
    s=>{s['4h'].at(-1).closeTime-=1;},
    s=>{s['1h'][12].low=0;},
    s=>{s['15m'].at(-1).high=NaN;},
    s=>{s['4h'][0].close=s['4h'][0].high+1;},
    s=>{s['4h'][1].open='1';},
    s=>{s['15m'][1].volume=-1;},
    s=>{s['1h'].at(-2).nonExecutable=true;},
    s=>{delete s['4h'];},
  ];
  for(const change of cases) {
    const data=sample();change(data);
    const {technical,candles}=evaluate(data);
    assert.equal(technical.status,'unavailable',change.toString());
    assert.equal(technical.adx,null);
    assert.equal(candles.reason,'bad_candles');
    assert.deepEqual(candles.patterns,[]);
  }
  assert.equal(evaluate(null).technical.status,'unavailable');
  assert.equal(evaluate(sample(end-75*minute)).technical.status,'pass');
});

const pullback=[
  [148,149,145,146],[146,147,142,143],[143,144,139,140],[140,141,136,137],
];
test('opposite-color engulfing body after a decline or rally supports only its matching side',()=>{
  const data=sample();
  replaceTail(data['15m'],[...pullback,[137,142,136,141]]);
  for(const [s,side,pattern] of [[data,'LONG','bullish_engulfing'],[invert(data),'SHORT','bearish_engulfing']]){
    const {candles}=evaluate(s,side);
    assert.ok(candles.patterns.includes(pattern));
    assert.equal(candles.status,'pass');assert.equal(candles.reason,'supporting_pattern');
    assert.equal(evaluate(s,side==='LONG'?'SHORT':'LONG').candles.status,'conflict');
  }
  replaceTail(data['15m'],[[137,141,136,140]]);
  assert.ok(!evaluate(data).candles.patterns.includes('bullish_engulfing'));
});

test('morning and evening stars require trend, real pause, and recovery past midpoint',()=>{
  const data=sample();
  replaceTail(data['15m'],[...pullback,[137,138,136,137.1],[137,141,136.9,140]]);
  assert.ok(evaluate(data).candles.patterns.includes('morning_star'));
  assert.ok(evaluate(invert(data),'SHORT').candles.patterns.includes('evening_star'));
  replaceTail(data['15m'],[[137,139,136.9,138.5]]);
  assert.equal(evaluate(data).candles.patterns.includes('morning_star'),false);
});

test('hammer and shooting star require local reversal context and a subsequent closed confirmation',()=>{
  const data=sample();
  const wick=[137,138.2,134,138];
  replaceTail(data['15m'],[...pullback,wick]);
  const original=evaluate(data);
  assert.deepEqual(original.candles.patterns,['hammer']);
  assert.equal(original.candles.status,'neutral');
  assert.deepEqual(evaluate(invert(data),'SHORT').candles.patterns,['shooting_star']);
  const follow=sample();
  replaceTail(follow['15m'],[...pullback,wick,[138,141,137.5,140]]);
  const x=evaluate(follow).candles;
  assert.deepEqual(x.previousPatterns,original.candles.patterns);
  assert.equal(x.reason,'continuation');assert.equal(x.status,'pass');
  assert.equal(evaluate(invert(follow),'SHORT').candles.reason,'continuation');
  const wrongContext=sample();
  replaceTail(wrongContext['15m'],[[148,149.2,145,149]]);
  assert.deepEqual(evaluate(wrongContext).candles.patterns,[]);
});

test('doji and standalone large ranges cannot pass, a marubozu can confirm prior buying or selling',()=>{
  const data=sample();
  replaceTail(data['15m'],[[148,190,105,148]]);
  assert.deepEqual(evaluate(data).candles.patterns,['doji']);
  assert.equal(evaluate(data).candles.reason,'indecision');
  replaceTail(data['15m'],[[148,230,110,200]]);
  assert.equal(evaluate(data).candles.status,'neutral');
  replaceTail(data['15m'],[[148,151.1,147.9,151]]);
  assert.deepEqual(evaluate(data).candles.patterns,['bullish_marubozu']);
  assert.equal(evaluate(data).candles.reason,'continuation');
  assert.deepEqual(evaluate(invert(data),'SHORT').candles.patterns,['bearish_marubozu']);
  replaceTail(data['15m'],[[148,149,147,148],[148,151.1,147.9,151]]);
  assert.equal(evaluate(data).candles.status,'neutral');
});

test('hourly patterns can conflict, WAIT preserves diagnostics, inputs remain unchanged',()=>{
  const data=sample();
  replaceTail(data['1h'],[[149,149.1,143.9,144]]);
  replaceTail(data['15m'],[...pullback,[137,142,136,141]]);
  const before=structuredClone(data);
  assert.equal(evaluate(data).candles.reason,'conflicting_pattern');
  const result=evaluate(data,'WAIT');
  assert.equal(result.candles.status,'neutral');assert.equal(result.technical.status,'neutral');
  assert.equal(result.technical.reason,'no_direction');assert.ok(result.technical.adx>0);
  assert.ok(result.candles.hourPatterns.includes('bearish_marubozu'));
  assert.ok(result.candles.patterns.includes('bullish_engulfing'));
  assert.deepEqual(data,before);
});

test('a simultaneous hourly close cannot confirm its own final 15-minute move',()=>{
  for(const simultaneous of [true,false]) {
    const data=sample(simultaneous ? end-15*minute : end);
    replaceTail(data['1h'],[[148,151.1,147.9,151]]);
    replaceTail(data['15m'],[[148,152.5,147,151]]);
    const x=evaluate(data).candles;
    assert.deepEqual(x.hourPatterns,['bullish_marubozu']);
    assert.deepEqual(x.patterns,[]);
    assert.equal(x.reason,simultaneous ? 'no_confirmation' : 'continuation');
  }
});
