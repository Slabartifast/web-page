const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(__dirname,'tower-defense-resources.js'),'utf8'),context);
let state={gold:100,wood:85,stone:55,food:44,research:{cartography:true},researchResource:3};
const api=context.TowerDefenseResources.createResources({getState:()=>state});
assert.equal(api.canAfford({wood:85,stone:55,research:3}),true);
assert.equal(api.spend({wood:85,stone:55,research:3}),true);
assert.equal(state.researchResource,0);assert.deepEqual(state.research,{cartography:true});
const before={...state};assert.equal(api.spend({gold:1,wood:1}),false);assert.deepEqual(state,before);
assert.equal(JSON.stringify(api.missing({wood:14,research:1})),JSON.stringify([{key:'wood',amount:14},{key:'research',amount:1}]));
api.gain({wood:7,stone:4});assert.equal(state.wood,7);assert.equal(state.stone,4);
api.change({food:-10,gold:20});assert.equal(state.food,34);assert.equal(state.gold,120);
state={researchResource:3};assert.equal(api.spend({research:2,researchResource:2}),false);assert.equal(state.researchResource,3);
assert.equal(api.spend({research:1,researchResource:2}),true);assert.equal(state.researchResource,0);
assert.equal(api.balance('wood'),0);api.gain({wood:9});assert.equal(state.wood,9);
api.set('food',Math.max(0,api.balance('food')-100));assert.equal(state.food,0);
assert.throws(()=>api.set('gold',Infinity));assert.equal(state.gold,undefined);
for(const cost of [{wood:-1},{stone:NaN},{research:Infinity},{typo:1}]){
  const snapshot={...state};assert.throws(()=>api.spend(cost));assert.deepEqual(state,snapshot);
}
assert.equal(api.spend({}),true);assert.equal(api.canAfford({}),true);
console.log('PASS: resource aliases, atomic purchases, refunds, upkeep, state replacement and invalid transaction rejection.');
