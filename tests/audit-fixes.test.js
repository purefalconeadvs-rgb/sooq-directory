'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {validateCandles}=require('../platform/lib/candleValidation');
const {rsi,candlePatterns}=require('../platform/lib/indicators');
const {advanceTrade}=require('../platform/lib/paper');
const {summarize,tradeFromSignal}=require('../platform/lib/paperTracker');
const {selectSignals,namespace,runExperimentCycle}=require('../platform/lib/experiment');
const {createFileStore}=require('../platform/lib/paperStore');
const now=Date.now(),step=900000,end=Math.floor(now/step)*step;
const rows=()=>Array.from({length:80},(_,i)=>({openTime:end-(80-i)*step,closeTime:end-(79-i)*step-1,open:100,high:102,low:98,close:101,volume:100}));
const sig=(base='BTC',market='spot')=>({id:base+market,baseAsset:base,symbol:base+'USDT',quoteAsset:'USDT',side:'LONG',score:.81,currentPrice:100,entryPrice:100,stopPrice:95,takeProfit1:105,takeProfit2:109,takeProfit3:113,tradeType:market,dataSource:market==='spot'?'binance-data-api':'binance-usdm-futures',issuedAt:new Date(now+1).toISOString(),dataUpdatedAt:new Date(now+1).toISOString(),expiresAt:new Date(now+14400000).toISOString()});
test('closed candle quality rejects stale, gaps, invalid OHLC and duplicate timestamps',()=>{
 assert.equal(validateCandles(rows(),'15m',now).length,80);
 for(const mutate of [r=>r.splice(30,1),r=>r[30].high=90,r=>r[30].openTime=r[29].openTime,r=>r.forEach(b=>{b.openTime-=step*2;b.closeTime-=step*2;})]){
 const r=rows();mutate(r);assert.throws(()=>validateCandles(r,'15m',now));}
});
test('flat RSI neutral and half-body candles are not engulfing',()=>{
 assert.equal(rsi(Array(80).fill(100)).at(-1),50);
 assert.ok(!candlePatterns([{open:100,close:100,high:110,low:90},{open:110,close:100,high:111,low:99},{open:99,close:106,high:107,low:98}]).includes('bullish_engulfing'));
});
test('partial fine candles cannot silently skip a stop',async()=>{
 const t={status:'open',side:'LONG',entry:100,fillPrice:100,stop:95,tp1:105,tp2:109,tp3:113,remaining:1,realizedGrossPct:0,realizedNetPct:-.1,cursorMs:end,expiresAt:end+3600000};
 const c={openTime:end,closeTime:end+59999,open:100,high:106,low:94,close:100};
 const r=await advanceTrade(t,[c],{now:end+120000,fineFetcher:async()=>[{...c,closeTime:end+999,high:100,low:100}]});
 assert.equal(r.trade.status,'closed');assert.equal(r.trade.ambiguous,true);
});
test('v2 stop gaps use worse open; existing v1 assumptions retained',async()=>{
 const t={status:'open',side:'LONG',entry:100,fillPrice:100,stop:95,tp1:105,tp2:109,tp3:113,remaining:1,realizedGrossPct:0,realizedNetPct:-.1,cursorMs:end,expiresAt:end+3600000};
 const c={openTime:end,closeTime:end+59999,open:90,high:92,low:89,close:91};
 const v2=await advanceTrade(t,[c],{now:end+120000,params:{engineVersion:'v2'}});
 const v1=await advanceTrade(t,[c],{now:end+120000});
 assert.equal(v2.events[0].price,90);assert.equal(v1.events[0].price,95);
});
test('risk budget includes fees, rejects low scores, drift, non-USD quotes and duplicate cross-market base',()=>{
 const result=selectSignals([sig(),sig('BTC','futures'),{...sig('ETH'),score:.79},{...sig('SOL'),currentPrice:110},{...sig('X'),quoteAsset:'BTC'}],[]);
 assert.equal(result.accepted.length,1);
 assert.ok(result.accepted[0].simulationParams.notionalUsd<400);
 assert.equal(result.accepted[0].simulationParams.plannedRiskUsd,20);
});
test('combined portfolio caps and cooldown apply across both markets',()=>{
 const results=selectSignals(Array.from({length:20},(_,i)=>sig('COIN'+i)),[]);
 assert.equal(results.accepted.length,5);
 const history=[{...sig(),status:'closed',exitAt:now-1000,assumptions:{notionalUsd:1000}}];
 assert.equal(selectSignals([sig('BTC','futures')],history,now).accepted.length,0);
});
test('variable sizes reconcile events and separate closed net from open realized',()=>{
 const mk=(id,size,status,pct)=>({id,status,filledAt:1,remaining:.5,side:'LONG',fillPrice:100,lastPrice:102,realizedGrossPct:pct+.2,realizedNetPct:pct,outcome:'profit',assumptions:{notionalUsd:size}});
 const r=summarize([mk('a',200,'closed',2),mk('b',1000,'open',1)],[{tradeId:'a',type:'tp3',at:10,netPct:2,grossPct:2.2}],{dayBounds:{start:0,end:100}});
 assert.equal(r.pnl.closedNetUsd,4);assert.equal(r.pnl.openRealizedNetUsd,10);assert.equal(r.pnl.realizedNetUsd,14);assert.equal(r.byEventDay.netUsd,4);assert.equal(r.pnl.variableSizing,true);
});
test('experiment creates independent matched cohorts, preserves original records and deduplicates',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'stmr-v2-'));
 try{
 const store=createFileStore(path.join(dir,'db.json'));
 const old=tradeFromSignal(sig('OLD'),{env:'production:spot',now});old.status='closed';
 await store.insertTrade(old);
 const runtimes=['spot','futures'].map(market=>({ctx:'production',market,paperEnv:'production:'+market,getPaperStore:()=>store,getFreshCache:async()=>({dataHealth:{ok:true},opportunities:[sig('BTC',market)]}),fetch1m:async()=>[],fetch1s:null}));
 const settled=await runExperimentCycle({runtimes,now});
 assert.equal(settled.archiveOnly,true);
 assert.equal(settled.accepted,0);
 assert.equal((await store.listTrades(namespace('production','spot'))).length,0);
 await runExperimentCycle({runtimes,now,archiveOnly:false});
 const risk=await store.listTrades(namespace('production','spot')),control=await store.listTrades(namespace('production','spot','control'));
 assert.equal(risk.length,1);assert.equal(control.length,1);assert.equal(risk[0].signalId,control[0].signalId);
 assert.ok(risk[0].assumptions.notionalUsd<control[0].assumptions.notionalUsd);
 assert.equal((await store.listTrades(namespace('production','futures'))).length,0);
 await runExperimentCycle({runtimes,now,archiveOnly:false});
 assert.equal((await store.listTrades(namespace('production','spot'))).length,1);
 assert.equal((await store.listTrades('production:spot'))[0].status,'closed');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
