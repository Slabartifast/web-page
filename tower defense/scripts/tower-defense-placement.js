(function attachPlacement(global) {
  function createPlacement(deps) {
    const {getState, gridSize, worldWidth, worldHeight, isTerrainBlocked, isTownBlocked,
      isEnemyRoute = () => false, isBlockedByCamp = () => false, isTowerUnlocked = () => true,
      getBuildables, towerTypes} = deps;
    const sizes = {house:[2,2],university:[2,3],stables:[3,2],archeryRange:[3,2],bombard:[2,2],sniper:[1,2]};
    const resourceKey = key => key === 'research' ? 'researchResource' : key;
    function missing(costs) {
      const state = getState();
      return Object.entries(costs || {}).flatMap(([key,value]) => {
        const shortfall = value - (Number(state[resourceKey(key)]) || 0);
        return shortfall > 0 ? [{key,amount:shortfall}] : [];
      });
    }
    function footprint(key,x,y) {
      const [cols,rows] = sizes[key] || [towerTypes[key]?.footprintCols || 1,towerTypes[key]?.footprintRows || 1];
      const col=Math.floor(x/gridSize),row=Math.floor(y/gridSize);
      const rect={x:col*gridSize,y:row*gridSize,w:cols*gridSize,h:rows*gridSize};
      return {snapped:{col,row,x:(col+0.5)*gridSize,y:(row+0.5)*gridSize},gridCol:col,gridRow:row,
        footprintCols:cols,footprintRows:rows,rect,centerX:rect.x+rect.w/2,centerY:rect.y+rect.h/2};
    }
    function occupied(col,row) {
      const s=getState();
      const groups=[['tower',s.towers],['wall or gate',s.barriers],['house',s.houses],
        ['University',s.university?[s.university]:[]],['support building',[...(s.stablesBuildings||[]),...(s.archeryRangeBuildings||[])]],['torch',s.torches]];
      for(const [label,items] of groups)for(const item of items||[]){
        if(!item||item.hp<=0)continue;
        const [w,h]=sizes[item.kind || item.type] || [1,1];
        if(col>=item.gridCol&&col<item.gridCol+(item.footprintCols||w)&&row>=item.gridRow&&row<item.gridRow+(item.footprintRows||h))return `Occupied by a ${label}.`;
      }
      return '';
    }
    function inspect(key,x,y,{checkResources=true}={}) {
      const s=getState(),placement=footprint(key,x,y),buildable=getBuildables()[key];
      const result={...placement,placement,ok:false,reason:'',missing:[]};
      const fail=reason=>({...result,reason});
      if(!buildable&&!towerTypes[key])return fail('Unknown build choice.');
      const shortfall=missing(buildable?.costs||{});
      if(checkResources&&shortfall.length)return {...fail('Need '+shortfall.map(item=>`${item.amount} more ${item.key}`).join(', ')+'.'),missing:shortfall};
      if(towerTypes[key]&&!isTowerUnlocked(key))return fail('Research this tower first.');
      if(key==='university'&&s.university&&s.university.hp>0)return fail('Only one University can stand at a time.');
      if(!s.map?.gridMeta)return fail('Map grid is not ready.');
      const p=placement;
      if(p.rect.x<0||p.rect.y<0||p.rect.x+p.rect.w>worldWidth||p.rect.y+p.rect.h>worldHeight)return fail('Outside the map edge.');
      for(let row=p.gridRow;row<p.gridRow+p.footprintRows;row++)for(let col=p.gridCol;col<p.gridCol+p.footprintCols;col++){
        if(isTownBlocked(col,row))return fail('The town footprint is here.');
        // Runtime noBuild includes rasterized building halos. Buildings occupy their
        // declared tiles; those halos must not reject an otherwise free neighbour.
        if(isTerrainBlocked(col,row))return fail('Blocked by forest, rock, or terrain.');
        const reason=occupied(col,row);if(reason)return fail(reason);
        if(isEnemyRoute(col,row))return fail('Enemy spawn routes must stay open.');
      }
      if((key==='wall'||key==='gate')&&isBlockedByCamp(p.centerX,p.centerY))return fail('Too close to an enemy camp.');
      const gap=['wall','gate','torch'].includes(key)?36:52;
      if(s.player&&Math.hypot(p.centerX-s.player.x,p.centerY-s.player.y)<gap)return fail('Too close to the knight.');
      return {...result,ok:true};
    }
    return {footprint,inspect,missing,canAfford:costs=>missing(costs).length===0};
  }
  global.TowerDefensePlacement={createPlacement};
})(typeof window!=='undefined'?window:globalThis);
