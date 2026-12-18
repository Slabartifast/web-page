// Marginal income, not correlation between rich careers and expensive gear.
// Dining: identical fish/guests. Fishing: paired seeded three-day branches.
const fs=require('fs');
const {loadGame,simulate,planMeals}=require('./simulate-career.cjs');
const categories={rod:'RODS',reel:'REELS',line:'LINES',bag:'BAGS',boat:'BOATS',tank:'TANKS',kitchen:'KITCHENS',chairs:'CHAIRS',comfort:'COMFORTS',service:'SERVICE_UPGRADES',wholesale:'WHOLESALE',restaurant:'RESTAURANT_UPGRADES'};
const clone=s=>JSON.parse(JSON.stringify(s)),mean=a=>a.length?a.reduce((n,x)=>n+x,0)/a.length:0;
const round=n=>+n.toFixed(2);
function next(A,s,type,id){return type==='bait'?A.BAITS[id]:A[categories[type]].find(i=>i.level===s.equipment[type+'Level']+1);}
function buy(A,s,type,id){
  const item=next(A,s,type,id);if(!item||s.level<A.getUpgradeRequiredLevel(type,item.level||1))return false;
  // The analysis asks what happens IF this saving goal is bought. Financing is
  // excluded from income, but the normal price/level/purchase code is retained.
  s.money=Math.max(s.money,item.cost);const phase=s.phase;s.phase='summary';
  const r=A.purchaseItem(s,type,id);s.phase=phase;if(!r.ok)throw Error(r.message);return item;
}
function analyze({seeds=12,careerSeeds=4,days=30,includeFishing=true,reference}={}){
  const {A}=loadGame(),groups=new Map(),morning=new Map();
  const dining=['chairs','kitchen','restaurant','comfort','service','wholesale','tank'];
  function inspect(source){
    const original=A.hydrateState(clone(source)),base=clone(original);base.restaurantPlan={};planMeals(A,base);A.runRestaurantService(base);const b=base.lastDaySummary;
    for(const type of dining){
      const upgraded=clone(original),item=buy(A,upgraded,type);if(!item)continue;
      upgraded.restaurantPlan={};planMeals(A,upgraded);A.runRestaurantService(upgraded);const u=upgraded.lastDaySummary;
      const key=type+':'+item.level;if(!groups.has(key))groups.set(key,{type,name:item.name,level:item.level,cost:item.cost,rows:[]});
      groups.get(key).rows.push({day:original.day,delta:u.revenue-b.revenue,base:b.revenue,binding:b.turnedAway>0,rep:u.reputationChange-b.reputationChange,wholesale:b.wholesaleRevenue});
    }
  }
  if(reference){
    for(const source of reference.cohorts.flat())inspect(source);
    for(const [day,state] of reference.mornings)morning.set(day,state);
  }else for(let i=0;i<careerSeeds;i++)simulate({seed:1001+i,days,onMorning:(_,s)=>{
    if(i===0&&[1,2,5,10,20].includes(s.day))morning.set(s.day,clone(s));
  },onService:(_,source)=>inspect(source)});
  const diningResults=[...groups.values()].filter(g=>g.rows.length>=4).map(g=>{
    const delta=mean(g.rows.map(r=>r.delta)),bound=g.rows.filter(r=>r.binding);
    return {type:g.type,name:g.name,level:g.level,cost:g.cost,samples:g.rows.length,meanDay:round(mean(g.rows.map(r=>r.day))),baselineIncome:round(mean(g.rows.map(r=>r.base))),dailyIncomeDelta:round(delta),paybackEvenings:delta>0?round(g.cost/delta):null,
      whenFullSamples:bound.length,whenFullIncomeDelta:bound.length?round(mean(bound.map(r=>r.delta))):null,
      dailyReputationDelta:round(mean(g.rows.map(r=>r.rep)))};
  }).sort((a,b)=>(a.paybackEvenings??Infinity)-(b.paybackEvenings??Infinity));
  const branches=[];
  const cases=[
    {day:1,type:'bait',id:'mark'},{day:2,type:'rod'},
    ...['reel','line','bag'].map(type=>({day:5,type})),
    {day:5,type:'bait',id:'spinner'},
    ...['rod','reel','line','bag','tank'].map(type=>({day:20,type})),
    {day:20,type:'bag',smallBag:true},
    {day:20,type:'boat',coastal:true},
  ];
  for(const config of includeFishing?cases:[]){
    if(!morning.has(config.day))continue;
    const state=clone(morning.get(config.day));
    if(config.smallBag)state.equipment.bagLevel=1;
    if(config.coastal){state.equipment.boatLevel=0;state.ownedBaits.sluk=true;state.activeBaitId='sluk';}
    if(config.type==='bait'&&state.ownedBaits[config.id])continue;
    const item=next(A,state,config.type,config.id);if(!item||state.level<A.getUpgradeRequiredLevel(config.type,item.level||1))continue;
    const deltas=[],baseIncomes=[],repDeltas=[],catchDeltas=[];
    for(let i=0;i<seeds;i++){
      const options={seed:4001+i,days:3,initialState:state,allowPurchases:false,allowSkills:false,preferSea:!!config.coastal};
      const base=simulate(options),upgraded=simulate({...options,beforeStart:(G,s)=>buy(G,s,config.type,config.id)});
      const income=r=>mean(r.rows.map(d=>d.revenue));deltas.push(income(upgraded)-income(base));baseIncomes.push(income(base));
      repDeltas.push(upgraded.rows.at(-1).reputation-base.rows.at(-1).reputation);
      catchDeltas.push(mean(upgraded.rows.map(d=>d.caught))-mean(base.rows.map(d=>d.caught)));
    }
    const delta=mean(deltas),sorted=deltas.slice().sort((a,b)=>a-b),p=x=>round(sorted[Math.min(sorted.length-1,Math.floor(sorted.length*x))]);
    const standardError=Math.sqrt(deltas.reduce((n,x)=>n+(x-delta)**2,0)/Math.max(1,seeds-1)/seeds);
    const resolved=Math.abs(delta)>2*standardError;
    branches.push({type:config.type,name:item.name,level:item.level,cost:item.cost,startDay:config.day,context:config.coastal?'Kyst med Norskesilden: brygge mot robåt':config.smallBag?'Samme modne karriere, men fortsatt 3 kg bag':'Samme karrierestart, ingen andre kjøp eller nye ferdigheter',pairs:seeds,daysPerBranch:3,baselineIncome:round(mean(baseIncomes)),dailyIncomeDelta:round(delta),standardError:round(standardError),signalResolved:resolved,paybackEvenings:resolved&&delta>0?round(item.cost/delta):null,positivePairs:deltas.filter(n=>n>0).length,p10:p(.1),p90:p(.9),dailyCatchDelta:round(mean(catchDeltas)),threeDayReputationDelta:round(mean(repDeltas))});
  }
  return {version:A.BALANCE_VERSION,method:'Dining: identical catches and customers from real simulated careers, one next upgrade, recipe choices re-optimized. Fishing/storage: paired three-day careers, same seed and starting state, only one purchase; no subsequent buying or skill spending. Payback is price / measured daily income delta and excludes future reputation-led demand.',dining:diningResults,fishingAndStorage:branches};
}
module.exports={analyze};
if(require.main===module){
  const args=process.argv.slice(2),get=(key,fallback)=>args.find(s=>s.startsWith('--'+key+'='))?.split('=')[1]||fallback;
  const seeds=+get('seeds',12);if(!Number.isInteger(seeds)||seeds<2||seeds>100)throw Error('Use --seeds=2..100');
  const reference=get('reference','')?JSON.parse(fs.readFileSync(get('reference',''),'utf8')):undefined;
  const start=performance.now(),report=analyze({seeds,includeFishing:!args.includes('--dining-only'),reference});report.elapsedSeconds=round((performance.now()-start)/1000);
  if(get('out',''))fs.writeFileSync(get('out',''),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
}
