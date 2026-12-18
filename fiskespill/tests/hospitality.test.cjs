const assert=require('assert/strict');
const {loadGame,simulate}=require('./simulate-career.cjs');
const {tankReplay}=require('./analyze-tank-skills.cjs');
const {A}=loadGame(918);
const fish=(id,kg,q=35)=>({id,fishId:'abbor',name:'Abbor',quality:q,taste:50,qualityLabel:'Vanlig',weightKg:kg,baseSaleValue:40*kg});
function dinner(setup=()=>{}){const s=A.createInitialState();A.beginCareer(s);s.phase='restaurant';s.dailyDemand={fishId:'laue',recipeId:'filet',multiplier:1.12};s.customerMix=Array(4).fill('lokale');s.equipment.chairsLevel=1;s.inventory=[fish('meal',2)];s.restaurantPlan={meal:'kaker'};setup(s);assert.equal(A.runRestaurantService(s),true);return s;}
const base=dinner(),comfort=dinner(s=>s.equipment.comfortLevel=1),service=dinner(s=>s.equipment.serviceLevel=1),service2=dinner(s=>s.equipment.serviceLevel=2);
assert.ok(comfort.lastDaySummary.revenue>base.lastDaySummary.revenue*1.07);
assert.ok(service.lastDaySummary.revenue>base.lastDaySummary.revenue*1.08);
assert.ok(service2.lastDaySummary.revenue-service.lastDaySummary.revenue>service.lastDaySummary.revenue-base.lastDaySummary.revenue);
assert.equal(comfort.lastDaySummary.avgFood,base.lastDaySummary.avgFood,'Comfort does not create raw-material quality');
assert.equal(service.equipment.chairsLevel,base.equipment.chairsLevel,'One seating, same seat count');
for(const s of [comfort,service,service2]){const r=s.lastDaySummary;assert.equal(r.incomeFactors.reduce((n,x)=>n+x.amount,0),r.revenue);assert.equal(r.incomeItems.reduce((n,x)=>n+x.amount,0),r.revenue);}
const q={before:10,served:2,baseFood:45,preference:2,ambience:0,host:0,social:0,socialLevel:0,turnedAway:5,withoutFood:0};
const plain=A.calculateRestaurantReputation(q),cared=A.calculateRestaurantReputation({...q,queueCare:.3});
assert.ok(cared.appliedChange>plain.appliedChange);assert.ok(cared.factors.find(f=>f.label.includes('avvist')).value<0,'Queue care never makes rejection a reward');
const bank=dinner(s=>{s.equipment.tankLevel=1;s.inventory=[fish('served',1.2,50),fish('whole',1.5,20),fish('too-big',6,10)];s.restaurantPlan={'served':'kaker',whole:'kaker','too-big':'kaker'};});
assert.equal(bank.fishTank.length,1);assert.equal(bank.fishTank[0].id,'whole');assert.equal(bank.fishTank[0].weightKg,1.5);
assert.ok(Math.abs(bank.lastDaySummary.servedKg+bank.lastDaySummary.wholesaleKg+A.getTankWeight(bank)-8.7)<1e-8,'Every gram is served, sold or stored once');
assert.equal(bank.lastDaySummary.soldCount,2);assert.equal(bank.stats.totalSold,2,'Automatic storage is not a sale or extra sale XP');
const partial=dinner(s=>{s.equipment.tankLevel=1;s.inventory=[fish('partial',2,50)];s.restaurantPlan={partial:'kaker'};});
assert.equal(partial.fishTank.length,0,'A partially served fish cannot return alive');
const savedXp=bank.xp,savedSold=bank.stats.totalSold;
bank.phase='restaurant';bank.inventory=[];bank.customerMix=[];bank.restaurantPlan={};assert.ok(A.runRestaurantService(bank));
assert.equal(bank.xp,savedXp);assert.equal(bank.stats.totalSold,savedSold);assert.equal(A.getTankWeight(bank),1.5,'Restoring a held fish does not duplicate XP or kg');
A.advanceToNextDay(bank);bank.customerMix=['lokale','lokale'];bank.customerForecastDay=bank.day;bank.phase='day';Object.assign(bank.player,A.HOME);bank.dayTimeRemaining=1;
assert.ok(A.endDay(bank));assert.notEqual(A.getRestaurantChoice(bank,bank.fishTank[0],'tank'),'tank','A short day suggests dinner from tank stock');
assert.ok(A.runRestaurantService(bank));assert.ok(bank.lastDaySummary.tankUsedKg>.5);assert.equal(bank.lastDaySummary.served,2);
const sell=A.createInitialState();A.beginCareer(sell);sell.phase='restaurant';sell.equipment.tankLevel=1;sell.fishTank=[fish('sell-me',1)];sell.customerMix=[];
assert.ok(A.setRestaurantChoice(sell,'sell-me','grossist'));assert.ok(A.runRestaurantService(sell));assert.equal(sell.fishTank.length,0);assert.ok(sell.lastDaySummary.wholesaleRevenue>0);
const empty=dinner(s=>{s.inventory=[];s.equipment.comfortLevel=3;s.equipment.serviceLevel=2;});assert.equal(empty.lastDaySummary.revenue,0);
const gain=A.gainXp,serviceXp=[];
A.gainXp=(s,n,message)=>{if(message?.startsWith('Kveldssalg'))serviceXp.push(n);return gain(s,n,message);};
const regular=dinner(),expensive=dinner(s=>s.skills.commerce=5);A.gainXp=gain;
assert.ok(expensive.lastDaySummary.revenue>regular.lastDaySummary.revenue);
assert.equal(serviceXp[0],serviceXp[1],'Price bonuses do not generate extra skill XP for the same work');
// Same observed food/guests, one poor day: stock bridges the gap without new fish.
const samples=Array.from({length:6},(_,i)=>{const s=A.createInitialState();s.day=i+1;s.equipment.chairsLevel=1;s.customerMix=Array(3).fill('lokale');s.inventory=[fish('fresh-'+i,.9,50),fish('reserve-'+i,.9,20)];return s;});
const noTank=tankReplay(A,samples,0,3),tank=tankReplay(A,samples,1,3);
assert.ok(tank.revenue>noTank.revenue&&tank.served>noTank.served);assert.ok(tank.tankUsedKg>0);
for(const strategy of ['bottleneck','random','fishing']){
  const a=simulate({seed:313,days:4,strategy}),b=simulate({seed:313,days:4,strategy});assert.equal(JSON.stringify(a.rows),JSON.stringify(b.rows));assert.ok(a.rows.every(r=>r.money>=0));
}
for(const skillStrategy of ['random','fishing','restaurant','none']){
  const r=simulate({seed:919,days:3,skillStrategy});assert.ok(Object.values(r.skills).every(n=>n>=0&&n<=5));
  if(skillStrategy==='none')assert.ok(Object.values(r.skills).every(n=>n===0));
}
console.log(JSON.stringify({base:base.lastDaySummary.revenue,comfort:comfort.lastDaySummary.revenue,service:service.lastDaySummary.revenue,tankExtraMeals:tank.served-noTank.served}));
console.log('Useful hospitality, bounded queue care, whole-fish stock, mass conservation, no sale-XP duplication, stock suggestions and purchase strategies passed');
