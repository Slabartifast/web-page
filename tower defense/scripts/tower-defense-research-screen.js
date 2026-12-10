// v94 screen rendering. Adapters preserve original draw order and hit regions.
(function(global) {
  function createLegacy({getState,HEIGHT,V33,WIDTH,ctx,drawButtonV33,drawIconV33,ensureStateV33,roundRectPathV33}) {
    function drawResearchOverlayV33() {
      const state=getState();
      if (!state.v33ResearchOpen) return;
      ensureStateV33();
      const w = Math.min(780, WIDTH - 44);
      const h = Math.min(560, HEIGHT - 44);
      const x = WIDTH / 2 - w / 2;
      const y = HEIGHT / 2 - h / 2;
      const buttons = [];
      state.v33.ui.researchButtons = buttons;
      ctx.save();
      ctx.fillStyle = 'rgba(4, 7, 8, 0.82)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      roundRectPathV33(x, y, w, h, 18);
      ctx.fillStyle = 'rgba(16, 24, 18, 0.99)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(147, 201, 255, 0.32)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#edf2dd';
      ctx.font = '900 25px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Research tree', x + 26, y + 34);
      drawIconV33('research', x + w - 154, y + 34, 34);
      ctx.fillStyle = '#9fd1ff';
      ctx.font = '900 20px Inter, sans-serif';
      ctx.fillText(`${Math.round(state.researchResource || 0)} research`, x + w - 130, y + 34);
      const close = { x: x + w - 100, y: y + h - 54, w: 74, h: 34, key: 'close' };
      drawButtonV33(close, 'Close', '', { center: true });
      buttons.push(close);
      const entries = Object.values(V33.researchCatalog);
      entries.forEach((def, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        const rect = { x: x + 28 + col * ((w - 70) / 2), y: y + 86 + row * 122, w: (w - 86) / 2, h: 102, key: def.key };
        const unlocked = !!state.research[def.key];
        const affordable = !unlocked && (state.researchResource || 0) >= def.cost;
        ctx.save();
        roundRectPathV33(rect.x, rect.y, rect.w, rect.h, 14);
        ctx.fillStyle = unlocked ? 'rgba(36, 73, 38, 0.92)' : affordable ? 'rgba(25, 39, 28, 0.94)' : 'rgba(18, 24, 18, 0.68)';
        ctx.fill();
        ctx.strokeStyle = unlocked ? 'rgba(121, 201, 140, 0.40)' : affordable ? 'rgba(147, 201, 255, 0.32)' : 'rgba(131,153,110,0.12)';
        ctx.stroke();
        drawIconV33(def.icon || 'research', rect.x + 28, rect.y + 30, 34, unlocked ? 1 : 0.88);
        ctx.fillStyle = unlocked ? '#d5efd8' : affordable ? '#edf2dd' : '#87917f';
        ctx.font = '900 15px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(unlocked ? `${def.label} unlocked` : def.label, rect.x + 54, rect.y + 24);
        ctx.font = '800 12px Inter, sans-serif';
        ctx.fillStyle = unlocked ? '#9edcab' : '#9fd1ff';
        ctx.fillText(unlocked ? 'Active' : `${def.cost} research`, rect.x + 54, rect.y + 44);
        ctx.font = '12px Inter, sans-serif';
        ctx.fillStyle = '#b8c3a3';
        const desc = def.desc.length > 44 ? def.desc.slice(0, 43) + '.' : def.desc;
        ctx.fillText(desc, rect.x + 16, rect.y + 74);
        ctx.restore();
        buttons.push(rect);
      });
      ctx.fillStyle = '#b8c3a3';
      ctx.font = '13px Inter, sans-serif';
      ctx.fillText('Assign villagers as Researchers in town to gain research at dawn.', x + 26, y + h - 34);
      ctx.restore();
    }
    return {drawResearchOverlayV33};
  }

  function createCards({getState,HEIGHT,V64,WIDTH,ctx,drawBubbleV64,drawInfoIconV64,ensureV64State,fillWrappedTextV64,isResearchUnlockedV64,researchEntriesV64,researchProgressV64,roundRectPathV64}) {
    function researchLayoutV64() {
      const state=getState();
      const w = Math.min(900, WIDTH - 44);
      const h = Math.min(560, HEIGHT - 44);
      const x = WIDTH / 2 - w / 2;
      const y = HEIGHT / 2 - h / 2;
      const close = { x: x + w - 96, y: y + h - 48, w: 72, h: 32, key: 'close' };
      const cardGap = 10;
      const colGap = 16;
      const top = y + 76;
      const cardW = (w - 56 - colGap) / 2;
      const cardH = Math.min(76, (h - 146 - cardGap * 3) / 4);
      const cards = researchEntriesV64().map((def, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        const rect = { x: x + 24 + col * (cardW + colGap), y: top + row * (cardH + cardGap), w: cardW, h: cardH, key: def.key };
        rect.info = { x: rect.x + rect.w - 28, y: rect.y + 10, w: 20, h: 20, key: def.key };
        return { def, rect };
      });
      return { x, y, w, h, close, cards };
    }

    function drawResearchOverlayV64() {
      const state=getState();
      if (!state || !state.v33ResearchOpen) return;
      ensureV64State();
      const layout = researchLayoutV64();
      if (state.v33 && state.v33.ui) state.v33.ui.researchButtons = [];
      state.v64.researchButtons = layout.cards.map((entry) => ({ key: entry.def.key, rect: entry.rect, info: entry.rect.info })).concat([{ key: 'close', rect: layout.close }]);
      ctx.save();
      ctx.fillStyle = 'rgba(4, 7, 8, 0.86)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      roundRectPathV64(layout.x, layout.y, layout.w, layout.h, 18);
      ctx.fillStyle = 'rgba(16, 24, 18, 0.995)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(147, 201, 255, 0.34)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#edf2dd';
      ctx.font = '900 25px Inter, sans-serif';
      ctx.fillText('Research tree', layout.x + 26, layout.y + 36);
      const progress = researchProgressV64();
      ctx.fillStyle = '#9fd1ff';
      ctx.font = '900 18px Inter, sans-serif';
      ctx.fillText(Math.round(state.researchResource || 0) + ' research • ' + progress.pct + '% complete', layout.x + layout.w - 336, layout.y + 36);
      ctx.fillStyle = '#b8c3a3';
      ctx.font = '12px Inter, sans-serif';
      ctx.fillText('Tap a card to research. Tap an info marker for exact effects.', layout.x + 26, layout.y + 58);

      layout.cards.forEach(({ def, rect }) => {
        const unlocked = isResearchUnlockedV64(def.key);
        const affordable = (state.researchResource || 0) >= def.cost;
        const repeatCount = def.key === 'logistics' ? ((state.v64.researchRepeat && state.v64.researchRepeat.logistics) || 0) : 0;
        ctx.save();
        roundRectPathV64(rect.x, rect.y, rect.w, rect.h, 13);
        ctx.fillStyle = unlocked ? 'rgba(36, 73, 38, 0.93)' : affordable ? 'rgba(25, 39, 28, 0.96)' : 'rgba(18, 24, 18, 0.72)';
        ctx.fill();
        ctx.strokeStyle = unlocked ? 'rgba(121, 201, 140, 0.42)' : affordable ? 'rgba(147, 201, 255, 0.34)' : 'rgba(131,153,110,0.14)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = unlocked ? '#d5efd8' : affordable ? '#edf2dd' : '#87917f';
        ctx.font = '900 14px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(def.label + (repeatCount ? ' x' + repeatCount : ''), rect.x + 14, rect.y + 23);
        ctx.font = '800 12px Inter, sans-serif';
        ctx.fillStyle = unlocked ? '#9edcab' : '#9fd1ff';
        ctx.fillText((def.repeatable ? def.cost + ' research, repeatable' : (unlocked ? 'Active' : def.cost + ' research')), rect.x + 14, rect.y + 42);
        ctx.font = '11px Inter, sans-serif';
        ctx.fillStyle = '#b8c3a3';
        fillWrappedTextV64(def.short, rect.x + 14, rect.y + 60, rect.w - 46, 13, 1);
        drawInfoIconV64(rect.info, state.v64.info.research === def.key);
        ctx.restore();
      });

      if (state.v64.info.research && V64.research[state.v64.info.research]) {
        const def = V64.research[state.v64.info.research];
        drawBubbleV64(layout.x + 24, layout.y + layout.h - 92, layout.w - 126, def.label, def.detail, { h: 72, lines: 2, stroke: 'rgba(147,201,255,0.36)' });
      } else {
        ctx.fillStyle = '#b8c3a3';
        ctx.font = '12px Inter, sans-serif';
        ctx.fillText('Logistics can be researched repeatedly. Cartography unlocks the minimap.', layout.x + 26, layout.y + layout.h - 28);
      }

      roundRectPathV64(layout.close.x, layout.close.y, layout.close.w, layout.close.h, 10);
      ctx.fillStyle = 'rgba(24,33,20,0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(131,153,110,0.30)';
      ctx.stroke();
      ctx.fillStyle = '#edf2dd';
      ctx.font = '900 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Close', layout.close.x + layout.close.w / 2, layout.close.y + layout.close.h / 2 + 1);
      ctx.restore();
    }
    return {researchLayoutV64,drawResearchOverlayV64};
  }

  function createTree({getState,HEIGHT,V65,WIDTH,clamp,costTextV65,ctx,drawInfoIconV65,ensureV65State,fillWrappedTextV65,hasResearchAccessV65,researchCostV65,researchDefsV65,researchLevelV65,researchProgressV65,researchUnlockedV65,roundRectPathV65}) {
    function researchLayoutV65() {
      const state=getState();
      const panelW = Math.min(980, WIDTH - 36);
      const panelH = Math.min(HEIGHT - 24, 620);
      const x = WIDTH / 2 - panelW / 2;
      const y = HEIGHT / 2 - panelH / 2;
      const close = { x: x + panelW - 108, y: y + 18, w: 82, h: 34, key: 'close' };
      const viewport = { x: x + 24, y: y + 78, w: panelW - 48, h: panelH - 152 };
      const cardGap = 10;
      const colGap = 14;
      const cardW = (viewport.w - colGap - 14) / 2;
      const cardH = 68;
      const defs = researchDefsV65();
      const rows = Math.ceil(defs.length / 2);
      const contentH = rows * (cardH + cardGap) - cardGap;
      const maxScroll = Math.max(0, contentH - viewport.h);
      state.v65.researchScroll = clamp(state.v65.researchScroll || 0, 0, maxScroll);
      const cards = defs.map((def, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        const rect = { x: viewport.x + col * (cardW + colGap), y: viewport.y + row * (cardH + cardGap) - state.v65.researchScroll, w: cardW, h: cardH, key: def.key };
        rect.info = { x: rect.x + rect.w - 28, y: rect.y + 8, w: 20, h: 20, key: def.key };
        return { def, rect };
      });
      return { x, y, w: panelW, h: panelH, close, viewport, cards, contentH, maxScroll };
    }

    function drawResearchOverlayV65() {
      const state=getState();
      if (!state || !state.v33ResearchOpen) return;
      ensureV65State();
      const layout = researchLayoutV65();
      ctx.save();
      ctx.fillStyle = 'rgba(4, 7, 8, 0.90)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      roundRectPathV65(layout.x, layout.y, layout.w, layout.h, 18);
      ctx.fillStyle = 'rgba(16, 24, 18, 0.997)';
      ctx.fill();
      ctx.strokeStyle = hasResearchAccessV65() ? 'rgba(147, 201, 255, 0.38)' : 'rgba(221,114,96,0.42)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#edf2dd';
      ctx.font = '900 25px Inter, sans-serif';
      ctx.fillText('Research tree', layout.x + 26, layout.y + 38);
      const progress = researchProgressV65();
      ctx.fillStyle = '#9fd1ff';
      ctx.font = '900 18px Inter, sans-serif';
      ctx.fillText(Math.round(state.researchResource || 0) + ' research • ' + progress.pct + '% complete', layout.x + layout.w - 372, layout.y + 38);
      ctx.fillStyle = '#b8c3a3';
      ctx.font = '12px Inter, sans-serif';
      ctx.fillText(hasResearchAccessV65() ? 'Tap a card to research. Tap an info marker for exact effects.' : 'Build a University from Support to spend research.', layout.x + 26, layout.y + 60);

      roundRectPathV65(layout.close.x, layout.close.y, layout.close.w, layout.close.h, 10);
      ctx.fillStyle = 'rgba(24,33,20,0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(131,153,110,0.30)';
      ctx.stroke();
      ctx.fillStyle = '#edf2dd';
      ctx.font = '900 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Close', layout.close.x + layout.close.w / 2, layout.close.y + layout.close.h / 2 + 1);

      if (!hasResearchAccessV65()) {
        const bx = layout.x + 42;
        const by = layout.y + 118;
        const bw = layout.w - 84;
        const bh = 150;
        roundRectPathV65(bx, by, bw, bh, 14);
        ctx.fillStyle = 'rgba(52, 24, 18, 0.40)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(221,114,96,0.34)';
        ctx.stroke();
        ctx.fillStyle = '#edf2dd';
        ctx.font = '900 20px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('Research locked', bx + bw / 2, by + 46);
        ctx.fillStyle = '#b8c3a3';
        ctx.font = '14px Inter, sans-serif';
        ctx.fillText('Build a University to unlock research spending.', bx + bw / 2, by + 78);
        ctx.fillText('Support menu cost: ' + costTextV65(V65.universityCost) + '.', bx + bw / 2, by + 104);
        ctx.restore();
        return;
      }

      ctx.save();
      roundRectPathV65(layout.viewport.x - 6, layout.viewport.y - 6, layout.viewport.w + 12, layout.viewport.h + 12, 12);
      ctx.clip();
      layout.cards.forEach(({ def, rect }) => {
        if (rect.y + rect.h < layout.viewport.y - 8 || rect.y > layout.viewport.y + layout.viewport.h + 8) return;
        const cost = researchCostV65(def);
        const maxed = def.kind === 'gather' && researchLevelV65(def.key) >= 3;
        const unlocked = researchUnlockedV65(def);
        const affordable = cost !== null && (state.researchResource || 0) >= cost && !unlocked;
        const level = def.kind === 'gather' ? researchLevelV65(def.key) : (def.key === 'logistics' ? ((state.v64 && state.v64.researchRepeat && state.v64.researchRepeat.logistics) || 0) : 0);
        ctx.save();
        roundRectPathV65(rect.x, rect.y, rect.w, rect.h, 13);
        ctx.fillStyle = unlocked ? 'rgba(36, 73, 38, 0.93)' : affordable ? 'rgba(25, 39, 28, 0.96)' : 'rgba(18, 24, 18, 0.76)';
        ctx.fill();
        ctx.strokeStyle = unlocked ? 'rgba(121, 201, 140, 0.42)' : affordable ? 'rgba(147, 201, 255, 0.34)' : 'rgba(131,153,110,0.14)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = unlocked ? '#d5efd8' : affordable ? '#edf2dd' : '#87917f';
        ctx.font = '900 13px Inter, sans-serif';
        ctx.textAlign = 'left';
        let label = def.label;
        if (def.kind === 'gather') label += '  Lv ' + level + '/3';
        if (def.key === 'logistics' && level) label += '  x' + level;
        ctx.fillText(label, rect.x + 14, rect.y + 22);
        ctx.font = '800 11px Inter, sans-serif';
        ctx.fillStyle = unlocked ? '#9edcab' : '#9fd1ff';
        const costLine = def.kind === 'gather'
          ? (maxed ? 'Max level' : cost + ' research, repeatable')
          : (def.key === 'logistics' ? def.cost + ' research, repeatable' : (unlocked ? 'Active' : def.cost + ' research'));
        ctx.fillText(costLine, rect.x + 14, rect.y + 40);
        ctx.font = '10.5px Inter, sans-serif';
        ctx.fillStyle = '#b8c3a3';
        fillWrappedTextV65(def.short, rect.x + 14, rect.y + 57, rect.w - 48, 12, 1);
        drawInfoIconV65(rect.info, state.v65.info.research === def.key);
        ctx.restore();
      });
      ctx.restore();

      if (layout.maxScroll > 0) {
        const track = { x: layout.viewport.x + layout.viewport.w + 2, y: layout.viewport.y, w: 8, h: layout.viewport.h };
        const thumbH = Math.max(34, track.h * (layout.viewport.h / Math.max(layout.viewport.h, layout.contentH)));
        const thumbY = track.y + (track.h - thumbH) * ((state.v65.researchScroll || 0) / Math.max(1, layout.maxScroll));
        roundRectPathV65(track.x, track.y, track.w, track.h, 5);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
        roundRectPathV65(track.x, thumbY, track.w, thumbH, 5);
        ctx.fillStyle = 'rgba(159,209,255,0.55)';
        ctx.fill();
      }

      const infoKey = state.v65.info.research;
      const infoDef = researchDefsV65().find((entry) => entry.key === infoKey);
      if (infoDef) {
        const ix = layout.x + 26;
        const iy = layout.y + layout.h - 62;
        roundRectPathV65(ix, iy, layout.w - 52, 42, 10);
        ctx.fillStyle = 'rgba(8, 13, 9, 0.94)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(147,201,255,0.28)';
        ctx.stroke();
        ctx.fillStyle = '#edf2dd';
        ctx.font = '900 12px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(infoDef.label, ix + 12, iy + 17);
        ctx.fillStyle = '#b8c3a3';
        ctx.font = '11px Inter, sans-serif';
        fillWrappedTextV65(infoDef.detail || infoDef.short, ix + 128, iy + 17, layout.w - 200, 13, 2);
      }
      ctx.restore();
    }
    return {researchLayoutV65,drawResearchOverlayV65};
  }
  global.TowerDefenseResearchScreen={createLegacy,createCards,createTree};
})(typeof window!=='undefined'?window:globalThis);
