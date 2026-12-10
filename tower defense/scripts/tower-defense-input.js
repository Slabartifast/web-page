(function attachInput(global) {
  'use strict';

  // Register at the original installation points. Capture/bubble order and the
  // identity of the original primary click handler are part of the game's rules.
  function createInputRuntime({canvas, ui, getState, pointer, keys, width, height,
    screenToWorld, actions, eventWindow = global}) {
    const listeners = [];
    const capture = options => typeof options === 'boolean' ? options : !!options?.capture;
    function listen(target, type, handler, options) {
      target.addEventListener(type, handler, options);
      const entry = {target, type, handler, options};
      listeners.push(entry);
      return () => {
        target.removeEventListener(type, handler, {capture: capture(options)});
        const index = listeners.indexOf(entry);
        if (index >= 0) listeners.splice(index, 1);
      };
    }
    function unlisten(target, type, handler, options) {
      target.removeEventListener(type, handler, {capture: capture(options)});
      for (let index = listeners.length - 1; index >= 0; index--) {
        const entry = listeners[index];
        if (entry.target === target && entry.type === type && entry.handler === handler &&
            capture(entry.options) === capture(options)) listeners.splice(index, 1);
      }
    }
    function dispose() {
      for (const {target, type, handler, options} of listeners.splice(0)) {
        target.removeEventListener(type, handler, {capture: capture(options)});
      }
    }
    function updatePointerFromEvent(event) {
      const rect = canvas.getBoundingClientRect();
      pointer.screenX = ((event.clientX - rect.left) / rect.width) * width;
      pointer.screenY = ((event.clientY - rect.top) / rect.height) * height;
      const world = screenToWorld(pointer.screenX, pointer.screenY);
      pointer.x = world.x;
      pointer.y = world.y;
      pointer.inside = pointer.screenX >= 0 && pointer.screenX <= width &&
        pointer.screenY >= 0 && pointer.screenY <= height;
    }
    function keydown(event) {
      actions.unlockAudio();
      const state = getState(), key = event.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) keys.add(key);
      if (state.phase === 'start') {
        if (key === '1') actions.setDifficulty('easy');
        if (key === '2') actions.setDifficulty('normal');
        if (key === '3') actions.setDifficulty('hard');
        if (key === ' ' || key === 'enter') {
          event.preventDefault();
          actions.beginRunFromStartScreen();
          return;
        }
      }
      if (key === ' ') {
        event.preventDefault();
        if (state.phase === 'build') actions.openWaveBriefing();
        else if (state.phase === 'briefing') actions.beginWaveFromBriefing();
      }
      if (key === 'escape') {
        if (state.phase === 'briefing') {
          actions.setGamePhase(state, actions.buildPhase);
          state.briefingWave = null;
        }
        actions.closeMenu();
      }
    }
    // Later viewport adapters wrap pointer conversion. Click routing must resolve
    // that current adapter; the original native mousemove listener stays intact.
    function readPointer(event) {
      return actions.updatePointerFromEvent ? actions.updatePointerFromEvent(event) : updatePointerFromEvent(event);
    }
    function handlePrimaryCanvasClick(event) {
      actions.unlockAudio();
      readPointer(event);
      const state = getState();
      if (state.phase === 'start') {
        actions.handleStartScreenClick(pointer.screenX, pointer.screenY);
        return true;
      }
      if (state.phase === 'mapselect') {
        const handler = actions.getMapSelectHandler();
        if (handler) handler(pointer.screenX, pointer.screenY);
        return true;
      }
      if (state.phase === 'summary') { actions.dismissRaidSummary(); return true; }
      if (state.phase === 'briefing') { actions.beginWaveFromBriefing(); return true; }
      if (state.phase === 'townPlacement') {
        actions.handleTownPlacementClick(pointer.x, pointer.y);
        return true;
      }
      if (state.phase !== 'build') return false;
      const hoveredOption = actions.getHoveredMenuOption();
      if (hoveredOption) {
        actions.handleMenuSelection(hoveredOption);
        return true;
      }
      actions.openMenuForContext(pointer.x, pointer.y);
      return true;
    }
    function contextmenu(event) {
      const state = getState();
      if (state.menu || state.phase === 'briefing') {
        event.preventDefault();
        if (state.phase === 'briefing') {
          actions.setGamePhase(state, actions.buildPhase);
          state.briefingWave = null;
        }
        actions.closeMenu();
        actions.markDirty();
      }
    }
    function installCore() {
      listen(eventWindow, 'keydown', keydown);
      listen(eventWindow, 'keyup', event => keys.delete(event.key.toLowerCase()));
      listen(canvas, 'mousemove', updatePointerFromEvent);
      listen(canvas, 'mouseleave', () => { pointer.inside = false; });
      // Keep this original function reference; later feature layers wrap the
      // variable used by synthetic taps without replacing the native listener.
      listen(canvas, 'click', handlePrimaryCanvasClick);
      listen(canvas, 'contextmenu', contextmenu);
      listen(ui.startWaveBtn, 'click', () => { actions.unlockAudio(); actions.startWave(); });
      listen(ui.cancelBuildBtn, 'click', () => actions.closeMenu());
      listen(ui.toggleSoundBtn, 'click', () => actions.toggleAudio());
      listen(ui.focusBossBtn, 'click', () => {
        const state = getState();
        state.focusBoss = !state.focusBoss;
        actions.markDirty();
      });
    }

    function createTownInteractionController(d) {
      function handleTownClick(screenX, screenY) {
        const state = getState();
        if (!state.townOpen || state.phase !== 'build') return false;
        const layout = d.getTownLayout();
        if (d.pointInRect(screenX, screenY, layout.close)) {
          state.townOpen = false;
          state.v33ResearchOpen = false;
          if (d.idleVillagers() > 0) d.logMessage(`${d.idleVillagers()} villagers are idle. Assign them before previewing the wave.`, 'bad');
          d.markDirty();
          return true;
        }
        if (d.pointInRect(screenX, screenY, layout.researchBtn)) {
          state.v33ResearchOpen = true;
          d.markDirty();
          return true;
        }
        for (const row of layout.jobRows) {
          if (d.pointInRect(screenX, screenY, row.minus)) { d.adjustJob(row.key, -1); return true; }
          if (d.pointInRect(screenX, screenY, row.plus)) { d.adjustJob(row.key, 1); return true; }
        }
        for (const button of layout.hireButtons) {
          if (d.pointInRect(screenX, screenY, button.rect)) { d.hireSupport(button.key); return true; }
        }
        for (const button of layout.upgradeButtons) {
          if (button.info && d.pointInRect(screenX, screenY, button.info)) return true;
          if (d.pointInRect(screenX, screenY, button.rect)) {
            const supportApi = d.getSupportApi();
            if (button.key === 'archers' && supportApi && !supportApi.hasSupportBuilding('archeryRange')) {
              d.showTownNotice('requires archery range', 3);
              d.logMessage('Build an Archery range before the townsfolk take up the watch.', 'bad');
              return true;
            }
            d.attemptVillageUpgrade(button.key);
            return true;
          }
        }
        const inside = screenX >= layout.panelX && screenX <= layout.panelX + layout.panelW &&
          screenY >= layout.panelY && screenY <= layout.panelY + layout.panelH;
        if (!inside) {
          state.townOpen = false;
          state.v33ResearchOpen = false;
          if (d.idleVillagers() > 0) d.logMessage(`${d.idleVillagers()} villagers are idle.`, 'bad');
          d.markDirty();
        }
        return true;
      }
      function handleResearchClick(screenX, screenY) {
        const state = getState();
        if (!state.v33ResearchOpen) return false;
        for (const button of state.v33.ui.researchButtons || []) {
          if (!d.pointInRect(screenX, screenY, button)) continue;
          if (button.key === 'close') state.v33ResearchOpen = false;
          else d.applyResearch(button.key);
          d.markDirty();
          return true;
        }
        return true;
      }
      function handleIdlePromptClick(screenX, screenY) {
        const state = getState();
        if (!state.v33IdlePrompt) return false;
        const buttons = (state.v33 && state.v33.ui && state.v33.ui.idleButtons) || {};
        if (d.pointInRect(screenX, screenY, buttons.back)) {
          state.v33IdlePrompt = false;
          d.requestTown();
          return true;
        }
        if (d.pointInRect(screenX, screenY, buttons.cont)) {
          state.v33IdleConfirmedWave = state.nextWave;
          state.v33IdlePrompt = false;
          d.requestWavePreview(true);
          return true;
        }
        return true;
      }
      function click(event) {
        if (!event.target || event.target !== canvas) return;
        const lastSyntheticTap = d.getLastSyntheticTap();
        readPointer(event);
        d.ensureState();
        const state = getState();
        if (lastSyntheticTap && event.isTrusted && !event.__mvSyntheticTapV62) {
          const dx = (event.clientX || 0) - lastSyntheticTap.x;
          const dy = (event.clientY || 0) - lastSyntheticTap.y;
          if (d.now() - lastSyntheticTap.t < 900 && Math.hypot(dx, dy) < 32) {
            const registeredButtons = Array.isArray(state?.v33?.ui?.actionButtons) ? state.v33.ui.actionButtons : [];
            const hitsAction = registeredButtons.some(button => button && button.rect &&
              d.pointInRect(pointer.screenX, pointer.screenY, button.rect));
            const hitsTownLayer = !!(state && (state.townOpen || state.v33ResearchOpen ||
              state.v33IdlePrompt || state.phase === 'briefing' || state.phase === 'townPlacement'));
            if (hitsAction || hitsTownLayer) {
              event.stopImmediatePropagation();
              event.preventDefault();
              return;
            }
          }
        }
        if (handleResearchClick(pointer.screenX, pointer.screenY) ||
            handleIdlePromptClick(pointer.screenX, pointer.screenY) ||
            handleTownClick(pointer.screenX, pointer.screenY)) {
          event.stopImmediatePropagation();
          event.preventDefault();
          return;
        }
        for (const button of d.getActionButtons()) {
          if (!d.pointInRect(pointer.screenX, pointer.screenY, button.rect)) continue;
          if (button.key === 'town') {
            if (d.isTownOpenSuppressed()) {
              event.stopImmediatePropagation();
              event.preventDefault();
              return;
            }
            d.requestTown();
          } else if (button.key === 'preview') d.requestWavePreview(false);
          else if (button.key === 'begin') d.beginWaveFromBriefing();
          else if (button.key === 'summary' && d.dismissRaidSummary) d.dismissRaidSummary();
          else if (button.key === 'restart') d.resetGame();
          event.stopImmediatePropagation();
          event.preventDefault();
          return;
        }
        const mini = d.minimapLayout();
        if (state.phase !== 'start' && state.phase !== 'mapselect' && !state.townOpen &&
            (d.pointInRect(pointer.screenX, pointer.screenY, mini.toggle) ||
              (state.minimapCollapsed && d.pointInRect(pointer.screenX, pointer.screenY, mini)))) {
          state.minimapCollapsed = !state.minimapCollapsed;
          d.markDirty();
          event.stopPropagation();
          event.preventDefault();
        }
      }
      function keydown(event) {
        const state = getState(), key = event.key.toLowerCase();
        if (state.v33IdlePrompt && key === 'escape') {
          state.v33IdlePrompt = false;
          d.requestTown();
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        if (state.v33ResearchOpen && (key === 'escape' || key === 't')) {
          state.v33ResearchOpen = false;
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        if (state.phase === 'build' && key === ' ') {
          d.requestWavePreview(false);
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }
      function install() {
        listen(eventWindow, 'click', click, true);
        listen(eventWindow, 'keydown', keydown, true);
      }
      return {handleTownClick, handleResearchClick, handleIdlePromptClick, click, keydown, install};
    }

    function createActionDebounce({now, markDirty}) {
      const previewGuardMs = 1100, townGuardMs = 1100;
      let lastPreviewOpenedAt = 0, lastTownOpenedAt = 0;
      const inRect = (point, rect) => !!point && !!rect && point.x >= rect.x &&
        point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
      function currentActionButton(key, point) {
        const state = getState();
        const buttons = state && state.v33 && state.v33.ui && Array.isArray(state.v33.ui.actionButtons)
          ? state.v33.ui.actionButtons : [];
        return buttons.find(button => button && button.key === key && inRect(point, button.rect));
      }
      function wrapStartWave(base) {
        return function guardedStartWave() {
          const state = getState(), time = now();
          if (state.phase === 'build') lastPreviewOpenedAt = time;
          if (state.phase === 'briefing' && time - lastPreviewOpenedAt < previewGuardMs) { markDirty(); return; }
          return base.apply(this, arguments);
        };
      }
      function wrapBeginWaveFromBriefing(base) {
        return function guardedBeginWaveFromBriefing() {
          if (getState().phase === 'briefing' && now() - lastPreviewOpenedAt < previewGuardMs) { markDirty(); return; }
          return base.apply(this, arguments);
        };
      }
      function wrapOpenWaveBriefing(base) {
        return function guardedOpenWaveBriefing() {
          if (getState().phase === 'build') lastPreviewOpenedAt = now();
          return base.apply(this, arguments);
        };
      }
      function click(event) {
        if (!event || event.target !== canvas) return;
        const rect = canvas.getBoundingClientRect();
        const point = {
          x: (event.clientX - rect.left) * (canvas.width / Math.max(1, rect.width)),
          y: (event.clientY - rect.top) * (canvas.height / Math.max(1, rect.height))
        };
        const state = getState(), time = now();
        if ((state.townOpen || state.v33ResearchOpen) && time - lastTownOpenedAt < townGuardMs) {
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        if (state.phase === 'build' && !state.townOpen) {
          if (currentActionButton('preview', point)) lastPreviewOpenedAt = time;
          if (currentActionButton('town', point)) lastTownOpenedAt = time;
        }
      }
      function install() {
        listen(canvas, 'click', click, true);
        if (ui && ui.startWaveBtn) listen(ui.startWaveBtn, 'click', () => {
          if (getState().phase === 'build') lastPreviewOpenedAt = now();
        }, true);
        if (ui && ui.townScreenBtn) listen(ui.townScreenBtn, 'click', () => {
          if (getState().phase === 'build') lastTownOpenedAt = now();
        }, true);
      }
      return {wrapStartWave, wrapBeginWaveFromBriefing, wrapOpenWaveBriefing, click, install};
    }

    function createGameMenuController(d) {
      function handleClick(screenX, screenY) {
        if (!d.isGameScreen()) return false;
        d.ensureState();
        const state = getState();
        if (d.pointInRect(screenX, screenY, d.menuButton)) { d.toggleMenu(); return true; }
        if (!state.v88.menuOpen) return false;
        const layout = d.getLayout();
        for (const button of layout.buttons) {
          if (d.pointInRect(screenX, screenY, button.rect)) { d.handleAction(button.key); return true; }
        }
        if (!d.pointInRect(screenX, screenY, layout)) d.setMenuOpen(false);
        return true;
      }
      function wrapPrimary(base) {
        return function primaryWithGameMenu(event) {
          readPointer(event);
          if (handleClick(pointer.screenX, pointer.screenY)) return true;
          const state = getState();
          if (state && state.v88 && state.v88.menuOpen) return true;
          return base.apply(this, arguments);
        };
      }
      function install() {
        listen(canvas, 'click', event => {
          if (!d.isGameScreen()) return;
          readPointer(event);
          if (!handleClick(pointer.screenX, pointer.screenY)) return;
          d.consumeEvent(event);
        }, true);
        listen(eventWindow, 'keydown', event => {
          if (!d.isGameScreen()) return;
          const state = getState();
          if (event.key === 'Escape' && state && state.v88 && state.v88.menuOpen) {
            d.setMenuOpen(false);
            d.consumeEvent(event);
          }
        }, true);
      }
      return {handleClick, wrapPrimary, install};
    }
    return {listen, unlisten, dispose, updatePointerFromEvent, handlePrimaryCanvasClick,
      keydown, contextmenu, installCore, createTownInteractionController,
      createActionDebounce, createGameMenuController, get listenerCount() { return listeners.length; }};
  }
  global.TowerDefenseInput = {createInputRuntime};
})(typeof window !== 'undefined' ? window : globalThis);
