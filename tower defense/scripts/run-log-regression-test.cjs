const assert=require('node:assert/strict');
require('./tower-defense-run-log.js');require('./tower-defense-resources.js');require('./tower-defense-combat.js');
let s={phase:'build',nextWave:0,difficultyKey:'normal',base:{hp:560},player:{hp:150},research:{},v65:{researchLevels:{food:2}},towers:[],enemies:[]};
const log=globalThis.TowerDefenseRunLog.createLog({getState:()=>s}),resources=globalThis.TowerDefenseResources.createResources({getState:()=>s,onChange:log.resources});
s.wood=26;s.stone=16;
log.action('Archer tower',()=>{assert.equal(resources.spend({wood:26,stone:16}),true);log.purchase();s.towers.push({id:1,type:'archer',hp:100});});
assert.equal(log.snapshot().purchases.length,1);assert.deepEqual(log.snapshot().purchases[0].changes,{wood:-26,stone:-16});
log.action('Rejected purchase',()=>assert.equal(resources.spend({wood:1}),false));assert.equal(log.snapshot().purchases.length,1);
const boss={type:'warlord',waveNumber:5,boss:true,hp:100,maxHp:100};s.phase='wave';s.activeWave={waveNumber:5};s.enemies=[boss];
log.spawn(boss);boss.hp=boss.maxHp=120;log.beginFrame(1);log.endFrame();
const reinforcement={type:'raider',hp:40,maxHp:40};log.spawn(reinforcement,{reason:'reinforcement',summonerType:'warlord'});
log.beginFrame(2);log.damage(boss,999,'tower:archer','tower#1');boss.hp=0;log.endFrame();
let report=log.snapshot();assert.equal(report.damage,120);assert.equal(report.actors['tower#1'].damage,120);assert.equal(report.bosses[0].hp,120);assert.equal(report.bosses[0].lifetime,3);assert.equal(report.reinforcements.count,1);assert.equal(report.reinforcements.hp,40);
s.v88={menuOpen:true};log.beginFrame(5);log.endFrame();assert.equal(log.snapshot().combatSeconds,3,'paused time counted in DPS');s.v88.menuOpen=false;
s.towers=[];log.endFrame();assert.equal(log.snapshot().lostBuildings.length,1);
s.towers=[{id:2,type:'sniper',hp:100}];log.endFrame();log.action('Remove',()=>{s.towers=[];});assert.equal(log.snapshot().soldBuildings.length,1);assert.equal(log.snapshot().lostBuildings.length,1);
s.university={id:'uni',kind:'university',hp:420};log.endFrame();log.action('Salvage',()=>{s.university=null;});assert.equal(log.snapshot().soldBuildings.length,2);assert.equal(log.snapshot().lostBuildings.length,1,'salvage recorded as destruction');
s.phase='summary';s.enemies=[];log.endFrame();assert.equal(log.snapshot().waves[0].outcome,'cleared');
for(let i=0;i<2100;i++)log.action('Research',()=>log.resources({researchResource:-5}));
report=log.snapshot();assert.equal(report.purchases.length,2101,'purchases were truncated');assert.equal(report.events.length,2000);assert.ok(report.omittedEvents>0);assert.ok(log.report().includes('Overkill excluded'));assert.equal(report.restoredResearch.levels.food,2);log.frameCost(18,16);log.frameCost(40,60);const timing=log.snapshot().performance;assert.equal(timing.meanMs,29);assert.equal(timing.stutters,1);assert.equal(timing.maxIntervalMs,60);
s={...s,phase:'build',research:{},v65:{researchLevels:{}},towers:[],enemies:[]};log.beginFrame(.1);assert.equal(log.snapshot().damage,0,'new run inherited old damage');
// Broad-phase equivalence: preserve every possible hit and original target order.
let seed=17;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
let list=Array.from({length:400},(_,id)=>({id,x:rand()*2400,y:rand()*1800,radius:5+rand()*30}));
const index=globalThis.TowerDefenseCombat.createCollisionIndex(()=>list);
for(let i=0;i<300;i++){
  const x=rand()*2400,y=rand()*1800,x1=x+rand()*120,y1=y+rand()*120,found=index.query(x,y,x1,y1);
  assert.deepEqual(found.map(e=>e.id),found.map(e=>e.id).sort((a,b)=>a-b));
  for(const e of list)if(e.x+e.radius>=x&&e.x-e.radius<=x1&&e.y+e.radius>=y&&e.y-e.radius<=y1)assert.ok(found.includes(e),'broad phase lost a possible hit');
}
assert.ok(index.stats.candidates<index.stats.fullScan*.2,'broad phase did not reduce candidate checks');
list.push({id:400,x:0,y:0,radius:5});assert.ok(index.query(0,0,1,1).some(e=>e.id===400),'same-array spawn missed');list=list.filter(e=>e.id!==400);assert.ok(!index.query(0,0,1,1).some(e=>e.id===400),'removed enemy remained indexed');
list[0].x=list[0].y=0;index.reset();assert.ok(index.query(0,0,1,1).includes(list[0]),'moving enemy missed after reset');
list=Array.from({length:100},(_,id)=>({id,x:1,y:1,radius:10}));index.reset();assert.deepEqual(index.query(0,0,2,2),list,'dense crowd fallback changed target order');
console.log('PASS run log: effective damage, boss lifetime, pause timing, purchases, losses/sales, restored levels, bounded events, fresh runs; 300 broad-phase equivalence queries');
