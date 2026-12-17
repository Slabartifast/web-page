const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
let seed=58913;const math=Object.create(Math);math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const c=vm.createContext({window:{},Math:math,Date,console,Image:class{}});
for(const name of ['gameState','spriteData','fishData','maps','worldGeometry','world','shop','player','fishBehavior','fishingFeatures','fishing','restaurant','fishSchools'])vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),c);
const A=c.window.FjordFritert;
const state=()=>{const s=A.createInitialState();A.beginCareer(s);return s;};
function service(q=45,recipe='kaker',chairs=0,id='abbor'){
 const s=state();s.phase='restaurant';s.equipment.chairsLevel=chairs;
 s.inventory=[{id:'meal',fishId:id,name:A.getFishById(id).name,weightKg:4,quality:q,taste:50,baseSaleValue:180}];
 s.customerMix=Array.from({length:12},()=> 'lokale');s.restaurantPlan={meal:recipe};A.runRestaurantService(s);return s;
}
const poorFried=service(20,'stekt'),poorCakes=service(20,'kaker'),pike=service(20,'kaker',0,'gjedde'),goodFried=service(85,'stekt');
assert.equal(poorCakes.lastDaySummary.xpGained,poorCakes.dayStats.xpGained,'Daily XP includes milestones earned during service');
assert.ok(poorCakes.lastDaySummary.tableRevenue>poorFried.lastDaySummary.tableRevenue*2.5,'Poor fish is far more productive as cakes');
assert.ok(goodFried.lastDaySummary.tableRevenue>poorCakes.lastDaySummary.tableRevenue,'Good fried fish earns a premium');
assert.ok(pike.lastDaySummary.avgFood>poorCakes.lastDaySummary.avgFood+8,'Grandmother’s pike cakes are especially suitable');
assert.ok(pike.lastDaySummary.lines.some(l=>l.includes('Farmors gjeddekaker')));
const nightly=[0,1,2,3].map(level=>service(55,'kaker',level).lastDaySummary);
assert.equal(nightly[0].seated,2);assert.equal(nightly[1].seated,4);assert.equal(nightly[2].seated,8);
assert.ok(nightly[1].tableRevenue<600,'First chairs do not cause a thousand-krone windfall');
assert.ok(nightly[0].revenue>=130&&nightly[0].revenue<=300,'Starter evenings make gradual purchases possible');
for(const r of nightly){assert.equal(r.incomeItems.reduce((n,i)=>n+i.amount,0),r.revenue);assert.equal(r.ingredientRevenue+r.preparationRevenue+r.wholesaleRevenue,r.revenue);}
const late=state();late.player.x=2700;late.player.y=2400;late.reputation=8;A.endDay(late);
assert.equal(late.reputation,7.25);assert.equal(late.lastDaySummary.reputationChange,-.75);
const floor=state();floor.player.x=2700;floor.player.y=2400;floor.reputation=.2;A.endDay(floor);assert.equal(floor.reputation,0);assert.equal(floor.lastDaySummary.reputationFactors[0].value,-.2);
const shops=state();shops.money=100000;shops.xp=10000;shops.level=11;shops.player.x=3150;shops.player.y=3285;shops.ui.shopBuildingId='builder';shops.devFreeUpgrades=true;
assert.equal(A.purchaseItem(shops,'rod').ok,false);assert.equal(A.purchaseItem(shops,'boat').ok,true);
shops.player.x=2150;shops.player.y=2985;shops.ui.shopBuildingId='tackle';assert.equal(A.purchaseItem(shops,'boat').ok,false);assert.equal(A.purchaseItem(shops,'rod').ok,true);
shops.player.x=2640;shops.player.y=2985;shops.ui.shopBuildingId='bait';assert.equal(A.purchaseItem(shops,'bait','sluk').ok,true);
assert.equal(A.purchaseItem(shops,'bait','mark').ok,true,'Worms must now be purchased');
shops.ui.activePanel='equipment';assert.equal(A.setActiveBait(shops,'sluk'),true);assert.equal(A.setActiveBait(shops,'sild'),false);shops.fishing.mode='waiting';assert.equal(A.setActiveBait(shops,'mark'),false);
assert.equal(A.retrieveFishingLine(shops),true);assert.equal(shops.fishing.mode,'idle');assert.equal(A.setActiveBait(shops,'mark'),true);
shops.fishing.mode='reeling';assert.equal(A.retrieveFishingLine(shops),false,'Active fights cannot be bypassed through equipment');shops.fishing.mode='idle';
assert.ok(A.TANKS[1].cost>0);assert.equal(A.BAITS.sluk.name,'Norskesilden');
const fishing=state();fishing.fishing.castPoint={x:2890,y:3380};fishing.fishing.waterDepth=A.getWaterDepth(A.WORLD,2890,3380);
const rate=id=>{fishing.activeBaitId=id;return A.getBaitHabitatRate(fishing);};
assert.ok(rate('mark')<rate('sluk')/40);assert.ok(rate('spinner')<rate('sluk')/5);assert.ok(rate('mark')>0);
fishing.fishing.castPoint={x:1400,y:550};fishing.fishing.waterDepth=A.getWaterDepth(A.WORLD,1400,550);fishing.activeBaitId='mark';
assert.equal(A.getBaitHabitatRate(fishing),1);
function biteTrials(point,bait,moving){let bites=0;for(let trial=0;trial<300;trial++){
 const s=state();s.activeBaitId=bait;s.fishing.mode='waiting';s.fishing.castPoint=point;
 s.fishing.waterDepth=A.getWaterDepth(A.WORLD,point.x,point.y);s.fishing.waitTime=2;
 for(let step=0;step<300&&s.fishing.mode==='waiting';step++){
   if(moving)s.fishing.jigTimer=1;A.updateFishing(s,{},.1,A.WORLD);
 }
 if(s.fishing.mode==='bite')bites++;
}return bites/300;}
const biteRates={seaWorm:biteTrials({x:2890,y:3380},'mark',false),seaShrimp:biteTrials({x:2890,y:3380},'reke',false),seaSpinner:biteTrials({x:2890,y:3380},'spinner',true),freshSpinner:biteTrials({x:800,y:2450},'spinner',true)};
assert.ok(biteRates.seaShrimp>biteRates.seaWorm*5,'Actual waiting state, not only a modifier, makes marine worms ineffective');
assert.ok(biteRates.freshSpinner>biteRates.seaSpinner*1.5);
function distribution(s,id,n=10000){const catches=Array.from({length:n},()=>A.buildFishingCatch(s,A.WORLD,.8,.8,.6,id));const weights=catches.map(f=>f.weightKg).sort((a,b)=>a-b);return {median:weights[n/2],p90:weights[Math.floor(n*.9)],over2:catches.filter(f=>f.weightKg>2).length/n,top:catches.filter(f=>f.quality>=80).length/n,meanQuality:catches.reduce((n,f)=>n+f.quality,0)/n};}
const char=distribution(fishing,'roye');assert.ok(char.p90<1.1);assert.ok(char.over2<.005);assert.ok(char.meanQuality<45);assert.ok(char.top<.01);
fishing.fishing.castPoint={x:4100,y:3800};fishing.fishing.waterDepth=A.getWaterDepth(A.WORLD,4100,3800);fishing.onBoat=true;fishing.equipment.rodLevel=5;fishing.equipment.lineLevel=4;fishing.skills.reeling=5;fishing.activeBaitId='sild';
const offshore=distribution(fishing,'kveite',1000);assert.ok(offshore.p90>20);assert.ok(offshore.meanQuality>char.meanQuality+8);
const earned=state();earned.stats.totalCaught=1;A.syncQuests(earned);const money=earned.money;A.syncQuests(earned);assert.equal(earned.money,money);assert.ok(earned.achievements.some(e=>e.id==='first_catch'));assert.ok(A.ACHIEVEMENTS.length>=25);assert.ok(!A.QUESTS.some(q=>q.type==='boatLevel'||q.rewardMoney>25));
const historic=JSON.parse(JSON.stringify(earned));historic.achievements=[];historic.stats.totalCaught=100;const loaded=A.hydrateState(historic);assert.equal(loaded.money,historic.money,'Loading an old career does not issue retroactive cash rewards');
const edge=state();edge.onBoat=true;edge.player.x=4600;edge.player.y=3500;A.revealWorld(edge);assert.ok(edge.achievements.some(e=>e.id==='sea_edge'));
for(let i=0;i<805;i++)A.recordBalanceEvent(earned,'sample',{i});assert.equal(earned.balanceLog.length,800);assert.ok(earned.balanceDiscarded>=5);const exported=JSON.parse(A.exportBalanceLog(earned));assert.equal(exported.events.length,800);assert.equal(exported.version,A.BALANCE_VERSION);
assert.ok(earned.catchLog.includes('Kom hjem med dagens fangst innen kl 18'));
console.log(JSON.stringify({mealTableKr:{poorFried:poorFried.lastDaySummary.tableRevenue,poorCakes:poorCakes.lastDaySummary.tableRevenue,pikeCakes:pike.lastDaySummary.tableRevenue,goodFried:goodFried.lastDaySummary.tableRevenue},seating:nightly.map(r=>({seated:r.seated,revenue:r.revenue})),thirtySecondBiteRates:biteRates,starterChar:char,offshoreHalibut:offshore},null,2));
console.log('Bait habitat, recipes, bounded progression, shop isolation, migration, achievements and copyable telemetry passed');
