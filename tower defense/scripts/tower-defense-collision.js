(function(global){
  'use strict';
  // Main-frame broad phase only. Exact geometry and live HP remain authoritative.
  // Standalone diagnostics use the original fresh lookup; every frame builds anew.
  function createOccupancy({getState,terrainBlocked,gridSize=40}){
    let frame=null;
    function invalidate(){frame=null;}
    function beginFrame(){
      const s=getState(),grid=s?.map?.gridMeta;frame=null;
      if(!grid||!['build','wave'].includes(s.phase))return;
      const groups=['barriers','towers','houses','stablesBuildings','archeryRangeBuildings'];
      const lists=groups.map(k=>s[k]||[]),cells=new Map();let valid=true;
      function add(item,group){
        if(!item||item.hp<=0)return;
        if(!Number.isFinite(item.hp)){valid=false;return;}
        if(!Number.isFinite(item.gridCol)||!Number.isFinite(item.gridRow)){valid=false;return;}
        const w=item.footprintCols||(group==='houses'?2:group.includes('Buildings')?3:group==='university'?2:1);
        const h=item.footprintRows||(group==='houses'?2:group.includes('Buildings')?2:group==='university'?3:1);
        const entry={item,group};
        for(let row=item.gridRow;row<item.gridRow+h;row++)for(let col=item.gridCol;col<item.gridCol+w;col++){
          if(col<0||row<0||col>=grid.cols||row>=grid.rows)continue;
          const key=row*grid.cols+col,list=cells.get(key)||[];list.push(entry);cells.set(key,list);
        }
      }
      // Collider order remains stable; this lookup only answers occupied/free.
      if(s.university)add(s.university,'university');
      groups.forEach((group,i)=>lists[i].forEach(item=>add(item,group)));
      if(valid)frame={state:s,map:s.map,grid,groups,lists,lengths:lists.map(l=>l.length),university:s.university,cells};
    }
    function current(){
      if(!frame)return null;const s=getState();
      if(s!==frame.state||s.map!==frame.map||s.map.gridMeta!==frame.grid||s.university!==frame.university){invalidate();return null;}
      for(let i=0;i<frame.groups.length;i++)if(s[frame.groups[i]]!==frame.lists[i]||s[frame.groups[i]]?.length!==frame.lengths[i]){invalidate();return null;}
      return frame;
    }
    function cellBlocked(col,row,opts={}){
      const f=current();if(!f)return undefined;
      if(terrainBlocked(col,row,opts))return true;
      if(opts.ignoreBuildables)return false;
      const entries=f.cells.get(row*f.grid.cols+col);if(!entries)return false;
      let barrierSeen=false;
      for(const {item,group} of entries){
        if(item.hp<=0)continue;
        if(group==='barriers'){if(barrierSeen)continue;barrierSeen=true;if(opts.friendly&&item.kind==='gate')continue;}
        return true;
      }
      return false;
    }
    return {beginFrame,endFrame:invalidate,invalidate,cellBlocked};
  }
  global.TowerDefenseCollision={createOccupancy};
})(typeof window!=='undefined'?window:globalThis);
