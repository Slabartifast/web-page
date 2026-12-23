(function () {
  const App = (window.FjordFritert = window.FjordFritert || {});
  App.trackReputation = function(state) {
    state.stats ||= {};
    let reputation=Number(state.reputation)||0,dev=!!state.devFreeUpgrades;
    state.stats.reputationDevUsed ||= dev||!!state.devMode;
    const record=()=>{if(!state.stats.reputationDevUsed){let past=0;try{past=Number(localStorage.getItem('fish-best-reputation'))||0;}catch{}state.stats.bestReputation=Math.max(Number(state.stats.bestReputation)||0,reputation,Math.min(100,past));try{localStorage.setItem('fish-best-reputation',String(state.stats.bestReputation));}catch{}}};
    Object.defineProperty(state,'reputation',{enumerable:true,configurable:true,get:()=>reputation,set:value=>{reputation=Math.max(0,Math.min(100,Number(value)||0));record();}});
    Object.defineProperty(state,'devFreeUpgrades',{enumerable:true,configurable:true,get:()=>dev,set:value=>{dev=!!value;if(dev)state.stats.reputationDevUsed=true;}});
    record();App.leaderboardState=state;return state;
  };

  App.ASSET_MODE = "vector";
  App.WORLD_WIDTH = 960;
  App.WORLD_HEIGHT = 540;
  App.TOP_BANNER_HEIGHT = 86;
  App.BOTTOM_BAR_HEIGHT = 58;

  App.utils = {
    clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    },
    lerp(start, end, amount) {
      return start + (end - start) * amount;
    },
    distance(x1, y1, x2, y2) {
      return Math.hypot(x2 - x1, y2 - y1);
    },
    weightedPick(entries, getWeight) {
      let total = 0;
      for (let i = 0; i < entries.length; i += 1) {
        total += Math.max(0, getWeight(entries[i]));
      }
      if (total <= 0) {
        return null;
      }
      let roll = Math.random() * total;
      for (let i = 0; i < entries.length; i += 1) {
        roll -= Math.max(0, getWeight(entries[i]));
        if (roll <= 0) {
          return entries[i];
        }
      }
      return entries[entries.length - 1];
    },
    deepClone(value) {
      return JSON.parse(JSON.stringify(value));
    },
    deepMerge(base, extra) {
      if (Array.isArray(base)) {
        return Array.isArray(extra) ? extra.slice() : base.slice();
      }
      if (!base || typeof base !== "object") {
        return extra === undefined ? base : extra;
      }
      const merged = { ...base };
      Object.keys(extra || {}).forEach((key) => {
        if (!(key in base)) {
          merged[key] = extra[key];
          return;
        }
        const baseValue = base[key];
        const extraValue = extra[key];
        if (
          baseValue &&
          extraValue &&
          typeof baseValue === "object" &&
          typeof extraValue === "object" &&
          !Array.isArray(baseValue) &&
          !Array.isArray(extraValue)
        ) {
          merged[key] = App.utils.deepMerge(baseValue, extraValue);
        } else {
          merged[key] = extraValue;
        }
      });
      return merged;
    },
    formatKr(amount) {
      return `${Math.round(amount)} kr`;
    },
  };

  // Oppdrag and achievements share one set of milestones below.

  App.SKILLS = {
    casting: {
      id: "casting",
      name: "Kasteteknikk",
      maxLevel: 5,
      description: "Lengre kast. Dypere kast gir bedre odds.",
    },
    instincts: {
      id: "instincts",
      name: "Fiskeblikk",
      maxLevel: 5,
      description: "Mer tid på nappet og bredere tilslagssone.",
    },
    reeling: {
      id: "reeling",
      name: "Rolig hånd",
      maxLevel: 5,
      description: "Større grønn sone, raskere fremdrift og mindre tap i fiskekampen.",
    },
    commerce: {
      id: "commerce",
      name: "Markedssans",
      maxLevel: 5,
      description: "Bedre priser på rettene.",
    },
    social: { id: "social", name: "Sosial sommerfugl", maxLevel: 5,
      description: "Bedre vertskap og driks." },
    kitchen: { id: "kitchen", name: "Kjøkkenhånd", maxLevel: 5,
      description: "Bedre mat og håndverk." },
  };
  const milestone=(id,name,hint,progress,target=1,rewardMoney=15)=>({id,name,title:name,hint,description:hint,progress,target,rewardMoney,rewardXp:10,check:s=>progress(s)>=target});
  const count=id=>s=>s.stats.catchesByFishId[id]||0;
  const recipe=id=>s=>s.stats.recipesServed?.[id]||0;
  App.ACHIEVEMENTS = [
    milestone("first_catch","Første napp","Fang din første fisk.",s=>s.stats.totalCaught,1,10),
    milestone("ten_catches","En stødig start","Fang ti fisk.",s=>s.stats.totalCaught,10),
    milestone("fifty_catches","Fiskelykke","Fang femti fisk.",s=>s.stats.totalCaught,50,25),
    milestone("five_species","Artsjeger","Oppdag fem arter.",s=>App.getDiscoveredFishCount(s),5),
    milestone("ten_species","Nysgjerrig fisker","Oppdag ti arter.",s=>App.getDiscoveredFishCount(s),10,25),
    milestone("heavy","Tung dag","Fang 10 kg fisk totalt.",s=>s.stats.totalWeight,10),
    milestone("abbor_five","Stripete venner","Fang fem abbor.",count("abbor"),5),
    milestone("tiny_friends","Småfisk teller","Fang ti lauer eller mort.",s=>count("laue")(s)+count("mort")(s),10),
    milestone("mountain_char","Fjellets sølv","Fang en røye.",count("roye")),
    milestone("river_salmon","Mot strømmen","Fang en laks.",count("laks"),1,25),
    milestone("first_pike","Tenner på kroken","Fang en gjedde.",count("gjedde")),
    milestone("cod_three","Torsk til huset","Fang tre torsk.",count("torsk"),3),
    milestone("halibut","Flat overraskelse","Fang en kveite.",count("kveite"),1,25),
    milestone("sea_edge","Ved verdens ende","Kjør båten til østre eller søndre kartkant.",s=>+!!s.stats.boatEdge,1,20),
    milestone("shelter","Fiske rundt naturen","Fang tre fisk ved naturlig ly.",s=>s.stats.coverCatches||0,3),
    milestone("school","Les vannet","Fang tre fisk fra en stim du lokket til agnet.",s=>s.stats.schoolCatches||0,3),
    milestone("release","Tilbake til vannet","Slipp ut fem fangede fisk.",s=>s.stats.released||0,5),
    milestone("bait_variety","Prøv noe nytt","Fang fisk med tre ulike agn eller sluk.",s=>Object.keys(s.stats.baitCatches||{}).length,3),
    milestone("four_waters","Vannvandrer","Fang fisk i tjern, elv, fjellvann og sjø.",s=>Object.keys(s.stats.fishedZones||{}).length,4,25),
    milestone("cook","Første servering","Server ditt første fiskemåltid.",s=>s.stats.totalServed||0),
    milestone("pike_cakes","Farmors gjeddekaker","Server tre porsjoner gjeddekaker.",s=>s.stats.pikeCakePortions||0,3,20),
    milestone("recipe_kaker","Kaker til alle","Server fem porsjoner fiskekaker.",recipe("kaker"),5),
    milestone("recipe_kokt","Rolig småkoking","Server fem porsjoner kokt fisk.",recipe("kokt"),5),
    milestone("recipe_stekt","Gylden skorpe","Server fem gode stekte fiskemåltider.",s=>s.stats.goodFried||0,5),
    milestone("recipe_variety","En variert meny","Server tre ulike tilberedninger.",s=>Object.keys(s.stats.recipesServed||{}).length,3),
    milestone("tank","Til senere","Spar fisk i tanken.",s=>s.fishTank.length),
    milestone("happy_evening","Alle gikk mette","Ha fem fornøyde gjester uten avviste eller sultne.",s=>+!!s.stats.happyEvening),
    milestone("reputation","Godt rykte","Nå 20 i rykte.",s=>s.reputation,20,20),
    milestone("coast_favourite","Bygdas favoritt","Nå 50 i rykte.",s=>s.reputation,50,25),
    milestone("veteran","Fast fisker","Start dag ti.",s=>s.day,10),
  ];
  App.QUESTS=App.ACHIEVEMENTS;
  App.BALANCE_VERSION="2026-12-18-legacy-v7";
  App.recordBalanceEvent=function(state,type,data={}) {
    if(!Array.isArray(state.balanceLog))state.balanceLog=[];
    const payload={...data};if(payload.type){payload.category=payload.type;delete payload.type;}
    state.balanceLog.push({version:App.BALANCE_VERSION,day:state.day,clock:Math.round(360+(180-state.dayTimeRemaining)*4),...payload,type});
    if(state.balanceLog.length>800){state.balanceDiscarded=(state.balanceDiscarded||0)+state.balanceLog.length-800;state.balanceLog=state.balanceLog.slice(-800);}
  };
  App.exportBalanceLog=state=>JSON.stringify({format:"Fjord & Fritert balanselogg",version:App.BALANCE_VERSION,
    day:state.day,level:state.level,xp:state.xp,money:state.money,reputation:state.reputation,
    developerMode:!!state.devFreeUpgrades,equipment:state.equipment,skills:state.skills,activeBait:state.activeBaitId,ownedBaits:state.ownedBaits,
    stats:state.stats,legacy:state.legacy,lastDaySummary:state.lastDaySummary,discardedEvents:state.balanceDiscarded||0,events:state.balanceLog||[]},null,2);
  App.syncAchievements = function (state) {
    state.achievements=state.achievements||[];
    for(const entry of App.ACHIEVEMENTS) {
      if(state.achievements.some(e=>e.id===entry.id)||!entry.check(state))continue;
      state.achievements.push({id:entry.id,day:state._hydrating?0:state.day});
      if(!state._hydrating) {
        state.money+=entry.rewardMoney;
        App.gainXp(state,entry.rewardXp);
        App.addMessage(state,`Oppdrag fullført: ${entry.name}! +${entry.rewardMoney} kr`);
        App.recordBalanceEvent(state,"milestone",{id:entry.id,reward:entry.rewardMoney});
      }
    }
  };

  App.getPlayableViewport = function getPlayableViewport() {
    return {
      x: 0,
      y: App.TOP_BANNER_HEIGHT,
      width: App.WORLD_WIDTH,
      height: App.WORLD_HEIGHT - App.TOP_BANNER_HEIGHT - App.BOTTOM_BAR_HEIGHT,
    };
  };

  App.createEmptyFishingState = function createEmptyFishingState() {
    return {
      mode: "idle",
      timer: 0,
      charge: 0,
      chargeDirection: 1,
      inputLock: 0,
      castPower: 0,
      castStrength: 0,
      aim: 0.5,
      aimDirection: 1,
      castAngle: null,
      retrieveArmed: false,
      retrieveHold: 0,
      hookMarker: 0,
      hookDirection: 1,
      hookCenter: 0.5,
      hookWidth: 0.25,
      hookTime: 0,
      fishPosition: 0.35,
      fishDestination: 0.35,
      fishMoveTimer: 0,
      fishSpeed: 0.3,
      fishJumpiness: 1,
      waterDepth: 0,
      waitTime: 0,
      jigCooldown: 0,
      jigCount: 0,
      jigTimer: 0,
      biteWindow: 0,
      marker: 0.5,
      markerVelocity: 0,
      targetCenter: 0.5,
      targetWidth: 0.3,
      targetVelocity: 0.14,
      progress: 0.3,
      tension: 0.18,
      burstTimer: 0,
      message: "",
      hint: "",
      castPoint: null,
      hookedFishId: null,
      reactionScore: 0,
      reelScore: 0,
      result: null,
      elapsed: 0,
      exclamationTimer: 0,
    };
  };

  App.createDayStats = function createDayStats(xp) {
    return {
      caughtCount: 0,
      xpGained: 0,
      catches: [],
      startXp: xp || 0,
    };
  };

  App.createEmptyStateTemplate = function createEmptyStateTemplate() {
    return {
      day: 1,
      dayTimeRemaining: 180,
      worldTime: 0,
      fishSchools: null,
      phase: "welcome",
      money: 180,
      xp: 0,
      level: 1,
      skillPoints: 0,
      devFreeUpgrades: false,
      achievements: [],
      visitedMapIds: [],
      skills: {
        casting: 0,
        instincts: 0,
        reeling: 0,
        commerce: 0,
        social: 0,
        kitchen: 0,
      },
      currentMapId: "skogstjern",
      unlockedMapIds: ["skogstjern"],
      equipment: {
        rodLevel: 1,
        reelLevel: 1,
        lineLevel: 1,
        restaurantLevel: 1,
        boatLevel: 0,
        bagLevel: 1,
        tankLevel: 0,
        kitchenLevel: 0,
        chairsLevel: 0,
        comfortLevel: 0,
        serviceLevel: 0,
        wholesaleLevel: 0,
      },
      ownedBaits: {
        mais: true,
      },
      activeBaitId: "mais",
      inventory: [],
      fishTank: [],
      restaurantPlan: {},
      reputation: 0,
      lastReview: 0,
      evening: null,
      customerMix: [],
      pendingCatch: null,
      catchLog: [],
      messageLog: [],
      lastDaySummary: null,
      dailyDemand: null,
      dayStats: App.createDayStats(0),
      player: {
        x: 170,
        y: 320,
        radius: 14,
        speed: 170,
        facingX: 1,
        facingY: 0,
      },
      fishing: App.createEmptyFishingState(),
      journal: {},
      stats: {
        totalCaught: 0,
        totalSold: 0,
        totalWeight: 0,
        bestDayRevenue: 0,
        catchesByFishId: {},
        soldByFishId: {},
      },
      questState: {
        activeQuestIds: [],
        completedQuestIds: [],
      },
      ui: {
        activePanel: null,
        logCollapsed: false,
      },
    };
  };

  App.createInitialState = function createInitialState() {
    const state = App.createEmptyStateTemplate();
    state.catchLog = [
      "Kom hjem med dagens fangst innen kl 18",
    ];
    return App.hydrateState(state);
  };

  App.getLevelFromXp = function getLevelFromXp(xp) {
    return Math.max(1, Math.floor(Math.sqrt((xp || 0) / 90)) + 1);
  };

  App.hydrateState = function hydrateState(rawState) {
    const merged = App.utils.deepMerge(App.createEmptyStateTemplate(), rawState || {});
    merged.money = Number.isFinite(merged.money) ? merged.money : 0;
    merged.day = Math.max(1, merged.day || 1);
    merged.dayTimeRemaining = Number.isFinite(merged.dayTimeRemaining)
      ? App.utils.clamp(merged.dayTimeRemaining, 0, 180) : 180;
    merged.xp = Math.max(0, merged.xp || 0);
    merged.level = App.getLevelFromXp(merged.xp);
    merged.skillPoints = Number.isFinite(merged.skillPoints)
      ? merged.skillPoints
      : Math.max(0, merged.level - 1);
    merged.inventory = Array.isArray(merged.inventory) ? merged.inventory : [];
    merged.achievements = Array.isArray(merged.achievements) ? merged.achievements : [];
    merged.visitedMapIds = Array.isArray(merged.visitedMapIds) ? merged.visitedMapIds : [];
    if (merged.phase === "day" && !merged.visitedMapIds.includes(merged.currentMapId)) {
      merged.visitedMapIds.push(merged.currentMapId);
    }
    merged.fishTank = Array.isArray(merged.fishTank) ? merged.fishTank : [];
    merged.restaurantPlan = merged.restaurantPlan || {};
    merged.customerMix = Array.isArray(merged.customerMix) ? merged.customerMix : [];
    merged.reputation = App.utils.clamp(Number(merged.reputation) || 0, 0, 100);
    merged.lastReview = App.utils.clamp(Number(merged.lastReview) || 0, 0, 100);
    merged.equipment.bagLevel = App.getBagData(merged.equipment.bagLevel).level;
    merged.equipment.tankLevel = App.getTankData(merged.equipment.tankLevel).level;
    merged.pendingCatch = merged.pendingCatch && App.getFishById(merged.pendingCatch.fishId)
      ? merged.pendingCatch : null;
    merged.catchLog = Array.isArray(merged.catchLog) ? merged.catchLog.slice(0, 16) : [];
    merged.messageLog = Array.isArray(merged.messageLog) ? merged.messageLog.slice(0, 16) : [];
    merged.unlockedMapIds = Array.isArray(merged.unlockedMapIds)
      ? merged.unlockedMapIds
      : ["skogstjern"];
    merged.player.radius = merged.player.radius || 14;
    merged.fishing = App.utils.deepMerge(App.createEmptyFishingState(), merged.fishing || {});
    merged.skills = App.utils.deepMerge(
      {
        casting: 0,
        instincts: 0,
        reeling: 0,
        commerce: 0,
        social: 0,
        kitchen: 0,
      },
      merged.skills || {}
    );
    merged.stats.catchesByFishId = merged.stats.catchesByFishId || {};
    merged.stats.soldByFishId = merged.stats.soldByFishId || {};
    merged.questState.activeQuestIds = Array.isArray(merged.questState.activeQuestIds)
      ? merged.questState.activeQuestIds
      : [];
    merged.questState.completedQuestIds = Array.isArray(merged.questState.completedQuestIds)
      ? merged.questState.completedQuestIds
      : [];
    // Existing careers retain their owned bait; new careers start with corn.
    merged.ownedBaits = merged.ownedBaits || {};
    merged.ownedBaits.mais = true;
    merged.activeBaitId = merged.ownedBaits[merged.activeBaitId] ? merged.activeBaitId : "mais";
    merged.ui = App.utils.deepMerge(
      {
        activePanel: null,
        logCollapsed: false,
      },
      merged.ui || {}
    );
    if(merged.ui.activePanel==="achievements")merged.ui.activePanel="quests";
    if(merged.ui.activePanel==="focus")merged.ui.activePanel="equipment";
    if(merged.ui.activePanel==="shop"){merged.ui.activePanel=null;merged.ui.shopBuildingId=null;}
    merged.dayStats = App.utils.deepMerge(
      App.createDayStats(merged.xp),
      merged.dayStats || {}
    );
    if (!merged.currentMapId) {
      merged.currentMapId = "skogstjern";
    }
    if (!merged.phase) {
      merged.phase = "welcome";
    }
    App.ensureLegacyState?.(merged);
    merged._hydrating=true;
    App.syncQuests(merged);
    delete merged._hydrating;
    return App.trackReputation(merged);
  };

  App.resetDayStats = function resetDayStats(state) {
    state.dayStats = App.createDayStats(state.xp);
  };

  App.getLevelProgress = function getLevelProgress(state) {
    const level = state.level;
    const currentFloor = Math.pow(level - 1, 2) * 90;
    const nextFloor = Math.pow(level, 2) * 90;
    const progress = (state.xp - currentFloor) / Math.max(1, nextFloor - currentFloor);
    return {
      current: state.xp - currentFloor,
      needed: nextFloor - currentFloor,
      ratio: App.utils.clamp(progress, 0, 1),
    };
  };

  App.getSkillPower = (state,id) => {const rank=App.getSkillLevel(state,id);return rank+.1*rank*(rank-1);};
  App.getSkillLevel = function getSkillLevel(state, skillId) {
    return (state.skills && state.skills[skillId]) || 0;
  };

  App.addMessage = function addMessage(state, message) {
    if (!message) {
      return;
    }
    state.catchLog.unshift(message);
    state.catchLog = state.catchLog.slice(0, 16);
  };

  App.gainXp = function gainXp(state, amount, reason) {
    if (!amount) {
      return;
    }
    const oldLevel = state.level;
    state.xp += amount;
    state.level = App.getLevelFromXp(state.xp);
    state.dayStats.xpGained += amount;
    if (reason) {
      App.addMessage(state, `${reason} (+${amount} XP)`);
    }
    if (state.level > oldLevel) {
      const gainedPoints = state.level - oldLevel;
      state.skillPoints += gainedPoints;
      App.addMessage(state, `Du gikk opp til nivå ${state.level}.`);
      App.addMessage(state, `Du fikk ${gainedPoints} ferdighetspoeng.`);
    }
  };

  App.spendSkillPoint = function spendSkillPoint(state, skillId) {
    const skill = App.SKILLS[skillId];
    if (!skill) {
      return { ok: false, message: "Ukjent ferdighet." };
    }
    if (state.skillPoints <= 0 && !state.devFreeUpgrades) {
      return { ok: false, message: "Du har ingen ledige ferdighetspoeng." };
    }
    const currentLevel = App.getSkillLevel(state, skillId);
    if (currentLevel >= skill.maxLevel) {
      return { ok: false, message: `${skill.name} er allerede på maks.` };
    }
    state.skills[skillId] = currentLevel + 1;
    App.recordBalanceEvent(state,"skill",{skill:skillId,from:currentLevel,to:currentLevel+1,power:App.getSkillPower(state,skillId),free:!!state.devFreeUpgrades});
    if (!state.devFreeUpgrades) state.skillPoints -= 1;
    App.addMessage(state, `${skill.name} økte til nivå ${state.skills[skillId]}.`);
    App.syncAchievements(state);
    return { ok: true, message: `${skill.name} forbedret.` };
  };

  App.meetsRequirement = function meetsRequirement(state, requirement) {
    if (!requirement || requirement.type === "start") {
      return true;
    }
    switch (requirement.type) {
      case "level":
        return state.level >= requirement.amount;
      case "money":
        return state.money >= requirement.amount;
      case "rodLevel":
        return state.equipment.rodLevel >= requirement.amount;
      case "reelLevel":
        return state.equipment.reelLevel >= requirement.amount;
      case "lineLevel":
        return state.equipment.lineLevel >= requirement.amount;
      case "boatLevel":
        return state.equipment.boatLevel >= requirement.amount;
      case "restaurantLevel":
        return state.equipment.restaurantLevel >= requirement.amount;
      case "discoverCount":
        return App.getDiscoveredFishCount(state) >= requirement.amount;
      case "mapUnlocked":
        return state.unlockedMapIds.includes(requirement.mapId);
      case "completedQuest":
        return state.questState.completedQuestIds.includes(requirement.questId);
      case "all":
        return requirement.requirements.every((entry) => App.meetsRequirement(state, entry));
      case "any":
        return requirement.requirements.some((entry) => App.meetsRequirement(state, entry));
      default:
        return false;
    }
  };

  App.getRequirementText = function getRequirementText(requirement) {
    if (!requirement || requirement.type === "start") {
      return "Tilgjengelig fra start";
    }
    switch (requirement.type) {
      case "level":
        return `Krever nivå ${requirement.amount}`;
      case "money":
        return `Krever ${requirement.amount} kr`;
      case "rodLevel":
        return `Krever stang nivå ${requirement.amount}`;
      case "reelLevel":
        return `Krever snelle nivå ${requirement.amount}`;
      case "lineLevel":
        return `Krever snøre nivå ${requirement.amount}`;
      case "boatLevel":
        return requirement.amount > 0 ? `Krever båt nivå ${requirement.amount}` : "Krever båt";
      case "restaurantLevel":
        return `Krever restaurant nivå ${requirement.amount}`;
      case "discoverCount":
        return `Krever ${requirement.amount} oppdagede arter`;
      case "mapUnlocked":
        return "Låses opp senere";
      case "completedQuest":
        return "Krever tidligere oppdrag";
      case "all":
        return requirement.requirements.map((entry) => App.getRequirementText(entry)).join(" + ");
      case "any":
        return requirement.requirements.map((entry) => App.getRequirementText(entry)).join(" eller ");
      default:
        return "Låst";
    }
  };

  App.recordCatchInJournal = function recordCatchInJournal(state, catchData) {
    const fishId = catchData.fishId;
    const existing = state.journal[fishId] || {
      bestWeight: 0,
      bestQuality: -1,
      count: 0,
      bestQualityLabel: "Ukjent",
      discoveredAtDay: state.day,
    };
    const isFirstCatch = !state.journal[fishId];
    const previousBest = existing.bestWeight;
    existing.count += 1;
    existing.bestWeight = Math.max(existing.bestWeight, catchData.weightKg);
    if (catchData.qualityRank > existing.bestQuality) {
      existing.bestQuality = catchData.qualityRank;
      existing.bestQualityLabel = catchData.qualityLabel;
    }
    state.journal[fishId] = existing;
    App.rememberResidentRecord?.(state, catchData, previousBest);
    if (isFirstCatch) {
      App.gainXp(state, 18, `Ny art oppdaget: ${catchData.name}`);
      App.syncLegacyProjects?.(state);
    }
  };

  App.getDiscoveredFishCount = function getDiscoveredFishCount(state) {
    return Object.keys(state.journal || {}).length;
  };

  App.getQuestProgressValue = function getQuestProgressValue(state, quest) {
    if(quest.progress)return quest.progress(state);
    switch (quest.type) {
      case "catchCount":
        return state.stats.catchesByFishId[quest.fishId] || 0;
      case "catchWeight":
        return (state.journal[quest.fishId] && state.journal[quest.fishId].bestWeight) || 0;
      case "sellCount":
        return state.stats.soldByFishId[quest.fishId] || 0;
      case "discoverCount":
        return App.getDiscoveredFishCount(state);
      case "bestDayRevenue":
        return state.stats.bestDayRevenue || 0;
      case "boatLevel":
        return state.equipment.boatLevel || 0;
      default:
        return 0;
    }
  };

  App.getQuestProgressText = function getQuestProgressText(state, quest) {
    const current = App.getQuestProgressValue(state, quest);
    if (quest.type === "catchWeight") {
      return `${current.toFixed(1)} / ${quest.target.toFixed(1)} kg`;
    }
    if (quest.type === "bestDayRevenue") {
      return `${Math.round(current)} / ${quest.target} kr`;
    }
    return `${Math.min(current, quest.target)} / ${quest.target}`;
  };

  App.syncQuests = function (state) {
    App.syncAchievements(state);
    state.questState.completedQuestIds=state.achievements.map(e=>e.id);
    state.questState.activeQuestIds=App.QUESTS.filter(e=>!state.questState.completedQuestIds.includes(e.id)).map(e=>e.id);
  };

  App.beginCareer = function beginCareer(state) {
    if (!state.dailyDemand) {
      App.rollDailyDemand(state);
    }
    App.resetDayStats(state);
    App.startWorldDay(state);
    state.ui.activePanel = null;
    state.fishing = App.createEmptyFishingState();
    App.addMessage(state, "Kom hjem med dagens fangst innen kl 18");
    App.recordBalanceEvent(state,"day_start",{money:state.money,reputation:state.reputation,equipment:{...state.equipment},skills:{...state.skills},free:!!state.devFreeUpgrades});
  };

  App.advanceToNextDay = function advanceToNextDay(state) {
    state.day += 1;
    state.dayTimeRemaining = 180;
    App.resetDayStats(state);
    App.rollDailyDemand(state);
    App.startWorldDay(state);
    state.ui.activePanel = null;
    state.fishing = App.createEmptyFishingState();
    App.addMessage(state, "Kom hjem med dagens fangst innen kl 18");
    App.recordBalanceEvent(state,"day_start",{money:state.money,reputation:state.reputation,equipment:{...state.equipment},skills:{...state.skills},free:!!state.devFreeUpgrades});
    App.syncAchievements(state);
  };
})();
