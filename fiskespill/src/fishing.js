(function () {
  const App = (window.FjordFritert = window.FjordFritert || {});
  const { clamp, lerp, weightedPick } = App.utils;
  const ACTIVE_BAITS = new Set(["sluk", "spinner", "pilk"]);

  function getEligibleFish(state, map, point) {
    const rodData = App.getRodData(state.equipment.rodLevel) || App.getRodData(1);
    const lineData = App.getLineData(state.equipment.lineLevel) || App.getLineData(1);
    const boatData = App.getBoatData(state.equipment.boatLevel) || App.getBoatData(0);
    const castingSkill = App.getSkillPower(state, "casting");

    const castPoint=point||state.fishing.castPoint||state.player;
    const cover=App.getFishCoverAt?.(castPoint);
    const salt=App.getWaterBody?.(castPoint.x,castPoint.y)?.zone==="fjordkanten";
    const influence = !point && App.getSchoolInfluence ? App.getSchoolInfluence(state,state.fishing.castPoint) : {};
    return (App.getFishingHabitat ? App.getFishingHabitat(state, point).fishPool : map.fishPool)
      .map((entry) => {
        const fish = App.getFishById(entry.fishId);
        if (!fish) {
          return null;
        }
        let weight = entry.weight;
        weight *= Math.pow(0.24, Math.max(0, fish.minRodLevel - state.equipment.rodLevel));
        weight *= Math.pow(0.55, Math.max(0, (fish.minBoatLevel || 0) - state.equipment.boatLevel));
        weight *= App.getBaitModifier(fish, state.activeBaitId);
        if (!ACTIVE_BAITS.has(state.activeBaitId) && fish.qualityTier > 1) {
          weight *= Math.pow(0.72, fish.qualityTier - 1);
        }
        const depth = point ? App.getWaterDepth(map, point.x, point.y) : state.fishing.waterDepth || 0;
        const requiredDepth = fish.habitatDepth || Math.max(0, (fish.basePrice - 30) * 0.65);
        if (depth < requiredDepth) weight *= Math.max(.008,Math.pow(depth/Math.max(1,requiredDepth),3));
        if(salt&&fish.qualityTier>=3){
          weight*=Math.max(.012,Math.min(1,Math.pow(depth/(requiredDepth+75),2)));
          if(!state.onBoat)weight*=.035;
        }
        if(salt&&fish.coastalStarter)weight*=.12+.88*Math.exp(-depth/65);
        weight *= 0.8 + Math.min(1, depth / 180) * Math.max(0, fish.qualityTier - 1) * 0.45;
        weight *= 1 + rodData.rareBonus * Math.max(0, fish.qualityTier - 1);
        weight *= 1 + lineData.heavyBonus * Math.max(0, fish.baseDifficulty - 1);
        weight *= 1 + boatData.rareBonus * Math.max(0, fish.qualityTier - 2);
        weight *= 1 + castingSkill * 0.03;
        if(salt&&!state.onBoat&&fish.qualityTier>=3&&fish.id!=="torsk")weight=Math.max(weight,entry.weight*.002);
        if(cover?.fish.includes(fish.id))weight*=1+cover.strength*1.3;
        weight *= 1 + (influence[fish.id] || 0);
        return { fish, weight };
      })
      .filter(Boolean);
  }
  App.getFishChoicesAt = (state, point) => getEligibleFish(state, App.getMapById(state.currentMapId), point);
  App.getCastFishChoices = (state,map) => getEligibleFish(state,map);

  function buildCatch(state, map, reactionScore, reelScore, castStrength, hookedFishId) {
    const choices = getEligibleFish(state, map);
    const picked = choices.find((entry) => entry.fish.id === hookedFishId);
    if (!picked) {
      return null;
    }

    const fish = picked.fish;
    const rodData = App.getRodData(state.equipment.rodLevel) || App.getRodData(1);
    const reelData = App.getReelData(state.equipment.reelLevel) || App.getReelData(1);
    const lineData = App.getLineData(state.equipment.lineLevel) || App.getLineData(1);
    const boatData = App.getBoatData(state.equipment.boatLevel) || App.getBoatData(0);
    const castingSkill = App.getSkillPower(state, "casting");
    const reelingSkill = App.getSkillPower(state, "reeling");

    const minWeight = fish.weightRangeKg[0];
    const maxWeight = fish.weightRangeKg[1];
    const sea=App.getWaterBody?.(state.fishing.castPoint?.x,state.fishing.castPoint?.y)?.zone==="fjordkanten";
    const depth=state.fishing.waterDepth||0;
    const gear=state.equipment.rodLevel-1, line=state.equipment.lineLevel-1;
    // A long right tail: gear shifts ordinary sizes, trophies remain unusual.
    const exceptional=Math.random()<.0015+gear*.0004+depth/200000;
    const commonCeiling=sea
      ? clamp((state.onBoat?.18:.035)+depth/2400+gear*.035+line*.015+castingSkill*.006,.035,.65)
      : clamp(.18+depth/1800+gear*.035+line*.015+castingSkill*.006,.18,.65);
    const weightBias=exceptional ? .45+.55*Math.pow(Math.random(),1.5)
      : Math.pow(Math.random(),2.8)*commonCeiling*(.9+.1*(castStrength||0));
    const weightKg=lerp(minWeight,maxWeight,weightBias);
    const taste=clamp(30+fish.qualityTier*3+Math.random()*24,5,99);
    const fight=clamp(12+fish.baseDifficulty*17+Math.random()*24,5,99);
    const exceptionalQuality=Math.random()<.008;
    const baitQuality={mais:-3,mark:0,spinner:3,sluk:3,reke:3,sild:5,pilk:6}[state.activeBaitId]||0;
    const quality=clamp(10+Math.pow(Math.random(),2.2)*34+gear*6+line*2+
      (state.equipment.reelLevel-1)*2+reelingSkill*1.7+Math.max(0,fish.qualityTier-1)*1.2+
      reactionScore*2+reelScore*2+Math.min(6,depth/50)+baitQuality+
      (exceptionalQuality?24+Math.random()*8:0),5,99);
    const qualityScore=quality/20+.2;
    const qualityInfo = App.getQualityInfo(qualityScore);
    const qualityRank = App.QUALITY_CLASSES.indexOf(qualityInfo);
    const baseSaleValue = Math.max(
      2,
      Math.round(fish.basePrice * weightKg * qualityInfo.multiplier)
    );

    return {
      id: `${fish.id}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      fishId: fish.id,
      name: fish.name,
      weightKg,
      taste,
      fight,
      quality,
      baseSaleValue,
      qualityLabel: qualityInfo.label,
      qualityMultiplier: qualityInfo.multiplier,
      qualityRank,
      rarity: fish.rarity,
      caughtOnDay: state.day,
      coverName:App.getFishCoverAt?.(state.fishing.castPoint)?.name||"",
      baitId:state.activeBaitId,depth,castStrength,exceptional,
      habitat:App.getFishingHabitat?.(state)?.id||map.id,
      schoolInfluence:state.fishing.hookedSchoolInfluence||0,
      mapId: map.id,
    };
  }
  App.buildFishingCatch=buildCatch;

  // Uneven intervals include quick nibbles and occasional quiet stretches.
  App.rollBiteDelay=function(state){
    const active=ACTIVE_BAITS.has(state.activeBaitId),instincts=App.getSkillPower(state,"instincts");
    const quiet=Math.random()<.13?3+Math.random()*6:0;
    const delay=.65-Math.log(Math.max(.0001,1-Math.random()))*(active?2.2:3.1)+quiet;
    return Math.min(22,delay)*Math.max(.8,1-instincts*.025);
  };

  App.canRetrieveFishingLine=state=>state.phase==="day"&&!state.pendingCatch&&["charging","aiming","casting","waiting"].includes(state.fishing.mode);
  App.retrieveFishingLine=function(state){
    if(!App.canRetrieveFishingLine(state))return false;
    App.recordBalanceEvent(state,"retrieve",{bait:state.activeBaitId,mode:state.fishing.mode,point:state.fishing.castPoint});
    state.fishing=App.createEmptyFishingState();
    App.addMessage(state,"Snøret er tatt opp.");
    return true;
  };

  App.beginFishingCharge = function beginFishingCharge(state, map) {
    if (state.phase !== "day" || state.dayTimeRemaining <= 0) {
      return false;
    }
    const castContext = [.5,.25,.75,0,1].map(aim=>App.getCastContext(state,map,1,aim)).find(context=>context.ok)||App.getCastContext(state,map,1);
    if (!castContext.ok) {
      App.addMessage(state, castContext.reason);
      return false;
    }

    state.fishing = App.createEmptyFishingState();
    state.fishing.mode = "charging";
    state.fishing.inputLock = 0.28;
    state.fishing.message = "Kastelengde";
    state.fishing.hint = "";
    return true;
  };

  function startHooking(state, map) {
    const fishing = state.fishing;
    const instincts = App.getSkillPower(state, "instincts");
    const maxWindow = fishing.biteWindow;
    const ratio = maxWindow <= 0 ? 0.5 : clamp(fishing.timer / maxWindow, 0, 1);
    const centered = 1 - Math.abs(ratio - 0.55) / 0.55;
    fishing.reactionScore = clamp(centered + instincts * 0.05, 0.3, 1);

    const eligible = getEligibleFish(state, map);
    const preview = eligible.find(entry=>entry.fish.id===fishing.bitingFishId) || weightedPick(eligible, (entry) => entry.weight);
    const difficulty = preview ? preview.fish.baseDifficulty : map.difficulty + 1;
    const reelingSkill = App.getSkillPower(state, "reeling");
    const reelData = App.getReelData(state.equipment.reelLevel) || App.getReelData(1);
    const rodData = App.getRodData(state.equipment.rodLevel) || App.getRodData(1);

    fishing.hookedFishId = preview ? preview.fish.id : null;
    fishing.hookedSchoolInfluence=App.getSchoolInfluence?.(state,fishing.castPoint)?.[fishing.hookedFishId]||0;
    if(preview && App.consumeSchoolFish) App.consumeSchoolFish(state,preview.fish.id);
    fishing.mode = "hooking";
    fishing.hookMarker = Math.random() * 0.2;
    fishing.hookDirection = 1;
    fishing.hookCenter = 0.18 + Math.random() * 0.64;
    fishing.hookWidth = clamp(0.34 - difficulty * 0.035 + instincts * 0.018, 0.13, 0.42);
    fishing.hookTime = 3.5;
    fishing.message = "Tilslag!";
    fishing.hint = "";
  }

  function startReeling(state, map) {
    const fishing = state.fishing;
    const fish = App.getFishById(fishing.hookedFishId);
    const difficulty = fish ? fish.baseDifficulty : map.difficulty + 1;
    const reelingSkill = App.getSkillPower(state, "reeling");
    const reelData = App.getReelData(state.equipment.reelLevel) || App.getReelData(1);
    const rodData = App.getRodData(state.equipment.rodLevel) || App.getRodData(1);
    fishing.mode = "reeling";
    fishing.catchPreview=buildCatch(state,map,fishing.reactionScore||.7,.8,fishing.castStrength,fishing.hookedFishId);
    fishing.expectedSaleValue=fishing.catchPreview?.baseSaleValue;
    fishing.timer = 0;
    fishing.elapsed = 0;
    fishing.progress = 0.15 + reelData.controlBonus * 0.10 + reelingSkill * 0.015;
    fishing.marker = 0.55;
    fishing.markerVelocity = 0;
    fishing.targetCenter = 0.55;
    fishing.targetWidth = clamp(
      0.50 -
        difficulty * 0.043 +
        rodData.easeBonus * 0.45 +
        reelData.controlBonus * 0.38 +
        reelingSkill * 0.03,
      0.26,
      0.54
    );
    App.startFishFight(fishing, fishing.hookedFishId);
    fishing.tension = 0.18;
    fishing.burstTimer = 0;
    fishing.message = `${fish ? fish.name : "Fisk"} på kroken!`;
    fishing.hint = "";
  }

  App.handleFishingInput = function handleFishingInput(state, map, input) {
    const fishing = state.fishing;
    if (state.phase !== "day") {
      return;
    }
    if (fishing.mode === "idle" && input.interactPressed) {
      App.beginFishingCharge(state, map);
      return;
    }
    if (fishing.inputLock > 0) return;
    if (fishing.mode === "charging" && input.interactPressed) {
      fishing.mode = "aiming";
      fishing.aim = 0.5;
      fishing.aimDirection = 1;
      fishing.inputLock = 0.22;
      fishing.message = "Retning";
      fishing.hint = "";
      return;
    }
    if (fishing.mode === "aiming" && input.interactPressed) {
      const castContext = App.getCastContext(state, map, fishing.castPower, fishing.aim);
      if (!castContext.ok) {
        App.recordBalanceEvent(state,"failed_cast",{reason:castContext.reason,bait:state.activeBaitId,power:fishing.castPower});
        state.fishing = App.createEmptyFishingState();
        App.addMessage(state, castContext.reason);
        return;
      }
      fishing.mode = "casting";
      App.audio?.playEffect("cast");
      fishing.castAngle=castContext.angle;
      state.fishingCastSerial=(state.fishingCastSerial||0)+1;
      fishing.castId=state.fishingCastSerial;
      fishing.timer = 0;
      fishing.castStrength = fishing.castPower;
      fishing.castPoint = castContext.castPoint;
      fishing.waterDepth = castContext.waterDepth;
      App.recordBalanceEvent(state,"cast",{bait:state.activeBaitId,point:{...fishing.castPoint},depth:fishing.waterDepth,power:fishing.castPower,
        habitat:App.getFishingHabitat?.(state)?.id,onBoat:!!state.onBoat,baitRate:App.getBaitHabitatRate(state)});
      fishing.message = "Kast!";
      const cover=App.getFishCoverAt?.(fishing.castPoint);
      fishing.hint=cover?.name||"";
      if(cover)App.addMessage(state,"Kastet traff "+cover.name.toLowerCase()+".");
      return;
    }
    if (fishing.mode === "bite" && input.interactPressed) {
      startHooking(state, map);
      return;
    }
    if (fishing.mode === "hooking" && input.interactPressed) {
      if (Math.abs(fishing.hookMarker - fishing.hookCenter) <= fishing.hookWidth / 2) {
        startReeling(state, map);
      } else {
        state.fishing = App.createEmptyFishingState();
        App.addMessage(state, "Tilslaget bommet. Fisken slapp unna.");
      }
      return;
    }
    if(fishing.mode==="waiting"){
      if(input.interactPressed){fishing.retrieveArmed=true;fishing.retrieveHold=0;}
      if(input.interactReleased&&fishing.retrieveArmed){
        fishing.retrieveArmed=false;fishing.retrieveHold=0;
        App.jigFishingLine(state,map);
      }
    }
  };
  App.jigFishingLine=function(state,map){
    const fishing=state.fishing;
    if(fishing.mode!=="waiting"||!ACTIVE_BAITS.has(state.activeBaitId)||fishing.jigCooldown>0)return false;
      fishing.timer += 0.7;
      fishing.jigCooldown = 0.35;
      App.audio?.playEffect('jig');
      fishing.jigTimer = 1.1;
      fishing.jigCount += 1;
      const distance = Math.hypot(fishing.castPoint.x - state.player.x, fishing.castPoint.y - state.player.y);
      if (distance <= 40) {
        state.fishing = App.createEmptyFishingState();
        App.addMessage(state, "Agnet er tilbake. Kast igjen.");
        return;
      }
      const fraction = Math.min(14, distance - 25) / distance;
      fishing.castPoint.x += (state.player.x - fishing.castPoint.x) * fraction;
      fishing.castPoint.y += (state.player.y - fishing.castPoint.y) * fraction;
      fishing.waterDepth = App.getWaterDepth(map,fishing.castPoint.x,fishing.castPoint.y);
      if (!App.isPointInWater(map, fishing.castPoint.x, fishing.castPoint.y)) {
        state.fishing = App.createEmptyFishingState();
        App.addMessage(state, "Agnet er på land. Kast igjen.");
        return;
      }
      fishing.message = "Sveiver inn";
    return true;
  };

  App.updateFishing = function updateFishing(state, input, deltaSeconds, map) {
    const fishing = state.fishing;
    if (fishing.mode === "idle") {
      return;
    }

    if (fishing.exclamationTimer > 0) {
      fishing.exclamationTimer = Math.max(0, fishing.exclamationTimer - deltaSeconds);
    }
    fishing.inputLock = Math.max(0, fishing.inputLock - deltaSeconds);

    if (fishing.mode === "charging") {
      fishing.charge += deltaSeconds * (1.25 + App.getSkillPower(state, "casting") * 0.03) * (fishing.chargeDirection || 1);
      if (fishing.charge >= 1 || fishing.charge <= 0) {
        fishing.charge = clamp(fishing.charge, 0, 1);
        fishing.chargeDirection = fishing.charge >= 1 ? -1 : 1;
      }
      fishing.castPower = fishing.charge;
      fishing.message = `Lengde ${Math.round(fishing.castPower * 100)}%`;
      return;
    }

    if (fishing.mode === "aiming") {
      if(fishing.inputLock>0)return;
      fishing.aim += deltaSeconds * .7 * fishing.aimDirection;
      if (fishing.aim >= 1 || fishing.aim <= 0) {
        fishing.aim = clamp(fishing.aim, 0, 1);
        fishing.aimDirection *= -1;
      }
      return;
    }

    if (fishing.mode === "casting") {
      fishing.timer += deltaSeconds;
      if (fishing.timer >= 0.5) {
        fishing.mode = "waiting";
        App.audio?.playEffect("splash");
        fishing.timer = 0;
        fishing.waitTime = App.rollBiteDelay(state);
        fishing.waitElapsed = 0;
        fishing.message = "Snøret ligger ute.";
        fishing.hint = ACTIVE_BAITS.has(state.activeBaitId) ? "Trykk: sveiv · Hold 3 s: ta inn" : "Hold 3 s: ta inn";
      }
      return;
    }

    if (fishing.mode === "waiting") {
      if(fishing.retrieveArmed){
        if(input.interactHeld){
          fishing.retrieveHold+=deltaSeconds;
          fishing.message="Tar inn snøret";
          if(fishing.retrieveHold>=3-1e-6)App.retrieveFishingLine(state);
          return;
        }
        // Focus loss cancels a hold; only an actual release makes a short jig.
        fishing.retrieveArmed=false;fishing.retrieveHold=0;fishing.message="Snøret ligger ute.";
      }
      fishing.jigCooldown = Math.max(0, fishing.jigCooldown - deltaSeconds);
      fishing.jigTimer = Math.max(0, fishing.jigTimer - deltaSeconds);
      fishing.timer += deltaSeconds;
      fishing.waitElapsed = (fishing.waitElapsed||0)+deltaSeconds;
      if (fishing.timer >= fishing.waitTime*(1-(App.getFishCoverAt?.(fishing.castPoint)?.strength||0)*.14)) {
        const bonus=App.getSchoolBiteBonus ? App.getSchoolBiteBonus(state) : 0;
        const chance = App.getBaitHabitatRate(state)*Math.min(.96, ACTIVE_BAITS.has(state.activeBaitId)
          ? (fishing.jigTimer > 0 ? 0.65+bonus : 0.035+bonus*.2) : 0.72+bonus);
        if (Math.random() > chance) {
          fishing.timer = 0;
          fishing.waitTime = App.rollBiteDelay(state) / Math.max(.35,App.getBaitHabitatRate(state));
          return;
        }
        const instincts = App.getSkillPower(state, "instincts");
        fishing.mode = "bite";
        App.audio?.playEffect("bite");
        App.recordBalanceEvent(state,"bite",{bait:state.activeBaitId,depth:fishing.waterDepth,waitSeconds:+fishing.waitElapsed.toFixed(2)});
        fishing.bitingFishId = weightedPick(getEligibleFish(state,map), entry=>entry.weight)?.fish.id || null;
        fishing.biteWindow = clamp(1.9 + instincts * 0.2 - map.difficulty * 0.1, 1.2, 3.6);
        fishing.timer = fishing.biteWindow;
        fishing.exclamationTimer = fishing.biteWindow;
        fishing.message = "Napp!";
        fishing.hint = "";
      }
      return;
    }

    if (fishing.mode === "bite") {
      fishing.timer -= deltaSeconds;
      if (fishing.timer <= 0) {
        App.recordBalanceEvent(state,"missed_bite",{fish:fishing.bitingFishId,bait:state.activeBaitId});
        state.fishing = App.createEmptyFishingState();
        App.addMessage(state, "For sent! Fisken slapp unna.");
      }
      return;
    }

    if (fishing.mode === "hooking") {
      fishing.hookMarker += deltaSeconds * (0.85 + map.difficulty * 0.08) * fishing.hookDirection;
      if (fishing.hookMarker >= 1 || fishing.hookMarker <= 0) {
        fishing.hookMarker = clamp(fishing.hookMarker, 0, 1);
        fishing.hookDirection *= -1;
      }
      fishing.hookTime -= deltaSeconds;
      if (fishing.hookTime <= 0) {
        App.recordBalanceEvent(state,"missed_hook",{fish:fishing.hookedFishId});
        state.fishing = App.createEmptyFishingState();
        App.addMessage(state, "For sent med tilslaget.");
      }
      return;
    }

    if (fishing.mode === "reeling") {
      const reelData = App.getReelData(state.equipment.reelLevel) || App.getReelData(1);
      const rodData = App.getRodData(state.equipment.rodLevel) || App.getRodData(1);
      const reelingSkill = App.getSkillPower(state, "reeling");
      fishing.elapsed += deltaSeconds;

      App.updateFishFight(fishing,deltaSeconds);

      fishing.markerVelocity += (input.interactHeld ? -4.8 : 3.6) * deltaSeconds;
      fishing.markerVelocity = clamp(fishing.markerVelocity, -2.2, 2.2);
      fishing.marker = clamp(fishing.marker + fishing.markerVelocity * deltaSeconds,
        fishing.targetWidth / 2, 1 - fishing.targetWidth / 2);
      if (fishing.marker === fishing.targetWidth / 2 || fishing.marker === 1 - fishing.targetWidth / 2) {
        fishing.markerVelocity = 0;
      }

      const inTarget = Math.abs(fishing.fishPosition - fishing.marker) <= fishing.targetWidth / 2;
      if (inTarget) {
        fishing.tension = Math.max(0, fishing.tension - 0.28 * deltaSeconds);
        fishing.progress +=
          (0.12 + rodData.easeBonus * 0.08 + reelData.controlBonus * 0.08 + reelingSkill * 0.009) *
          deltaSeconds;
      } else {
        fishing.tension = Math.min(1, fishing.tension + (input.interactHeld ? 0.21 : 0.09) * deltaSeconds);
        fishing.progress -= clamp(
          0.16 - reelData.controlBonus * 0.035 - reelingSkill * 0.008,
          0.08,
          0.18
        ) * deltaSeconds;
      }
      fishing.progress = clamp(fishing.progress, 0, 1);
      fishing.message = fishing.tension > 0.72 ? "Slipp!" : "Fiskekamp";
      if (fishing.tension >= 1) {
        state.fishing = App.createEmptyFishingState();
        App.addMessage(state, "Snøret røyk. Slipp opp når det strammer seg!");
        return;
      }

      if (fishing.progress >= 1) {
        const reelScore = clamp(0.72 + (1 - fishing.elapsed / 20) * 0.18, 0.55, 1);
        const catchData = fishing.catchPreview || buildCatch(
          state,
          map,
          fishing.reactionScore,
          reelScore,
          fishing.castStrength,
          fishing.hookedFishId
        );
        if(catchData&&fishing.catchPreview){
          catchData.quality=clamp(catchData.quality+(reelScore-.8)*2,5,99);
          const grade=App.getQualityInfo(catchData.quality/20+.2);
          catchData.qualityLabel=grade.label;catchData.qualityMultiplier=grade.multiplier;catchData.qualityRank=App.QUALITY_CLASSES.indexOf(grade);
          catchData.baseSaleValue=Math.max(2,Math.round(App.getFishById(catchData.fishId).basePrice*catchData.weightKg*grade.multiplier));
        }
        state.fishing = App.createEmptyFishingState();
        if (!catchData) {
          App.addMessage(state, "Det ble bare rusk på kroken denne gangen.");
          return;
        }
        state.pendingCatch = catchData;
        App.audio?.playEffect("catch");
        App.recordBalanceEvent(state,"catch",{fish:catchData.fishId,kg:+catchData.weightKg.toFixed(3),quality:+catchData.quality.toFixed(1),
          value:catchData.baseSaleValue,bait:catchData.baitId,depth:catchData.depth,habitat:catchData.habitat,school:catchData.schoolInfluence,cover:catchData.coverName});
        state.stats.baitCatches ||= {};state.stats.baitCatches[catchData.baitId]=(state.stats.baitCatches[catchData.baitId]||0)+1;
        state.stats.fishedZones ||= {};state.stats.fishedZones[catchData.habitat==="apenthav"||catchData.habitat==="dypfjorden"?"fjordkanten":catchData.habitat]=true;
        if(catchData.coverName)state.stats.coverCatches=(state.stats.coverCatches||0)+1;
        if(catchData.schoolInfluence>0)state.stats.schoolCatches=(state.stats.schoolCatches||0)+1;
        state.dayStats.caughtCount += 1;
        state.dayStats.catches.unshift(catchData);
        state.dayStats.catches = state.dayStats.catches.slice(0, 30);
        state.stats.totalCaught += 1;
        state.stats.totalWeight += catchData.weightKg;
        state.stats.catchesByFishId[catchData.fishId] =
          (state.stats.catchesByFishId[catchData.fishId] || 0) + 1;
        App.recordCatchInJournal(state, catchData);
        App.gainXp(
          state,
          Math.round(10 + catchData.weightKg * 2 + catchData.qualityMultiplier * 5),
          `Du fikk ${catchData.name}`
        );
        App.addMessage(state, `${catchData.name}, ${catchData.weightKg.toFixed(1)} kg!`);
        App.syncQuests(state);
        return;
      }

      if (fishing.progress <= 0 && fishing.elapsed > 6) {
        App.recordBalanceEvent(state,"lost_fish",{fish:fishing.hookedFishId,seconds:fishing.elapsed});
        state.fishing = App.createEmptyFishingState();
        App.addMessage(state, "Fisken ristet seg løs etter en seig dragkamp.");
      }
    }
  };

  App.releaseBagFish=function(state,id){
    if(state.phase!=="day"||!state.pendingCatch)return false;
    const index=state.inventory.findIndex(f=>f.id===id);if(index<0)return false;
    const fish=state.inventory.splice(index,1)[0];state.stats.released=(state.stats.released||0)+1;
    App.addMessage(state,`${fish.name} sluppet ut av bagen.`);
    App.recordBalanceEvent(state,"bag_release",{fish:fish.fishId,kg:fish.weightKg,pending:state.pendingCatch.fishId});return true;
  };
  App.resolvePendingCatch = function resolvePendingCatch(state, action, replaceId) {
    const catchData = state.pendingCatch;
    if (!catchData || state.phase !== "day") return false;
    if (action === "release") {
      App.addMessage(state, `${catchData.name} svømte videre.`);
    } else if (action === "keep") {
      if (App.getBagWeight(state) + catchData.weightKg > App.getBagCapacity(state) + 0.001) return false;
      state.inventory.push(catchData);
      App.addMessage(state, `${catchData.name} i bagen.`);
    } else if (action === "replace") {
      const index = state.inventory.findIndex((fish) => fish.id === replaceId);
      if (index < 0) return false;
      if (App.getBagWeight(state) - state.inventory[index].weightKg + catchData.weightKg > App.getBagCapacity(state) + 0.001) return false;
      const released = state.inventory.splice(index, 1, catchData)[0];
      App.addMessage(state, `${catchData.name} inn, ${released.name} ut.`);
    } else return false;
    if(action==="release"||action==="replace")state.stats.released=(state.stats.released||0)+1;
    App.recordBalanceEvent(state,"catch_decision",{fish:catchData.fishId,action,bagKg:+App.getBagWeight(state).toFixed(3),capacity:App.getBagCapacity(state)});
    state.pendingCatch = null;
    App.syncQuests(state);
    return true;
  };
})();
