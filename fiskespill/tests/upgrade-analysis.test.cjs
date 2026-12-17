const assert=require('assert/strict');
const {analyze}=require('./analyze-upgrades.cjs');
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
console.log('One-change income comparisons, equipment gates, unused bag capacity and uncertain estimates passed');
