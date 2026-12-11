// Frozen v97 wave body is a reference only. Never regenerate it to hide changes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
require('./tower-defense-economy.js');
const {body}=require('./wave-production-v97-fixture.json');
const tuning={villagerFoodUpkeep:1.25,foodPerFarmer:20,woodPerLumberjack:14,stonePerQuarryer:12,barrierRepairPerBuilder:24,baseRepairPerBuilder:8};
let current,logs=[];
const resources={set:(key,value)=>current[key]=value,change:costs=>{for(const [key,value] of Object.entries(costs))current[key]+=value;}};
const production=globalThis.TowerDefenseEconomy.createWaveProduction({getState:()=>current,ECONOMY_TUNING:tuning,RESOURCE_RUNTIME:resources,logMessage:(...args)=>logs.push(args)});
const structure=hp=>({hp,maxHp:100});
let count=0;
for(const food of [0,59,60,61,119,120,181,600])for(const builders of [0,1,2,9])for(const farmers of [0,3]){
  const input={food,wood:21,stone:13,villagers:10,villagerProgress:7,jobs:{farmers,lumberjacks:2,quarryers:1,builders},base:{hp:390,maxHp:560},barriers:[structure(0),structure(90),structure(25)],towers:[structure(80),structure(10)],houses:[structure(5)],torches:[structure(5)],university:structure(5)};
  current=structuredClone(input);logs=[];
  vm.runInNewContext(`(function(){${body}})()`,{state:current,ECONOMY_TUNING:tuning,RESOURCE_RUNTIME:resources,logMessage:(...args)=>logs.push(args)});
  // v102 approved repair fix: spend only the unused V11 budget, shared between
  // damaged houses/torches/university. Food, birth, base and V79 rules stay frozen.
  const remainder=Math.max(0,builders*tuning.barrierRepairPerBuilder-current.lastTownProductionReport.defenseRepair);
  for(const item of [current.houses[0],current.torches[0],current.university])item.hp+=remainder/3;
  current.lastTownProductionReport.defenseRepair+=remainder;
  const expected=JSON.stringify({state:current,logs});
  current=structuredClone(input);logs=[];production.produce();
  assert.equal(JSON.stringify({state:current,logs}),expected,`food=${food}, builders=${builders}, farmers=${farmers}`);
  count++;
}
assert.equal(current.houses[0].hp,12,'unused builder budget must reach every building type');
assert.ok(current.villagers>10,'V11 remains independent of the V79 housing cap');
console.log(`PASS wave production: ${count} frozen V11 comparisons, replacement state and V79 isolation`);
