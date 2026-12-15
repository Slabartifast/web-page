// Single research renderer. Input consumes the same cached layout model.
(function(global) {
  function createRenderer({layouts,getState,HEIGHT,V65,WIDTH,clamp,costTextV65,ctx,drawInfoIconV65,ensureV65State,fillWrappedTextV65,hasResearchAccessV65,researchCostV65,researchDefsV65,researchLevelV65,researchProgressV65,researchUnlockedV65,roundRectPathV65}) {

    function drawResearchOverlayV65() {
      const state=getState();
      if (!state || !state.v33ResearchOpen) return;
      ensureV65State();
      const layout = layouts.research();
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
        const maxed = ((def.kind === 'gather' || def.kind === 'healing') && researchLevelV65(def.key) >= 3) || (def.key === 'logistics' && cost === null);
        const unlocked = researchUnlockedV65(def);
        const affordable = cost !== null && (state.researchResource || 0) >= cost && !unlocked;
        const level = (def.kind === 'gather' || def.kind === 'healing') ? researchLevelV65(def.key) : (def.key === 'logistics' ? ((state.v64 && state.v64.researchRepeat && state.v64.researchRepeat.logistics) || 0) : 0);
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
        if ((def.kind === 'gather' || def.kind === 'healing')) label += '  Lv ' + level + '/3';
        if (def.key === 'logistics') label += '  Lv ' + level + '/5';
        ctx.fillText(label, rect.x + 14, rect.y + 22);
        ctx.font = '800 11px Inter, sans-serif';
        ctx.fillStyle = maxed ? '#ef6b63' : unlocked ? '#9edcab' : '#9fd1ff';
        const costLine = (def.kind === 'gather' || def.kind === 'healing')
          ? (maxed ? 'MAX' : cost + ' research, repeatable')
          : (def.key === 'logistics' ? (maxed ? 'MAX' : cost + ' research, repeatable') : (unlocked ? 'Active' : def.cost + ' research'));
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
    return {draw:drawResearchOverlayV65};
  }
  global.TowerDefenseResearchScreen={createRenderer};
})(typeof window!=='undefined'?window:globalThis);
