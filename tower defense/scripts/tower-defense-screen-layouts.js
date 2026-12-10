(function(global) {
  function createLayouts({getState,width:WIDTH,height:HEIGHT,getTownJobKeys,getVillageUpgrades,getResearchDefinitions}) {
    let townCache=null,townKey='',researchCache=null,researchKey='';
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    function town() {
      const VILLAGE_UPGRADES=getVillageUpgrades();
      const key=JSON.stringify([WIDTH,HEIGHT,getTownJobKeys(),VILLAGE_UPGRADES.map(v=>[v.key,v.label])]);
      if(key===townKey)return townCache;
      townCache=buildTown(VILLAGE_UPGRADES);townKey=key;return townCache;
    }
    function buildTown(VILLAGE_UPGRADES) {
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
      const jobRows = getTownJobKeys().map((key, index) => ({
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
    function research() {
      const state=getState(),defs=getResearchDefinitions();
      state.v65.researchScroll=state.v65.researchScroll||0;
      const key=JSON.stringify([WIDTH,HEIGHT,state.v65.researchScroll,defs]);
      if(key===researchKey)return researchCache;
      researchCache=buildResearch(state,defs);
      // The builder is the only geometry/clamping calculation. Cache its
      // normalized scroll, so drawing and input receive the same object.
      researchKey=JSON.stringify([WIDTH,HEIGHT,state.v65.researchScroll,defs]);
      return researchCache;
    }
    function buildResearch(state,defs) {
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
    return {town,research};
  }
  global.TowerDefenseScreenLayouts={createLayouts};
})(typeof window!=='undefined'?window:globalThis);
