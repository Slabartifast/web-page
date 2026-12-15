// Construction menu models and actions. The host supplies live gameplay callbacks,
// so later house/support/research adapters keep their established precedence.
(function attachBuildMenus(global) {
  function createMenus(deps) {
    const {getState, BUILDABLES, TOWER_TYPES, BARRIER_STATS, BUILD_COSTS, WIDTH, HEIGHT,
      getBuildMenuCategoryDetail, getBuildLayerOptionsCurrent, getPlayerMenuCenter,
      getVillageMenuCenter, getPlayerMenuOptions, getVillageMenuOptions, getTowerMenuOptions,
      canPlaceBuildable, canAfford, getTowerResearchKey, isTowerUnlocked, getTowerStats,
      costText, getTorchBuildApiCurrent, getUniversityBuildApiCurrent, getSupportKeys,
      optionForKey, getCurrentTower, worldToScreen, clamp, getBarrierAtPoint, distance,
      isPointOnPlayer, isPointOnVillage, openTownScreenForCurrentWave, closeMenu,
      snapWorldToGrid, ensureBuildState, markDirty, gainResources, createRing,
      createFloater, rebuildRuntimeMap, logMessage, spendResources, recordPurchase,
      buildBarrierAt, buildTowerAt, attemptPlayerUpgrade, attemptTowerUpgrade,
      rebuildCurrentMenu} = deps;

    function makeBuildMenu(x, y, layer = null) {
      if (!layer) {
        return {
          kind: "build",
          title: "Build",
          subtitle: "Choose a category.",
          buildLayer: null,
          anchorX: x,
          anchorY: y,
          options: [
            { key: "cat_towers", label: "Towers", cost: "", detail: getBuildMenuCategoryDetail("tower"), disabled: false, accent: "#dce8bf", tag: "tower" },
            { key: "cat_support", label: "Support", cost: "", detail: getBuildMenuCategoryDetail("support"), disabled: false, accent: "#ffb04a", tag: "support" }
          ]
        };
      }
      return {
        kind: "build",
        title: layer === "towers" ? "Towers" : "Support",
        subtitle: layer === "towers" ? "Choose a tower for this spot." : "Choose a support buildable.",
        buildLayer: layer,
        anchorX: x,
        anchorY: y,
        options: getBuildLayerOptionsCurrent(x, y, layer)
      };
    }

    function makePlayerMenu() {
      const center = getPlayerMenuCenter();
      return {
        kind: "player",
        title: "Knight upgrades",
        subtitle: "Sharpen the rider between waves.",
        anchorX: center.x,
        anchorY: center.y,
        options: getPlayerMenuOptions()
      };
    }

    function makeVillageMenu() {
      const center = getVillageMenuCenter();
      return {
        kind: "village",
        title: "Village upgrades",
        subtitle: "Strengthen the center before the next wave.",
        anchorX: center.x,
        anchorY: center.y,
        options: getVillageMenuOptions()
      };
    }

    function makeTowerMenu(tower) {
      return {
        kind: "tower",
        title: `${TOWER_TYPES[tower.type].label}`,
        subtitle: "Improve this tower.",
        anchorX: tower.x,
        anchorY: tower.y,
        targetId: tower.id,
        options: getTowerMenuOptions(tower)
      };
    }

    function buildMenuOptionFor(key, x, y) {
      const buildable = BUILDABLES[key];
      if (!buildable) return null;
      const valid = canPlaceBuildable(x, y, key);
      const affordable = canAfford(buildable.costs);
      const researchKey = buildable.category === 'tower' ? getTowerResearchKey(key) : null;
      const unlocked = !researchKey || isTowerUnlocked(key);
      const disabled = !valid || !affordable || !unlocked;
      let detail = '';
      if (buildable.category === 'tower') {
        const tower = getTowerStats(key);
        const footprint = `${tower.footprintCols || 1}x${tower.footprintRows || 1}`;
        const splash = tower.splashRadius ? ` Splash ${Math.round(tower.splashRadius)}.` : '';
        detail = `${TOWER_TYPES[key].label}. Damage ${Math.round(tower.damage)}. Range ${Math.round(tower.range)}. Footprint ${footprint}.${splash} Costs ${costText(buildable.costs)}.`;
      } else {
        const stats = BARRIER_STATS[key];
        detail = `${buildable.label}. ${key === 'wall' ? 'Blocks raiders and brutes.' : 'Blocks enemies but lets allies pass.'} HP ${stats.hp}. Costs ${costText(buildable.costs)}.`;
      }
      return {
        key,
        label: buildable.label,
        cost: costText(buildable.costs),
        costs: { ...buildable.costs },
        detail,
        disabled,
        disabledReason: !unlocked ? `Research ${buildable.label} first.` : (!affordable ? `Need ${costText(buildable.costs)}.` : 'Grid cell blocked.'),
        accent: buildable.accent,
        tag: buildable.tag,
        buildCategory: buildable.category
      };
    }

    function getLiveTowerBuildKeys() {
      return Object.keys(BUILDABLES).filter((key) => BUILDABLES[key] && BUILDABLES[key].category === 'tower');
    }

    function getLiveSupportBuildKeys() {
      const ordered = [];
      const seen = new Set();
      const pushKey = (key) => {
        if (!key || seen.has(key)) return;
        seen.add(key);
        ordered.push(key);
      };
      ['wall', 'gate'].forEach((key) => {
        if (BUILDABLES[key] && BUILDABLES[key].category !== 'tower') pushKey(key);
      });
      Object.keys(BUILDABLES).forEach((key) => {
        if (BUILDABLES[key] && BUILDABLES[key].category !== 'tower') pushKey(key);
      });
      if (getTorchBuildApiCurrent()) pushKey('torch');
      if (getUniversityBuildApiCurrent()) pushKey('university');
      return ordered;
    }

    function getLiveBuildMenuKeys() {
      return getLiveTowerBuildKeys().concat(getSupportKeys());
    }

    function torchBuildOptionFor(x, y) {
      const api = getTorchBuildApiCurrent();
      return api ? api.getTorchBuildOption(x, y) : null;
    }

    function buildMenuOptionFromKey(key, x, y) {
      if (key === 'torch') return torchBuildOptionFor(x, y);
      if (key === 'university') {
        const api = getUniversityBuildApiCurrent();
        return api ? api.getUniversityBuildOption(x, y) : null;
      }
      return buildMenuOptionFor(key, x, y);
    }

    function getBuildMenuOptionsForKeys(keys, x, y) {
      return (keys || []).map((key) => optionForKey(key, x, y)).filter(Boolean);
    }

    function makeBarrierMenu(barrier) {
      const repairCost = getBarrierMenuCost(barrier, 'repair');
      const reinforceCost = getBarrierMenuCost(barrier, 'reinforce');
      const buildCost = BUILD_COSTS.barrier[barrier.kind] || { wood: 0, stone: 0 };
      const refund = {
        wood: Math.max(0, Math.ceil((buildCost.wood || 0) * 0.5) + (barrier.reinforceLevel || 0) * 2),
        stone: Math.max(0, Math.ceil((buildCost.stone || 0) * 0.5) + (barrier.reinforceLevel || 0) * 2)
      };
      const refundText = `${refund.wood}w Â· ${refund.stone}s`;
      const full = barrier.hp >= barrier.maxHp;
      return {
        kind: 'barrier',
        title: barrier.kind === 'gate' ? 'Gate' : 'Wall',
        subtitle: 'Repair, fortify, or tear down this defense.',
        anchorX: barrier.x,
        anchorY: barrier.y,
        targetId: barrier.id,
        options: [
          {
            key: 'repair',
            label: 'Repair',
            cost: costText(repairCost),
            detail: `Restore 65 HP. Current ${Math.round(barrier.hp)} / ${Math.round(barrier.maxHp)}.`,
            disabled: full || !canAfford(repairCost),
            disabledReason: full ? 'Already fully repaired.' : `Need ${costText(repairCost)}.`
          },
          {
            key: 'reinforce',
            label: 'Fortify',
            cost: costText(reinforceCost),
            level: barrier.reinforceLevel || 0,
            detail: `Add 42 max HP and heal 28 HP. Current level ${barrier.reinforceLevel || 0}.`,
            disabled: !canAfford(reinforceCost),
            disabledReason: `Need ${costText(reinforceCost)}.`
          },
          {
            key: 'demolish',
            label: 'Remove',
            cost: `+${refundText}`,
            detail: `Tear this segment down and reclaim ${refundText}.`,
            disabled: false,
            disabledReason: ''
          }
        ]
      };
    }

    function getBarrierMenuCost(barrier, action) {
      if (action === 'repair') {
        return barrier.kind === 'gate' ? { wood: 6, stone: 4 } : { wood: 4, stone: 3 };
      }
      return barrier.kind === 'gate' ? { wood: 10, stone: 8 } : { wood: 8, stone: 6 };
    }

    function getMenuCenter(menu) {
      const state = getState();
      let rawX = menu.anchorX;
      let rawY = menu.anchorY;
      if (menu.kind === 'player') {
        const center = getPlayerMenuCenter();
        rawX = center.x;
        rawY = center.y;
      } else if (menu.kind === 'tower') {
        const tower = getCurrentTower(menu.targetId);
        if (!tower) return null;
        rawX = tower.x;
        rawY = tower.y;
      } else if (menu.kind === 'barrier') {
        const barrier = state.barriers.find((entry) => entry.id === menu.targetId && entry.hp > 0);
        if (!barrier) return null;
        rawX = barrier.x;
        rawY = barrier.y;
      }
      const screen = worldToScreen(rawX, rawY);
      const optionCount = Math.max(1, menu.options.length);
      const baseOrbit = optionCount >= 5 ? 112 : optionCount === 4 ? 104 : 96;
      const baseOption = optionCount >= 5 ? 42 : 44;
      const baseCenter = optionCount >= 5 ? 54 : 58;
      const desiredExtent = baseOrbit + baseOption + 18;
      const maxExtentX = Math.max(86, WIDTH / 2 - 10);
      const maxExtentY = Math.max(70, HEIGHT / 2 - 10);
      const scale = Math.min(1, maxExtentX / desiredExtent, maxExtentY / desiredExtent);
      const orbitRadius = Math.max(54, Math.round(baseOrbit * scale));
      const optionRadius = Math.max(28, Math.round(baseOption * scale));
      const centerRadius = Math.max(38, Math.round(baseCenter * scale));
      const margin = orbitRadius + optionRadius + 10;
      let centerX = WIDTH <= margin * 2 ? WIDTH / 2 : clamp(screen.x, margin, WIDTH - margin);
      let centerY = HEIGHT <= margin * 2 ? HEIGHT / 2 : clamp(screen.y, margin, HEIGHT - margin);
      if (menu && menu.kind === 'build' && menu.buildLayer && scale < 0.9) {
        centerX = Math.max(WIDTH * 0.7, WIDTH - margin - 4);
        centerY = HEIGHT / 2;
      }
      return {
        x: centerX,
        y: centerY,
        orbitRadius,
        optionRadius,
        centerRadius,
        compactScale: scale
      };
    }

    function rebuildMenu(menu) {
      const state = getState();
      if (!menu || state.phase !== 'build') return null;
      if (menu.kind === 'build') return makeBuildMenu(menu.anchorX, menu.anchorY, menu.buildLayer || null);
      if (menu.kind === 'player') return makePlayerMenu();
      if (menu.kind === 'tower') {
        const tower = getCurrentTower(menu.targetId);
        return tower ? makeTowerMenu(tower) : null;
      }
      if (menu.kind === 'university') {
        const university=state.university,api=getUniversityBuildApiCurrent();
        return university && university.hp>0 && university.id===menu.targetId
          ? api.makeMaintenanceMenu(university) : null;
      }
      if (menu.kind === 'barrier') {
        const barrier = state.barriers.find((entry) => entry.id === menu.targetId && entry.hp > 0);
        return barrier ? makeBarrierMenu(barrier) : null;
      }
      return null;
    }

    function openMenuForContext(x, y) {
      const state = getState();
      if (state.phase !== 'build') return;
      const universityApi = getUniversityBuildApiCurrent();
      if (universityApi && typeof universityApi.getUniversityAtPoint === 'function') {
        const university = universityApi.getUniversityAtPoint(x, y);
        if (university) {
          universityApi.openMaintenance(university);
          markDirty();
          return;
        }
      }

      const barrier = getBarrierAtPoint(x, y);
      if (barrier) {
        state.menu = makeBarrierMenu(barrier);
        markDirty();
        return;
      }
      const tower = state.towers.find((entry) => distance(x, y, entry.x, entry.y) <= entry.radius + 12);
      if (tower) {
        state.menu = makeTowerMenu(tower);
        markDirty();
        return;
      }
      if (isPointOnPlayer(x, y)) {
        state.menu = makePlayerMenu();
        markDirty();
        return;
      }
      if (isPointOnVillage(x, y)) {
        openTownScreenForCurrentWave();
        return;
      }
      const snapped = snapWorldToGrid(x, y);
      state.menu = makeBuildMenu(snapped.x, snapped.y);
      ensureBuildState();
      markDirty();
    }

    function attemptBarrierAction(barrierId, action) {
      const state = getState();
      const barrier = state.barriers.find((entry) => entry.id === barrierId && entry.hp > 0);
      if (!barrier) return;
      if (action === 'demolish') {
        const buildCost = BUILD_COSTS.barrier[barrier.kind] || { wood: 0, stone: 0 };
        const refund = {
          wood: Math.max(0, Math.ceil((buildCost.wood || 0) * 0.5) + (barrier.reinforceLevel || 0) * 2),
          stone: Math.max(0, Math.ceil((buildCost.stone || 0) * 0.5) + (barrier.reinforceLevel || 0) * 2)
        };
        state.barriers = state.barriers.filter((entry) => entry.id !== barrier.id);
        gainResources(refund);
        createRing(barrier.x, barrier.y, 'rgba(214, 190, 142, 0.48)', 8, 34, 0.24, 3);
        createFloater(`+${refund.wood}w +${refund.stone}s`, barrier.x, barrier.y - 24, '#f3e2b2', 13);
        closeMenu();
        rebuildRuntimeMap(true);
        logMessage(`${barrier.kind === 'gate' ? 'Gate' : 'Wall'} removed and salvaged.`, 'good');
        return;
      }
      const cost = getBarrierMenuCost(barrier, action);
      if (!canAfford(cost)) {
        logMessage(`Need ${costText(cost)} for that defense action.`, 'bad');
        return;
      }
      spendResources(cost);
      recordPurchase();
      if (action === 'repair') {
        barrier.hp = Math.min(barrier.maxHp, barrier.hp + 65);
        logMessage(`${barrier.kind === 'gate' ? 'Gate' : 'Wall'} repaired.`, 'good');
      } else {
        barrier.reinforceLevel = (barrier.reinforceLevel || 0) + 1;
        barrier.maxHp += 42;
        barrier.hp = Math.min(barrier.maxHp, barrier.hp + 28);
        logMessage(`${barrier.kind === 'gate' ? 'Gate' : 'Wall'} fortified.`, 'good');
      }
      createRing(barrier.x, barrier.y, 'rgba(196, 182, 159, 0.58)', 8, 34, 0.28, 3);
      createFloater(action === 'repair' ? 'Repair' : 'Fortify', barrier.x, barrier.y - 24, '#efe6d9', 13);
      rebuildRuntimeMap(true);
    }

    function handleMenuSelection(option) {
      const state = getState();
      if (!state.menu || !option) return;
      if (option.disabled) {
        if (option.disabledReason) logMessage(option.disabledReason, 'bad');
        return;
      }
      const menu = state.menu;
      if (menu.kind === 'build') {
        if (option.key === 'cat_towers') {
          state.menu = makeBuildMenu(menu.anchorX, menu.anchorY, 'towers');
          markDirty();
          return;
        }
        if (option.key === 'cat_support') {
          state.menu = makeBuildMenu(menu.anchorX, menu.anchorY, 'support');
          markDirty();
          return;
        }
        if (option.key === 'cat_back') {
          state.menu = makeBuildMenu(menu.anchorX, menu.anchorY, null);
          markDirty();
          return;
        }
        if (option.key === 'torch') {
          const api = getTorchBuildApiCurrent();
          if (api) api.buildTorchAt(menu.anchorX, menu.anchorY);
          return;
        }
        if (option.key === 'university') {
          const api = getUniversityBuildApiCurrent();
          if (api) api.buildUniversityAt(menu.anchorX, menu.anchorY);
          return;
        }
        const buildable = typeof BUILDABLES !== 'undefined' && BUILDABLES ? BUILDABLES[option.key] : null;
        if (buildable && buildable.category === 'barrier') buildBarrierAt(option.key, menu.anchorX, menu.anchorY);
        else buildTowerAt(option.key, menu.anchorX, menu.anchorY);
        return;
      }
      if (menu.kind === 'player') {
        attemptPlayerUpgrade(option.key);
        state.menu = rebuildCurrentMenu(menu);
        return;
      }
      if (menu.kind === 'tower') {
        attemptTowerUpgrade(menu.targetId, option.key);
        state.menu = rebuildCurrentMenu(menu);
        return;
      }
      if (menu.kind === 'barrier') {
        attemptBarrierAction(menu.targetId, option.key);
        state.menu = rebuildCurrentMenu(menu);
      }
    }

    return {makeBuildMenu, makePlayerMenu, makeVillageMenu, makeTowerMenu, buildMenuOptionFor, getLiveTowerBuildKeys, getLiveSupportBuildKeys, getLiveBuildMenuKeys, torchBuildOptionFor, buildMenuOptionFromKey, getBuildMenuOptionsForKeys, makeBarrierMenu, getBarrierMenuCost, getMenuCenter, rebuildMenu, openMenuForContext, attemptBarrierAction, handleMenuSelection};
  }


  // Each feature supplies its current placement/resource callbacks. The small
  // adapters below describe menus without duplicating construction or economy.
  function createTorchMenus({ensureState, inspect, canAfford, costText, config}) {
    function buildOption(x, y) {
      ensureState();
      const check = inspect(x, y);
      const affordable = canAfford(config.torchCost);
      return {
        key: 'torch',
        label: 'Torch',
        cost: costText(config.torchCost),
        costs: { ...config.torchCost },
        detail: `Light source. Costs ${costText(config.torchCost)}. Enemies can destroy it.`,
        disabled: !check.ok || !affordable,
        disabledReason: !affordable ? `Need ${costText(config.torchCost)}.` : check.reason,
        accent: '#ffb04a',
        tag: 'light',
        buildCategory: 'support'
      };
    }
    return {buildOption};
  }

  function createUniversityMenus({inspect, canAfford, costText, config}) {
    function buildOption(x, y) {
      const check = inspect(x, y);
      const affordable = canAfford(config.universityCost);
      return {
        key: 'university',
        label: 'University',
        cost: costText(config.universityCost),
        costs: { ...config.universityCost },
        detail: 'Unlocks the research tree while standing. Enemies can destroy it. Footprint: 2x3 tiles.',
        disabled: !check.ok || !affordable,
        disabledReason: !affordable ? ('Need ' + costText(config.universityCost) + '.') : check.reason,
        accent: '#9fd1ff',
        tag: 'research',
        buildCategory: 'support'
      };
    }
    return {buildOption};
  }

  function createHouseMenus({getState, inspect, canAfford, costText, config}) {
    function buildOption(x, y) {
      const check = inspect(x, y);
      const affordable = canAfford(config.houseCost);
      return {
        key: 'house',
        label: 'House',
        cost: costText(config.houseCost),
        costs: { ...config.houseCost },
        detail: `Adds ${config.houseCapacity} housing. Villagers stop growing when housing is full. Footprint: 2x2 tiles.`,
        disabled: !check.ok || !affordable,
        disabledReason: !affordable ? ('Need ' + costText(config.houseCost) + '.') : check.reason,
        accent: '#d7b27b',
        tag: 'housing',
        buildCategory: 'support'
      };
    }
    function makeMenu(house) {
      const state = getState();
      const full = house.hp >= house.maxHp;
      const repairAffordable = canAfford(config.houseRepairCost);
      const salvageRate = state.research && state.research.deconstruction ? '90%' : '50%';
      const refund = {
        wood: Math.max(0, Math.ceil((config.houseCost.wood || 0) * ((state.research && state.research.deconstruction) ? 0.9 : 0.5)))
      };
      return {
        kind: 'house',
        title: 'House',
        subtitle: `Shelters ${config.houseCapacity} villagers. Current HP ${Math.round(house.hp)} / ${Math.round(house.maxHp)}.`,
        anchorX: house.x,
        anchorY: house.y,
        targetId: house.id,
        options: [
          {
            key: 'repair',
            label: 'Repair',
            cost: costText(config.houseRepairCost),
            detail: `Restore ${config.houseRepairAmount} HP. Houses protect future villager growth.`,
            disabled: full || !repairAffordable,
            disabledReason: full ? 'Already fully repaired.' : ('Need ' + costText(config.houseRepairCost) + '.')
          },
          {
            key: 'demolish',
            label: 'Salvage',
            cost: '+' + refund.wood + 'w',
            detail: `Remove the house and refund ${salvageRate} of its wood cost.`,
            disabled: false,
            disabledReason: ''
          }
        ]
      };
    }
    return {buildOption, makeMenu};
  }

  function createSupportMenus({getDefinition, inspect, canAfford, costText}) {
    function buildOption(key, x, y) {
      const def = getDefinition(key);
      const check = inspect(key, x, y);
      const affordable = canAfford(def.costs);
      return {
        key,
        label: def.label,
        cost: '',
        costs: { ...def.costs },
        detail: def.detail,
        disabled: !check.ok || !affordable,
        disabledReason: !check.ok ? check.reason : ('Need ' + costText(def.costs) + '.'),
        accent: def.accent,
        tag: def.tag
      };
    }
    function makeMenu(building) {
      const def = getDefinition(building.kind);
      return {
        kind: 'support-building',
        title: def.title,
        targetId: building.id,
        anchorX: building.x,
        anchorY: building.y,
        options: [
          { key: 'repair', label: 'Repair', cost: '', costs: { ...def.repairCost }, detail: 'Restore ' + def.repairAmount + ' HP to this support building.', disabled: building.hp >= building.maxHp || !canAfford(def.repairCost), disabledReason: building.hp >= building.maxHp ? 'Already fully repaired.' : ('Need ' + costText(def.repairCost) + '.') },
          { key: 'remove', label: 'Remove', cost: '+50%', detail: 'Tear it down and reclaim half the building cost.', disabled: false, disabledReason: '' }
        ]
      };
    }
    return {buildOption, makeMenu};
  }

  function createUniversityMaintenance({getState,resources,rebuild,markDirty,logMessage}){
    const repair={wood:18,stone:12},cost={wood:85,stone:55};
    function makeMenu(u){
      const s=getState(),rate=s.research?.deconstruction ? 0.9 : 0.5;
      return {kind:'university',targetId:u.id,title:'University',anchorX:u.x,anchorY:u.y,subtitle:`HP ${Math.round(u.hp)} / ${Math.round(u.maxHp)}`,
        options:[{key:'repair',label:'Repair',cost:'18w 12s',costs:{...repair},detail:'Restore 120 HP.',disabled:u.hp>=u.maxHp||!resources.canAfford(repair),disabledReason:u.hp>=u.maxHp?'Already fully repaired.':'Need 18 wood and 12 stone.'},
        {key:'demolish',label:'Salvage',cost:`+${Math.ceil(cost.wood*rate)}w ${Math.ceil(cost.stone*rate)}s`,detail:'Remove the University. Research can still be opened from Town, but purchases need a University.',disabled:false}]};
    }
    function open(u){const s=getState();s.townOpen=false;s.v33ResearchOpen=false;s.menu=makeMenu(u);markDirty();}
    function handle(option){
      const s=getState(),u=s.university;if(!u||u.hp<=0||s.menu?.targetId!==u.id)return;
      if(option.key==='repair'){
        if(u.hp>=u.maxHp)return;
        if(!resources.spend(repair)){logMessage('Need 18 wood and 12 stone.','bad');return;}
        u.hp=Math.min(u.maxHp,u.hp+120);s.menu=makeMenu(u);logMessage('University repaired.','good');
      }else if(option.key==='demolish'){
        const rate=s.research?.deconstruction ? 0.9 : 0.5;
        resources.gain({wood:Math.ceil(cost.wood*rate),stone:Math.ceil(cost.stone*rate)});
        s.university=null;if(s.jobs)s.jobs.researchers=0;s.menu=null;rebuild();logMessage('University salvaged. Researchers return to idle work.','good');
      }
      markDirty();
    }
    return {open,handle,makeMenu};
  }
  global.TowerDefenseBuildMenu = {createMenus, createTorchMenus, createUniversityMenus, createHouseMenus, createSupportMenus,createUniversityMaintenance};
})(typeof window !== 'undefined' ? window : globalThis);
