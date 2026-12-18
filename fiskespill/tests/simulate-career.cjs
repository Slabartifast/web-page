// Headless career benchmark. Uses the game's purchases, fishing, XP and service,
// not a second copy of their formulas. No browser, rendering or real-time waits.
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const baselineArg=process.argv.find(a=>a.startsWith('--baseline='));
const sourceOverrides=baselineArg?JSON.parse(fs.readFileSync(baselineArg.slice(11),'utf8')):{};
const scripts=['gameState','spriteData','fishData','maps','worldGeometry','world','shop','legacy','player','fishBehavior','fishingFeatures','fishing','restaurant','fishSchools']
  .map(f=>new vm.Script(sourceOverrides[f]??fs.readFileSync(path.join(root,'src',f+'.js'),'utf8'),{filename:f+'.js'}));
function makeRandom(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function loadGame(seed=1){
  let n=seed>>>0,clock=(seed>>>0)*1000000;const math=Object.create(Math);
  math.random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  const c=vm.createContext({window:{},Math:math,Date:{now:()=>++clock},console,Image:class{}});
  scripts.forEach(s=>s.runInContext(c));return {A:c.window.FjordFritert,random:math.random,resetRandom:seed=>{n=seed>>>0;}};
}
const categories={rod:'RODS',reel:'REELS',line:'LINES',bag:'BAGS',boat:'BOATS',tank:'TANKS',kitchen:'KITCHENS',chairs:'CHAIRS',comfort:'COMFORTS',service:'SERVICE_UPGRADES',wholesale:'WHOLESALE',restaurant:'RESTAURANT_UPGRADES'};
const shopFor=t=>t==='bait'?'bait':t==='boat'?'builder':['rod','reel','line','bag'].includes(t)?'tackle':'workshop';
const distance=points=>points.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
// Walking detours follow the paths/bridges. Boat time uses actual boat speed.
const sites={
  pond:{p:[1870,2330],face:[-1,0],route:[[2400,3000],[2510,3000],[2510,2330],[1870,2330]]},
  river:{p:[1780,1850],face:[-1,0],route:[[2400,3000],[2510,2330],[2100,2100],[1800,1965],[1780,1850]]},
  mountain:{p:[1200,1045],face:[0,-1],route:[[2400,3000],[2510,2330],[2100,1965],[1440,1965],[1180,1760],[820,1570],[450,1480],[450,1265],[950,1265],[1200,1045]]},
  coast:{p:[2890,3430],face:[0,1],route:[[2400,3000],[2800,3000],[2890,3270],[2890,3430]]},
  boat:{p:[3260,3670],face:[1,0],route:[[2400,3000],[2800,3000],[2890,3315]],boatDistance:Math.hypot(3260-3040,3670-3450)},
};
function nextGoal(A,s,history,strategy='bottleneck',policyRandom=()=>.5){
  const last=history.at(-1),available=[];
  function add(type,score,reason,id){
    const item=type==='bait'?A.BAITS[id]:A[categories[type]].find(x=>x.level===s.equipment[type+'Level']+1);
    if(!item||type==='bait'&&s.ownedBaits[id]||s.level<A.getUpgradeRequiredLevel(type,item.level||1))return;
    const dailyIncome=Math.max(100,last?.revenue||100);
    const wait=Math.max(1,item.cost/dailyIncome);
    available.push({type,id,item,score:score/Math.pow(wait,.65),reason});
  }
  const cap=2+A.CHAIRS[s.equipment.chairsLevel].seats;
  const recent=history.slice(-3),rejected=recent.some(r=>r.arrivals>cap),hungry=recent.some(r=>r.withoutFood>0);
  add('bait',!s.ownedBaits.mark?120:0,'oftere napp og bedre råvare','mark');
  add('bait',s.ownedBaits.mark?55:0,'nye ferskvannsarter','spinner');
  add('chairs',rejected&&!hungry?180:cap<3?65:8,'kunder avvist ved døra');
  add('bag',last?.discardedKg>.2?170:2,'fangst får ikke plass');
  add('kitchen',last?.food<50?75:30,'bedre mat til gjestene');
  add('rod',hungry?100:68,'råvarekvalitet og kastelengde');
  add('reel',last?.lost>1?115:40,'lettere fiskekamper');
  add('line',last?.lost>1?65:35,'større fisk og råvarekvalitet');
  add('comfort',last?.served>=3&&last?.food>=35?48:24,'bedre vertskap');add('restaurant',30,'lokale og salgspris');
  add('service',last?.served>=4?60:rejected?40:20,'servering og køomsorg');add('wholesale',last?.wholesale>15?50:5,'overskuddsfisk');
  add('boat',s.equipment.rodLevel>=3&&s.equipment.bagLevel>=2?48:0,'større fisk på dypere vann');
  add('bait',s.equipment.boatLevel>0?150:1,'agn til båttur','sluk');
  for(const id of ['reke','sild','pilk'])add('bait',s.equipment.boatLevel?3:0,'alternativt agn',id);
  add('tank',hungry&&recent.some(r=>r.wholesale>0)?85:last?.wholesale>15?55:last?.wholesale>0?25:3,'lager til ujevne fangstdager');
  if(strategy==='random'){
    const affordable=available.filter(g=>g.item.cost<=s.money),pool=affordable.length?affordable:available;
    return pool[Math.floor(policyRandom()*pool.length)];
  }
  if(strategy==='fishing')for(const g of available)g.score*=['rod','reel','line','bag','boat','bait'].includes(g.type)?2.3:.55;
  // A bottleneck is a savings goal, not a reason to buy every cheap distraction.
  return available.filter(g=>g.score>0).sort((a,b)=>b.score-a.score||a.item.cost-b.item.cost)[0];
}
function planMeals(A,s){
  // V6 preserves unprepared whole fish automatically after guest service.
  if(A.autoStoreUnservedFish){for(const {fish} of A.getRestaurantCandidates(s)){const r=A.getSuggestedRecipe(s,fish);A.setRestaurantChoice(s,fish.id,r.id);}return;}
  const recipes=A.getAvailableRecipes(s);let preparedKg=0,tankKg=0;
  const plannedCustomers=s.customerMix.slice(0,2+A.CHAIRS[s.equipment.chairsLevel].seats);
  const neededKg=plannedCustomers.reduce((n,id)=>n+A.CUSTOMERS.find(c=>c.id===id).appetite,0);
  for(const {fish} of A.getRestaurantCandidates(s).sort((a,b)=>b.fish.quality-a.fish.quality)){
    if(preparedKg>=neededKg&&tankKg+fish.weightKg<=A.getTankCapacity(s)){A.setRestaurantChoice(s,fish.id,'tank');tankKg+=fish.weightKg;continue;}
    const score=r=>A.getDishFoodScore(s,fish,r)+s.customerMix.reduce((n,id)=>n+A.getCustomerPreference(A.CUSTOMERS.find(c=>c.id===id),fish,r),0)/Math.max(1,s.customerMix.length);
    const best=recipes.slice().sort((a,b)=>score(b)-score(a))[0];A.setRestaurantChoice(s,fish.id,best.id);preparedKg+=fish.weightKg;
  }
}
function simulate({seed=1,days=30,pace='normal',dt=1/30,tune,includeLog=false,initialState,
  allowPurchases=true,allowSkills=true,onMorning,onService,preferSea=false,beforeStart,
  strategy='bottleneck',skillStrategy='balanced',quietEvery=0,pairedStreams=false}={}){
  const {A,random,resetRandom}=loadGame(seed);if(tune)tune(A);
  const s=initialState?A.hydrateState(JSON.parse(JSON.stringify(initialState))):A.createInitialState();
  if(!initialState)A.beginCareer(s);if(beforeStart)beforeStart(A,s);
  const rows=[],purchases=[],policyRandom=makeRandom(seed^0x91a735fb);let skillIndex=0;
  const skillOrders={balanced:['casting','kitchen','commerce','reeling','social','instincts','kitchen','reeling','commerce','social'],fishing:['casting','reeling','instincts'],restaurant:['kitchen','commerce','social']};
  const skillOrder=skillOrders[skillStrategy]||skillOrders.balanced;
  let totalTicks=0;
  for(let step=0;step<days;step++){
    const day=s.day;if(onMorning)onMorning(A,s);
    const stream=tag=>{if(pairedStreams)resetRandom((seed+Math.imul(day,100003)+Math.imul(tag,9091))>>>0);};stream(0);
    while(allowSkills&&skillStrategy!=='none'&&s.skillPoints>0){
      const ids=Object.keys(A.SKILLS).filter(id=>A.getSkillLevel(s,id)<5);if(!ids.length)break;
      let id=skillStrategy==='random'?ids[Math.floor(policyRandom()*ids.length)]:skillOrder[skillIndex++%skillOrder.length];
      if(!ids.includes(id)){if(skillOrder.every(x=>!ids.includes(x)))id=ids[0];else continue;}
      A.spendSkillPoint(s,id);
    }
    let goal=nextGoal(A,s,rows,strategy,policyRandom),shopping=0;const bought=[];
    while(allowPurchases&&goal&&s.money>=goal.item.cost){
      const building=A.BUILDINGS.find(b=>b.id===shopFor(goal.type));
      Object.assign(s.player,{x:building.x,y:building.y+85});s.ui.shopBuildingId=building.id;
      const result=A.purchaseItem(s,goal.type,goal.id);if(!result.ok)throw Error(result.message);
      const purchase={day,type:goal.type,name:goal.item.name,cost:goal.item.cost,level:goal.item.level,fisherLevel:s.level,reason:goal.reason};bought.push(purchase);purchases.push(purchase);
      shopping+=2*Math.hypot(building.x-A.HOME.x,building.y+85-A.HOME.y)/165+3;
      goal=nextGoal(A,s,rows,strategy,policyRandom);
    }
    const siteId=s.equipment.boatLevel&&s.ownedBaits.sluk?'boat':preferSea&&s.ownedBaits.sluk?'coast':s.ownedBaits.spinner?(day%4===0?'mountain':'river'):'pond';
    const site=sites[siteId];s.onBoat=siteId==='boat';
    s.activeBaitId=['boat','coast'].includes(siteId)?'sluk':s.ownedBaits.spinner?'spinner':s.ownedBaits.mark?'mark':'mais';
    Object.assign(s.player,{x:site.p[0],y:site.p[1],facingX:site.face[0],facingY:site.face[1]});
    if(!A.canOccupyPoint(A.WORLD,s,s.player.x,s.player.y))throw Error('Invalid fishing position '+siteId);
    const travel=2*distance(site.route)/165+(site.boatDistance?2*site.boatDistance/A.getBoatSpeed(s.equipment.boatLevel):0);
    // Exploration, lining up casts, reading feedback and small navigation errors.
    const overhead=pace==='relaxed'?55:pace==='efficient'?12:35;
    let remaining=quietEvery&&day%quietEvery===0?0:180-travel-shopping-overhead,casts=0,lost=0,discardedKg=0,fishSeconds=0;
    const tick=(seconds,input={})=>{A.updateFishing(s,input,seconds,A.WORLD);remaining-=seconds;fishSeconds+=seconds;s.dayTimeRemaining=Math.max(0,remaining+travel/2);totalTicks++;};
    while(remaining>18){
      casts++;s.fishing=A.createEmptyFishingState();
      stream(casts*10);
      const power=.75+random()*.24;
      const aims=[.5,.45,.55,.35,.65].filter(a=>A.getCastContext(s,A.WORLD,power,a).ok);
      if(!aims.length)throw Error('No legal cast '+siteId);
      if(!A.beginFishingCharge(s,A.WORLD))throw Error('Cannot charge');
      tick(.6);s.fishing.castPower=power;
      A.handleFishingInput(s,A.WORLD,{interactPressed:true});tick(.25);s.fishing.aim=aims[0];
      A.handleFishingInput(s,A.WORLD,{interactPressed:true});
      // Delayed reactions can be rescued by a longer bite window. The old
      // fixed "miss" coin flip incorrectly made that part of instincts useless.
      const biteDelay=.25-Math.log(Math.max(.0001,1-random()))*(pace==='relaxed'?.65:pace==='efficient'?.25:.4);
      const hookOffset=(random()-.5)*(pace==='relaxed'?.38:pace==='efficient'?.12:.25);
      let elapsed=0,held=false,nextDecision=0;
      while(s.fishing.mode!=='idle'&&!s.pendingCatch&&remaining>3&&elapsed<45){
        const f=s.fishing,step=f.mode==='reeling'?dt:.1;
        if(f.mode==='waiting'&&['spinner','sluk','pilk'].includes(s.activeBaitId)&&f.jigCooldown<=0&&Math.floor(elapsed*10)%12===0)A.jigFishingLine(s,A.WORLD);
        if(f.mode==='bite'&&f.timer<f.biteWindow-biteDelay){stream(casts*10+1);A.handleFishingInput(s,A.WORLD,{interactPressed:true});}
        if(f.mode==='hooking'&&Math.abs(f.hookMarker-Math.max(.04,Math.min(.96,f.hookCenter+hookOffset)))<.035){stream(casts*10+2);A.handleFishingInput(s,A.WORLD,{interactPressed:true});}
        if(f.mode==='reeling'&&elapsed>=nextDecision){held=f.marker+f.markerVelocity*.18>f.fishPosition+Math.sin(elapsed*2+seed)*.04;nextDecision=elapsed+.13;}
        tick(step,{interactHeld:held});elapsed+=step;
      }
      if(s.pendingCatch){
        const fish=s.pendingCatch;
        if(A.getBagWeight(s)+fish.weightKg>A.getBagCapacity(s)){
          const inferior=s.inventory.slice().sort((a,b)=>a.quality-b.quality);
          while(inferior.length&&A.getBagWeight(s)+fish.weightKg>A.getBagCapacity(s)&&inferior[0].quality<fish.quality){const old=inferior.shift();discardedKg+=old.weightKg;A.releaseBagFish(s,old.id);}
        }
        if(!A.resolvePendingCatch(s,'keep')){discardedKg+=fish.weightKg;A.resolvePendingCatch(s,'release');}
      }else lost++;
      s.fishing=A.createEmptyFishingState();const pause=pace==='efficient'?2:pace==='relaxed'?10:6;remaining-=pause;
    }
    Object.assign(s.player,A.HOME);s.onBoat=false;s.dayTimeRemaining=Math.max(.1,remaining);stream(9991);A.endDay(s);
    planMeals(A,s);if(onService)onService(A,s);
    A.runRestaurantService(s);const r=s.lastDaySummary;
    const quality=r.catches.length?r.catches.reduce((n,f)=>n+f.quality,0)/r.catches.length:0;
    const misses=type=>s.balanceLog.filter(e=>e.day===day&&e.type===type).length;
    rows.push({day,site:siteId,casts,caught:r.caughtCount,lost,fishSeconds:+fishSeconds.toFixed(1),travelSeconds:+travel.toFixed(1),discardedKg:+discardedKg.toFixed(2),food:r.avgFood,revenue:r.revenue,wholesale:r.wholesaleRevenue,arrivals:r.arrivals,served:r.served,turnedAway:r.turnedAway,withoutFood:r.withoutFood,repGain:+r.reputationChange.toFixed(3),reputation:+s.reputation.toFixed(2),money:s.money,level:s.level,bought:bought.map(p=>p.type),savingFor:goal?.type||null,tankKg:+A.getTankWeight(s).toFixed(3),tankUsedKg:r.tankUsedKg||0,autoStoredKg:r.autoStoredKg||0});
    Object.assign(rows.at(-1),{avgCatchQuality:+quality.toFixed(2),missedBites:misses('missed_bite'),missedHooks:misses('missed_hook')});
    if(s.money<0||s.reputation<0||s.reputation>100)throw Error('Invalid economy state');
    stream(9992);A.advanceToNextDay(s);
  }
  return {seed,pace,strategy,skillStrategy,rows,purchases,equipment:{...s.equipment},skills:{...s.skills},storedRawValue:s.fishTank.reduce((n,f)=>n+f.baseSaleValue,0),goalComplete:!nextGoal(A,s,rows,strategy,policyRandom),totalTicks,...includeLog?{log:JSON.parse(A.exportBalanceLog(s))}:{}};
}
const percentile=(xs,p)=>xs.slice().sort((a,b)=>a-b)[Math.min(xs.length-1,Math.floor(xs.length*p))]??0;
function summarize(runs){
  const gaps=runs.flatMap(r=>r.purchases.map((p,i)=>p.day-(r.purchases[i-1]?.day||0)));
  const purchaseDayGaps=gaps.filter(g=>g>0);
  const tails=runs.filter(r=>!r.goalComplete).map(r=>r.rows.length-(r.purchases.at(-1)?.day||0));
  const windows=Array.from({length:Math.ceil(runs[0].rows.length/10)},(_,i)=>i*10+1).map(start=>{const rows=runs.flatMap(r=>r.rows.filter(x=>x.day>=start&&x.day<start+10));return {days:`${start}–${Math.min(start+9,runs[0].rows.length)}`,revenueMedian:percentile(rows.map(r=>r.revenue),.5),reputationGainMedian:percentile(rows.map(r=>r.repGain),.5),purchasesMedian:percentile(runs.map(r=>r.purchases.filter(p=>p.day>=start&&p.day<start+10).length),.5)};});
  return {careers:runs.length,days:runs[0]?.rows.length,purchasesMedian:percentile(runs.map(r=>r.purchases.length),.5),gapMedian:percentile(purchaseDayGaps,.5),gapP90:percentile(purchaseDayGaps,.9),purchaseIntervalsWithin3Percent:+(100*purchaseDayGaps.filter(g=>g<=3).length/Math.max(1,purchaseDayGaps.length)).toFixed(1),gapsOver3:gaps.filter(g=>g>3).length,sameDayPurchases:gaps.filter(g=>g===0).length,gaps:gaps.length,tailP90:percentile(tails,.9),finalReputationMedian:percentile(runs.map(r=>r.rows.at(-1).reputation),.5),finalRevenueMedian:percentile(runs.map(r=>r.rows.at(-1).revenue),.5),finalMoneyMedian:percentile(runs.map(r=>r.rows.at(-1).money),.5),first10PurchasesMedian:percentile(runs.map(r=>r.purchases.filter(p=>p.day<=10).length),.5),catchesPerDay:+(runs.flatMap(r=>r.rows).reduce((n,r)=>n+r.caught,0)/(runs.length*runs[0].rows.length)).toFixed(2),windows};
}
module.exports={loadGame,simulate,summarize,sites,planMeals};
if(require.main===module){
  const args=process.argv.slice(2),get=(name,fallback)=>args.find(x=>x.startsWith('--'+name+'='))?.split('=')[1]||fallback;
  const days=+get('days',30),seeds=+get('seeds',12),pace=get('pace','normal'),strategy=get('strategy','bottleneck'),skillStrategy=get('skills','balanced'),start=performance.now();
  if(!Number.isInteger(days)||days<1||days>365||!Number.isInteger(seeds)||seeds<1||seeds>200||!['normal','relaxed','efficient'].includes(pace))throw Error('Use --days=1..365 --seeds=1..200 --pace=normal|relaxed|efficient');
  if(!['bottleneck','random','fishing'].includes(strategy)||!['balanced','random','fishing','restaurant','none'].includes(skillStrategy))throw Error('Unknown purchase or skill strategy');
  const runs=Array.from({length:seeds},(_,i)=>simulate({seed:1001+i,days,pace,strategy,skillStrategy,quietEvery:+get('quiet-every',0),includeLog:i===0&&!!get('log-out','')}));
  const report={version:loadGame().A.BALANCE_VERSION,elapsedSeconds:+((performance.now()-start)/1000).toFixed(2),summary:summarize(runs),example:runs[0]};
  if(get('out',''))fs.writeFileSync(path.resolve(get('out','')),JSON.stringify(report,null,2)+'\n');
  if(get('log-out',''))fs.writeFileSync(path.resolve(get('log-out','')),JSON.stringify(runs[0].log,null,2)+'\n');
  console.log(JSON.stringify({...report,example:args.includes('--details')?report.example:undefined},null,2));
}
