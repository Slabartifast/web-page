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
    let graphCache = new Map(), lastState = null;

    function pathingState() {
      const state = getState();
      if (!state) return null;
      if (state !== lastState) { graphCache.clear(); lastState = state; }
      if (!state.pathing) state.pathing = {};
      if (!Number.isFinite(state.pathing.mapVersion)) state.pathing.mapVersion = 1;
      return state.pathing;
    }
    function invalidate(reason = '') {
      const p = pathingState();
      if (p) { p.mapVersion += 1; p.flowCache = {}; p.lastInvalidationReason = reason; }
      graphCache.clear();
    }
    function clearRouteState(unit) {
      if (!unit) return;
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
      const key = [p.mapVersion, radius, friendly, terrainOnly].join(':');
      if (graphCache.has(key)) return graphCache.get(key);
      // Tile answers have the same lifetime as this graph's occupancy/edges.
      // Reuse them across thousands of exact segment checks during a search.
      const opts = { friendly, mode: 'unit', ignoreBuildables: terrainOnly, routeCellCache: new Map() }, blocked = new Uint8Array(cols * rows);
      // Resolve occupancy only when a search visits a cell. Direct routes need no grid.
      blocked.fill(2);
      const graph = { key, blocked, radius, opts, edges: new Map(), fields: new Map() };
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
    function neighbors(graph, id) {
      if (graph.edges.has(id)) return graph.edges.get(id);
      const result = [], col = id % cols, row = Math.floor(id / cols), a = center(id);
      for (const [dx, dy] of DIRS) {
        const c = col + dx, r = row + dy;
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        const next = r * cols + c;
        if (blockedAt(graph, next)) continue;
        if (dx && dy && (blockedAt(graph, row * cols + c) || blockedAt(graph, r * cols + col))) continue;
        if (segmentOpen(a, center(next), graph.radius, graph.opts)) result.push({ id: next, cost: dx && dy ? Math.SQRT2 : 1 });
      }
      graph.edges.set(id, result);
      return result;
    }
    function startAnchor(graph, unit) {
      const col = Math.floor(unit.x / step), row = Math.floor(unit.y / step);
      let best = null;
      for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
        const c = col + dx, r = row + dy;
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        const id = r * cols + c, point = center(id), d = dist(unit, point);
        if (!blockedAt(graph, id) && (!best || d < best.distance) && segmentOpen(unit, point, graph.radius, graph.opts)) best = { id, distance: d };
      }
      return best;
    }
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
    function goalsFor(graph, target, reach) {
      const goals = new Map(), rect = geometry && target.ref && geometry.obstacleRect(target.ref, gridSize);
      const range = (rect ? Math.max(rect.w, rect.h) : (target.radius || 0) * 2) + reach + step * 2;
      const c0 = Math.max(0, Math.floor((target.x - range) / step)), c1 = Math.min(cols - 1, Math.ceil((target.x + range) / step));
      const r0 = Math.max(0, Math.floor((target.y - range) / step)), r1 = Math.min(rows - 1, Math.ceil((target.y + range) / step));
      for (let r = r0; r <= r1; r += 1) for (let c = c0; c <= c1; c += 1) {
        const id = r * cols + c;
        if (blockedAt(graph, id)) continue;
        const point = center(id);
        if (targetDistance(point, target) > reach + step * 1.5) continue;
        const end = endpointFrom(point, target, reach);
        if (segmentOpen(point, end, graph.radius, graph.opts)) goals.set(id, end);
      }
      return goals;
    }
    function search(graph, start, target, goals, weighted = false) {
      if (!start || !goals.size) return null;
      const open = new MinHeap(), cost = new Map([[start.id, 0]]), parent = new Map();
      // Distance to the goal region is admissible even for large building footprints.
      const heuristic = id => Math.max(0, targetDistance(center(id), target) - graph.radius - step * 2) / step;
      open.push({ id: start.id, score: heuristic(start.id), cost: 0 });
      while (open.size) {
        const current = open.pop();
        if (current.cost !== cost.get(current.id)) continue;
        if (goals.has(current.id)) {
          const ids = [current.id];
          while (parent.has(ids[ids.length - 1])) ids.push(parent.get(ids[ids.length - 1]));
          return { ids: ids.reverse(), end: goals.get(current.id) };
        }
        for (const next of neighbors(graph, current.id)) {
          const point = center(next.id);
          const penalty = weighted && !isOpenPosition(point.x, point.y, graph.radius, { mode: 'unit' }) ? 12 : 1;
          const g = current.cost + next.cost * penalty;
          if (g >= (cost.get(next.id) ?? Infinity)) continue;
          cost.set(next.id, g); parent.set(next.id, current.id);
          open.push({ id: next.id, score: g + heuristic(next.id), cost: g });
        }
      }
      return null;
    }
    function obstacleAt(point, radius) {
      if (!deps.getObstacles || !geometry) return null;
      return deps.getObstacles().find(item => item && item.hp > 0 && geometry.targetDistance(point.x, point.y,
        { x: item.x, y: item.y, radius: item.blockRadius || item.radius || 0, ref: item }, gridSize) < radius + 0.01) || null;
    }
    function plan(graph, unit, target, reach) {
      const direct = endpointFrom(unit, target, reach);
      if (segmentOpen(unit, direct, graph.radius, graph.opts)) return { points: [direct], status: 'route', obstacle: null };
      const anchor = startAnchor(graph, unit), result = search(graph, anchor, target, goalsFor(graph, target, reach));
      if (result) return { points: result.ids.map(center).concat(result.end), status: 'route', obstacle: null };
      // A completely sealed route may be breached, but natural terrain stays impassable.
      if (!graph.opts.friendly && deps.getObstacles && deps.damageObstacle) {
        const terrain = getGraph(graph.radius, false, true);
        const relaxed = search(terrain, startAnchor(terrain, unit), target, goalsFor(terrain, target, reach), true);
        if (relaxed) {
          const points = [unit].concat(relaxed.ids.map(center), relaxed.end);
          for (let i = 1; i < points.length; i += 1) {
            const a = points[i - 1], b = points[i], count = Math.max(1, Math.ceil(dist(a, b) / 2));
            for (let s = 1; s <= count; s += 1) {
              const point = { x: a.x + (b.x - a.x) * s / count, y: a.y + (b.y - a.y) * s / count };
              if (isOpenPosition(point.x, point.y, graph.radius, graph.opts)) continue;
              const obstacle = obstacleAt(point, graph.radius);
              if (!obstacle) break;
              const t = { x: obstacle.x, y: obstacle.y, ref: obstacle };
              const approach = search(graph, anchor, t, goalsFor(graph, t, graph.radius + 2));
              if (approach) return { points: approach.ids.map(center).concat(approach.end), status: 'breach', obstacle };
              break;
            }
          }
        }
      }
      return { points: [], status: 'unreachable', obstacle: null };
    }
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
      const targetMoved = nav && (dist(nav.target, target) > step / 2 ||
        (nav.status === 'route' && nav.index >= nav.points.length && targetDistance(unit, target) > reach + 0.01));
      if (!nav || nav.key !== key || nav.retry <= 0 || targetMoved || (nav.obstacle && nav.obstacle.hp <= 0)) {
        const route = plan(graph, unit, target, reach);
        // Avoid walking back to the start anchor after replanning for a moving target.
        while (route.points.length > 1 && segmentOpen(unit, route.points[1], radius, openOpts)) route.points.shift();
        nav = { ...route, target: { ...target }, key, index: 0, retry: route.status === 'unreachable' ? 1 : Infinity, stallTime: 0 };
        unit._pathingNav = nav;
        unit.routeCells = route.points.map(p => ({ col: Math.floor(p.x / gridSize), row: Math.floor(p.y / gridSize) }));
        unit.routeKey = key;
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
    function baseField(radius, friendly = false) {
      const graph = getGraph(radius, friendly), state = getState();
      if (!graph || !state || !state.base) return null;
      const target = state.base, key = [target.x, target.y, target.radius].join(':');
      if (graph.fields.has(key)) return { graph, field: graph.fields.get(key) };
      const field = new Float64Array(cols * rows).fill(Infinity), heap = new MinHeap();
      for (const [id] of goalsFor(graph, target, radius + 2)) { field[id] = 0; heap.push({ id, score: 0 }); }
      while (heap.size) {
        const current = heap.pop();
        if (current.score !== field[current.id]) continue;
        for (const next of neighbors(graph, current.id)) {
          const score = current.score + next.cost;
          if (score >= field[next.id]) continue;
          field[next.id] = score; heap.push({ id: next.id, score });
        }
      }
      graph.fields.set(key, field);
      return { graph, field };
    }
    function distanceValue(x, y, radius = 10) {
      const data = baseField(radius), anchor = data && startAnchor(data.graph, { x, y });
      return anchor ? data.field[anchor.id] : Infinity;
    }
    return {
      invalidate, clearRouteState, nearestReachablePosition, getDistanceValue: distanceValue,
      isReachableEnemyPosition(x, y, radius = 10) { return Number.isFinite(distanceValue(x, y, radius)); },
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
