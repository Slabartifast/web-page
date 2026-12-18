const fs=require('fs');
const {loadGame,simulate,planMeals}=require('./simulate-career.cjs');
const clone=s=>JSON.parse(JSON.stringify(s)),mean=a=>a.length?a.reduce((n,x)=>n+x,0)/a.length:0,round=n=>+n.toFixed(2);
function collect(seeds,days){
  const cohorts=[],mornings=new Map();
  for(let i=0;i<seeds;i++){
    const samples=[];simulate({seed:1001+i,days,onMorning:(_,s)=>{if(i===0&&[5,20].includes(s.day))mornings.set(s.day,clone(s));},onService:(_,s)=>samples.push(clone(s))});cohorts.push(samples);
  }
  return {cohorts,mornings};
}
function tankReplay(A,samples,level,blankEvery){
  const s=A.createInitialState();A.beginCareer(s);s.equipment.tankLevel=level;
  let revenue=0,served=0,withoutFood=0,used=0,stored=0;
  for(const sample of samples){
    s.day=sample.day;s.phase='day';Object.assign(s.player,A.HOME);s.onBoat=false;s.dayTimeRemaining=1;
    s.equipment={...sample.equipment,tankLevel:level};s.skills={...sample.skills};
    s.dailyDemand=clone(sample.dailyDemand);s.customerMix=sample.customerMix.slice();s.customerForecastDay=s.day;
    s.inventory=blankEvery&&s.day%blankEvery===0?[]:clone(sample.inventory);
    A.endDay(s);s.restaurantPlan={};planMeals(A,s);A.runRestaurantService(s);
    const r=s.lastDaySummary;revenue+=r.revenue;served+=r.served;withoutFood+=r.withoutFood;used+=r.tankUsedKg||0;stored+=r.autoStoredKg||0;
    A.advanceToNextDay(s);
  }
  return {revenue,served,withoutFood,reputation:s.reputation,tankUsedKg:used,autoStoredKg:stored,terminalKg:A.getTankWeight(s),terminalRawValue:s.fishTank.reduce((n,f)=>n+f.baseSaleValue,0)};
}
function analyzeTank(A,cohorts){
  const results=[];
  for(const blankEvery of [0,4])for(const level of [1,2,3]){
    const pairs=cohorts.map(samples=>{const base=tankReplay(A,samples,0,blankEvery),tank=tankReplay(A,samples,level,blankEvery);return {revenue:tank.revenue-base.revenue,served:tank.served-base.served,rep:tank.reputation-base.reputation,kg:tank.tankUsedKg,terminalKg:tank.terminalKg,terminalRawValue:tank.terminalRawValue};});
    const cost=A.TANKS.slice(1,level+1).reduce((n,x)=>n+x.cost,0);
    results.push({level,capacity:A.TANKS[level].capacity,scenario:blankEvery?'En fangstløs dag av fire':'Registrerte fangster hver dag',pairs:pairs.length,days:cohorts[0].length,totalPurchaseCost:cost,extraRevenue:round(mean(pairs.map(p=>p.revenue))),netCashAfterCost:round(mean(pairs.map(p=>p.revenue))-cost),extraGuestsFed:round(mean(pairs.map(p=>p.served))),reputationDelta:round(mean(pairs.map(p=>p.rep))),tankUsedKg:round(mean(pairs.map(p=>p.kg))),terminalKg:round(mean(pairs.map(p=>p.terminalKg))),terminalRawValue:round(mean(pairs.map(p=>p.terminalRawValue)))});
  }
  return results;
}
function skillState(A,source,id,rank){
  const s=A.hydrateState(clone(source));s.skills=Object.fromEntries(Object.keys(A.SKILLS).map(k=>[k,k===id?rank:0]));
  s.skillPoints=Math.max(0,s.level-1-rank);return s;
}
function analyzeSkills(A,cohorts,mornings,seeds){
  const dining=[];
  for(const id of ['kitchen','commerce','social'])for(const rank of [0,3]){
    const changes=[];
    for(const source of cohorts.flat()){
      if(source.level<rank+2)continue;
      const base=skillState(A,source,id,rank),up=clone(base);A.spendSkillPoint(up,id);
      base.restaurantPlan={};up.restaurantPlan={};planMeals(A,base);planMeals(A,up);A.runRestaurantService(base);A.runRestaurantService(up);
      changes.push({income:up.lastDaySummary.revenue-base.lastDaySummary.revenue,base:base.lastDaySummary.revenue,rep:up.lastDaySummary.reputationChange-base.lastDaySummary.reputationChange,food:up.lastDaySummary.avgFood-base.lastDaySummary.avgFood});
    }
    if(changes.length)dining.push({id,from:rank,to:rank+1,samples:changes.length,extraIncomePerEvening:round(mean(changes.map(c=>c.income))),relativeIncomePercent:round(100*mean(changes.map(c=>c.income))/Math.max(1,mean(changes.map(c=>c.base)))),extraReputationPerEvening:round(mean(changes.map(c=>c.rep))),extraFood:round(mean(changes.map(c=>c.food)))});
  }
  const fishing=[];
  for(const id of ['casting','instincts','reeling'])for(const rank of [0,3]){
    const source=mornings.get(rank?20:5);if(!source||source.level<rank+2)continue;
    const state=skillState(A,source,id,rank),pairs=[];
    for(let i=0;i<seeds;i++){
      const options={initialState:state,seed:7001+i,days:3,allowPurchases:false,allowSkills:false,pace:'relaxed',pairedStreams:true};
      const base=simulate(options),up=simulate({...options,beforeStart:(G,s)=>G.spendSkillPoint(s,id)});
      const avg=(r,k)=>mean(r.rows.map(d=>d[k]));
      pairs.push({income:avg(up,'revenue')-avg(base,'revenue'),base:avg(base,'revenue'),catches:avg(up,'caught')-avg(base,'caught'),quality:avg(up,'avgCatchQuality')-avg(base,'avgCatchQuality'),misses:avg(up,'missedBites')-avg(base,'missedBites'),rep:up.rows.at(-1).reputation-base.rows.at(-1).reputation});
    }
    const delta=mean(pairs.map(p=>p.income)),se=Math.sqrt(pairs.reduce((n,p)=>n+(p.income-delta)**2,0)/Math.max(1,seeds-1)/seeds);
    fishing.push({id,from:rank,to:rank+1,pairs:seeds,daysPerBranch:3,pace:'relaxed',extraIncomePerDay:round(delta),standardError:round(se),relativeIncomePercent:round(100*delta/Math.max(1,mean(pairs.map(p=>p.base)))),extraCatchesPerDay:round(mean(pairs.map(p=>p.catches))),extraCatchQuality:round(mean(pairs.map(p=>p.quality))),changeInMissedBitesPerDay:round(mean(pairs.map(p=>p.misses))),threeDayReputationDelta:round(mean(pairs.map(p=>p.rep)))});
  }
  return {dining,fishing};
}
function analyze({seeds=6,skillSeeds=8,days=20,reference}={}){
  const {A}=loadGame(),data=reference?{cohorts:reference.cohorts.map(c=>c.slice(0,days)),mornings:new Map(reference.mornings)}:collect(seeds,days);
  const {cohorts,mornings}=data;
  return {version:A.BALANCE_VERSION,referenceVersion:reference?.version||A.BALANCE_VERSION,method:'Tank: same recorded fresh fish, guests and other purchases in each arm, whole-fish stock carries across nights; empty-catch stress days are explicit. Cash excludes terminal inventory, which is reported separately. Skills: one earned point, all other skills held at zero, identical dinners or paired real-fishing branches with a slower test hand. Per-cast and forecast random streams are paired to reduce chance differences.',tank:analyzeTank(A,cohorts),skills:analyzeSkills(A,cohorts,mornings,skillSeeds)};
}
module.exports={analyze,tankReplay};
if(require.main===module){
  const args=process.argv.slice(2),get=(k,f)=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)||f;
  const seeds=+get('seeds',6),skillSeeds=+get('skill-seeds',8);
  if(!Number.isInteger(seeds)||seeds<1||seeds>40||!Number.isInteger(skillSeeds)||skillSeeds<2||skillSeeds>40)throw Error('Invalid sample count');
  if(get('capture-reference','')){
    const data=collect(seeds,30),prune=s=>{const c=clone(s);for(const k of ['balanceLog','catchLog','messageLog','lastDaySummary','exploredCells'])delete c[k];return c;};
    const ref={version:loadGame().A.BALANCE_VERSION,cohorts:data.cohorts.map(c=>c.map(prune)),mornings:[...data.mornings].map(([d,s])=>[d,prune(s)])};
    fs.writeFileSync(get('capture-reference',''),JSON.stringify(ref));console.log('Saved '+seeds+' reference careers');
  }else{
    const reference=get('reference','')?JSON.parse(fs.readFileSync(get('reference',''),'utf8')):undefined;
    const start=performance.now(),r=analyze({seeds,skillSeeds,reference});r.elapsedSeconds=round((performance.now()-start)/1000);
    if(get('out',''))fs.writeFileSync(get('out',''),JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r,null,2));
  }
}
