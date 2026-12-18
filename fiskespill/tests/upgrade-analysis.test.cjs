const assert=require('assert/strict');
const {analyze}=require('./analyze-upgrades.cjs');
const {loadGame}=require('./simulate-career.cjs');
const r=analyze({seeds:2,careerSeeds:1,days:5});
assert.ok(r.dining.some(x=>x.type==='kitchen'&&x.dailyIncomeDelta>0));
assert.ok(r.dining.some(x=>x.type==='service'&&x.dailyIncomeDelta>0));
assert.ok(r.fishingAndStorage.some(x=>x.type==='rod'),'The first rod is tested at an eligible level');
assert.ok(r.fishingAndStorage.some(x=>x.name==='Markebøtte'),'Corn-to-worm progression is measured');
const bag=r.fishingAndStorage.find(x=>x.type==='bag');
assert.equal(bag.dailyIncomeDelta,0,'Unused capacity has no invented income multiplier');
for(const row of r.fishingAndStorage){
  assert.ok(Number.isFinite(row.dailyIncomeDelta)&&row.pairs===2&&row.daysPerBranch===3);
  if(!row.signalResolved||row.dailyIncomeDelta<=0)assert.equal(row.paybackEvenings,null,'Unresolved random variation is not presented as a precise payback');
}
const {A}=loadGame(45),sample=A.createInitialState();A.beginCareer(sample);
sample.phase='restaurant';sample.xp=90;sample.level=2;sample.equipment.chairsLevel=1;sample.customerMix=Array(4).fill('lokale');
sample.dailyDemand={fishId:'laue',recipeId:'filet'};sample.inventory=[{id:'reference-meal',fishId:'abbor',name:'Abbor',quality:35,taste:50,weightKg:2,baseSaleValue:80}];
delete sample.catchLog;delete sample.messageLog;delete sample.balanceLog;
const reference={version:'fixed-test',cohorts:[Array.from({length:4},()=>JSON.parse(JSON.stringify(sample)))],mornings:[]};
const fixed=analyze({reference,includeFishing:false});
assert.ok(fixed.dining.find(x=>x.type==='service'&&x.level===1).paybackEvenings<20,'Service is worth buying in a small four-seat restaurant');
assert.ok(fixed.dining.find(x=>x.type==='comfort'&&x.level===1).paybackEvenings<26,'Even the modest four-seat menu improves on the old long payback');
console.log('One-change income comparisons, equipment gates, unused bag capacity and uncertain estimates passed');
