(function attachTowerDefensePathing(global) {
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  class MinHeap {
    constructor() { this.items = []; }
    get size() { return this.items.length; }
    push(entry) {
      const a = this.items;
      a.push(entry);
      let i = a.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (a[p].score <= a[i].score) break;
        [a[p], a[i]] = [a[i], a[p]];
        i = p;
      }
    }
    pop() {
      const a = this.items, first = a[0], last = a.pop();
      if (a.length) {
        a[0] = last;
        let i = 0;
        while (true) {
          let n = i;
          const l = i * 2 + 1, r = l + 1;
          if (l < a.length && a[l].score < a[n].score) n = l;
          if (r < a.length && a[r].score < a[n].score) n = r;
          if (n === i) break;
          [a[i], a[n]] = [a[n], a[i]];
          i = n;
        }
      }
      return first;
    }
  }

  function createRouter(deps) {
    const { getState, gridSize, worldWidth, worldHeight, isOpenPosition, moveEntityWithTileSlide } = deps;
    const geometry = global.TowerDefenseNavigationGeometry;
    // Half-tile spacing includes routes along even-width corridors.
    const step = gridSize / 2, cols = Math.floor(worldWidth / step) + 1, rows = Math.floor(worldHeight / step) + 1;
    const center = id => ({ x: (id % cols) * step, y: Math.floor(id / cols) * step });
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    let graphCache = new Map(), lastState = null, graphVersion = null;
    let requests = new WeakMap(), queue = [], head = 0, generation = 0, frameActive = false,frameNumber=0;
    const fieldJobs = new Map(), now = deps.now || (() => performance.now());
    const warmJobs=new Set(),usedRadii=new Set();
    const frameBudgetMs = deps.frameBudgetMs ?? 3, maxWorkPerFrame = deps.maxWorkPerFrame ?? 8192;
    let lastFrame = {work:0,ms:0,pending:0,completed:0};
    function resetPlanning() { generation++; requests=new WeakMap(); queue=[];head=0;fieldJobs.clear();warmJobs.clear(); }
    function finish(iterator) { let result;do {result=iterator.next();} while(!result.done);return result.value; }
    function* segmentSteps(a,b,radius,opts) {
      if(deps.segmentOpenSteps)return yield* deps.segmentOpenSteps(a,b,radius,opts);
      yield;return segmentOpen(a,b,radius,opts);
    }
    function enqueue(iterator,unit=null) {
      const job={iterator,unit,generation,createdFrame:frameNumber,done:false,cancelled:false};queue.push(job);return job;
    }
    function beginFrame() {
      pathingState();frameActive=true;frameNumber++;
      if(getState()?.phase==='build')for(const radius of new Set([...usedRadii,...(deps.warmRadii?.()||[])])){
        for(const terrain of [false,true]){
          const graph=getGraph(radius,false,terrain),key=graph.key;
          if(!warmJobs.has(key)){warmJobs.add(key);enqueue(warmTownSteps(graph,terrain));}
        }
      }
    }
    function endFrame() {
      const start=now();let work=0,completed=0,waitFrames=0,unitWaitFrames=0;
      const state=getState(),active=state?.enemies&&state?.supportUnits?new Set([...state.enemies,...state.supportUnits]):null;
      if(state?.phase&&!['build','wave'].includes(state.phase))resetPlanning();
      while(head<queue.length&&work<maxWorkPerFrame&&(work===0||now()-start<frameBudgetMs)) {
        const job=queue[head++];
        if(job.cancelled||job.generation!==generation||job.unit&&(job.unit.dead||job.unit.hp<=0||active&&!active.has(job.unit))){
          job.cancelled=true;if(job.unit&&requests.get(job.unit)===job)requests.delete(job.unit);continue;
        }
        const result=job.iterator.next();work++;
        if(result.done){job.done=true;job.result=result.value;completed++;waitFrames=Math.max(waitFrames,frameNumber-job.createdFrame);if(job.unit)unitWaitFrames=Math.max(unitWaitFrames,frameNumber-job.createdFrame);}
        else queue.push(job);
      }
      if(head){queue=queue.slice(head);head=0;}
      const oldestFrames=queue.reduce((max,job)=>Math.max(max,frameNumber-job.createdFrame),0);
      unitWaitFrames=queue.reduce((max,job)=>job.unit?Math.max(max,frameNumber-job.createdFrame):max,unitWaitFrames);
      lastFrame={work,ms:now()-start,pending:queue.length,completed,waitFrames,oldestFrames,unitWaitFrames};frameActive=false;return lastFrame;
    }

    function pathingState() {
      const state = getState();
      if (!state) return null;
      if (state !== lastState) { graphCache.clear(); resetPlanning();usedRadii.clear();lastState = state; }
      if (!state.pathing) state.pathing = {};
      if (!Number.isFinite(state.pathing.mapVersion)) state.pathing.mapVersion = 1;
      if(graphVersion!==state.pathing.mapVersion){graphCache.clear();resetPlanning();graphVersion=state.pathing.mapVersion;}
      return state.pathing;
    }
    function invalidate(reason = '') {
      const p = pathingState();
      if (p) { p.mapVersion += 1; graphVersion=p.mapVersion;p.flowCache = {}; p.lastInvalidationReason = reason; }
      graphCache.clear();resetPlanning();
    }
    function clearRouteState(unit) {
      if (!unit) return;
      const request=requests.get(unit);if(request)request.cancelled=true;requests.delete(unit);
      unit._pathingNav = null;
      unit._pathingStallTime = 0;
      unit.routeCells = [];
      unit.routeKey = null;
      unit.routeTimer = 0;
    }
    function segmentOpen(a, b, radius, opts) {
      if (deps.isSegmentOpen) return deps.isSegmentOpen(a, b, radius, opts);
      const count = Math.max(1, Math.ceil(dist(a, b) / Math.min(4, step / 2)));
      for (let i = 0; i <= count; i += 1) {
        const t = i / count;
        if (!isOpenPosition(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, radius, opts)) return false;
      }
      return true;
    }
    function getGraph(radius, friendly = false, terrainOnly = false) {
      const p = pathingState();
      if (!p) return null;
      if(!friendly&&!terrainOnly)usedRadii.add(radius);
      const key = [p.mapVersion, radius, friendly, terrainOnly].join(':');
      if (graphCache.has(key)) return graphCache.get(key);
      // Tile answers have the same lifetime as this graph's occupancy/edges.
      // Reuse them across thousands of exact segment checks during a search.
      const opts = { friendly, mode: 'unit', ignoreBuildables: terrainOnly, routeCellCache: new Map() }, blocked = new Uint8Array(cols * rows);
      // Resolve occupancy only when a search visits a cell. Direct routes need no grid.
      blocked.fill(2);
      const graph = { key, blocked, radius, opts, edges: new Map(), fields: new Map(), goals:new Map(),searches:new Map(),trees:new Map() };
      graphCache.set(key, graph);
      return graph;
    }
    function blockedAt(graph, id) {
      if (graph.blocked[id] === 2) {
        const point = center(id);
        graph.blocked[id] = !isOpenPosition(point.x, point.y, graph.radius, graph.opts);
      }
      return graph.blocked[id];
    }
    function* neighborsSteps(graph, id) {
      if (graph.edges.has(id)) return graph.edges.get(id);
      const result = [], col = id % cols, row = Math.floor(id / cols), a = center(id);
      for (const [dx, dy] of DIRS) {
        const c = col + dx, r = row + dy;
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        yield;
        const next = r * cols + c;
        if (blockedAt(graph, next)) continue;
        if (dx && dy && (blockedAt(graph, row * cols + c) || blockedAt(graph, r * cols + col))) continue;
        if ((yield* segmentSteps(a, center(next), graph.radius, graph.opts))) result.push({ id: next, cost: dx && dy ? Math.SQRT2 : 1 });
      }
      graph.edges.set(id, result);
      return result;
    }
    function neighbors(...args) { return finish(neighborsSteps(...args)); }
    function* startAnchorSteps(graph, unit) {
      const col = Math.floor(unit.x / step), row = Math.floor(unit.y / step);
      let best = null;
      for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
        const c = col + dx, r = row + dy;
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        yield;
        const id = r * cols + c, point = center(id), d = dist(unit, point);
        if (!blockedAt(graph, id) && (!best || d < best.distance) && (yield* segmentSteps(unit, point, graph.radius, graph.opts))) best = { id, distance: d };
      }
      return best;
    }
    function startAnchor(...args) { return finish(startAnchorSteps(...args)); }
    function targetDistance(point, target) {
      return geometry ? geometry.targetDistance(point.x, point.y, target, gridSize) : Math.max(0, dist(point, target) - (target.radius || 0));
    }
    function endpointFrom(point, target, reach) {
      const rect = geometry && target.ref && geometry.obstacleRect(target.ref, gridSize);
      let aim = target;
      if (rect) aim = { x: Math.max(rect.x, Math.min(rect.x + rect.w, point.x)), y: Math.max(rect.y, Math.min(rect.y + rect.h, point.y)) };
      const length = dist(point, aim), stop = rect ? reach : reach + (target.radius || 0);
      const t = length ? Math.max(0, length - Math.max(0, stop - 0.5)) / length : 0;
      return { x: point.x + (aim.x - point.x) * t, y: point.y + (aim.y - point.y) * t };
    }
    function* collectGoalsSteps(graph, target, reach) {
      const goals = new Map(), rect = geometry && target.ref && geometry.obstacleRect(target.ref, gridSize);
      const range = (rect ? Math.max(rect.w, rect.h) : (target.radius || 0) * 2) + reach + step * 2;
      const c0 = Math.max(0, Math.floor((target.x - range) / step)), c1 = Math.min(cols - 1, Math.ceil((target.x + range) / step));
      const r0 = Math.max(0, Math.floor((target.y - range) / step)), r1 = Math.min(rows - 1, Math.ceil((target.y + range) / step));
      for (let r = r0; r <= r1; r += 1) for (let c = c0; c <= c1; c += 1) {
        yield;
        const id = r * cols + c;
        if (blockedAt(graph, id)) continue;
        const point = center(id);
        if (targetDistance(point, target) > reach + step * 1.5) continue;
        const end = endpointFrom(point, target, reach);
        if ((yield* segmentSteps(point, end, graph.radius, graph.opts))) goals.set(id, end);
      }
      return goals;
    }
    function* goalsForSteps(graph,target,reach){
      const key=[target.x,target.y,target.radius||0,target.ref?.id,reach].join(':');
      let shared=graph.goals.get(key);
      if(!shared){
        shared={iterator:collectGoalsSteps(graph,target,reach),done:false};graph.goals.set(key,shared);
        if(graph.goals.size>64)graph.goals.delete(graph.goals.keys().next().value);
      }
      // Requests for the same destination advance one shared scan, rather than
      // each scanning the same goal region while their neighbours wait.
      while(!shared.done){
        const result=shared.iterator.next();
        if(result.done){shared.done=true;shared.value=result.value;shared.value.routeKey=key;shared.iterator=null;}
        else yield;
      }
      return shared.value;
    }
    function getTownTree(graph,goals,weighted){
      const key=goals.routeKey+'|'+weighted;
      let tree=graph.trees.get(key);
      if(!tree){
        tree={cost:new Float64Array(cols*rows).fill(Infinity),next:new Int32Array(cols*rows).fill(-1),settled:new Uint8Array(cols*rows),done:false};
        tree.iterator=expandTownTree(graph,goals,weighted,tree);graph.trees.set(key,tree);
      }
      return tree;
    }
    function* townTreeSteps(graph,start,goals,weighted){
      const tree=getTownTree(graph,goals,weighted);
      // Every approaching unit helps advance one destination tree. A sealed
      // town is explored once per collision radius, rather than once per enemy.
      while(!tree.done&&!tree.settled[start.id]){
        const result=tree.iterator.next();if(result.done){tree.done=true;tree.iterator=null;}else yield;
      }
      if(!Number.isFinite(tree.cost[start.id]))return null;
      const ids=[start.id];let id=start.id;
      while(tree.next[id]>=0){id=tree.next[id];ids.push(id);if(ids.length%32===0)yield;}
      return {ids,end:goals.get(id)};
    }
    function* expandTownTree(graph,goals,weighted,tree){
      const heap=new MinHeap(),live=weighted?getGraph(graph.radius,false,false):null;
      for(const [id]of goals){tree.cost[id]=0;heap.push({id,score:0});}
      while(heap.size){
        yield;const current=heap.pop();if(tree.settled[current.id]||current.score!==tree.cost[current.id])continue;
        tree.settled[current.id]=1;
        const penalty=weighted&&blockedAt(live,current.id)?12:1;
        for(const n of (yield* neighborsSteps(graph,current.id))){
          const score=current.score+n.cost*penalty;
          if(score>=tree.cost[n.id])continue;
          tree.cost[n.id]=score;tree.next[n.id]=current.id;heap.push({id:n.id,score});
        }
      }
    }
    function* searchSteps(graph, start, target, goals, weighted = false) {
      if (!start || !goals.size) return null;
      const town=getState()?.base;
      if(frameActive&&town&&target.x===town.x&&target.y===town.y&&!target.ref)return yield* townTreeSteps(graph,start,goals,weighted);
      const cacheKey=[start.id,goals.routeKey,weighted].join('|');
      if(graph.searches.has(cacheKey))return graph.searches.get(cacheKey);
      const remember=result=>{graph.searches.set(cacheKey,result);if(graph.searches.size>128)graph.searches.delete(graph.searches.keys().next().value);return result;};
      const liveGraph=weighted?getGraph(graph.radius,false,false):null;
      const open = new MinHeap(), cost = new Map([[start.id, 0]]), parent = new Map();
      // Distance to the goal region is admissible even for large building footprints.
      const heuristic = id => Math.max(0, targetDistance(center(id), target) - graph.radius - step * 2) / step;
      open.push({ id: start.id, score: heuristic(start.id), cost: 0 });
      while (open.size) {
        yield;
        const current = open.pop();
        if (current.cost !== cost.get(current.id)) continue;
        if (goals.has(current.id)) {
          const ids = [current.id];
          while (parent.has(ids[ids.length - 1])) ids.push(parent.get(ids[ids.length - 1]));
          return remember({ ids: ids.reverse(), end: goals.get(current.id) });
        }
        for (const next of (yield* neighborsSteps(graph, current.id))) {
          const penalty = weighted && blockedAt(liveGraph,next.id) ? 12 : 1;
          const g = current.cost + next.cost * penalty;
          if (g >= (cost.get(next.id) ?? Infinity)) continue;
          cost.set(next.id, g); parent.set(next.id, current.id);
          open.push({ id: next.id, score: g + heuristic(next.id), cost: g });
        }
      }
      return remember(null);
    }
    function obstacleAt(point, radius) {
      if (!deps.getObstacles || !geometry) return null;
      return deps.getObstacles().find(item => item && item.hp > 0 && geometry.targetDistance(point.x, point.y,
        { x: item.x, y: item.y, radius: item.blockRadius || item.radius || 0, ref: item }, gridSize) < radius + 0.01) || null;
    }
    function* planSteps(graph, unit, target, reach) {
      const direct = endpointFrom(unit, target, reach);
      if ((yield* segmentSteps(unit, direct, graph.radius, graph.opts))) return { points: [direct], status: 'route', obstacle: null };
      const anchor = (yield* startAnchorSteps(graph, unit)), result = (yield* searchSteps(graph, anchor, target, (yield* goalsForSteps(graph, target, reach))));
      if (result) return { points: result.ids.map(center).concat(result.end), status: 'route', obstacle: null };
      // A completely sealed route may be breached, but natural terrain stays impassable.
      if (!graph.opts.friendly && deps.getObstacles && deps.damageObstacle) {
        const terrain = getGraph(graph.radius, false, true);
        const relaxed = (yield* searchSteps(terrain, (yield* startAnchorSteps(terrain, unit)), target, (yield* goalsForSteps(terrain, target, reach)), true));
        if (relaxed) {
          const points = [unit].concat(relaxed.ids.map(center), relaxed.end);
          for (let i = 1; i < points.length; i += 1) {
            const a = points[i - 1], b = points[i], count = Math.max(1, Math.ceil(dist(a, b) / 2));
            for (let s = 1; s <= count; s += 1) {
              yield;
              const point = { x: a.x + (b.x - a.x) * s / count, y: a.y + (b.y - a.y) * s / count };
              if (isOpenPosition(point.x, point.y, graph.radius, graph.opts)) continue;
              const obstacle = obstacleAt(point, graph.radius);
              if (!obstacle) break;
              const t = { x: obstacle.x, y: obstacle.y, ref: obstacle };
              const approach = (yield* searchSteps(graph, anchor, t, (yield* goalsForSteps(graph, t, graph.radius + 2))));
              if (approach) return { points: approach.ids.map(center).concat(approach.end), status: 'breach', obstacle };
              break;
            }
          }
        }
      }
      return { points: [], status: 'unreachable', obstacle: null };
    }
    function plan(...args) { return finish(planSteps(...args)); }
    function nearestReachablePosition(x, y, radius, opts = {}) {
      // Recover overlaps locally; never teleport a stalled unit through intact obstacles.
      const openOpts = { ...opts, mode: 'unit' };
      if (isOpenPosition(x, y, radius, openOpts)) return { x, y };
      for (let r = 2; r <= gridSize * 2; r += 2) {
        let best = null;
        const count = Math.max(16, Math.ceil(r * 2));
        for (let i = 0; i < count; i += 1) {
          const angle = i / count * Math.PI * 2, p = { x: x + Math.cos(angle) * r, y: y + Math.sin(angle) * r };
          if (isOpenPosition(p.x, p.y, radius, openOpts) && (!best || dist(p, opts.goal || { x, y }) < dist(best, opts.goal || { x, y }))) best = p;
        }
        if (best) return best;
      }
      return null;
    }
    function moveUnit(unit, target, dt, speed, opts = {}) {
      if (!unit || unit.dead || unit.hp <= 0 || !Number.isFinite(target.x) || !Number.isFinite(target.y)) return false;
      dt = Math.max(0, dt || 0);
      const radius = Math.max(2, unit.radius || 8), friendly = !!opts.friendly, openOpts = { friendly, mode: 'unit' };
      if (!isOpenPosition(unit.x, unit.y, radius, openOpts)) {
        const safe = nearestReachablePosition(unit.x, unit.y, radius, { ...openOpts, goal: target });
        if (!safe) return false;
        Object.assign(unit, safe, { _lastValidX: safe.x, _lastValidY: safe.y });
        clearRouteState(unit);
      }
      const graph = getGraph(radius, friendly);
      if (!graph) return false;
      const reach = opts.stopDistance ?? (friendly ? 0 : radius + 2);
      const key = [graph.key, opts.routeMode || '', target.radius || 0, target.ref && target.ref.id, reach].join(':');
      let nav = unit._pathingNav;
      if(nav&&nav.key!==key){clearRouteState(unit);nav=null;}
      const targetMoved = nav && (dist(nav.target, target) > step / 2 ||
        (nav.status === 'route' && nav.index >= nav.points.length && targetDistance(unit, target) > reach + 0.01));
      if (!nav || nav.key !== key || nav.retry <= 0 || targetMoved || (nav.obstacle && nav.obstacle.hp <= 0)) {
        let request=requests.get(unit),route,snapshot=target;
        if(frameActive){
          if(request&&(request.key!==key||request.generation!==generation)){request.cancelled=true;requests.delete(unit);request=null;}
          if(request?.done){route=request.result;snapshot=request.target;requests.delete(unit);}
          else if(!request){
            snapshot={...target};request=enqueue(planSteps(graph,{x:unit.x,y:unit.y},snapshot,reach),unit);
            request.key=key;request.target=snapshot;requests.set(unit,request);
          }
        }else route=plan(graph,unit,target,reach);
        if(route){
          // A unit may have advanced on its previous route while this search ran.
          let skipped=0;
          while(route.points.length>1&&(!frameActive||skipped++<8)&&segmentOpen(unit,route.points[1],radius,openOpts))route.points.shift();
          nav={...route,target:{...snapshot},key,index:0,retry:route.status==='unreachable'?1:Infinity,stallTime:0};
          unit._pathingNav=nav;unit.routeCells=route.points.map(p=>({col:Math.floor(p.x/gridSize),row:Math.floor(p.y/gridSize)}));unit.routeKey=key;
        }else if(!nav||nav.key!==key){unit._pathingStallTime=0;return false;}
      }
      nav.retry -= dt;
      if (nav.obstacle && targetDistance(unit, { x: nav.obstacle.x, y: nav.obstacle.y, ref: nav.obstacle }) <= radius + 2) {
        unit._pathingStallTime = 0;
        unit.facing = Math.atan2(nav.obstacle.y - unit.y, nav.obstacle.x - unit.x);
        if ((unit.attackCooldown || 0) <= 0) {
          unit.attackCooldown = Math.max(0.22, unit.attackRate || 0.85); unit.telegraph = 1;
          deps.damageObstacle(nav.obstacle, Math.max(1, unit.damage || 10), unit.type || 'enemy');
        }
        return false;
      }
      const before = { x: unit.x, y: unit.y };
      let budget = Math.max(0, speed || 0) * dt;
      while (budget > 1e-6 && nav.index < nav.points.length) {
        const aim = nav.points[nav.index], d = dist(unit, aim);
        // Reach corners exactly: radius-sized tolerances cut into blocked tiles.
        if (d < 0.01) { nav.index += 1; continue; }
        const amount = Math.min(budget, d), dx = (aim.x - unit.x) / d, dy = (aim.y - unit.y) / d;
        if (!segmentOpen(unit, { x: unit.x + dx * amount, y: unit.y + dy * amount }, radius, openOpts)) { nav.retry = 0; break; }
        unit.facing = Math.atan2(dy, dx);
        if (typeof unit.angle === 'number') unit.angle = unit.facing;
        const previous = { x: unit.x, y: unit.y };
        moveEntityWithTileSlide(unit, dx * amount, dy * amount, openOpts);
        budget -= amount;
        if (dist(previous, unit) < amount * 0.5) { nav.retry = 0; break; }
      }
      const moved = dist(before, unit) > 0.001, arrived = targetDistance(unit, target) <= reach + 0.01;
      nav.stallTime = moved || arrived ? 0 : nav.stallTime + dt;
      unit._pathingStallTime = nav.stallTime;
      if (nav.stallTime > 0.8 && nav.status !== 'unreachable') nav.retry = 0;
      unit._lastValidX = unit.x; unit._lastValidY = unit.y;
      return moved;
    }
    function* fieldSteps(graph,target,key) {
      const goals=yield* goalsForSteps(graph,target,graph.radius+2),tree=getTownTree(graph,goals,false);
      while(!tree.done){const result=tree.iterator.next();if(result.done){tree.done=true;tree.iterator=null;}else yield;}
      const field=tree.cost;
      graph.fields.set(key,field);fieldJobs.delete(graph.key+':'+key);return field;
    }
    function* warmTownSteps(graph,weighted){
      const target={...getState().base},goals=yield* goalsForSteps(graph,target,graph.radius+2),tree=getTownTree(graph,goals,weighted);
      while(!tree.done){const result=tree.iterator.next();if(result.done){tree.done=true;tree.iterator=null;}else yield;}
      if(!weighted)graph.fields.set([target.x,target.y,target.radius].join(':'),tree.cost);
    }
    function baseField(radius,friendly=false){
      const graph=getGraph(radius,friendly),state=getState();if(!graph||!state?.base)return null;
      const target=state.base,key=[target.x,target.y,target.radius].join(':');
      if(graph.fields.has(key))return {graph,field:graph.fields.get(key)};
      if(frameActive){const id=graph.key+':'+key;if(!fieldJobs.has(id))fieldJobs.set(id,enqueue(fieldSteps(graph,{...target},key)));return null;}
      return {graph,field:finish(fieldSteps(graph,target,key))};
    }
    function distanceValue(x, y, radius = 10) {
      const data = baseField(radius), anchor = data && startAnchor(data.graph, { x, y });
      return anchor ? data.field[anchor.id] : frameActive&&!data ? NaN : Infinity;
    }
    return {
      beginFrame,endFrame,getSchedulerStats:()=>({...lastFrame}),invalidate, clearRouteState, nearestReachablePosition, getDistanceValue: distanceValue,
      isReachableEnemyPosition(x, y, radius = 10) {
        const value=distanceValue(x,y,radius);
        return Number.isNaN(value)?null:Number.isFinite(value);
      },
      getFlowDirection(x, y, radius = 10, friendly = false) {
        const data = baseField(radius, friendly), anchor = data && startAnchor(data.graph, { x, y });
        if (!anchor || !Number.isFinite(data.field[anchor.id])) return { x: 0, y: 0 };
        let id = anchor.id;
        for (const n of neighbors(data.graph, anchor.id)) if (data.field[n.id] < data.field[id]) id = n.id;
        if (id === anchor.id) return { x: 0, y: 0 };
        const p = center(id), length = Math.hypot(p.x - x, p.y - y) || 1;
        return { x: (p.x - x) / length, y: (p.y - y) / length };
      },
      moveEnemy(unit, x, y, dt, factor = 1, opts = {}) {
        return moveUnit(unit, { x, y, radius: opts.targetRadius || 0, ref: opts.targetRef }, dt, (unit.speed || 0) * factor, opts);
      },
      moveFriendly(unit, x, y, dt, speed = 228, opts = {}) { return moveUnit(unit, { x, y }, dt, speed, { ...opts, friendly: true }); },
      moveEnemyAway(unit, x, y, dt, factor = 1, retreat = 84, opts = {}) {
        const length = Math.hypot(unit.x - x, unit.y - y) || 1, radius = unit.radius || 8;
        const target = { x: Math.max(radius, Math.min(worldWidth - radius, unit.x + (unit.x - x) / length * retreat)),
          y: Math.max(radius, Math.min(worldHeight - radius, unit.y + (unit.y - y) / length * retreat)) };
        return moveUnit(unit, target, dt, (unit.speed || 0) * factor, { ...opts, stopDistance: 0, routeMode: 'retreat' });
      }
    };
  }
  global.__TD_USE_UNIFIED_PATHING = true;
  global.TowerDefensePathing = { createRouter };
})(typeof window !== 'undefined' ? window : globalThis);
