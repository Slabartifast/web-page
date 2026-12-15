// Rules extracted from v93. Resolve the current run on every call.
(function(global) {
  const LOGISTICS_COSTS=Object.freeze([5,10,15,20,25]);
  const logisticsLevel=state=>Math.max(0,Math.floor(Number(state.v64?.researchRepeat?.logistics)||0));
  const logisticsCost=state=>LOGISTICS_COSTS[logisticsLevel(state)]??null;
  function createLegacyResearch({getState,markDirty,V33,ensureStateV33,canAffordV33,spendV33,RESOURCE_RUNTIME,createBanner,logMessage}) {
    function applyResearchV33(key) {
      const state=getState();
      ensureStateV33();
      const def = V33.researchCatalog[key];
      if (!def || state.research[key]) return;
      if (!canAffordV33({ research: def.cost })) {
        logMessage(`Need ${def.cost} research for ${def.label}.`, 'bad');
        return;
      }
      spendV33({ research: def.cost });
      state.research[key] = true;
      if (key === 'fletching') {
        state.base.workshopLevel = Math.max(state.base.workshopLevel || 0, (state.base.workshopLevel || 0) + 1);
      } else if (key === 'cavalry') {
        state.player.maxSpeed += 18;
      } else if (key === 'masonry') {
        state.base.maxHp += 120;
        state.base.hp = Math.min(state.base.maxHp, state.base.hp + 120);
        state.base.wallLevel = Math.max(state.base.wallLevel || 0, (state.base.wallLevel || 0) + 1);
      } else if (key === 'logistics') {
        RESOURCE_RUNTIME.change({wood: 36});
        RESOURCE_RUNTIME.change({stone: 28});
        RESOURCE_RUNTIME.change({food: 24});
      }
      createBanner(`${def.label} researched`, 'rgba(121, 201, 140, 0.55)');
      logMessage(`${def.label} researched using stored research.`, 'good');
      markDirty();
    }
    return {applyResearchV33};
  }

  function createResearchEffects({getState,markDirty,V64,ensureV64State,ensureV65State,ensureV66State,ensureV69State,RESOURCE_RUNTIME,capKnightSpeedV64,createBanner,logMessage}) {
    function researchEntriesV64() {
      const state=getState();
      return ['fletching', 'cavalry', 'torchlight', 'masonry', 'logistics', 'cartography', 'towerLanterns', 'deconstruction'].map((key) => V64.research[key]);
    }

    function isResearchUnlockedV64(key) {
      const state=getState();
      if (key === 'logistics') return logisticsCost(state)===null;
      return !!(state.research && state.research[key]);
    }

    function researchCountLabelV64(key) {
      const state=getState();
      if (key === 'logistics') return 'Used x' + ((state.v64 && state.v64.researchRepeat && state.v64.researchRepeat.logistics) || 0);
      return isResearchUnlockedV64(key) ? 'Active' : 'Locked';
    }

    function researchProgressV64() {
      const state=getState();
      const defs = researchEntriesV64().filter((def) => def && def.key !== 'logistics');
      const total = defs.length;
      const completed = defs.filter((def) => isResearchUnlockedV64(def.key)).length;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      return { completed, total, pct };
    }

    function applyResearchV64(key) {
      const state=getState();
      ensureV64State();
      const def = V64.research[key];
      if (!def) return false;
      if (!def.repeatable && isResearchUnlockedV64(key)) {
        logMessage(def.label + ' is already researched.', 'bad');
        return false;
      }
      const cost=key==='logistics'?logisticsCost(state):def.cost;
      if(cost===null){logMessage('Logistics is MAX (5/5).','bad');return false;}
      if ((state.researchResource || 0) < cost) {
        logMessage('Need ' + cost + ' research for ' + def.label + '.', 'bad');
        return false;
      }
      if(!RESOURCE_RUNTIME.spend({research:cost}))return false;
      if (key === 'fletching') {
        state.research.fletching = true;
        state.base.workshopLevel = Math.max(state.base.workshopLevel || 0, (state.base.workshopLevel || 0) + 1);
      } else if (key === 'cavalry') {
        state.research.cavalry = true;
        state.player.maxSpeed += V64.cavalryResearchSpeedGain;
      } else if (key === 'torchlight') {
        state.research.torchlight = true;
      } else if (key === 'masonry') {
        state.research.masonry = true;
        state.base.maxHp += 120;
        state.base.hp = Math.min(state.base.maxHp, state.base.hp + 120);
        state.base.wallLevel = Math.max(state.base.wallLevel || 0, (state.base.wallLevel || 0) + 1);
        if (typeof ensureV64State === 'function') ensureV64State();
        if (typeof ensureV65State === 'function') ensureV65State();
        if (typeof ensureV66State === 'function') ensureV66State();
        if (typeof ensureV69State === 'function') ensureV69State();
      } else if (key === 'logistics') {
        RESOURCE_RUNTIME.set('wood', (state.wood || 0) + 100);
        RESOURCE_RUNTIME.set('stone', (state.stone || 0) + 100);
        RESOURCE_RUNTIME.set('food', (state.food || 0) + 100);
        state.v64.researchRepeat.logistics += 1;
      } else if (key === 'cartography') {
        state.research.cartography = true;
        state.minimapCollapsed = false;
      } else if (key === 'towerLanterns') {
        state.research.towerLanterns = true;
      } else if (key === 'deconstruction') {
        state.research.deconstruction = true;
      }
      capKnightSpeedV64();
      createBanner(def.label + ' researched', 'rgba(121, 201, 140, 0.55)');
      logMessage(def.label + ' researched.', 'good');
      markDirty();
      return true;
    }
    return {researchEntriesV64,isResearchUnlockedV64,researchCountLabelV64,researchProgressV64,applyResearchV64};
  }

  function createResearchTree({getState,markDirty,V65,TD_CONTENT,TOWER_TYPES,ensureV65State,hasResearchAccessV65,getTowerTypeForResearchKey,applyGatherRatesV65,RESOURCE_RUNTIME,createBanner,logMessage,getLegacyResearchApi}) {
    function researchDefsV65() {
      const state=getState();
      return TD_CONTENT.createResearchDefinitionsV65(V65);
    }

    function researchLevelV65(key) {
      const state=getState();
      ensureV65State();
      return Math.max(0, Math.min(3, state.v65.researchLevels[key] || 0));
    }

    function researchCostV65(def) {
      const state=getState();
      if (def.kind === 'gather' || def.kind === 'healing') {
        const level = researchLevelV65(def.key);
        return level >= 3 ? null : (def.kind==='healing'?global.TowerDefenseBalance.HEAL_COSTS:V65.gatherCostByLevel)[level];
      }
      return def.key==='logistics'?logisticsCost(state):def.cost;
    }

    function researchUnlockedV65(def) {
      const state=getState();
      if (def.kind === 'gather' || def.kind === 'healing') return researchLevelV65(def.key) >= 3;
      if (def.key === 'logistics') return logisticsCost(state)===null;
      return !!(state.research && state.research[def.key]);
    }

    function researchProgressV65() {
      const state=getState();
      let completed = 0;
      let total = 0;
      researchDefsV65().forEach((def) => {
        if (def.kind === 'gather' || def.kind === 'healing') {
          total += 3;
          completed += researchLevelV65(def.key);
          return;
        }
        if (def.repeatable) return;
        total += 1;
        if (researchUnlockedV65(def)) completed += 1;
      });
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      return { completed, total, pct };
    }

    function applyResearchV65(key) {
      const state=getState();
      ensureV65State();
      if (!hasResearchAccessV65()) {
        logMessage('Build a University before spending research.', 'bad');
        return false;
      }
      const def = researchDefsV65().find((entry) => entry.key === key);
      if (!def) return false;
      if (def.kind === 'gather' || def.kind === 'healing') {
        const level = researchLevelV65(key);
        if (level >= 3) {
          logMessage(def.label + ' is already level 3.', 'bad');
          return false;
        }
        const cost = (def.kind==='healing'?global.TowerDefenseBalance.HEAL_COSTS:V65.gatherCostByLevel)[level];
        if ((state.researchResource || 0) < cost) {
          logMessage('Need ' + cost + ' research for ' + def.label + '.', 'bad');
          return false;
        }
        if(!RESOURCE_RUNTIME.spend({research:cost}))return false;
        state.v65.researchLevels[key] = level + 1;
        applyGatherRatesV65();
        createBanner(def.label + ' level ' + (level + 1), 'rgba(121, 201, 140, 0.55)');
        logMessage(def.label + ' improved to level ' + (level + 1) + '.', 'good');
        markDirty();
        return true;
      }
      if (def.key === 'bookkeeping') {
        if (state.research.bookkeeping) {
          logMessage('Bookkeeping is already researched.', 'bad');
          return false;
        }
        if ((state.researchResource || 0) < def.cost) {
          logMessage('Need ' + def.cost + ' research for Bookkeeping.', 'bad');
          return false;
        }
        RESOURCE_RUNTIME.change({researchResource: -(def.cost)});
        state.research.bookkeeping = true;
        createBanner('Bookkeeping researched', 'rgba(121, 201, 140, 0.55)');
        logMessage('Bookkeeping researched. Dawn summaries now include a damage report.', 'good');
        markDirty();
        return true;
      }
      const towerType = typeof getTowerTypeForResearchKey === 'function' ? getTowerTypeForResearchKey(def.key) : null;
      if (towerType) {
        if (state.research[def.key]) {
          logMessage(def.label + ' is already researched.', 'bad');
          return false;
        }
        if ((state.researchResource || 0) < def.cost) {
          logMessage('Need ' + def.cost + ' research for ' + def.label + '.', 'bad');
          return false;
        }
        RESOURCE_RUNTIME.change({researchResource: -(def.cost)});
        state.research[def.key] = true;
        createBanner(def.label + ' researched', 'rgba(121, 201, 140, 0.55)');
        logMessage(def.label + ' researched. ' + TOWER_TYPES[towerType].label + ' can now be built.', 'good');
        markDirty();
        return true;
      }
      if (getLegacyResearchApi() && typeof getLegacyResearchApi().applyResearch === 'function') {
        const before = state.researchResource || 0;
        const ok = getLegacyResearchApi().applyResearch(key);
        if (ok && key === 'cartography') state.minimapCollapsed = false;
        if (!ok && (state.researchResource || 0) !== before) markDirty();
        return ok;
      }
      return false;
    }
    return {researchDefsV65,researchLevelV65,researchCostV65,researchUnlockedV65,researchProgressV65,applyResearchV65};
  }

  function createGatherRates({getState,markDirty,V65,ECONOMY_TUNING}) {
    function applyGatherRatesV65() {
      const state=getState();
      if (typeof ECONOMY_TUNING === 'undefined' || !ECONOMY_TUNING) return;
      if (!V65.baseRates) {
        V65.baseRates = {
          food: ECONOMY_TUNING.foodPerFarmer || 15,
          wood: ECONOMY_TUNING.woodPerLumberjack || 13,
          stone: ECONOMY_TUNING.stonePerQuarryer || 11,
          repair: 24
        };
      }
      const levels = state && state.v65 && state.v65.researchLevels ? state.v65.researchLevels : {};
      ECONOMY_TUNING.foodPerFarmer = Math.round(V65.baseRates.food * (1 + 0.30 * (levels.food || 0)));
      ECONOMY_TUNING.woodPerLumberjack = Math.round(V65.baseRates.wood * (1 + 0.30 * (levels.wood || 0)));
      ECONOMY_TUNING.stonePerQuarryer = Math.round(V65.baseRates.stone * (1 + 0.30 * (levels.stone || 0)));
      ECONOMY_TUNING.barrierRepairPerBuilder = Math.round(V65.baseRates.repair * (1 + 0.30 * (levels.repair || 0)));
      ECONOMY_TUNING.baseRepairPerBuilder = 0;
    }
    return {applyGatherRatesV65};
  }

  function createGatherUpgrade({getState,markDirty,V65,V78,ECONOMY_TUNING,applyGatherRatesBaseV78}) {
    function applyGatherRatesV78() {
      const state=getState();
      applyGatherRatesBaseV78.apply(this, arguments);
      if (typeof ECONOMY_TUNING === 'undefined' || !ECONOMY_TUNING || !V65 || !V65.baseRates) return;
      const levels = state && state.v65 && state.v65.researchLevels ? state.v65.researchLevels : {};
      ECONOMY_TUNING.foodPerFarmer = Math.round(V65.baseRates.food * (1 + V78.researchTierBonus * (levels.food || 0)));
      ECONOMY_TUNING.woodPerLumberjack = Math.round(V65.baseRates.wood * (1 + V78.researchTierBonus * (levels.wood || 0)));
      ECONOMY_TUNING.stonePerQuarryer = Math.round(V65.baseRates.stone * (1 + V78.researchTierBonus * (levels.stone || 0)));
      ECONOMY_TUNING.barrierRepairPerBuilder = Math.round(V65.baseRates.repair * (1 + V78.researchTierBonus * (levels.repair || 0)));
      ECONOMY_TUNING.baseRepairPerBuilder = 0;
    }
    return {applyGatherRatesV78};
  }

  function createDawnResearch({getState,markDirty,V33,ensureStateV33,ensureWaveExistsV33,clearTownFlagsForNextWaveV33,RESOURCE_RUNTIME,getResearchStateApi,logMessage}) {
    let finishWaveCompletedV33=0,finishWaveResearchGainV33=0;
    function finishWaveV33Pre() {
      const state=getState();
      ensureStateV33();
      finishWaveCompletedV33 = state.nextWave;
      if (getResearchStateApi() && typeof getResearchStateApi().ensureState === 'function') getResearchStateApi().ensureState();
      if (state.v13) state.v13.lastDawnAwarded = Math.max(state.v13.lastDawnAwarded || 0, finishWaveCompletedV33);
      ensureWaveExistsV33(state.nextWave);
      finishWaveResearchGainV33 = Math.max(0, (state.jobs.researchers || 0) * V33.researchPerVillager);
    }

    function finishWaveV33Post() {
      const state=getState();
      ensureStateV33();
      if (finishWaveResearchGainV33 > 0) {
        RESOURCE_RUNTIME.change({researchResource: finishWaveResearchGainV33});
        logMessage(`Researchers produced ${finishWaveResearchGainV33} research.`, 'good');
      }
      state.researchPoints = 0;
      if (state.raidSummary) state.raidSummary.researchGain = finishWaveResearchGainV33;
      clearTownFlagsForNextWaveV33();
      ensureWaveExistsV33(state.nextWave);
      markDirty();
    }
    return {finishWaveV33Pre,finishWaveV33Post};
  }
  function createDawnBonus({getState,markDirty,ensureV65State,makeDamageReportV65,researchLevelV65,RESOURCE_RUNTIME,logMessage}) {
    function finishWaveV65Pre() {
      const state=getState();
      ensureV65State();
    }

    function finishWaveV65Post() {
      const state=getState();
      ensureV65State();
      const current = state.v65.damageCurrent || makeDamageReportV65();
      state.v65.damageLast = {
        knight: Math.round(current.knight || 0),
        towers: Math.round(current.towers || 0),
        followers: Math.round(current.followers || 0),
        town: Math.round(current.town || 0)
      };
      const researchBonusLevel = researchLevelV65('research');
      if (researchBonusLevel > 0 && state.jobs && (state.jobs.researchers || 0) > 0) {
        const extra = Math.round((state.jobs.researchers || 0) * researchBonusLevel);
        RESOURCE_RUNTIME.set('researchResource', (state.researchResource || 0) + extra);
        if (state.raidSummary) state.raidSummary.researchGain = (state.raidSummary.researchGain || 0) + extra;
        logMessage('Scribe training produced +' + extra + ' extra research.', 'good');
      }
      if (state.raidSummary && state.research && state.research.bookkeeping) state.raidSummary.damageReport = { ...state.v65.damageLast };
    }
    return {finishWaveV65Pre,finishWaveV65Post};
  }
  global.TowerDefenseResearch={LOGISTICS_COSTS,logisticsCost,logisticsLevel,createDawnBonus,createLegacyResearch,createResearchEffects,createResearchTree,createGatherRates,createGatherUpgrade,createDawnResearch};
})(typeof window!=='undefined'?window:globalThis);
