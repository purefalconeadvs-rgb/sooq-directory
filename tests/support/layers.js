'use strict';

function passing(side,end){
 return {status:'pass',side,end,
  technical:{status:'pass',reason:'aligned'},candles:{status:'pass',reason:'supporting_pattern'},
  fundamental:{kind:'supply',status:'pass',reason:'supply_ok',asOf:new Date(end).toISOString()}};
}
module.exports={passing};
