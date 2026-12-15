// Preserved economy rules, including separate V11 wave and V79 direct production.
// Resolve the current run on every call.
(function(global) {
  function createPopulation({getState,markDirty=()=>{},onLoss=()=>{}}) {
    function allocation(entries,count,total) {
      const shares=entries.map(([key,n],index)=>({key,n,index,take:Math.floor(n*count/Math.max(1,total)),remainder:n*count/Math.max(1,total)%1}));
      let left=count-shares.reduce((sum,x)=>sum+x.take,0);
      for(const x of [...shares].sort((a,b)=>b.remainder-a.remainder||a.index-b.index))if(left>0&&x.take<x.n){x.take++;left--;}
      return shares;
    }
    function normalize() {
      const s=getState();s.jobs ||= {};s.villagers=Math.max(0,Math.floor(s.villagers||0));
      const entries=Object.entries(s.jobs).map(([k,n])=>[k,Math.max(0,Math.floor(n||0))]),assigned=entries.reduce((a,x)=>a+x[1],0);
      if(assigned>s.villagers){for(const x of allocation(entries,assigned-s.villagers,assigned))s.jobs[x.key]=x.n-x.take;markDirty();}
      else for(const [k,n]of entries)s.jobs[k]=n;
    }
    function lose(amount,reason) {
      normalize();const s=getState(),before=s.villagers,count=Math.min(before,Math.max(0,Math.floor(amount||0)));
      if(!count)return 0;
      const entries=Object.entries(s.jobs),assigned=entries.reduce((a,x)=>a+x[1],0),lostJobs={};
      for(const x of allocation([...entries,['__idle',before-assigned]],count,before))if(x.key!=='__idle'){s.jobs[x.key]=x.n-x.take;if(x.take)lostJobs[x.key]=x.take;}
      s.villagers=before-count;markDirty();onLoss({reason,count,before,after:s.villagers,jobs:lostJobs});return count;
    }
    function destroyHouse(house,baseHousing=10,houseCapacity=4) {
      const s=getState(),houses=(s.houses||[]).filter(h=>h===house||h.hp>0),index=houses.indexOf(house);
      if(index<0)return 0;
      const residents=Math.max(0,Math.min(houseCapacity,s.villagers-baseHousing-index*houseCapacity));
      return lose(residents,'house-destroyed');
    }
    return {normalize,lose,destroyHouse};
  }
  function createTownJobs({getState,markDirty,V33,ensureStateV33,ECONOMY_TUNING,RESOURCE_RUNTIME,recordPurchase,rand,createFloater,createBanner,logMessage}) {
    function assignedVillagersV33() {
      const state=getState();
      ensureStateV33();
      return Object.keys(V33.jobDefs).reduce((sum, key) => sum + Math.max(0, state.jobs[key] || 0), 0);
    }

    function idleVillagersV33() {
      const state=getState();
      ensureStateV33();
      return Math.max(0, Math.floor(state.villagers || 0) - assignedVillagersV33());
    }

    function adjustJobV33(key, delta) {
      const state=getState();
      ensureStateV33();
      if (!V33.jobDefs[key]) return;
      if (delta > 0 && idleVillagersV33() <= 0) {
        createBanner('No idle villagers', 'rgba(221, 114, 96, 0.62)');
        logMessage('No idle villagers available. Move someone from another job first.', 'bad');
        return;
      }
      if (delta < 0 && (state.jobs[key] || 0) <= 0) return;
      state.jobs[key] = Math.max(0, (state.jobs[key] || 0) + delta);
      state.v33IdleConfirmedWave = null;
      markDirty();
    }

    function forecastV33() {
      const state=getState();
      ensureStateV33();
      const villagerUpkeep = Math.ceil((state.villagers || 0) * ((typeof ECONOMY_TUNING !== 'undefined' && ECONOMY_TUNING.villagerFoodUpkeep) || 1));
      const foodProduced = (state.jobs.farmers || 0) * V33.jobDefs.farmers.per();
      const woodProduced = (state.jobs.lumberjacks || 0) * V33.jobDefs.lumberjacks.per();
      const stoneProduced = (state.jobs.quarryers || 0) * V33.jobDefs.quarryers.per();
      const repairProduced = (state.jobs.builders || 0) * V33.jobDefs.builders.per();
      const baseRepair = (state.jobs.builders || 0) * ((typeof ECONOMY_TUNING !== 'undefined' && ECONOMY_TUNING.baseRepairPerBuilder) || 8);
      const researchProduced = (state.jobs.researchers || 0) * V33.researchPerVillager;
      const foodSurplus = foodProduced - villagerUpkeep;
      const projectedFood = Math.max(0, (state.food || 0) + foodSurplus);
      const projectedNewVillagers = Math.floor(projectedFood / 60);
      return { villagerUpkeep, foodProduced, woodProduced, stoneProduced, repairProduced, baseRepair, researchProduced, foodSurplus, projectedFood, projectedNewVillagers };
    }

    function hireSupportV33(typeKey) {
      const state=getState();
      ensureStateV33();
      const defs = { archer: { label: 'Follower archer', gold: 92, radius: 10 }, swordsman: { label: 'Town guard', gold: 84, radius: 12 } };
      const def = defs[typeKey];
      if (!def) return;
      if (idleVillagersV33() <= 0) {
        logMessage('Need 1 idle villager to recruit a town guard or follower archer.', 'bad');
        return;
      }
      if ((state.gold || 0) < def.gold) {
        logMessage(`Need ${def.gold} gold to recruit ${def.label}.`, 'bad');
        return;
      }
      RESOURCE_RUNTIME.change({gold: -(def.gold)});
      state.villagers = Math.max(0, (state.villagers || 0) - 1);
      recordPurchase();
      if (!Array.isArray(state.supportUnits)) state.supportUnits = [];
      state.supportUnits.push({
        id: `support-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        type: typeKey,
        x: state.base.x + Math.cos((state.supportUnits.length || 0) * 2.399963229728653) * ((state.base.radius || 95) + 46),
        y: state.base.y + Math.sin((state.supportUnits.length || 0) * 2.399963229728653) * ((state.base.radius || 95) + 46),
        radius: def.radius,
        cooldown: rand(0, 0.3),
        vx: 0,
        vy: 0,
        angle: state.player.visualAngle || -Math.PI / 2,
        routeCells: [],
        routeTimer: 0,
        routeKey: null,
        rallyBoost: 0,
        _lastValidX: state.base.x,
        _lastValidY: state.base.y
      });
      createFloater(def.label, state.base.x, state.base.y - 120, '#dbe9ff', 13);
      logMessage(`${def.label} recruited. One idle villager joined the town watch.`, 'good');
      markDirty();
    }
    return {assignedVillagersV33,idleVillagersV33,adjustJobV33,forecastV33,hireSupportV33};
  }

  function createHousing({getState,markDirty,V66,ensureV66State}) {
    function liveHousesV66() {
      const state=getState();
      ensureV66State();
      return (state.houses || []).filter((house) => house && house.hp > 0);
    }

    function housingCapacityV66() {
      const state=getState();
      return V66.baseHousing + liveHousesV66().length * V66.houseCapacity;
    }

    function villagerHousingStatusV66() {
      const state=getState();
      const current = Math.max(0, state && Number.isFinite(state.villagers) ? state.villagers : 0);
      const housingCap = housingCapacityV66();
      const freeSlots = Math.max(0, housingCap - current);
      return {
        current,
        housingCap,
        freeSlots,
        capped: current >= housingCap,
        overflow: current > housingCap
      };
    }
    return {liveHousesV66,housingCapacityV66,villagerHousingStatusV66};
  }

  // Actual wave completion. V11 deliberately remains separate from V79.
  function createWaveProduction({getState,ECONOMY_TUNING,RESOURCE_RUNTIME,logMessage}) {
    function produce() {
      const state=getState();
      const startFood = state.food;
      const startWood = state.wood;
      const startStone = state.stone;
      const startBaseHp = state.base.hp;
      const foodUpkeep = Math.ceil(state.villagers * ECONOMY_TUNING.villagerFoodUpkeep);
      const foodGain = state.jobs.farmers * ECONOMY_TUNING.foodPerFarmer;
      const woodGain = state.jobs.lumberjacks * ECONOMY_TUNING.woodPerLumberjack;
      const stoneGain = state.jobs.quarryers * ECONOMY_TUNING.stonePerQuarryer;
      const builderRepair = state.jobs.builders * ECONOMY_TUNING.barrierRepairPerBuilder;
      RESOURCE_RUNTIME.set('food', Math.max(0, state.food + foodGain - foodUpkeep));
      RESOURCE_RUNTIME.change({wood: woodGain});
      RESOURCE_RUNTIME.change({stone: stoneGain});
      state.villagerProgress = 0;
      let villagersGained = 0;
      if (state.food >= 60) {
        villagersGained = Math.floor(state.food / 60);
        RESOURCE_RUNTIME.change({food: -(villagersGained * 60)});
        state.villagers += villagersGained;
      }
      let repairPool = builderRepair;
      let defenseRepair = 0;
      state.barriers.filter((barrier) => barrier.hp > 0 && barrier.hp < barrier.maxHp).forEach((barrier) => {
        if (repairPool <= 0) return;
        const amount = Math.min(repairPool, barrier.maxHp - barrier.hp);
        barrier.hp += amount;
        repairPool -= amount;
        defenseRepair += amount;
      });
      state.towers.filter((tower) => tower.hp > 0 && tower.hp < tower.maxHp).forEach((tower) => {
        if (repairPool <= 0) return;
        const amount = Math.min(repairPool, tower.maxHp - tower.hp);
        tower.hp += amount;
        repairPool -= amount;
        defenseRepair += amount;
      });
      // Use the remainder of the existing budget for every other live building.
      let others=[...(state.houses||[]),...(state.stablesBuildings||[]),...(state.archeryRangeBuildings||[]),...(state.torches||[]),state.university]
        .filter(item=>item&&item.hp>0&&Number.isFinite(item.maxHp)&&item.hp<item.maxHp);
      while(repairPool>.001&&others.length){
        const share=repairPool/others.length;let spent=0;
        for(const item of others){const amount=Math.min(share,item.maxHp-item.hp);item.hp+=amount;spent+=amount;}
        repairPool-=spent;defenseRepair+=spent;
        others=others.filter(item=>item.hp<item.maxHp-.001);
      }
      state.base.hp = Math.min(state.base.maxHp, state.base.hp + Math.floor(state.jobs.builders * ECONOMY_TUNING.baseRepairPerBuilder));
      const baseHeal = Math.round(state.base.hp - startBaseHp);
      state.lastTownProductionReport = {
        foodProduced: Math.round(foodGain),
        foodUpkeep: Math.round(foodUpkeep),
        foodSurplus: Math.round(foodGain - foodUpkeep),
        woodGain: Math.round(state.wood - startWood),
        stoneGain: Math.round(state.stone - startStone),
        netFood: Math.round(state.food - startFood),
        villagersGained,
        defenseRepair: Math.round(defenseRepair),
        baseHeal,
        storedFood: Math.round(state.food)
      };
      let msg = `Dawn yields ${woodGain} wood, ${stoneGain} stone, and ${Math.max(0, foodGain - foodUpkeep)} surplus food.`;
      if (villagersGained > 0) msg += ` ${villagersGained} new villager${villagersGained > 1 ? 's join' : ' joins'} the town.`;
      logMessage(msg, 'good');
    }
    return {produce};
  }

  function createDawnProduction({getState,markDirty,ECONOMY_TUNING,v66ApiV79,RESOURCE_RUNTIME,logMessage}) {
    function applyTownProductionCoreV79() {
      const state=getState();
      const startFood = state.food;
      const startWood = state.wood;
      const startStone = state.stone;
      const startBaseHp = state.base.hp;
      const foodUpkeep = Math.ceil((state.villagers || 0) * ECONOMY_TUNING.villagerFoodUpkeep);
      const jobs = state.jobs || {};
      const foodGain = (jobs.farmers || 0) * ECONOMY_TUNING.foodPerFarmer;
      const woodGain = (jobs.lumberjacks || 0) * ECONOMY_TUNING.woodPerLumberjack;
      const stoneGain = (jobs.quarryers || 0) * ECONOMY_TUNING.stonePerQuarryer;
      const builderRepair = (jobs.builders || 0) * ECONOMY_TUNING.barrierRepairPerBuilder;
      const housingCapValue = v66ApiV79 && typeof v66ApiV79.getHousingCapacity === 'function'
        ? v66ApiV79.getHousingCapacity()
        : Number.POSITIVE_INFINITY;
      const beforeHousing = {
        housingCap: housingCapValue,
        freeSlots: Math.max(0, housingCapValue - (state.villagers || 0)),
        capped: (state.villagers || 0) >= housingCapValue
      };
      const housingCap = beforeHousing.housingCap;
      RESOURCE_RUNTIME.set('food', Math.max(0, (state.food || 0) + foodGain - foodUpkeep));
      RESOURCE_RUNTIME.set('wood', (state.wood || 0) + woodGain);
      RESOURCE_RUNTIME.set('stone', (state.stone || 0) + stoneGain);
      state.villagerProgress = 0;
      let villagersGained = 0;
      let housingBlocked = false;
      const openSlots = beforeHousing.freeSlots;
      if (openSlots > 0 && state.food >= 60) {
        villagersGained = Math.min(openSlots, Math.floor(state.food / 60));
        RESOURCE_RUNTIME.change({food: -(villagersGained * 60)});
        state.villagers += villagersGained;
        if (villagersGained < Math.floor((state.food + villagersGained * 60) / 60)) housingBlocked = true;
      } else if (beforeHousing.capped && state.food >= 60) {
        housingBlocked = true;
      }
      let repairPool = builderRepair;
      let defenseRepair = 0;
      const supportBuildings = []
        .concat(state.stablesBuildings || [], state.archeryRangeBuildings || [])
        .filter((building) => building && building.hp > 0);
      const liveHouses = (state.houses || []).filter((house) => house && house.hp > 0);
      [state.barriers || [], state.towers || [], liveHouses, supportBuildings, state.torches || [], state.university && state.university.hp > 0 ? [state.university] : []]
        .flat()
        .forEach((item) => {
          if (!item || repairPool <= 0 || !(item.hp > 0) || !(item.hp < item.maxHp)) return;
          const amount = Math.min(repairPool, item.maxHp - item.hp);
          item.hp += amount;
          repairPool -= amount;
          defenseRepair += amount;
        });
      state.base.hp = Math.min(state.base.maxHp, state.base.hp + Math.floor((jobs.builders || 0) * ECONOMY_TUNING.baseRepairPerBuilder));
      const baseHeal = Math.round(state.base.hp - startBaseHp);
      state.lastTownProductionReport = {
        foodProduced: Math.round(foodGain),
        foodUpkeep: Math.round(foodUpkeep),
        foodSurplus: Math.round(foodGain - foodUpkeep),
        woodGain: Math.round((state.wood || 0) - startWood),
        stoneGain: Math.round((state.stone || 0) - startStone),
        netFood: Math.round((state.food || 0) - startFood),
        villagersGained,
        defenseRepair: Math.round(defenseRepair),
        baseHeal,
        storedFood: Math.round(state.food || 0),
        housingCap,
        housingBlocked
      };
      let msg = `Dawn yields ${woodGain} wood, ${stoneGain} stone, and ${Math.max(0, foodGain - foodUpkeep)} surplus food.`;
      if (villagersGained > 0) msg += ` ${villagersGained} new villager${villagersGained > 1 ? 's join' : ' joins'} the town.`;
      else if (housingBlocked) msg += ' Housing is full, so no new villagers can join until more houses are built.';
      logMessage(msg, 'good');
    }
    return {applyTownProductionCoreV79};
  }

  function createDawnSettlement({getState,markDirty,V85,RESOURCE_RUNTIME,distributeRepairEvenlyV64,researchLevelV85,logMessage}) {
    function finishWaveV85Post() {
      const state=getState();
      const builders = state && state.jobs ? Math.max(0, state.jobs.builders || 0) : 0;
      const extraRepair = builders * V85.repairPerBuilder;
      let repaired = 0;
      if (extraRepair > 0) repaired = distributeRepairEvenlyV64(extraRepair);
      const researchers = state && state.jobs ? Math.max(0, state.jobs.researchers || 0) : 0;
      const scribeLevel = researchLevelV85('research');
      const desiredResearch = researchers * Math.round(V85.researchPerVillager * (1 + scribeLevel * 0.30));
      const previousResearchGain = state.raidSummary ? Math.max(0, state.raidSummary.researchGain || 0) : desiredResearch;
      const deltaResearch = desiredResearch - previousResearchGain;
      if (deltaResearch !== 0) RESOURCE_RUNTIME.set('researchResource', Math.max(0, (state.researchResource || 0) + deltaResearch));
      if (state.raidSummary) state.raidSummary.researchGain = desiredResearch;
      if (state.logs) {
        state.logs = state.logs.filter((entry) => {
          const text = entry && entry.text ? entry.text : '';
          return !/^Researchers produced \d+ research\.$/.test(text)
            && !/^Scribe training produced \+\d+ extra research\.$/.test(text)
            && !/^Repairers spread \d+ HP across damaged defenses first, then the town\.$/.test(text);
        });
      }
      if (researchers > 0) logMessage('Researchers produced ' + desiredResearch + ' research.', 'good');
      if (repaired > 0) {
        if (state.lastTownProductionReport) state.lastTownProductionReport.defenseRepair = (state.lastTownProductionReport.defenseRepair || 0) + Math.round(repaired);
        if (state.raidSummary) state.raidSummary.defenseRepair = (state.raidSummary.defenseRepair || 0) + Math.round(repaired);
        logMessage('Repairers spread ' + Math.round(extraRepair) + ' HP evenly across damaged buildings.', 'good');
      }
    }
    return {finishWaveV85Post};
  }
  function createHousingLimits({getState,markDirty,RESOURCE_RUNTIME,getHousingApi}) {
    function currentHousingCapV69() {
      const state=getState();
      if (!(state && getHousingApi() && typeof getHousingApi().getHousingCapacity === 'function')) return Number.POSITIVE_INFINITY;
      return Math.max(0, getHousingApi().getHousingCapacity());
    }

    function enforceHousingCapV69(options = {}) {
      const state=getState();
      const housingCap = currentHousingCapV69();
      const current = Math.max(0, Math.floor(state && Number.isFinite(state.villagers) ? state.villagers : 0));
      const overflow = Math.max(0, current - housingCap);
      if (overflow <= 0) return { housingCap, overflow: 0, current };
      state.villagers = housingCap;
      if (options.foodRefundPerVillager) RESOURCE_RUNTIME.set('food', (state.food || 0) + overflow * options.foodRefundPerVillager);
      if (state.lastTownProductionReport) {
        state.lastTownProductionReport.housingCap = housingCap;
        state.lastTownProductionReport.housingBlocked = true;
        if (options.foodRefundPerVillager) state.lastTownProductionReport.storedFood = Math.round(state.food || 0);
      }
      return { housingCap, overflow, current };
    }

    function admitVillagersV69(amount) {
      const state=getState();
      const incoming = Math.max(0, Math.floor(amount || 0));
      const housingCap = currentHousingCapV69();
      const current = Math.max(0, Math.floor(state && Number.isFinite(state.villagers) ? state.villagers : 0));
      const admitted = Math.max(0, Math.min(incoming, housingCap - current));
      const rejected = Math.max(0, incoming - admitted);
      if (admitted > 0) state.villagers = current + admitted;
      return { housingCap, current, admitted, rejected };
    }
    return {currentHousingCapV69,enforceHousingCapV69,admitVillagersV69};
  }
  function createHousingForecast({getState,markDirty,forecastBaseV66,housingCapacityV66}) {
    function forecastV33HousingV66() {
      const state=getState();
      const forecast = forecastBaseV66();
      const housingCap = housingCapacityV66();
      const availableHousing = Math.max(0, housingCap - (state.villagers || 0));
      const projectedBirths = Math.min(forecast.projectedNewVillagers || 0, availableHousing);
      const housingBlocked = availableHousing <= 0;
      const storedAfterOriginal = Math.max(0, forecast.projectedFood || 0) - (projectedBirths * 60);
      return {
        ...forecast,
        housingCap,
        availableHousing,
        projectedNewVillagers: projectedBirths,
        housingBlocked,
        foodAfterBirths: storedAfterOriginal
      };
    }
    return {forecastV33HousingV66};
  }
  function createRepairs({getState,markDirty,allLiveStructuresV85,targetStructureMaxHpV85}) {
    function distributeRepairEvenlyV85(pool) {
      const state=getState();
      let remaining = Math.max(0, pool || 0);
      let items = allLiveStructuresV85({ includeBase: true }).filter((item) => {
        const desired = item === state.base ? item.maxHp : targetStructureMaxHpV85(item);
        if (item !== state.base && desired > 0) item.maxHp = desired;
        return item.hp > 0 && Number.isFinite(item.maxHp) && item.hp < item.maxHp;
      });
      let repaired = 0;
      while (remaining > 0.01 && items.length) {
        const share = remaining / items.length;
        const next = [];
        let spent = 0;
        items.forEach((item) => {
          const need = Math.max(0, item.maxHp - item.hp);
          const amount = Math.min(need, share);
          item.hp += amount;
          spent += amount;
          repaired += amount;
          if (item.hp < item.maxHp - 0.01) next.push(item);
        });
        if (spent <= 0.01) break;
        remaining -= spent;
        items = next;
      }
      if (repaired > 0) markDirty();
      return repaired;
    }
    return {distributeRepairEvenlyV85};
  }
  function dawnIncome(blueprint,marketLevel,tuning,wave=0) {
    const gold=Math.round(((blueprint ? blueprint.endBonus : 0) * tuning.waveGoldScale) + marketLevel * tuning.marketWaveGold);
    return global.TowerDefenseBalance?global.TowerDefenseBalance.goldReward(gold,wave):gold;
  }
  global.TowerDefenseEconomy={createPopulation,createWaveProduction,dawnIncome,createRepairs,createHousingForecast,createHousingLimits,createTownJobs,createHousing,createDawnProduction,createDawnSettlement};
})(typeof window!=='undefined'?window:globalThis);
