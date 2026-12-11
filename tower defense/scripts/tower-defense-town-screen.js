// One public renderer; sections share the exact same model as input.
(function(global) {
  function createRenderer({HEIGHT,VILLAGE_UPGRADES,WIDTH,ctx,drawBubbleV64,drawInfoIconV64,ensureV64State,ensureV66State,getState,getSupportApi,getVillageUpgradeCost,housingCapacityV66,layouts,liveHousesV66,roundRectPathV64,supportCountsV64,townArchersLockedV75,v33Scope,villagerHousingColorV66}) {
    function draw() {
      const state=getState();
      if(!state||!state.townOpen||state.phase!=='build'||state.v33ResearchOpen)return;
      const layout=layouts.town();
      drawContents(layout);drawLocks(layout);drawDetails(layout);
    }
    function drawContents(layout) {
      const state=getState();

      v33Scope.ensureState();
      ensureV66State();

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
        const maxed = window.TowerDefenseContent.isUpgradeMaxed('village', button.key, state.upgrades.village[button.key]);
        const affordable = (state.gold || 0) >= cost && !blocked && !unlockBlocked && !maxed;
        const subLabel = maxed ? 'MAX' : unlockBlocked ? 'requires archery range' : `${cost}g`;
        v33Scope.drawButton(button.rect, upgrade ? upgrade.label : button.label, subLabel, {
          center: false,
          disabled: !affordable,
          ...(maxed ? {disabledSubColor: '#ef6b63'} : {}),
          font: '800 12px Inter, sans-serif',
          subFont: '10px Inter, sans-serif'
        });
        buttons.upgrades.push(button);
      });
      const unlockedCount = Object.keys(v33Scope.config.researchCatalog).filter((key) => state.research[key]).length;
      v33Scope.drawButton(layout.researchBtn, 'Open research tree', `${unlockedCount}/${Object.keys(v33Scope.config.researchCatalog).length} unlocked`, { fill: 'rgba(75,98,60,0.96)', color: '#edf2dd' });

      ctx.restore();
    }
    function drawLocks(layout) {
      const state=getState();

      if (!state || !state.townOpen || state.phase !== 'build' || state.v33ResearchOpen || !townArchersLockedV75()) return;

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
    function drawDetails(layout) {
      const state=getState();

      ensureV64State();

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
          const maxed = window.TowerDefenseContent.isUpgradeMaxed('village', button.key, level);
          ctx.fillStyle = maxed ? '#ef6b63' : archeryLocked ? '#8e9785' : '#f0cd73';
          ctx.font = '900 11px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(maxed ? 'MAX' : archeryLocked ? 'Lock' : ('Lv ' + level), pill.x + pill.w / 2, pill.y + pill.h / 2 + 0.5);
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
    return {draw};
  }
  function createWidgets({getState,HEIGHT,WIDTH,ctx,drawButtonV33,drawIconV33,idleVillagersV33,roundRectPathV33}) {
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
    return {drawResourceChipV33,drawIdlePromptV33};
  }
  global.TowerDefenseTownScreen={createRenderer,createWidgets};
})(typeof window!=='undefined'?window:globalThis);
