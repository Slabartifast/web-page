'use strict';
OF.planner = (() => {
  const O = OF.orbits,
    F = OF.flight,
    B = OF.bodies;
  function interval(s, target) {
    const conic = O.elements(s),
      b = B[s.body];
    let horizon = Number.isFinite(conic.period)
      ? conic.period * 1.05
      : Math.sqrt((b.soi === Infinity ? 6e9 : b.soi) ** 3 / b.mu) * 4;
    if (target && B[target].parent === s.body && conic.ap + b.radius > B[target].distance * 0.75)
      horizon = Math.max(horizon, Math.PI / B[target].rate);
    return Math.max(240, Math.min(horizon, 2e7));
  }
  function sample(s, frame, target) {
    const pos = O.inFrame(s.body, frame, s.t),
      bodyTarget = O.inFrame(target, s.body, s.t);
    return {
      x: pos.x + s.x,
      y: pos.y + s.y,
      t: s.t,
      body: s.body,
      alt: O.telemetry(s).alt,
      distance: Math.hypot(s.x - bodyTarget.x, s.y - bodyTarget.y),
      state: { x: s.x, y: s.y, vx: s.vx, vy: s.vy, body: s.body, t: s.t },
    };
  }
  function path(original, target = 'Luna', span = null, frame = original.body) {
    const s = F.clone(original),
      first = s.body;
    const length = span ?? interval(s, target),
      end = s.t + length;
    const data = [sample(s, frame, target)];
    let encounter = '',
      closest = data[0],
      steps = 0;
    if (s.status === 'flight' || F.powered(s)) {
      const spacing = length / 300;
      for (let i = 1; i <= 300 && s.status !== 'lost' && s.status !== 'landed'; i++) {
        const until = Math.min(end, original.t + i * spacing);
        while (s.t < until - 1e-7 && steps++ < 70000) {
          const before = s.body;
          F.step(s, Math.min(until - s.t, F.stepLimit(s)));
          if (s.body !== before) {
            if (!encounter) encounter = s.body;
            data.push(sample(s, frame, target));
          }
          if (s.status === 'lost' || s.status === 'landed') break;
        }
        const pt = sample(s, frame, target);
        data.push(pt);
        if (pt.distance < closest.distance) closest = pt;
        if (steps >= 70000) break;
      }
    }
    return { data, encounter, closest, first };
  }
  function at(s, t) {
    const p = F.clone(s);
    F.advance(p, Math.max(0, t - p.t));
    return p;
  }
  function calculate(s, node, target) {
    const p = at(s, node.time),
      v = O.telemetry(p),
      speed = v.speed || 1;
    node.dx = (node.pro * p.vx) / speed + node.rad * Math.cos(v.angle);
    node.dy = (node.pro * p.vy) / speed + node.rad * Math.sin(v.angle);
    const dv = Math.hypot(node.dx, node.dy);
    p.vx += node.dx;
    p.vy += node.dy;
    p.lit = false;
    p.auto = false;
    p.node = null;
    const result = path(p, target, null, s.body),
      orbit = O.elements(p);
    const perf = F.stats(s),
      stage = perf.stages[0],
      engines = F.motors(s.stages.at(-1), 1);
    const flow = engines.reduce((n, e) => n + e.flow, 0),
      ve = flow ? stage.thrust / flow : 0;
    return {
      p,
      result,
      orbit,
      dv,
      burn: flow ? (perf.mass * (1 - Math.exp(-dv / ve))) / flow : Infinity,
    };
  }
  return { path, at, calculate, interval };
})();
