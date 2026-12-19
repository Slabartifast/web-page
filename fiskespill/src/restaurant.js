(function () {
  const App = (window.FjordFritert = window.FjordFritert || {});
  const clamp = App.utils.clamp;
  App.RECIPES = [
    { id: "stekt", name: "Stekt fisk", minKitchen: 0, price: 1.15, likes: ["lokale", "turister"], description: "Best med høy kvalitet." },
    { id: "kokt", name: "Kokt fisk", minKitchen: 0, price: 1, likes: ["lokale"], description: "Trygt mellomvalg." },
    { id: "kaker", name: "Fiskekaker", minKitchen: 0, price: 0.9, likes: ["familier"], description: "Løfter enkel fisk." },
    { id: "filet", name: "Fin filet", minKitchen: 2, minSkill: 2, price: 1.35, likes: ["matnerder", "turister"], description: "Høyere pris. Best fra 65 i kvalitet; svak fisk trekker maten kraftig ned." },
    { id: "suppe", name: "Fiskesuppe", minKitchen: 3, minSkill: 3, price: 1.2, likes: ["familier", "turister"], description: "Allsidig rett med pristillegg. En favoritt hos familier og turister." },
  ];
  App.CUSTOMERS = [
    { id: "lokale", name: "Lokale stamgjester", priceSensitivity: .75,appetite:.3,recipes:{kokt:3,kaker:2},fish:{abbor:2,sei:2} },
    { id: "familier", name: "Barnefamilier", priceSensitivity: 1.2,appetite:.42,recipes:{kaker:7,suppe:3},fish:{hvitting:2} },
    { id: "eldre", name: "Gammelt ektepar", priceSensitivity: .9,appetite:.26,recipes:{kokt:8,suppe:2},fish:{torsk:2,hvitting:2} },
    { id: "matnerder", name: "Matsnobber", priceSensitivity: .65,appetite:.22,recipes:{stekt:6,filet:8},fish:{orret:2,roye:2,kveite:2} },
    { id: "turister", name: "Turister", priceSensitivity: .9,appetite:.28,recipes:{stekt:3,suppe:4},fish:{makrell:3,laks:3} },
  ];
  App.getCustomerPreference=(customer,fish,recipe)=>Math.min(10,(customer.recipes?.[recipe.id]||0)+(customer.fish?.[fish.fishId]||0));
  App.getAvailableRecipes = (state) => App.RECIPES.filter((r) =>
    state.equipment.kitchenLevel >= r.minKitchen || (r.minSkill && App.getSkillLevel(state,"kitchen") >= r.minSkill));
  App.autoStoreUnservedFish=true;
  App.getSuggestedRecipe=function(state,fish){
    const audience=state.customerMix||[];
    const score=r=>App.getDishFoodScore(state,fish,r)+audience.reduce((n,id)=>n+App.getCustomerPreference(App.CUSTOMERS.find(c=>c.id===id)||App.CUSTOMERS[0],fish,r),0)/Math.max(1,audience.length);
    return App.getAvailableRecipes(state).slice().sort((a,b)=>score(b)-score(a))[0];
  };
  App.getRestaurantCandidates = (state) => state.inventory.map((fish) => ({ fish, source: "bag" }))
    .concat(state.fishTank.map((fish) => ({ fish, source: "tank" })));
  App.getRestaurantChoice = (state, fish, source) =>
    state.restaurantPlan[fish.id] || (source === "tank" ? "tank" : "stekt");
  App.setRestaurantChoice = function (state, fishId, choice) {
    if (state.phase !== "restaurant") return false;
    const candidate = App.getRestaurantCandidates(state).find(({ fish }) => fish.id === fishId);
    if (!candidate) return false;
    if (choice === "grossist" && candidate.source !== "tank") return false;
    if (!["tank","grossist"].includes(choice) && !App.getAvailableRecipes(state).some((r) => r.id === choice)) return false;
    if (choice === "tank" && candidate.fish.weightKg > App.getTankCapacity(state)) return false;
    if(choice==="tank"){
      const used=App.getRestaurantCandidates(state).filter(({fish,source})=>fish.id!==fishId&&App.getRestaurantChoice(state,fish,source)==="tank").reduce((sum,{fish})=>sum+fish.weightKg,0);
      if(used+candidate.fish.weightKg>App.getTankCapacity(state)+.001)return false;
    }
    state.restaurantPlan[fishId] = choice;
    return true;
  };
  App.rollDailyDemand = function (state) {
    const ids = [];
    state.unlockedMapIds.forEach((mapId) => {
      App.getMapById(mapId)?.fishPool.forEach(({ fishId }) => {
        if (!ids.includes(fishId)) ids.push(fishId);
      });
    });
    const seaBait=state.ownedBaits.sluk||state.ownedBaits.reke||state.ownedBaits.sild||state.ownedBaits.pilk;
    const reachable=Object.values(App.FISH).filter(f=>f.minRodLevel<=state.equipment.rodLevel+1&&(f.minBoatLevel||0)<=state.equipment.boatLevel&&(f.waterType!=="saltvann"||seaBait)).map(f=>f.id);
    const pool=reachable.length?reachable:ids;
    const fishId = pool[Math.floor(Math.random() * pool.length)] || "abbor";
    const recipeId=["stekt","kokt","kaker"][Math.floor(Math.random()*3)];
    state.dailyDemand = { fishId,recipeId, multiplier: 1.12,
      text: `Kundene spør etter ${App.getFishById(fishId)?.name.toLowerCase() || "fersk fisk"} i dag.` };
  };
  App.endDay = function (state) {
    if (state.phase !== "day" || state.pendingCatch) return false;
    if (!state.dailyDemand) App.rollDailyDemand(state);
    const missed = App.WORLD && !App.nearHome(state);
    const lostKg=missed?App.getBagWeight(state):0;
    if (missed) {
      App.addMessage(state,"Du rakk ikke restauranten. Ingen fisk ble solgt.");
      state.inventory=[];
    }
    state.missedRestaurant=!!missed;
    if(!missed)App.recordBalanceEvent(state,"restaurant_open",{remainingSeconds:state.dayTimeRemaining,bagKg:App.getBagWeight(state)});
    state.restaurantOpenedAt=state.dayTimeRemaining;
    state.dayTimeRemaining = 0;
    state.phase = missed ? "evening" : "restaurant";
    state.ui.activePanel = null;
    state.fishing = App.createEmptyFishingState();
    state.restaurantPlan = {};
    const arrivals = clamp(Math.round(2 + state.reputation * 0.98 + (Math.random() - 0.5) * (2 + state.reputation * 0.2)), 1, 120);
    if(state.customerForecastDay!==state.day){
      state.customerMix = Array.from({ length: arrivals }, () => App.CUSTOMERS[Math.floor(Math.random() * App.CUSTOMERS.length)].id);
      state.customerForecastDay=state.day;
    }
    if(!missed){
      const capacity=2+App.CHAIRS[state.equipment.chairsLevel].seats;
      let missing=state.customerMix.slice(0,capacity).reduce((n,id)=>n+(App.CUSTOMERS.find(c=>c.id===id)||App.CUSTOMERS[0]).appetite,0)-App.getBagWeight(state);
      // A suggestion only: the player can put a whole fish back in the tank.
      for(const fish of state.fishTank.slice().sort((a,b)=>b.quality-a.quality)){
        if(missing<=.001)break;
        state.restaurantPlan[fish.id]=App.getSuggestedRecipe(state,fish).id;missing-=fish.weightKg;
      }
    }
    if(!missed)App.addMessage(state, state.restaurantOpenedAt > 0 ? "Restauranten åpner. Planlegg kveldens servering." : "Klokka er 18. Planlegg kveldens servering.");
    if (missed) {
      const reputationBefore=state.reputation;
      state.reputation=Math.max(0,state.reputation-.75);
      App.recordBalanceEvent(state,"missed_home",{reputationBefore,reputation:state.reputation,change:state.reputation-reputationBefore,lostKg});
      state.lastDaySummary={reputationBefore,dayNumber:state.day,revenue:0,tableRevenue:0,wholesaleRevenue:0,wholesaleRate:0.1,incomeItems:[],
        soldCount:0,served:0,arrivals:0,seated:0,bonusCount:0,avgReview:0,serviceScore:0,reputation:state.reputation,
        reputationChange:state.reputation-reputationBefore,reputationFactors:[{label:"Kom ikke hjem innen kl 18",value:state.reputation-reputationBefore}],caughtCount:state.dayStats.caughtCount,
        xpGained:state.dayStats.xpGained,catches:state.dayStats.catches.slice(),mapName:"Fjordbygda",demandFishName:"",lines:["For sent hjem. Ingen salg i kveld."],storedCount:state.fishTank.length};
      state.evening={elapsed:0,events:["Du kom for sent hjem. Restauranten åpnet ikke."]};
    }
    return true;
  };
  // Cooking can make a modest meal worth its price without making it fine dining.
  function preparationScore(fish, recipe, kitchenSkill) {
    const q = Number.isFinite(fish.quality) ? fish.quality : 50;
    const t = Number.isFinite(fish.taste) ? fish.taste : 50;
    const scores = {
      stekt: 48 + (q - 50) * 1.05 + (t - 50) * 0.15,
      kokt: 62 + (q - 50) * 0.55 + (t - 50) * 0.15,
      kaker: 68 + (q - 50) * 0.22 + (fish.fishId === "gjedde" ? 10 : 0) + (t - 50) * 0.2,
      filet: 52 + (q - 50) + (t - 50) * 0.1,
      suppe: 66 + (q - 50) * 0.38 + (t - 50) * 0.2,
    };
    return clamp(scores[recipe.id] + kitchenSkill * 2, 5, 100);
  }
  function foodScore(fish,recipe,kitchenSkill){
    const q=Number.isFinite(fish.quality)?fish.quality:25,t=Number.isFinite(fish.taste)?fish.taste:45;
    const species=App.getFishById(fish.fishId),tier=species?.qualityTier||1;
    const penalty=({mort:6,laue:7,sild:7,hvitting:5}[fish.fishId]||0)*clamp((60-q)/40,0,1);
    const ingredient=q*.78+(t-45)*.1+Math.min(12,(tier-1)*2)-penalty;
    const scores={stekt:ingredient+14-Math.max(0,55-q)*1.05,kokt:ingredient*.85+16,
      kaker:ingredient*.65+22+(fish.fishId==="gjedde"?10:0),
      filet:ingredient+18-Math.max(0,65-q)*1.1,suppe:ingredient*.85+18};
    return clamp(scores[recipe.id]+kitchenSkill*2.5,5,100);
  }
  App.getRecipeName=(fish,recipe)=>fish.fishId==="gjedde"&&recipe.id==="kaker"?"Farmors gjeddekaker":recipe.name;
  App.getDishFoodScore=(state,fish,recipe)=>clamp(foodScore(fish,recipe,App.getSkillPower(state,"kitchen"))+(App.KITCHENS[state.equipment.kitchenLevel]?.bonus||0),5,100);
  // Shared by service and the local log-replay tool, including the exact clamp
  // and accounting adjustment. No minimum gain: poor food can still lose trust.
  App.calculateRestaurantReputation=function({before,served,baseFood,preference,ambience,host,social,socialLevel,turnedAway,withoutFood,queueCare=0}){
    const expectations=32+before*.6;
    const exposure=served?Math.min(1,.2+.8*Math.sqrt(served/8)):0;
    const factors=[
      {label:"Mat og tilberedning",value:served?(baseFood-expectations)*.075*exposure:0},
      {label:"Kundenes favoritter",value:preference*.065*exposure},
      {label:"Vertskap og service",value:served?(ambience+host)*.045*exposure:0},
      {label:`Sosial sommerfugl (nivå ${socialLevel})`,value:served?social*.2*exposure:0},
      {label:`${turnedAway} avvist ved døra`,value:-turnedAway*.12*(1-clamp(queueCare,0,.3))},
      {label:`${withoutFood} uten mat`,value:-withoutFood*.8},
    ];
    const rawChange=factors.reduce((n,f)=>n+f.value,0);
    const reputation=clamp(before+clamp(rawChange,-8,3.5),0,100),appliedChange=reputation-before;
    if(Math.abs(appliedChange-rawChange)>.001)factors.push({label:"Grense for rykteendring",value:appliedChange-rawChange});
    return {expectations,factors,reputation,appliedChange};
  };
  App.runRestaurantService = function(state){
    if(state.phase!=="restaurant")return false;
    const restaurant=App.getRestaurantData(state.equipment.restaurantLevel),candidates=App.getRestaurantCandidates(state);
    const stored=candidates.filter(({fish,source})=>App.getRestaurantChoice(state,fish,source)==="tank").map(e=>e.fish);
    if(stored.reduce((n,f)=>n+f.weightKg,0)>App.getTankCapacity(state)+.001)return false;
    const recipeFor=part=>App.getAvailableRecipes(state).find(r=>r.id===App.getRestaurantChoice(state,part.fish,part.source))||App.RECIPES[0];
    const portions=candidates.filter(({fish,source})=>!["tank","grossist"].includes(App.getRestaurantChoice(state,fish,source))).map(part=>({...part,remaining:part.fish.weightKg}));
    const wholesaleOnly=candidates.filter(({fish,source})=>App.getRestaurantChoice(state,fish,source)==="grossist").map(part=>({...part,remaining:part.fish.weightKg,forcedWholesale:true}));
    const arrivals=state.customerMix.length,seated=Math.min(arrivals,2+(App.CHAIRS[state.equipment.chairsLevel]?.seats||0)),turnedAway=arrivals-seated;
    const social=App.getSkillPower(state,"social"),chef=App.getSkillPower(state,"kitchen"),commerce=App.getSkillPower(state,"commerce");
    const kitchen=App.KITCHENS[state.equipment.kitchenLevel]?.bonus||0;
    const comfort=App.COMFORTS[state.equipment.comfortLevel],service=App.SERVICE_UPGRADES[state.equipment.serviceLevel];
    const host=comfort.bonus+service.bonus;
    const serviceScore=clamp(58+(restaurant.ambienceBonus||0)+host+social*4,0,100);
    const reviews=[],foods=[],baseFoods=[],preferences=[],events=[],lines=[],incomeItems=[];
    const ledger={base:0,kitchen:0,chef:0,design:0,commerce:0,social:0,comfort:0,service:0,demand:0,wholesale:0};
    const soldIds=new Set();let tankUsedKg=0,autoStoredKg=0,servedKg=0,wholesaleKg=0;
    let served=0,bonusCount=0,tableRevenue=0,wholesaleRevenue=0,ingredientRevenue=0;
    for(let i=0;i<seated;i++){
      const customer=App.CUSTOMERS.find(c=>c.id===state.customerMix[i])||App.CUSTOMERS[0],appetite=customer.appetite;
      portions.sort((a,b)=>{
        const score=p=>p.remaining>.001?App.getDishFoodScore(state,p.fish,recipeFor(p))+App.getCustomerPreference(customer,p.fish,recipeFor(p)):-Infinity;
        return score(b)-score(a);
      });
      let needed=appetite,weight=0,quality=0,preference=0,value=0,equipmentValue=0,baseValue=0,rawPrice=0,demand=0,recipePrices=0,mainFish=null,mainRecipe=null;
      const mealParts=[];
      for(const part of portions){
        if(needed<=.001)break;if(part.remaining<=.001)continue;
        const fish=part.fish,recipe=recipeFor(part),used=Math.min(needed,part.remaining);
        const pref=App.getCustomerPreference(customer,fish,recipe);
        quality+=App.getDishFoodScore(state,fish,recipe)*used;preference+=pref*used;
        baseValue+=preparationScore(fish,recipe,0)*used;
        equipmentValue+=(preparationScore(fish,recipe,0)+kitchen)*used;
        value+=(preparationScore(fish,recipe,chef*1.25)+kitchen)*used;
        rawPrice+=fish.baseSaleValue*used/Math.max(.001,fish.weightKg)*recipe.price;
        demand+=used*((state.dailyDemand?.fishId===fish.fishId? .12:0)+(state.dailyDemand?.recipeId===recipe.id? .04:0));
        recipePrices+=recipe.price*used;weight+=used;needed-=used;part.remaining-=used;
        servedKg+=used;soldIds.add(fish.id);if(part.source==="tank")tankUsedKg+=used;
        mainFish ||= fish;mainRecipe ||= recipe;
        mealParts.push(`${App.getRecipeName(fish,recipe)} · ${fish.name} ${Math.round(used*1000)} g`);
      }
      if(!weight)break;
      served++;
      const completion=Math.min(1,weight/appetite),baseFood=clamp(quality/weight-needed*40,5,100),pref=preference/weight;
      const food=clamp(baseFood+pref,5,100),recipePrice=recipePrices/weight;
      function priceParts(v){const score=clamp(v/weight-needed*40,5,100),fit=clamp((score-15)/65,.12,1.2);return {ingredients:Math.round(Math.sqrt(Math.max(0,rawPrice))*5*fit*completion),preparation:Math.round((26+score*.7)*fit*completion*recipePrice)};}
      const base=priceParts(baseValue),equipped=priceParts(equipmentValue),cooked=priceParts(value);
      const total=p=>p.ingredients+p.preparation;
      const baseKr=total(base),kitchenKr=total(equipped)-baseKr,chefKr=total(cooked)-total(equipped);
      let price=baseKr+kitchenKr+chefKr;
      const designKr=Math.round(price*(restaurant.saleMultiplier-1));price+=designKr;
      const commerceKr=Math.round(price*commerce*.08);price+=commerceKr;
      const comfortKr=Math.round(price*(comfort.spendBonus||0)),serviceKr=Math.round(price*(service.spendBonus||0));price+=comfortKr+serviceKr;
      const socialKr=Math.round(price*social*.04);price+=socialKr;
      const demandKr=Math.round(price*demand/weight);price+=demandKr;
      ledger.base+=baseKr;ledger.kitchen+=kitchenKr;ledger.chef+=chefKr;ledger.design+=designKr;ledger.commerce+=commerceKr;ledger.comfort+=comfortKr;ledger.service+=serviceKr;ledger.social+=socialKr;ledger.demand+=demandKr;
      ingredientRevenue+=cooked.ingredients;tableRevenue+=price;
      const review=clamp(Math.round(food*.8+serviceScore*.2-Math.max(0,mainRecipe.price-1)*customer.priceSensitivity*10),5,100);
      reviews.push(review);foods.push(food);baseFoods.push(baseFood);preferences.push(food-baseFood);
      state.stats.recipesServed ||= {};state.stats.recipesServed[mainRecipe.id]=(state.stats.recipesServed[mainRecipe.id]||0)+1;
      if(mainRecipe.id==="stekt"&&food>=70)state.stats.goodFried=(state.stats.goodFried||0)+1;
      if(mainRecipe.id==="kaker"&&mainFish.fishId==="gjedde")state.stats.pikeCakePortions=(state.stats.pikeCakePortions||0)+1;
      if(demand>0)bonusCount++;
      incomeItems.push({label:`${customer.name}: ${mealParts.join(" + ")}`,detail:`Rett ${baseKr} kr · oppgraderinger og ferdigheter ${price-baseKr-demandKr} kr · etterspørsel ${demandKr} kr`,amount:price});
      lines.push(`${customer.name}: ${App.getRecipeName(mainFish,mainRecipe)} · ${Math.round(weight*1000)} g · ${price} kr · ${review}/100.`);
      events.push(`${customer.name}: ${App.getRecipeName(mainFish,mainRecipe)} · ${review}/100${pref>=5?" · en favoritt!":""}`);
    }
    let tankFree=App.getTankCapacity(state)-stored.reduce((n,f)=>n+f.weightKg,0);
    for(const part of [...portions,...wholesaleOnly]){
      // Only untouched, whole fish can return alive. A partially served fish
      // goes to the wholesaler; it is never duplicated or returned to the tank.
      if(!part.forcedWholesale&&!soldIds.has(part.fish.id)&&part.remaining>0&&part.remaining<=tankFree+.000001){
        stored.push(part.fish);tankFree-=part.remaining;
        if(part.source==="bag")autoStoredKg+=part.remaining;
        continue;
      }
      const fish=part.fish,amount=Math.round(fish.baseSaleValue*part.remaining/Math.max(.001,fish.weightKg)*App.WHOLESALE[state.equipment.wholesaleLevel].rate);
      wholesaleRevenue+=amount;wholesaleKg+=part.remaining;
      if(amount>0||part.remaining>.01)incomeItems.push({label:`Grossist · ${fish.name} · ${part.remaining.toFixed(3)} kg × ${Math.round(App.WHOLESALE[state.equipment.wholesaleLevel].rate*100)} %`,amount});
      if(part.remaining>0)soldIds.add(fish.id);
      if(soldIds.has(fish.id))state.stats.soldByFishId[fish.fishId]=(state.stats.soldByFishId[fish.fishId]||0)+1;
    }
    ledger.wholesale=wholesaleRevenue;
    const revenue=tableRevenue+wholesaleRevenue,preparationRevenue=tableRevenue-ingredientRevenue,withoutFood=seated-served;
    for(let i=0;i<withoutFood;i++)events.push("En gjest fikk ikke mat og gikk misfornøyd.");
    for(let i=0;i<turnedAway;i++)events.push("En kunde snudde i døra: fullt hus.");
    if(!events.length)events.push("En rolig kveld.");
    const mean=xs=>xs.length?xs.reduce((n,x)=>n+x,0)/xs.length:0;
    const avgFood=mean(foods),avgReview=Math.round(mean(reviews)),before=state.reputation;
    const {expectations,factors,reputation,appliedChange}=App.calculateRestaurantReputation({before,served,
      baseFood:mean(baseFoods),preference:mean(preferences),ambience:restaurant.ambienceBonus||0,
      host,social,socialLevel:App.getSkillLevel(state,"social"),turnedAway,withoutFood,queueCare:service.queueCare||0});
    state.reputation=reputation;
    const labels={base:"Fisk og tilberedning",kitchen:"Kjøkkenoppgradering",chef:"Kjøkkenhånd",design:"Lokale og oppussing",commerce:"Markedssans",comfort:"Komfort og vertskap",service:"Servering",social:"Sosial sommerfugl · driks",demand:"Dagens etterspørsel",wholesale:"Grossist"};
    const incomeFactors=Object.entries(ledger).map(([id,amount])=>({id,label:labels[id],amount}));
    if(served>=5&&avgReview>=70&&!turnedAway&&!withoutFood)state.stats.happyEvening=true;
    state.lastReview=avgReview;state.money+=revenue;state.stats.totalSold+=soldIds.size;state.stats.totalServed=(state.stats.totalServed||0)+served;state.stats.bestDayRevenue=Math.max(state.stats.bestDayRevenue,revenue);
    // Experience follows the work done, so price bonuses do not also compound
    // into faster skill-point gains. Early two-guest evenings stay comparable.
    if(soldIds.size)App.gainXp(state,12+soldIds.size*4+served*3,`Kveldssalg ga ${revenue} kr`);
    state.lastDaySummary={dayNumber:state.day,soldCount:soldIds.size,served,arrivals,seated,turnedAway,withoutFood,revenue,tableRevenue,wholesaleRevenue,preparationRevenue,ingredientRevenue,tankUsedKg,autoStoredKg,servedKg,wholesaleKg,wholesaleRate:App.WHOLESALE[state.equipment.wholesaleLevel].rate,bonusCount,avgFood:Math.round(avgFood),avgReview,serviceScore,reputationBefore:before,reputation:state.reputation,reputationChange:appliedChange,foodExpectation:+expectations.toFixed(1),reputationFactors:factors,incomeFactors,incomeItems,storedCount:stored.length,lines:lines.slice(0,12),caughtCount:state.dayStats.caughtCount,xpGained:state.dayStats.xpGained,catches:state.dayStats.catches.slice(),demandFishName:App.getFishById(state.dailyDemand?.fishId)?.name||"Ingen",mapName:App.getMapById(state.currentMapId)?.name||"Ukjent sted"};
    App.recordBalanceEvent(state,"evening",{moneyBefore:state.money-revenue,tankUsedKg,autoStoredKg,servedKg,wholesaleKg,revenue,tableRevenue,wholesaleRevenue,ingredientRevenue,preparationRevenue,arrivals,seated,served,turnedAway,withoutFood,avgFood:Math.round(avgFood),avgReview,reputationBefore:before,reputation:state.reputation,reputationFactors:factors,incomeFactors,incomeItems,foodExpectation:+expectations.toFixed(1),reputationInputs:{baseFood:mean(baseFoods),preference:mean(preferences),ambience:restaurant.ambienceBonus||0,host,social,socialLevel:App.getSkillLevel(state,"social"),queueCare:service.queueCare||0},free:!!state.devFreeUpgrades});
    App.recordLegacyService?.(state,state.lastDaySummary);
    state.inventory=[];state.fishTank=stored;state.restaurantPlan={};state.evening={elapsed:0,events};state.phase="evening";App.syncQuests(state);state.lastDaySummary.xpGained=state.dayStats.xpGained;return true;
  };

  App.updateEvening = function (state, delta) {
    if (state.phase !== "evening") return false;
    state.evening.elapsed = Math.min(5, state.evening.elapsed + delta);
    if (state.evening.elapsed < 5) return false;
    state.phase = "summary";
    App.addMessage(state, `Kvelden er over. Rykte ${state.reputation.toFixed(1)}.`);
    return true;
  };
})();
