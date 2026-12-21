'use strict';
const {rulesFor,plan,slip}=require('./entryPlan');
const minimum=30;
const entryWindow=120000;
const sum=rows=>rows.reduce((v,t)=>v+t.net,0);

// A rolling audit of *previously closed* paper trades. Never backfill a passing
// result onto a trade whose setup was still being assessed at the time.
function evidence(closed,market,side,at=Infinity){
 const rows=closed.filter(t=>t.market===market&&t.side===side&&t.rules===rulesFor(market)
   &&Number.isFinite(t.exit)&&t.exit<at).sort((a,b)=>a.exit-b.exit).slice(-minimum);
 const n=rows.length, wins=rows.filter(t=>t.net>0).length;
 const uncertain=rows.filter(t=>t.entryMinuteUncertain||!Number.isFinite(t.net)).length;
 const valid=rows.every(t=>Number.isFinite(t.net));
 const net=valid?sum(rows):null;
 const withoutBest=valid?net-Math.max(0,...rows.map(t=>t.net)):null;
 const firstHalf=valid&&n===minimum?sum(rows.slice(0,minimum/2)):null;
 const secondHalf=valid&&n===minimum?sum(rows.slice(minimum/2)):null;
 // Fixed realized fills and quantities. Reserve another five basis points
 // on both sides, using each side's actual notional (also for shorts).
 // This is a turnover stress check, not a re-simulation of the price path.
 const hasFills=n>0 && valid && rows.every(t=>[t.size,t.price,t.exitPrice].every(v=>Number.isFinite(v)&&v>0));
 const reserve=hasFills?rows.reduce((v,t)=>v+slip*t.size*(1+t.exitPrice/t.price),0):null;
 const stressedNet=Number.isFinite(reserve)?net-reserve:null;
 const reason=n<minimum?'sample':uncertain?'uncertain':net<=0?'net':withoutBest<=0?'outlier':
   firstHalf<=0||secondHalf<=0?'unstable':stressedNet==null?'fills':stressedNet<0.005?'costs':'pass';
 return {side,n,minimum,qualified:reason==='pass',net,stressedNet,withoutBest,firstHalf,secondHalf,uncertain,wins,reason};
}

function comparison(closed){
 // A paired diagnostic on the actual fills, never an additional funded account.
 const rows=closed.filter(t=>t.market==='futures'&&t.rules===rulesFor('futures')).sort((a,b)=>a.exit-b.exit);
 function totals(sample){
  let wins=0,peak=0,drawdown=0,net=0;
  for(const t of sample){
   if(!Number.isFinite(t.net))return {n:sample.length,wins:null,net:null,drawdown:null};
   if(t.net>0)wins++;
   net+=t.net;peak=Math.max(peak,net);drawdown=Math.max(drawdown,peak-net);
  }
  return {n:sample.length,wins,net,drawdown};
 }
 const kept=totals(rows.filter(t=>t.exhaustion===false)),removed=totals(rows.filter(t=>t.exhaustion===true));
 return {...totals(rows),kept,removed,unknown:rows.length-kept.n-removed.n};
}

function delayReason(end,now,s){
 if(!Number.isSafeInteger(end)||end%(s?.version12?300000:900000)!==0||now<end)return 'unsynced';
 return now-end>=entryWindow?'late':null;
}

// These rows include the *developing* minute, used only to veto a missed move.
// Never add a developing bar to the features that score the setup.
function pathReason(s,rows,now){
 const end=Date.parse(s.signalCandleAt)+1;
 const invalid=delayReason(end,now,s);
 if(invalid)return invalid;
 if(!Array.isArray(rows)||rows.length!==1+Math.floor((now-end)/60000))return 'history_missing';
 const original=plan(s,s.entryPrice),current=plan(s,s.currentPrice);
 if(!original||!current)return 'levels';
 const long=s.side==='LONG';
 const target=(long?Math.min:Math.max)(original.targets[0],current.targets[0]);
 for(let i=0;i<rows.length;i++){
  const b=rows[i];
  if(!b||b.openTime!==end+i*60000||b.closeTime!==b.openTime+59999||
    ![b.open,b.high,b.low,b.close].every(x=>Number.isFinite(x)&&x>0)||
    b.high<Math.max(b.open,b.close)||b.low>Math.min(b.open,b.close))return 'history_missing';
  if(long?b.low<=s.stopPrice||b.high>=target:b.high>=s.stopPrice||b.low<=target)return 'invalidated';
 }
 return null;
}
function nextScanDelay(now){
 const period=300000;
 return period-((now-10000)%period+period)%period;
}
module.exports={evidence,comparison,entryWindow,delayReason,pathReason,nextScanDelay};
