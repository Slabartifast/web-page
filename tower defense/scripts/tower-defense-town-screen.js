// v94 screen rendering. Adapters preserve original draw order and hit regions.
(function(global) {
  function createLegacy({getState,getWaves,ECONOMY_TUNING,HEIGHT,JOB_KEYS,JOB_LABELS,SUPPORT_TYPES,VILLAGE_UPGRADES,WIDTH,ctx,drawButtonRect,drawPanelBox,getTownForecast,getTownLayout,getTownResearchCatalog,getVillageUpgradeCost,idleVillagers,supportCounts}) {
    function getTownLayoutV11() {
      const state=getState();
      const panelW = Math.min(1060, WIDTH - 36);
      const panelH = Math.min(724, HEIGHT - 24);
      const panelX = WIDTH / 2 - panelW / 2;
      const panelY = HEIGHT / 2 - panelH / 2;
      const leftX = panelX + 28;
      const rightX = panelX + panelW - 474;
      const rowBaseY = panelY + 238;
      const rowGap = 78;
      const jobRows = JOB_KEYS.map((key, index) => ({
        key,
        y: rowBaseY + index * rowGap,
        minus: { x: leftX + 308, y: rowBaseY + index * rowGap - 18, w: 30, h: 30 },
        plus: { x: leftX + 356, y: rowBaseY + index * rowGap - 18, w: 30, h: 30 }
      }));
      const hireButtons = [
        { key: 'archer', x: rightX, y: panelY + 196, w: 212, h: 78 },
        { key: 'swordsman', x: rightX + 226, y: panelY + 196, w: 212, h: 78 }
      ];
      const upgradeButtons = VILLAGE_UPGRADES.map((upgrade, index) => ({
        key: upgrade.key,
        x: rightX,
        y: panelY + 322 + index * 58,
        w: 438,
        h: 52
      }));
      const researchButtons = [
        { key: 'fletching', x: rightX, y: panelY + 622, w: 212, h: 48 },
        { key: 'cavalry', x: rightX + 226, y: panelY + 622, w: 212, h: 48 },
        { key: 'masonry', x: rightX, y: panelY + 676, w: 212, h: 48 },
        { key: 'logistics', x: rightX + 226, y: panelY + 676, w: 212, h: 48 }
      ];
      return {
        panelX, panelY, panelW, panelH, leftX, rightX,
        projectionBox: { x: panelX + 26, y: panelY + 92, w: panelW - 52, h: 118 },
        jobsBox: { x: leftX - 8, y: panelY + 228, w: 404, h: 344 },
        growthBox: { x: leftX - 8, y: panelY + 588, w: 404, h: 110 },
        researchBox: { x: rightX, y: panelY + 588, w: 438, h: 136 },
        closeBtn: { x: panelX + panelW - 120, y: panelY + 18, w: 96, h: 34 },
        jobRows, hireButtons, upgradeButtons, researchButtons
      };
    }

    function drawTownScreenOverlayV11() {
      const state=getState();
      if (!state.townOpen || state.phase !== 'build') return;
      const layout = getTownLayout();
      const forecast = getTownForecast();
      const counts = supportCounts();
      ctx.save();
      ctx.fillStyle = 'rgba(8, 11, 7, 0.78)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = 'rgba(18, 24, 14, 0.97)';
      ctx.fillRect(layout.panelX, layout.panelY, layout.panelW, layout.panelH);
      ctx.strokeStyle = 'rgba(131, 153, 110, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(layout.panelX + 0.5, layout.panelY + 0.5, layout.panelW - 1, layout.panelH - 1);
      ctx.fillStyle = '#edf2dd';
      ctx.textAlign = 'left';
      ctx.font = '700 17px Inter, sans-serif';
      ctx.fillText(`Town screen Â· day before wave ${Math.min(state.nextWave + 1, getWaves().length)}`, layout.panelX + 24, layout.panelY + 34);
      ctx.font = '15px Inter, sans-serif';
      ctx.fillStyle = '#b8c3a3';
      ctx.fillText('Assign villagers, review next-dawn production, recruit soldiers, and research permanent bonuses before night falls.', layout.panelX + 24, layout.panelY + 58);
      drawButtonRect(layout.closeBtn, 'rgba(26, 34, 21, 0.96)', 'rgba(131, 153, 110, 0.18)', 'Close', 'Esc', { center: true });

      drawPanelBox(layout.projectionBox, 'Stockpile and next-dawn projection');
      ctx.font = '700 16px Inter, sans-serif';
      ctx.fillStyle = '#f0cd73';
      ctx.fillText(`Gold ${Math.round(state.gold)}`, layout.projectionBox.x + 14, layout.projectionBox.y + 38);
      ctx.fillStyle = '#d8f0b3';
      ctx.fillText(`Food ${Math.round(state.food)}`, layout.projectionBox.x + 214, layout.projectionBox.y + 38);
      ctx.fillStyle = '#cde4bf';
      ctx.fillText(`Wood ${Math.round(state.wood)}`, layout.projectionBox.x + 388, layout.projectionBox.y + 38);
      ctx.fillStyle = '#d7d0c6';
      ctx.fillText(`Stone ${Math.round(state.stone)}`, layout.projectionBox.x + 564, layout.projectionBox.y + 38);
      ctx.fillStyle = '#edf2dd';
      ctx.fillText(`Villagers ${state.villagers} (${idleVillagers()} idle)`, layout.projectionBox.x + 742, layout.projectionBox.y + 38);
      ctx.font = '14px Inter, sans-serif';
      ctx.fillStyle = '#b8c3a3';
      ctx.fillText(`Food next dawn: +${forecast.foodProduced} produced Â· -${forecast.foodUpkeep} upkeep Â· ${forecast.foodSurplus >= 0 ? '+' : ''}${forecast.foodSurplus} surplus`, layout.projectionBox.x + 14, layout.projectionBox.y + 68);
      ctx.fillText(`Wood +${forecast.woodProduced} Â· Stone +${forecast.stoneProduced} Â· Defense repair ${Math.round(forecast.repairProduced)} Â· Base repair ${Math.round(forecast.baseRepair)}`, layout.projectionBox.x + 14, layout.projectionBox.y + 92);

      drawPanelBox(layout.jobsBox, `Villager assignments Â· ${state.villagers} total / ${idleVillagers()} idle`);
      layout.jobRows.forEach((row) => {
        const crew = state.jobs[row.key] || 0;
        ctx.fillStyle = '#edf2dd';
        ctx.font = '700 15px Inter, sans-serif';
        ctx.fillText(JOB_LABELS[row.key], layout.jobsBox.x + 14, row.y);
        ctx.font = '13px Inter, sans-serif';
        ctx.fillStyle = '#b8c3a3';
        let yieldText = `${crew} crew`;
        if (row.key === 'farmers') yieldText = `${crew} crew â†’ +${crew * ECONOMY_TUNING.foodPerFarmer} food per dawn`;
        if (row.key === 'lumberjacks') yieldText = `${crew} crew â†’ +${crew * ECONOMY_TUNING.woodPerLumberjack} wood per dawn`;
        if (row.key === 'quarryers') yieldText = `${crew} crew â†’ +${crew * ECONOMY_TUNING.stonePerQuarryer} stone per dawn`;
        if (row.key === 'builders') yieldText = `${crew} crew â†’ +${crew * ECONOMY_TUNING.barrierRepairPerBuilder} defense repair and +${crew * ECONOMY_TUNING.baseRepairPerBuilder} base repair`;
        ctx.fillText(yieldText, layout.jobsBox.x + 14, row.y + 22);
        drawButtonRect(row.minus, 'rgba(26, 34, 21, 0.96)', 'rgba(131, 153, 110, 0.18)', 'âˆ’', '', { center: true });
        drawButtonRect(row.plus, 'rgba(26, 34, 21, 0.96)', 'rgba(131, 153, 110, 0.18)', '+', '', { center: true });
        ctx.fillStyle = '#edf2dd';
        ctx.font = '700 16px Inter, sans-serif';
        ctx.fillText(String(crew), row.minus.x + 42, row.minus.y + 22);
      });

      drawPanelBox(layout.growthBox, 'Population growth and food pressure');
      ctx.font = '700 14px Inter, sans-serif';
      ctx.fillStyle = '#edf2dd';
      ctx.fillText(`Each new villager costs 60 food.`, layout.growthBox.x + 14, layout.growthBox.y + 34);
      ctx.font = '14px Inter, sans-serif';
      ctx.fillStyle = '#b8c3a3';
      ctx.fillText(`Stored food ${Math.round(state.food)} Â· next dawn ${forecast.foodSurplus >= 0 ? '+' : ''}${forecast.foodSurplus} surplus`, layout.growthBox.x + 14, layout.growthBox.y + 58);
      ctx.fillText(`Projected births next dawn ${forecast.projectedNewVillagers} Â· food left after births ${Math.round(forecast.foodAfterBirths)}`, layout.growthBox.x + 14, layout.growthBox.y + 82);

      ctx.fillStyle = '#edf2dd';
      ctx.font = '700 15px Inter, sans-serif';
      ctx.fillText(`Hire soldiers Â· A${counts.archer || 0} / S${counts.swordsman || 0}`, layout.rightX, layout.panelY + 172);
      layout.hireButtons.forEach((button) => {
        const def = SUPPORT_TYPES[button.key];
        const affordable = state.gold >= def.gold && idleVillagers() > 0;
        const fill = affordable ? 'rgba(18, 24, 14, 0.92)' : 'rgba(18, 24, 14, 0.6)';
        ctx.fillStyle = fill;
        ctx.fillRect(button.x, button.y, button.w, button.h);
        ctx.strokeStyle = affordable ? 'rgba(131, 153, 110, 0.18)' : 'rgba(131, 153, 110, 0.08)';
        ctx.strokeRect(button.x + 0.5, button.y + 0.5, button.w - 1, button.h - 1);
        ctx.fillStyle = affordable ? '#edf2dd' : '#8c9480';
        ctx.font = '700 15px Inter, sans-serif';
        ctx.fillText(def.label, button.x + 14, button.y + 26);
        ctx.font = '13px Inter, sans-serif';
        ctx.fillStyle = '#b8c3a3';
        ctx.fillText(`${def.gold}g Â· 1 villager`, button.x + 14, button.y + 50);
        ctx.fillText(button.key === 'archer' ? 'Ranged follower' : 'Melee follower', button.x + 14, button.y + 68);
      });

      ctx.fillStyle = '#edf2dd';
      ctx.font = '700 15px Inter, sans-serif';
      ctx.fillText('Village upgrades', layout.rightX, layout.panelY + 298);
      layout.upgradeButtons.forEach((button) => {
        const upgrade = VILLAGE_UPGRADES.find((entry) => entry.key === button.key);
        const cost = getVillageUpgradeCost(button.key);
        const blocked = button.key === 'repair' && state.base.hp >= state.base.maxHp;
        const affordable = state.gold >= cost && !blocked;
        ctx.fillStyle = affordable ? 'rgba(18, 24, 14, 0.92)' : 'rgba(18, 24, 14, 0.6)';
        ctx.fillRect(button.x, button.y, button.w, button.h);
        ctx.strokeStyle = affordable ? 'rgba(131, 153, 110, 0.18)' : 'rgba(131, 153, 110, 0.08)';
        ctx.strokeRect(button.x + 0.5, button.y + 0.5, button.w - 1, button.h - 1);
        ctx.fillStyle = affordable ? '#edf2dd' : '#8c9480';
        ctx.font = '700 14px Inter, sans-serif';
        ctx.fillText(upgrade.label, button.x + 12, button.y + 20);
        ctx.font = '12px Inter, sans-serif';
        ctx.fillStyle = '#b8c3a3';
        ctx.fillText(`${cost}g Â· ${upgrade.description}`, button.x + 12, button.y + 38);
      });

      drawPanelBox(layout.researchBox, `Research tree Â· ${state.researchPoints} dawn available`);
      layout.researchButtons.forEach((button) => {
        const research = getTownResearchCatalog()[button.key];
        const unlocked = !!state.research[button.key];
        const affordable = !unlocked && state.researchPoints >= 1 && state.gold >= research.gold;
        ctx.fillStyle = unlocked ? 'rgba(36, 58, 31, 0.94)' : affordable ? 'rgba(18, 24, 14, 0.92)' : 'rgba(18, 24, 14, 0.6)';
        ctx.fillRect(button.x, button.y, button.w, button.h);
        ctx.strokeStyle = unlocked ? 'rgba(121, 201, 140, 0.28)' : affordable ? 'rgba(131, 153, 110, 0.18)' : 'rgba(131, 153, 110, 0.08)';
        ctx.strokeRect(button.x + 0.5, button.y + 0.5, button.w - 1, button.h - 1);
        ctx.fillStyle = unlocked ? '#d5efd8' : affordable ? '#edf2dd' : '#8c9480';
        ctx.font = '700 13px Inter, sans-serif';
        ctx.fillText(unlocked ? `${research.label} âœ“` : research.label, button.x + 10, button.y + 18);
        ctx.font = '11px Inter, sans-serif';
        ctx.fillStyle = '#b8c3a3';
        ctx.fillText(unlocked ? 'Already researched' : `${research.gold}g + 1 dawn`, button.x + 10, button.y + 34);
        ctx.fillText(research.desc, button.x + 10, button.y + 46);
      });
      ctx.restore();
    }
    return {getTownLayoutV11,drawTownScreenOverlayV11};
  }

  function createTown({getState,HEIGHT,V33,VILLAGE_UPGRADES,WIDTH,ctx,drawButtonV33,drawIconV33,ensureStateV33,forecastV33,getSupportApi,getVillageUpgradeCost,idleVillagersV33,roundRectPathV33}) {
    function getTownLayoutV33() {
      const state=getState();
      const margin = 6;
      const panelW = Math.min(1108, WIDTH - margin * 2);
      const panelH = Math.min(492, HEIGHT - margin * 2);
      const panelX = WIDTH / 2 - panelW / 2;
      const panelY = HEIGHT / 2 - panelH / 2;
      const innerX = panelX + 22;
      const innerW = panelW - 44;
      const topY = panelY + 76;
      const close = { x: panelX + panelW - 106, y: panelY + 18, w: 82, h: 34 };
      const projection = { x: innerX, y: topY, w: innerW, h: 74 };
      const columnsY = topY + 90;
      const columnsH = panelY + panelH - columnsY - 58;
      const gap = 14;
      const colW = Math.floor((innerW - gap * 2) / 3);
      const jobs = { x: innerX, y: columnsY, w: colW, h: columnsH };
      const followers = { x: innerX + colW + gap, y: columnsY, w: colW, h: columnsH };
      const upgrades = { x: innerX + (colW + gap) * 2, y: columnsY, w: innerW - (colW + gap) * 2, h: columnsH };
      const rowGap = 44;
      const jobStartY = jobs.y + 58;
      const jobRows = Object.keys(V33.jobDefs).map((key, index) => ({
        key,
        y: jobStartY + index * rowGap,
        minus: { x: jobs.x + jobs.w - 104, y: jobStartY + index * rowGap - 19, w: 30, h: 30 },
        plus: { x: jobs.x + jobs.w - 34, y: jobStartY + index * rowGap - 19, w: 30, h: 30 },
        countX: jobs.x + jobs.w - 58
      }));
      const hireButtons = [
        { key: 'archer', label: 'Follower archer', cost: 92, rect: { x: followers.x + 14, y: followers.y + 52, w: followers.w - 28, h: 56 } },
        { key: 'swordsman', label: 'Town guard', cost: 84, rect: { x: followers.x + 14, y: followers.y + 118, w: followers.w - 28, h: 56 } }
      ];
      const upgradeButtons = VILLAGE_UPGRADES.map((upgrade, index) => {
        const y = upgrades.y + 52 + index * 42;
        return {
          key: upgrade.key,
          label: upgrade.label,
          rect: { x: upgrades.x + 14, y, w: upgrades.w - 64, h: 36 },
          info: { x: upgrades.x + upgrades.w - 40, y: y + 6, w: 24, h: 24 }
        };
      });
      return {
        panelX, panelY, panelW, panelH, innerX, innerW, jobRows, hireButtons, upgradeButtons,
        leftX: jobs.x, rightX: followers.x, close, projection, jobs, followers, upgrades,
        growth: { x: panelX + panelW - 1, y: panelY + panelH - 1, w: 1, h: 1 },
        researchBtn: { x: upgrades.x + 14, y: panelY + panelH - 48, w: upgrades.w - 28, h: 36 }
      };
    }

    function drawResourceChipV33(key, label, value, x, y, sub = '') {
      const state=getState();
      drawIconV33(key, x + 17, y + 18, 32);
      ctx.fillStyle = '#edf2dd';
      ctx.font = '800 14px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${label} ${Math.round(value)}`, x + 40, y + 13);
      if (sub) {
        ctx.fillStyle = '#b8c3a3';
        ctx.font = '11px Inter, sans-serif';
        ctx.fillText(sub, x + 40, y + 31);
      }
    }

    function drawTownScreenOverlayV33() {
      const state=getState();
      if (!state.townOpen || state.phase !== 'build') return;
      ensureStateV33();
      const layout = getTownLayoutV33();
      const forecast = forecastV33();
      const buttons = { jobs: [], hires: [], upgrades: [], research: layout.researchBtn, close: layout.close };
      state.v33.ui.townButtons = buttons;
      ctx.save();
      ctx.fillStyle = 'rgba(8,11,7,0.82)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      roundRectPathV33(layout.panelX, layout.panelY, layout.panelW, layout.panelH, 16);
      ctx.fillStyle = 'rgba(18,24,14,0.985)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(240,205,115,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#edf2dd';
      ctx.font = '900 16px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Manage your town', layout.panelX + layout.panelW / 2, layout.panelY + 30);
      drawButtonV33(layout.close, 'Close', '', { center: true });

      roundRectPathV33(layout.projection.x, layout.projection.y, layout.projection.w, layout.projection.h, 14);
      ctx.fillStyle = 'rgba(7,11,7,0.70)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(131,153,110,0.16)';
      ctx.stroke();
      const chipY = layout.projection.y + 12;
      const chipW = Math.floor((layout.projection.w - 28) / 7);
      const foodText = `+${forecast.foodProduced} food, +${forecast.projectedNewVillagers || 0} villager${(forecast.projectedNewVillagers || 0) === 1 ? '' : 's'}`;
      drawResourceChipV33('gold', 'Gold', state.gold || 0, layout.projection.x + 14, chipY);
      drawResourceChipV33('wood', 'Wood', state.wood || 0, layout.projection.x + 14 + chipW, chipY, `+${forecast.woodProduced}`);
      drawResourceChipV33('stone', 'Stone', state.stone || 0, layout.projection.x + 14 + chipW * 2, chipY, `+${forecast.stoneProduced}`);
      drawResourceChipV33('food', 'Food', state.food || 0, layout.projection.x + 14 + chipW * 3 - 8, chipY, foodText);
      drawResourceChipV33('hammer', 'Repair', forecast.baseRepair || 0, layout.projection.x + 14 + chipW * 4 + 2, chipY, `+${forecast.repairProduced}`);
      drawResourceChipV33('research', 'Research', state.researchResource || 0, layout.projection.x + 14 + chipW * 5, chipY, `+${forecast.researchProduced}`);
      drawResourceChipV33('villager', 'Villagers', state.villagers || 0, layout.projection.x + 14 + chipW * 6, chipY, `${idleVillagersV33()} idle`);

      function drawColumnBox(rect, title) {
        roundRectPathV33(rect.x, rect.y, rect.w, rect.h, 14);
        ctx.fillStyle = 'rgba(9,13,8,0.72)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(131,153,110,0.15)';
        ctx.stroke();
        ctx.fillStyle = '#edf2dd';
        ctx.font = '900 15px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, rect.x + rect.w / 2, rect.y + 25);
      }

      drawColumnBox(layout.jobs, 'Villager jobs');
      layout.jobRows.forEach((row) => {
        const def = V33.jobDefs[row.key];
        const crew = state.jobs[row.key] || 0;
        const y = row.y;
        ctx.fillStyle = '#edf2dd';
        ctx.font = '800 14px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(def.label, layout.jobs.x + 14, y);
        drawButtonV33(row.minus, '-', '', { center: true });
        drawButtonV33(row.plus, '+', '', { center: true, fill: idleVillagersV33() > 0 ? 'rgba(137,184,108,0.92)' : 'rgba(24,33,20,0.94)', color: idleVillagersV33() > 0 ? '#10200c' : '#edf2dd' });
        ctx.fillStyle = '#edf2dd';
        ctx.font = '900 16px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(crew), row.countX, row.plus.y + 16);
        buttons.jobs.push(row);
      });

      drawColumnBox(layout.followers, 'Soldiers');
      layout.hireButtons.forEach((button) => {
        const affordable = (state.gold || 0) >= button.cost && idleVillagersV33() > 0;
        drawButtonV33(button.rect, button.label, `${button.cost}g + 1 villager`, { center: true, disabled: !affordable });
        buttons.hires.push(button);
      });

      drawColumnBox(layout.upgrades, 'Village upgrades');
      layout.upgradeButtons.forEach((button) => {
        const upgrade = VILLAGE_UPGRADES.find((entry) => entry.key === button.key);
        const cost = getVillageUpgradeCost(button.key);
        const repairBlocked = button.key === 'repair' && state.base.hp >= state.base.maxHp;
        const supportApi = (typeof window !== 'undefined' && getSupportApi() && typeof getSupportApi().hasSupportBuilding === 'function')
          ? getSupportApi()
          : null;
        const unlockBlocked = button.key === 'archers' && supportApi && !supportApi.hasSupportBuilding('archeryRange');
        const disabled = repairBlocked || unlockBlocked || (state.gold || 0) < cost;
        drawButtonV33(button.rect, upgrade ? upgrade.label : button.label, `${cost}g`, { center: false, disabled, font: '800 12px Inter, sans-serif', subFont: '10px Inter, sans-serif' });
        buttons.upgrades.push(button);
      });
      const unlockedCount = Object.keys(V33.researchCatalog).filter((key) => state.research[key]).length;
      drawButtonV33(layout.researchBtn, 'Open research tree', `${unlockedCount}/${Object.keys(V33.researchCatalog).length} unlocked`, { fill: 'rgba(75,98,60,0.96)', color: '#edf2dd' });
      ctx.restore();
    }

    function drawIdlePromptV33() {
      const state=getState();
      if (!state.v33IdlePrompt) return;
      const idle = idleVillagersV33();
      const w = Math.min(520, WIDTH - 48);
      const h = 214;
      const x = WIDTH / 2 - w / 2;
      const y = HEIGHT / 2 - h / 2;
      const back = { x: x + 30, y: y + h - 64, w: 190, h: 42, key: 'back' };
      const cont = { x: x + w - 220, y: y + h - 64, w: 190, h: 42, key: 'continue' };
      state.v33.ui.idleButtons = { back, cont };
      ctx.save();
      ctx.fillStyle = 'rgba(4, 7, 6, 0.80)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      roundRectPathV33(x, y, w, h, 18);
      ctx.fillStyle = 'rgba(22, 28, 17, 0.99)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 205, 115, 0.36)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#edf2dd';
      ctx.font = '900 23px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Idle villagers remain', WIDTH / 2, y + 44);
      ctx.font = '14px Inter, sans-serif';
      ctx.fillStyle = '#b8c3a3';
      ctx.fillText(`${idle} villager${idle === 1 ? '' : 's'} are not assigned. This is usually an oversight.`, WIDTH / 2, y + 78);
      ctx.fillText('Return to town to assign them, or continue anyway.', WIDTH / 2, y + 102);
      drawButtonV33(back, 'Return to town', '', { center: true });
      drawButtonV33(cont, 'Continue anyway', '', { center: true, fill: 'rgba(137,184,108,0.96)', color: '#10200c' });
      ctx.restore();
    }
    return {getTownLayoutV33,drawResourceChipV33,drawTownScreenOverlayV33,drawIdlePromptV33};
  }

  function createHousing({getState,HEIGHT,VILLAGE_UPGRADES,WIDTH,ctx,ensureV66State,getSupportApi,getVillageUpgradeCost,housingCapacityV66,liveHousesV66,v33Scope,villagerHousingColorV66}) {
    function drawTownScreenOverlayHousingV66() {
      const state=getState();
      if (!state.townOpen || state.phase !== 'build') return;
      v33Scope.ensureState();
      ensureV66State();
      const layout = v33Scope.getTownLayout();
      const forecast = v33Scope.forecast();
      const buttons = { jobs: [], hires: [], upgrades: [], research: layout.researchBtn, close: layout.close };
      const housingCap = forecast.housingCap || housingCapacityV66();
      state.v33.ui.townButtons = buttons;
      ctx.save();
      ctx.fillStyle = 'rgba(8,11,7,0.82)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      v33Scope.roundRectPath(layout.panelX, layout.panelY, layout.panelW, layout.panelH, 16);
      ctx.fillStyle = 'rgba(18,24,14,0.985)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(240,205,115,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#edf2dd';
      ctx.font = '900 16px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Manage your town', layout.panelX + layout.panelW / 2, layout.panelY + 30);
      v33Scope.drawButton(layout.close, 'Close', '', { center: true });

      v33Scope.roundRectPath(layout.projection.x, layout.projection.y, layout.projection.w, layout.projection.h, 14);
      ctx.fillStyle = 'rgba(7,11,7,0.70)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(131,153,110,0.16)';
      ctx.stroke();
      const chipY = layout.projection.y + 12;
      const chipW = Math.floor((layout.projection.w - 28) / 7);
      const foodText = forecast.housingBlocked
        ? `Housing full at ${housingCap}`
        : `+${forecast.foodProduced} food, +${forecast.projectedNewVillagers || 0} villager${(forecast.projectedNewVillagers || 0) === 1 ? '' : 's'}`;
      v33Scope.drawResourceChip('gold', 'Gold', state.gold || 0, layout.projection.x + 14, chipY);
      v33Scope.drawResourceChip('wood', 'Wood', state.wood || 0, layout.projection.x + 14 + chipW, chipY, `+${forecast.woodProduced}`);
      v33Scope.drawResourceChip('stone', 'Stone', state.stone || 0, layout.projection.x + 14 + chipW * 2, chipY, `+${forecast.stoneProduced}`);
      v33Scope.drawResourceChip('food', 'Food', state.food || 0, layout.projection.x + 14 + chipW * 3 - 8, chipY, foodText);
      v33Scope.drawResourceChip('hammer', 'Repair', forecast.baseRepair || 0, layout.projection.x + 14 + chipW * 4 + 2, chipY, `+${forecast.repairProduced}`);
      v33Scope.drawResourceChip('research', 'Research', state.researchResource || 0, layout.projection.x + 14 + chipW * 5, chipY, `+${forecast.researchProduced}`);

      v33Scope.drawIcon('villager', layout.projection.x + 14 + chipW * 6 + 17, chipY + 18, 32);
      ctx.fillStyle = villagerHousingColorV66();
      ctx.font = '800 14px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Villagers ${state.villagers || 0}/${housingCap}`, layout.projection.x + 14 + chipW * 6 + 40, chipY + 13);
      ctx.fillStyle = '#b8c3a3';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText(`${v33Scope.idleVillagers()} idle · ${liveHousesV66().length} house${liveHousesV66().length === 1 ? '' : 's'}`, layout.projection.x + 14 + chipW * 6 + 40, chipY + 31);

      function drawColumnBox(rect, title) {
        v33Scope.roundRectPath(rect.x, rect.y, rect.w, rect.h, 14);
        ctx.fillStyle = 'rgba(9,13,8,0.72)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(131,153,110,0.15)';
        ctx.stroke();
        ctx.fillStyle = '#edf2dd';
        ctx.font = '900 15px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, rect.x + rect.w / 2, rect.y + 25);
      }

      drawColumnBox(layout.jobs, 'Villager jobs');
      layout.jobRows.forEach((row) => {
        const def = v33Scope.config.jobDefs[row.key];
        const crew = state.jobs[row.key] || 0;
        const y = row.y;
        ctx.fillStyle = '#edf2dd';
        ctx.font = '800 14px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(def.label, layout.jobs.x + 14, y);
        v33Scope.drawButton(row.minus, '-', '', { center: true });
        v33Scope.drawButton(row.plus, '+', '', { center: true, fill: v33Scope.idleVillagers() > 0 ? 'rgba(137,184,108,0.92)' : 'rgba(24,33,20,0.94)', color: v33Scope.idleVillagers() > 0 ? '#10200c' : '#edf2dd' });
        ctx.fillStyle = '#edf2dd';
        ctx.font = '900 16px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(crew), row.countX, row.plus.y + 16);
        buttons.jobs.push(row);
      });

      drawColumnBox(layout.followers, 'Soldiers');
      layout.hireButtons.forEach((button) => {
        const affordable = (state.gold || 0) >= button.cost && v33Scope.idleVillagers() > 0;
        v33Scope.drawButton(button.rect, button.label, `${button.cost}g + 1 villager`, { center: true, disabled: !affordable });
        buttons.hires.push(button);
      });

      drawColumnBox(layout.upgrades, 'Village upgrades');
      layout.upgradeButtons.forEach((button) => {
        const upgrade = VILLAGE_UPGRADES.find((entry) => entry.key === button.key);
        const cost = getVillageUpgradeCost(button.key);
        const blocked = button.key === 'repair' && state.base.hp >= state.base.maxHp;
        const supportApi = (typeof window !== 'undefined' && getSupportApi() && typeof getSupportApi().hasSupportBuilding === 'function')
          ? getSupportApi()
          : null;
        const unlockBlocked = button.key === 'archers' && supportApi && !supportApi.hasSupportBuilding('archeryRange');
        const affordable = (state.gold || 0) >= cost && !blocked && !unlockBlocked;
        const subLabel = unlockBlocked ? 'requires archery range' : `${cost}g`;
        v33Scope.drawButton(button.rect, upgrade ? upgrade.label : button.label, subLabel, {
          center: false,
          disabled: !affordable,
          font: '800 12px Inter, sans-serif',
          subFont: '10px Inter, sans-serif'
        });
        buttons.upgrades.push(button);
      });
      const unlockedCount = Object.keys(v33Scope.config.researchCatalog).filter((key) => state.research[key]).length;
      v33Scope.drawButton(layout.researchBtn, 'Open research tree', `${unlockedCount}/${Object.keys(v33Scope.config.researchCatalog).length} unlocked`, { fill: 'rgba(75,98,60,0.96)', color: '#edf2dd' });

      ctx.restore();
    }
    return {drawTownScreenOverlayHousingV66};
  }

  function createTownInfo({getState,VILLAGE_UPGRADES,ctx,drawBubbleV64,drawInfoIconV64,ensureV64State,getSupportApi,roundRectPathV64,supportCountsV64,townLayoutV64}) {
    function drawTownInfoOverlayV64() {
      const state=getState();
      if (!state || !state.townOpen || state.v33ResearchOpen || state.phase !== 'build') return;
      ensureV64State();
      const layout = townLayoutV64();
      const counts = supportCountsV64();
      ctx.save();
      layout.hireButtons.forEach((button) => {
        const count = counts[button.key] || 0;
        const rect = { x: button.rect.x + button.rect.w - 58, y: button.rect.y + 8, w: 46, h: 22 };
        roundRectPathV64(rect.x, rect.y, rect.w, rect.h, 10);
        ctx.fillStyle = 'rgba(8, 12, 7, 0.72)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(240,205,115,0.24)';
        ctx.stroke();
        ctx.fillStyle = '#f0cd73';
        ctx.font = '900 12px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('x' + count, rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5);
      });
      layout.upgradeButtons.forEach((button) => {
        const upgrade = VILLAGE_UPGRADES.find((entry) => entry.key === button.key);
        const level = button.key === 'repair' ? 0 : ((state.upgrades.village && state.upgrades.village[button.key]) || 0);
        const supportApi = (typeof window !== 'undefined' && getSupportApi() && typeof getSupportApi().hasSupportBuilding === 'function')
          ? getSupportApi()
          : null;
        const archeryLocked = button.key === 'archers' && supportApi && !supportApi.hasSupportBuilding('archeryRange');
        roundRectPathV64(button.info.x, button.info.y, button.info.w, button.info.h, 10);
        ctx.fillStyle = archeryLocked ? 'rgba(12, 16, 10, 0.96)' : 'rgba(8, 12, 7, 0.88)';
        ctx.fill();
        ctx.strokeStyle = archeryLocked ? 'rgba(102,112,92,0.24)' : 'rgba(240,205,115,0.24)';
        ctx.stroke();
        drawInfoIconV64(button.info, state.v64.info.village === button.key);
        if (button.key !== 'repair') {
          const pill = { x: button.rect.x + button.rect.w - 58, y: button.rect.y + 7, w: 46, h: 22 };
          roundRectPathV64(pill.x, pill.y, pill.w, pill.h, 10);
          ctx.fillStyle = archeryLocked ? 'rgba(12, 16, 10, 0.96)' : 'rgba(8, 12, 7, 0.72)';
          ctx.fill();
          ctx.strokeStyle = archeryLocked ? 'rgba(102,112,92,0.24)' : 'rgba(240,205,115,0.24)';
          ctx.stroke();
          ctx.fillStyle = archeryLocked ? '#8e9785' : '#f0cd73';
          ctx.font = '900 11px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(archeryLocked ? 'Lock' : ('Lv ' + level), pill.x + pill.w / 2, pill.y + pill.h / 2 + 0.5);
        }
        if (state.v64.info.village === button.key && upgrade) {
          const text = (button.key === 'archers')
            ? 'Each level adds one town arrow per village volley. Requires an Archery range before the watch can be trained. Current level ' + level + ' means up to ' + level + ' simultaneous town arrows.'
            : upgrade.description + (button.key !== 'repair' ? ' Current level ' + level + '.' : '');
          drawBubbleV64(layout.upgrades.x - 18, Math.max(layout.upgrades.y + 4, button.rect.y - 92), Math.min(360, layout.upgrades.w + 18), upgrade.label, text, { h: 82, lines: 3 });
        }
      });
      const now = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) * 0.001;
      if (state.v74 && state.v74.townNoticeUntil > now && state.v74.townNoticeText) {
        const w = 232;
        const h = 30;
        const x = layout.panelX + layout.panelW / 2 - w / 2;
        const y = layout.panelY + 48;
        roundRectPathV64(x, y, w, h, 10);
        ctx.fillStyle = 'rgba(20,28,16,0.97)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(240,205,115,0.26)';
        ctx.stroke();
        ctx.fillStyle = '#ffdf9a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 12px Inter, sans-serif';
        ctx.fillText(state.v74.townNoticeText, x + w / 2, y + h / 2 + 0.5);
      }
      ctx.restore();
    }
    return {drawTownInfoOverlayV64};
  }

  function createLocks({getState,ctx,hasSupportBuildingV69,v65Scope}) {
    function markTownButtonsLockedV69(layout) {
      const state=getState();
      ctx.save();
      const lockButton = (rect, title, note) => {
        if (!rect) return;
        const badge = { x: rect.x + rect.w - 112, y: rect.y + 8, w: 100, h: 24 };
        v65Scope.roundRectPath(badge.x, badge.y, badge.w, badge.h, 10);
        ctx.fillStyle = 'rgba(13,16,11,0.96)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(221,114,96,0.36)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#ffb39c';
        ctx.font = '900 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, badge.x + badge.w / 2, badge.y + 9);
        ctx.fillStyle = '#d8c6bc';
        ctx.font = '9px Inter, sans-serif';
        ctx.fillText(note, badge.x + badge.w / 2, badge.y + 17);
      };
      if (!hasSupportBuildingV69('archeryRange')) {
        const archerHire = (layout.hireButtons || []).find((button) => button.key === 'archer');
        const townArchers = (layout.upgradeButtons || []).find((button) => button.key === 'archers');
        lockButton(archerHire && (archerHire.rect || archerHire), 'Locked', 'Build range');
        lockButton(townArchers && (townArchers.rect || townArchers), 'Locked', 'Build range');
      }
      ctx.restore();
    }
    return {markTownButtonsLockedV69};
  }

  function createFinalLocks({getState,ctx,drawTownScreenOverlayBaseV75,townArchersLockedV75,v33Scope}) {
    function drawTownScreenOverlayV75() {
      const state=getState();
      drawTownScreenOverlayBaseV75.apply(this, arguments);
      if (!state || !state.townOpen || state.phase !== 'build' || state.v33ResearchOpen || !townArchersLockedV75()) return;
      const layout = v33Scope.getTownLayout();
      const button = (layout && Array.isArray(layout.upgradeButtons)) ? layout.upgradeButtons.find((entry) => entry && entry.key === 'archers') : null;
      if (!button || !button.rect) return;
      const rect = button.rect;
      ctx.save();
      v33Scope.roundRectPath(rect.x, rect.y, rect.w, rect.h, 12);
      ctx.fillStyle = 'rgba(12,16,10,0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(102,112,92,0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#eef2df';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '800 12px Inter, sans-serif';
      ctx.fillText('Town archers', rect.x + 12, rect.y + rect.h * 0.38);
      ctx.font = '10px Inter, sans-serif';
      ctx.fillStyle = '#8b937f';
      ctx.fillText('requires archery range', rect.x + 12, rect.y + rect.h * 0.68);
      const badge = { x: rect.x + rect.w - 58, y: rect.y + 7, w: 46, h: 22 };
      v33Scope.roundRectPath(badge.x, badge.y, badge.w, badge.h, 10);
      ctx.fillStyle = 'rgba(12,16,10,0.96)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(102,112,92,0.24)';
      ctx.stroke();
      ctx.fillStyle = '#8e9785';
      ctx.font = '900 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Lock', badge.x + badge.w / 2, badge.y + badge.h / 2 + 0.5);
      ctx.restore();
    }
    return {drawTownScreenOverlayV75};
  }
  global.TowerDefenseTownScreen={createLegacy,createTown,createHousing,createTownInfo,createLocks,createFinalLocks};
})(typeof window!=='undefined'?window:globalThis);
