'use strict';
// Independent paper ledger. One position is a matched quantity of spot and
// linear perpetual. There are no order endpoints or exchange credentials.
const {fee,slip}=require('./entryPlan');
const {depth}=require('./depth');
const {FAPI,fetchJson}=require('./binance');
const assets=['BTC','ETH'];
const bar=900000,day=86400000,capital=1000,notional=100,limit=5;
const eightHours=8*3600000,lagAllowance=120000;
const positive=x=>Number.isFinite(x)&&x>0;
const validPrice=x=>['string','number'].includes(typeof x)&&positive(Number(x));
const unavailable=asset=>({asset,reason:'unavailable',avg:null});
function newCarry(){
 return {startedAt:0,last:0,positions:{},closed:[],observations:assets.map(unavailable)};
}
function open(asset,at,ask,bid,lastFunding){
 if(!assets.includes(asset)||![ask,bid].every(positive))throw Error('invalid pair');
 const qty=notional/ask,spot=ask*(1+slip),short=bid*(1-slip);
 return {asset,start:at,qty,spot,short,initialFee:qty*fee*(spot+short),funding:0,lastFunding};
}
function value(position,spotBid,perpAsk){
 if(![spotBid,perpAsk].every(positive))throw Error('missing price');
 const {spot,short,qty,initialFee,funding}=position;
 const sell=spotBid*(1-slip),buy=perpAsk*(1+slip);
 const fees=initialFee+fee*qty*(sell+buy);
 const gross=qty*(sell-spot+short-buy);
 return {fees,net:gross+funding-fees};
}
async function settlements(asset,end,cursor,request,asOf=end){
 const symbol=asset+'USDT',rows=[];
 let startTime=Math.min(cursor??end,end-15*day);
 if(!(startTime>0))throw Error('invalid funding cursor');
 for(let page=0;page<8;page++){
  const batch=await request(FAPI+'/fapi/v1/fundingRate?'+new URLSearchParams({symbol,startTime,endTime:asOf-1,limit:1000}),{timeoutMs:4200,retries:0});
  if(!Array.isArray(batch)||batch.length>1000)throw Error('funding unavailable');
  for(const r of batch){
   if(r.symbol!==symbol||!Number.isSafeInteger(r.fundingTime)||r.fundingTime<startTime||r.fundingTime>=asOf||
     !validPrice(r.markPrice)||!['number','string'].includes(typeof r.fundingRate)||
     !String(r.fundingRate).trim()||!Number.isFinite(+r.fundingRate))throw Error('invalid funding');
   const prev=rows.at(-1);
   // BTC and ETH only. A change of schedule requires review, never bridge gaps.
   if(prev&&Math.abs(r.fundingTime-prev.fundingTime-eightHours)>lagAllowance)throw Error('funding gap');
   rows.push(r);startTime=r.fundingTime+1;
  }
  if(batch.length<1000)break;
 }
 const window=rows.filter(t=>t.fundingTime<end-bar).slice(-42);
 if(window.length!==42||end-rows.at(-1).fundingTime>eightHours+lagAllowance||
    end-window.at(-1).fundingTime>eightHours+bar+lagAllowance||
    (cursor!=null&&!rows.some(t=>t.fundingTime===cursor)))throw Error('incomplete funding');
 return {rows,avg:window.reduce((n,r)=>n+Number(r.fundingRate),0)/42};
}
function applyFunding(t,rows){
 for(const r of rows){
  if(r.fundingTime<=t.lastFunding)continue;
  if(r.fundingTime>t.start)t.funding+=t.qty*Number(r.markPrice)*Number(r.fundingRate);
  t.lastFunding=r.fundingTime;
 }
}
async function executable(asset,now,fetchBook,qty){
 const [spot,perp]=await Promise.all(['spot','futures'].map(tradeType=>fetchBook({tradeType,symbol:asset+'USDT',baseAsset:asset,quoteAsset:'USDT'})));
 const at=now();
 for(const [market,b] of [['spot',spot],['futures',perp]]){
  if(!b?.ok||b.market!==market||b.quoteAsset!=='USDT'||!(at>=b.at&&at-b.at<=5000)||
    b.books?.length!==3||!b.books.every(q=>positive(q.bid)&&q.ask>q.bid&&q.ask/q.bid<=1.0015&&
      Math.min(q.askUsd,q.bidUsd)>=Math.max(notional,(qty||0)*q.ask)))return null;
 }
 if(Math.abs(spot.at-perp.at)>2000)return null;
 return {at,spot:spot.books[0],perp:perp.books[0]};
}
async function observe(p,asset,scans,end,clock,fetchBook,request){
 const symbol=asset+'USDT',pos=p.positions[asset];
 const pair=['spot','futures'].map(m=>{
  const scan=scans.find(x=>x.market===m);
  if(scan?.dataHealth?.ok!==true)return;
  return scan.opportunities.find(s=>s.symbol===symbol&&s.tradeType===m&&s.quoteAsset==='USDT');
 });
 if(pair.some(s=>!s||Date.parse(s.signalCandleAt)+1!==end||!positive(s.signalPrice)))return unavailable(asset);
 const [spot,perp]=pair;
 if(pos&&pos.start>=end)return p.observations.find(x=>x.asset===asset)??unavailable(asset);

 // A settlement timestamp can be a few milliseconds after the UTC boundary.
 // Include it before pricing a close but never in the prior 42-rate signal.
 const {rows,avg}=await settlements(asset,end,pos?.lastFunding,request,clock());
 if(rows.at(-1).fundingTime<Math.floor(end/eightHours)*eightHours-lagAllowance)return unavailable(asset);
 const status=reason=>({asset,avg,reason});
 const daily=end%day===bar;
 if(pos){
  applyFunding(pos,rows.filter(r=>r.fundingTime<end));
  const quote=value(pos,spot.signalPrice,perp.signalPrice);
  // A settlement on the new boundary is included on exit but cannot
  // retroactively cause a decision on the already-closed bar.
  applyFunding(pos,rows);
  Object.assign(pos,value(pos,spot.signalPrice,perp.signalPrice),{markedAt:end});
  const why=quote.net<=-limit?'stop':quote.net>=limit?'target':
    perp.signalPrice>=pos.short*2?'collateral':daily&&avg<=0?'rate':null;
  if(!why&&!pos.pendingExit)return status('open');
  pos.pendingExit??=why;
 }else{
  const prior=p.closed.findLast(t=>t.asset===asset);
  if(prior?.exit>=end)return status('closed');
  if(prior&&end-prior.exit<28*day)return status('cooldown');
  if(avg<.00008)return status('low');
  if(pair.some(s=>!positive(s.usdVolume24h)||s.usdVolume24h<1e7))return status('liquidity');
  if(Math.abs(perp.signalPrice/spot.signalPrice-1)>.0025)return status('basis');
  if(!daily||clock()-end>=lagAllowance)return status('waiting');
 }
 const q=await executable(asset,clock,fetchBook,pos?.qty);
 if(!q||q.at<end||q.at-end>=bar)return status('depth');
 if(pos){
  const filled=value(pos,q.spot.bid,q.perp.ask);
  p.closed.push({...pos,...filled,exit:q.at,why:pos.pendingExit,spotBid:q.spot.bid,perpAsk:q.perp.ask});
  delete p.positions[asset];
  return status('closed');
 }
 if(q.at-end>=lagAllowance)return status('waiting');
 if(Math.abs(q.perp.bid/q.spot.ask-1)>.0025)return status('basis');
 const next=open(asset,q.at,q.spot.ask,q.perp.bid,rows.at(-1).fundingTime);
 p.positions[asset]={...next,...value(next,q.spot.bid,q.perp.ask),markedAt:q.at};
 return status('open');
}
async function runCarry(p,runtimes,now=Date.now(),deps={}){
 const clock=deps.clock||Date.now,end=Math.floor(now/bar)*bar;
 if(p.last>now)return false;
 if((p.last>=end&&!p.observations.some(t=>['unavailable','depth'].includes(t.reason)))||now-end<0)return false;
 const scans=await Promise.all(runtimes.map(rt=>rt.getFreshCache()));
 p.startedAt||=now;
 const outcomes=await Promise.all(assets.map(async asset=>{
  try{return await observe(p,asset,scans,end,clock,deps.depth||depth,deps.request||fetchJson);}
  catch{return unavailable(asset);}
 }));
 p.observations=outcomes;
 p.last=now;
 return true;
}
function carryReport(p,now=Date.now()){
 const {closed,startedAt,last,observations}=p;
 const stale=!last||now-last>bar+300000||observations.some(x=>['unavailable','depth'].includes(x.reason));
 const active=Object.values(p.positions).map(t=>stale?{...t,net:null}:t);
 const total=k=>closed.reduce((sum,t)=>sum+t[k],0);
 const net=total('net'),cash=capital+net;
 return {startedAt,last,observations,stale,active,net,cash,equity:stale?null:cash+active.reduce((v,t)=>v+t.net,0),
  n:closed.length,wins:closed.filter(t=>t.net>0).length,fees:total('fees'),funding:total('funding'),
  recent:closed.slice(-8).reverse(),paperOnly:true};
}
module.exports={newCarry,runCarry,carryReport,value,settlements};
