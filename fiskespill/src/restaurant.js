(function () {
  const App = (window.FjordFritert = window.FjordFritert || {});
  const clamp = App.utils.clamp;
  App.RECIPES = [
    { id: "stekt", name: "Stekt fisk", minKitchen: 0, price: 1.15, likes: ["lokale", "turister"], description: "Best med høy kvalitet." },
    { id: "kokt", name: "Kokt fisk", minKitchen: 0, price: 1, likes: ["lokale"], description: "Trygt mellomvalg." },
    { id: "kaker", name: "Fiskekaker", minKitchen: 0, price: 0.9, likes: ["familier"], description: "Løfter enkel fisk." },
    { id: "filet", name: "Fin filet", minKitchen: 2, price: 1.35, likes: ["matnerder", "turister"], description: "Krever topp råvare." },
    { id: "suppe", name: "Fiskesuppe", minKitchen: 3, price: 1.2, likes: ["familier", "turister"], description: "Allsidig rett." },
  ];
  App.CUSTOMERS = [
    { id: "lokale", name: "Lokale stamgjester", priceSensitivity: 0.75 },
    { id: "familier", name: "Barnefamilier", priceSensitivity: 1.2 },
    { id: "matnerder", name: "Matnerder", priceSensitivity: 0.65 },
    { id: "turister", name: "Turister", priceSensitivity: 0.9 },
  ];
  App.getAvailableRecipes = (state) => App.RECIPES.filter((r) => state.equipment.kitchenLevel >= r.minKitchen);
  App.getRestaurantCandidates = (state) => state.inventory.map((fish) => ({ fish, source: "bag" }))
    .concat(state.fishTank.map((fish) => ({ fish, source: "tank" })));
  App.getRestaurantChoice = (state, fish, source) =>
    state.restaurantPlan[fish.id] || (source === "tank" ? "tank" : "stekt");
  App.setRestaurantChoice = function (state, fishId, choice) {
    if (state.phase !== "restaurant") return false;
    const candidate = App.getRestaurantCandidates(state).find(({ fish }) => fish.id === fishId);
    if (!candidate) return false;
    if (choice !== "tank" && !App.getAvailableRecipes(state).some((r) => r.id === choice)) return false;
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
    const fishId = ids[Math.floor(Math.random() * ids.length)] || "abbor";
    state.dailyDemand = { fishId, multiplier: 1.18,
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
    state.customerMix = Array.from({ length: arrivals }, () =>
      App.CUSTOMERS[Math.floor(Math.random() * App.CUSTOMERS.length)].id);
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
    const character={mort:-8,laue:-10,gjedde:2}[fish.fishId]||0;
    const ingredient=q*.64+(t-35)*.18+Math.min(18,(tier-1)*4)+character;
    const scores={stekt:ingredient*1.2-5+Math.max(0,q-55)*.4,kokt:ingredient*.9+10,
      kaker:ingredient*.65+22+(fish.fishId==="gjedde"?10:0),
      filet:ingredient*1.3-10+Math.max(0,q-65)*.3,suppe:ingredient*.85+15};
    return clamp(scores[recipe.id]+kitchenSkill*2,5,100);
  }
  App.getRecipeName=(fish,recipe)=>fish.fishId==="gjedde"&&recipe.id==="kaker"?"Farmors gjeddekaker":recipe.name;
  App.getDishFoodScore=(state,fish,recipe)=>clamp(foodScore(fish,recipe,App.getSkillLevel(state,"kitchen"))+(App.KITCHENS[state.equipment.kitchenLevel]?.bonus||0),5,100);
  App.runRestaurantService = function (state) {
    if (state.phase !== "restaurant") return false;
    const restaurant = App.getRestaurantData(state.equipment.restaurantLevel);
    const candidates = App.getRestaurantCandidates(state);
    const stored = candidates.filter(({ fish, source }) => App.getRestaurantChoice(state, fish, source) === "tank")
      .map(({ fish }) => fish);
    if (stored.reduce((sum, fish) => sum + fish.weightKg, 0) > App.getTankCapacity(state) + 0.001) return false;
    const dishes = candidates.filter(({ fish, source }) => App.getRestaurantChoice(state, fish, source) !== "tank")
      .sort((a, b) => {
        const score = (entry) => {
          const recipe = App.getAvailableRecipes(state).find((r) =>
            r.id === App.getRestaurantChoice(state, entry.fish, entry.source)) || App.RECIPES[0];
          return foodScore(entry.fish, recipe, App.getSkillLevel(state, "kitchen"));
        };
        return score(b) - score(a);
      });
    const arrivals = state.customerMix.length;
    const seated = Math.min(arrivals, 2 + (App.CHAIRS[state.equipment.chairsLevel]?.seats || 0));
    const turnedAway = arrivals - seated;
    const serviceScore = clamp(58 + (restaurant.ambienceBonus || 0) +
      (App.COMFORTS[state.equipment.comfortLevel]?.bonus || 0) +
      (App.SERVICE_UPGRADES[state.equipment.serviceLevel]?.bonus || 0) +
      App.getSkillLevel(state, "social") * 4, 0, 100);
    const reviews = [], foods = [], events = [], lines = [], incomeItems = [];
    let revenue = 0, tableRevenue = 0, wholesaleRevenue = 0, bonusCount = 0;
    let preparationRevenue=0,ingredientRevenue=0;
    const portions = dishes.map((entry) => ({ ...entry, remaining: entry.fish.weightKg }));
    let cursor = 0, served = 0;
    for (let i = 0; i < seated; i += 1) {
      const customer = App.CUSTOMERS.find((c) => c.id === state.customerMix[i]) || App.CUSTOMERS[0];
      const appetite = { matnerder: 0.22, familier: 0.42, lokale: 0.3, turister: 0.28 }[customer.id] || 0.3;
      let needed = appetite, mealQuality = 0, mealValue = 0, mealWeight = 0, price = 0, wish = false;
      let mainFish = null, mainRecipe = null;
      const mealParts = [];
      while (needed > 0.001 && cursor < portions.length) {
        const part = portions[cursor];
        if (part.remaining <= 0.001) { cursor++; continue; }
        const fish = part.fish;
        const recipe = App.getAvailableRecipes(state).find((r) =>
          r.id === App.getRestaurantChoice(state, fish, part.source)) || App.RECIPES[0];
        const used = Math.min(needed, part.remaining);
        const score = foodScore(fish, recipe, App.getSkillLevel(state, "kitchen")) +
          (App.KITCHENS[state.equipment.kitchenLevel]?.bonus || 0);
        mealQuality += score * used;
        mealValue += (preparationScore(fish,recipe,App.getSkillLevel(state,"kitchen"))+
          (App.KITCHENS[state.equipment.kitchenLevel]?.bonus||0))*used;
        mealWeight += used;
        mealParts.push(`${App.getRecipeName(fish,recipe)} · ${fish.name} ${Math.round(used * 1000)} g`);
        price += fish.baseSaleValue * used / fish.weightKg * restaurant.saleMultiplier * recipe.price *
          (1 + App.getSkillLevel(state, "commerce") * 0.08) *
          (state.dailyDemand?.fishId === fish.fishId ? state.dailyDemand.multiplier : 1);
        wish ||= state.dailyDemand?.fishId === fish.fishId;
        mainFish ||= fish;
        mainRecipe ||= recipe;
        part.remaining -= used;
        needed -= used;
      }
      if (!mealWeight) break;
      served++;
      const food = clamp(mealQuality / mealWeight - needed * 40, 5, 100);
      const completion=Math.min(1,mealWeight/appetite);
      // Raw material has diminishing price returns. The preparation must suit it.
      const value=clamp(mealValue/mealWeight-needed*40,5,100);
      const fit=clamp((value-15)/65,.12,1.2);
      const ingredients=Math.round(Math.sqrt(Math.max(0,price))*5*fit*completion);
      const preparation=Math.round((26+value*.7)*fit*completion*mainRecipe.price*restaurant.saleMultiplier*(1+App.getSkillLevel(state,"commerce")*.08));
      state.stats.recipesServed ||= {};
      state.stats.recipesServed[mainRecipe.id]=(state.stats.recipesServed[mainRecipe.id]||0)+1;
      if(mainRecipe.id==="stekt"&&food>=70)state.stats.goodFried=(state.stats.goodFried||0)+1;
      if(mainRecipe.id==="kaker"&&mainFish.fishId==="gjedde")state.stats.pikeCakePortions=(state.stats.pikeCakePortions||0)+1;
      price=ingredients+preparation;
      preparationRevenue+=preparation;ingredientRevenue+=ingredients;
      foods.push(food);
      const review = clamp(Math.round(0.72 * food + 0.28 * serviceScore +
        (mainRecipe.likes.includes(customer.id) ? 5 : 0) -
        Math.max(0, mainRecipe.price - 1) * customer.priceSensitivity * 20), 5, 100);
      reviews.push(review);
      revenue += Math.round(price);
      tableRevenue += Math.round(price);
      incomeItems.push({ label: `${customer.name}: ${mealParts.join(" + ")}${wish ? " · ønskefiskbonus" : ""}`, detail:`Fisk og meny ${ingredients} kr + tilberedning ${preparation} kr`, amount: Math.round(price) });
      if (wish) bonusCount++;
      lines.push(`${App.getRecipeName(mainFish,mainRecipe)} av ${mainFish.name}: ${Math.round(mealWeight * 1000)} g · ${Math.round(price)} kr · ${customer.name} ${review}/100.`);
      events.push(`${customer.name}: ${App.getRecipeName(mainFish,mainRecipe)} · ${Math.round(mealWeight * 1000)} g · ${review}/100`);
    }
    for (const part of portions) {
      const fish = part.fish;
      const price = Math.round(fish.baseSaleValue * part.remaining / fish.weightKg * App.WHOLESALE[state.equipment.wholesaleLevel].rate);
      revenue += price;
      wholesaleRevenue += price;
      if (part.remaining > 0.01) incomeItems.push({ label: `Grossist · ${fish.name} · ${part.remaining.toFixed(2)} kg × ${Math.round(App.WHOLESALE[state.equipment.wholesaleLevel].rate * 100)} %`, amount: price });
      state.stats.soldByFishId[fish.fishId] = (state.stats.soldByFishId[fish.fishId] || 0) + 1;
      if (part.remaining > 0.01) lines.push(`${fish.name}, ${part.remaining.toFixed(2)} kg til overs: ${price} kr til grossist.`);
    }
    const withoutFood = seated - served;
    for (let i = 0; i < withoutFood; i++) events.push("En gjest fikk ikke mat og gikk misfornøyd.");
    for (let i = 0; i < turnedAway; i++) events.push("En kunde snudde i døra: fullt hus.");
    if (!events.length) events.push("Rolig kveld. Ingen gjester kom innom.");
    const avgFood = foods.length ? foods.reduce((sum, n) => sum + n, 0) / foods.length : 45;
    const avgReview = reviews.length ? Math.round(reviews.reduce((sum, n) => sum + n, 0) / reviews.length) : 0;
    const before = state.reputation;
    const exposure=Math.min(1,Math.sqrt(served/8));
    const expectations=32+before*.48;
    const factors = [
      { label: "Mat og tilberedning", value: served?(avgFood-expectations)*.045*exposure:0 },
      { label: "Service", value: (serviceScore - 58) * .015 * exposure },
      { label: `${turnedAway} avvist ved døra`, value: -turnedAway * 0.2 },
      { label: `${withoutFood} uten mat`, value: -withoutFood * 0.8 },
    ];
    const rawChange = factors.reduce((sum, f) => sum + f.value, 0);
    const change = clamp(rawChange, -8, 8);
    state.reputation = clamp(before + change, 0, 100);
    const appliedChange = state.reputation - before;
    if (Math.abs(appliedChange - rawChange) > 0.001) {
      factors.push({ label: "Grense for rykteendring", value: appliedChange - rawChange });
    }
    if(served>=5&&avgReview>=70&&!turnedAway&&!withoutFood)state.stats.happyEvening=true;
    state.lastReview = avgReview;
    state.money += revenue;
    state.stats.totalSold += dishes.length;
    state.stats.totalServed=(state.stats.totalServed||0)+served;
    state.stats.bestDayRevenue = Math.max(state.stats.bestDayRevenue, revenue);
    if (dishes.length) App.gainXp(state, Math.round(12 + dishes.length * 4 + revenue / 25), `Kveldssalg ga ${revenue} kr`);
    state.lastDaySummary = {
      dayNumber: state.day, soldCount: dishes.length, served, arrivals, seated, turnedAway, withoutFood,
      revenue, tableRevenue, wholesaleRevenue, preparationRevenue,ingredientRevenue,wholesaleRate: App.WHOLESALE[state.equipment.wholesaleLevel].rate,
      bonusCount, avgFood: Math.round(avgFood), avgReview, serviceScore,
      reputationBefore: before, reputation: state.reputation, reputationChange: appliedChange,foodExpectation:+expectations.toFixed(1),
      reputationFactors: factors, incomeItems, storedCount: stored.length, lines: lines.slice(0, 12),
      caughtCount: state.dayStats.caughtCount, xpGained: state.dayStats.xpGained,catches:state.dayStats.catches.slice(),
      demandFishName: App.getFishById(state.dailyDemand?.fishId)?.name || "Ingen",
      mapName: App.getMapById(state.currentMapId)?.name || "Ukjent sted",
    };
    App.recordBalanceEvent(state,"evening",{moneyBefore:state.money-revenue,revenue,tableRevenue,wholesaleRevenue,ingredientRevenue,preparationRevenue,
      arrivals,seated,served,turnedAway,withoutFood,avgFood:Math.round(avgFood),avgReview,reputationBefore:before,reputation:state.reputation,
      reputationFactors:factors,foodExpectation:+expectations.toFixed(1),incomeItems,free:!!state.devFreeUpgrades});
    state.inventory = [];
    state.fishTank = stored;
    state.restaurantPlan = {};
    state.evening = { elapsed: 0, events };
    state.phase = "evening";
    App.syncQuests(state);
    state.lastDaySummary.xpGained=state.dayStats.xpGained;
    return true;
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
