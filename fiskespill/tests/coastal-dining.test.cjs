const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
let seed=7613;const math=Object.create(Math);math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const c=vm.createContext({window:{},Math:math,Date,console,Image:class{}});
for(const f of ['gameState','spriteData','fishData','fishArt','maps','worldGeometry','world','shop','player','fishBehavior','fishing','restaurant','fishSchools'])vm.runInContext(fs.readFileSync('src/'+f+'.js','utf8'),c);
const A=c.window.FjordFritert,recipe=id=>A.RECIPES.find(r=>r.id===id),fish=(id,q=40,kg=4)=>({id:id+'-meal',fishId:id,name:A.FISH[id].name,quality:q,taste:50,weightKg:kg,baseSaleValue:80,qualityLabel:'Vanlig'});
const basic=A.createInitialState(),fine=A.createInitialState();fine.equipment.kitchenLevel=2;fine.skills.kitchen=3;
const poor=A.getDishFoodScore(basic,fish('mort',20),recipe('kaker')),good=A.getDishFoodScore(fine,fish('mort',80),recipe('stekt'));
assert.ok(good>poor+40,'The same starter species becomes a good raw material with quality and technique');
assert.ok(A.getDishFoodScore(basic,fish('abbor',20),recipe('stekt'))<A.getDishFoodScore(basic,fish('abbor',20),recipe('kaker'))-15);
assert.ok(A.getDishFoodScore(basic,fish('abbor',80),recipe('stekt'))>A.getDishFoodScore(basic,fish('abbor',80),recipe('kaker'))+4);
for(const [id,dish] of [['familier','kaker'],['eldre','kokt'],['matnerder','stekt']]){const bonus=A.getCustomerPreference(A.CUSTOMERS.find(c=>c.id===id),fish('abbor'),recipe(dish));assert.ok(bonus>=5&&bonus<=10);}
function service(setup=()=>{}){const s=A.createInitialState();A.beginCareer(s);s.phase='restaurant';s.inventory=[fish('abbor',45)];s.restaurantPlan={'abbor-meal':'kaker'};s.customerMix=['familier','eldre'];s.dailyDemand={fishId:'laue',recipeId:'filet',multiplier:1.12};setup(s);A.runRestaurantService(s);return s;}
const base=service(),social=service(s=>s.skills.social=1),upgraded=service(s=>{s.skills.social=1;s.skills.commerce=1;s.skills.kitchen=1;s.equipment.kitchenLevel=1;s.equipment.restaurantLevel=2;s.equipment.serviceLevel=1;s.equipment.comfortLevel=1});
const total=s=>s.lastDaySummary.revenue;
assert.ok(total(social)>total(base));assert.ok(social.lastDaySummary.reputationFactors.find(f=>f.label.startsWith('Sosial')).value>0);
for(const id of ['kitchen','chef','design','commerce','service','social'])assert.ok(upgraded.lastDaySummary.incomeFactors.find(f=>f.id===id).amount>0,id+' visibly contributes income');
for(const s of [base,social,upgraded]){const r=s.lastDaySummary;assert.equal(r.incomeFactors.reduce((n,f)=>n+f.amount,0),r.revenue);assert.equal(r.incomeItems.reduce((n,f)=>n+f.amount,0),r.revenue);assert.ok(r.reputationChange<=3.5);}
const rank=A.createInitialState();rank.skills.social=4;const fourth=A.getSkillPower(rank,'social');rank.skills.social=5;assert.ok(A.getSkillPower(rank,'social')-fourth>1.5,'Later skill points have larger effects');
const bag=A.createInitialState();A.beginCareer(bag);bag.pendingCatch=fish('gjedde',40,2.7);bag.inventory=[{...fish('mort',20,.25),id:'one'},{...fish('mort',20,.25),id:'two'},{...fish('laue',20,.15),id:'three'}];
assert.equal(A.resolvePendingCatch(bag,'keep'),false);assert.ok(A.releaseBagFish(bag,'one'));assert.ok(bag.pendingCatch);assert.equal(A.resolvePendingCatch(bag,'keep'),false);assert.ok(A.releaseBagFish(bag,'two'));assert.ok(A.resolvePendingCatch(bag,'keep'));assert.ok(A.getBagWeight(bag)<=3);
const shore=A.createInitialState();A.beginCareer(shore);shore.activeBaitId='sluk';shore.fishing.castPoint={x:2890,y:3380};shore.fishing.waterDepth=A.getWaterDepth(A.WORLD,2890,3380);
const share=(s,ids)=>{const all=A.getCastFishChoices(s,A.WORLD);return all.filter(e=>ids.includes(e.fish.id)).reduce((n,e)=>n+e.weight,0)/all.reduce((n,e)=>n+e.weight,0)};
const coastal=share(shore,['sild','hvitting']);assert.ok(coastal>.9);
const cod=share(shore,['torsk']);shore.onBoat=true;shore.equipment.rodLevel=3;shore.equipment.lineLevel=3;shore.equipment.boatLevel=1;shore.fishing.castPoint={x:3190,y:3650};shore.fishing.waterDepth=A.getWaterDepth(A.WORLD,3190,3650);assert.ok(share(shore,['torsk'])>cod*10);
const calm={hookedFishId:'mort',expectedSaleValue:2},active={hookedFishId:'mort',expectedSaleValue:500};A.startFishFight(calm,'mort');A.startFishFight(active,'mort');assert.ok(active.fishSpeed>calm.fishSpeed*1.8);
const small=A.getAmbientFishSize({id:'sild',visualWeightKg:.1},{naturalWidth:128,naturalHeight:64}),large=A.getAmbientFishSize({id:'kveite',visualWeightKg:15},{naturalWidth:128,naturalHeight:96});assert.ok(large.width>small.width*2.5);assert.ok(Math.abs(large.height/large.width-.75)<1e-10);
for(const id of ['sild','hvitting']){const data=Buffer.from(A.getFishSprite(id).split(',')[1],'base64');assert.equal(data.readUInt32BE(16),128);assert.equal(data.readUInt32BE(20),64);}
const event=A.createInitialState();A.recordBalanceEvent(event,'purchase',{type:'rod',cost:280});assert.equal(event.balanceLog[0].type,'purchase');assert.equal(event.balanceLog[0].category,'rod');
const sliver=service(s=>{s.customerMix=['lokale'];s.inventory=[{...fish('abbor',80,.305),baseSaleValue:1000}];s.equipment.wholesaleLevel=4});assert.equal(sliver.lastDaySummary.incomeItems.reduce((n,f)=>n+f.amount,0),sliver.lastDaySummary.revenue,'Even a small valuable leftover is included in accounting');
const forecast=A.createInitialState();A.beginCareer(forecast);Object.assign(forecast.player,A.HOME);A.endDay(forecast);const guests=JSON.stringify(forecast.customerMix);forecast.phase='day';forecast.dayTimeRemaining=90;A.endDay(forecast);assert.equal(JSON.stringify(forecast.customerMix),guests,'Closing and reopening cannot reroll the evening customers');
console.log(JSON.stringify({starterShorePercent:Math.round(coastal*100),poorMort:poor,excellentMort:good,baseIncome:total(base),socialIncome:total(social),upgradedIncome:total(upgraded),reputationGain:upgraded.lastDaySummary.reputationChange}));
console.log('Customer preferences, rewarding starter species, risky frying, explicit upgrade accounting, multi-fish bag release, coastal progression and value-scaled fights passed');
