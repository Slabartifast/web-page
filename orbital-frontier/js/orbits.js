'use strict';
OF.orbits = (() => {
  const B = OF.bodies,
    TAU = Math.PI * 2;
  const norm = (x, y) => Math.hypot(x, y);
  function relative(id, t) {
    const b = B[id],
      a = b.phase + b.rate * t,
      x = b.distance * Math.cos(a),
      y = b.distance * Math.sin(a);
    return { x, y, vx: -y * b.rate, vy: x * b.rate };
  }
  function absolute(id, t) {
    const s = relative(id, t),
      parent = B[id].parent;
    if (parent) {
      const p = absolute(parent, t);
      for (const k in s) s[k] += p[k];
    }
    return s;
  }
  function inFrame(id, frame, t) {
    const a = absolute(id, t),
      b = absolute(frame, t);
    for (const k in a) a[k] -= b[k];
    return a;
  }
  function elements(s) {
    const b = B[s.body],
      r = norm(s.x, s.y),
      v2 = s.vx * s.vx + s.vy * s.vy;
    const h = s.x * s.vy - s.y * s.vx,
      energy = v2 / 2 - b.mu / r;
    const ex = (s.vy * h) / b.mu - s.x / r,
      ey = (-s.vx * h) / b.mu - s.y / r,
      e = norm(ex, ey);
    const p = (h * h) / b.mu,
      a = -b.mu / (2 * energy);
    return {
      e,
      a,
      h,
      energy,
      pe: p / (1 + e) - b.radius,
      ap: energy < 0 ? a * (1 + e) - b.radius : Infinity,
      omega: Math.atan2(ey, ex),
      period: energy < 0 ? TAU * Math.sqrt(a ** 3 / b.mu) : Infinity,
    };
  }
  function stumpff(z) {
    if (Math.abs(z) < 1e-4) return [0.5 - z / 24 + (z * z) / 720, 1 / 6 - z / 120 + (z * z) / 5040];
    const u = Math.sqrt(Math.abs(z));
    return z > 0
      ? [(1 - Math.cos(u)) / z, (u - Math.sin(u)) / u ** 3]
      : [(Math.cosh(u) - 1) / -z, (Math.sinh(u) - u) / u ** 3];
  }
  // Universal anomaly f and g solution, including parabolic escape.
  function coast(s, dt, mu = B[s.body].mu) {
    if (!dt) return { x: s.x, y: s.y, vx: s.vx, vy: s.vy };
    const r = norm(s.x, s.y),
      root = Math.sqrt(mu),
      dot = s.x * s.vx + s.y * s.vy;
    const alpha = 2 / r - (s.vx * s.vx + s.vy * s.vy) / mu;
    if (alpha > 0) dt %= TAU / Math.sqrt(mu * alpha ** 3);
    const target = root * dt;
    function evaluate(q) {
      const [c, k] = stumpff(alpha * q * q);
      return [
        (dot / root) * q * q * c + (1 - alpha * r) * q ** 3 * k + r * q - target,
        (dot / root) * q * (1 - alpha * q * q * k) + (1 - alpha * r) * q * q * c + r,
        c,
        k,
      ];
    }
    let q = Math.min(Math.abs(target / r), Math.sqrt(r)) * Math.sign(dt);
    let lo = Math.min(0, q),
      hi = Math.max(0, q);
    if (dt > 0) while (evaluate(hi)[0] < 0) hi *= 2;
    if (dt < 0) while (evaluate(lo)[0] > 0) lo *= 2;
    for (let i = 0; i < 60; i++) {
      const [f, d] = evaluate(q);
      if (Math.abs(f) < 1e-9 * Math.max(1, Math.abs(target))) break;
      if (f > 0 || !Number.isFinite(f)) hi = q;
      else lo = q;
      const next = q - f / d;
      q = next > lo && next < hi ? next : (lo + hi) / 2;
    }
    const [, , c, k] = evaluate(q),
      f = 1 - (q * q * c) / r,
      g = dt - (q ** 3 * k) / root;
    const x = f * s.x + g * s.vx,
      y = f * s.y + g * s.vy,
      r1 = norm(x, y);
    const fd = (root / (r * r1)) * (alpha * q ** 3 * k - q),
      gd = 1 - (q * q * c) / r1;
    return { x, y, vx: fd * s.x + gd * s.vx, vy: fd * s.y + gd * s.vy };
  }
  function patch(s, t) {
    const current = B[s.body];
    let next = null;
    if (current.parent && norm(s.x, s.y) > current.soi) next = current.parent;
    else
      for (const b of Object.values(B))
        if (b.parent === s.body) {
          const p = relative(b.id, t);
          if (norm(s.x - p.x, s.y - p.y) < b.soi) {
            next = b.id;
            break;
          }
        }
    if (next) {
      const delta = inFrame(s.body, next, t);
      for (const key of ['x', 'y', 'vx', 'vy']) s[key] += delta[key];
      s.body = next;
    }
    return next;
  }
  function telemetry(s) {
    const r = norm(s.x, s.y),
      b = B[s.body];
    return {
      alt: r - b.radius,
      vr: (s.x * s.vx + s.y * s.vy) / r,
      vh: (s.x * s.vy - s.y * s.vx) / r,
      speed: norm(s.vx, s.vy),
      angle: Math.atan2(s.y, s.x),
      g: b.mu / r ** 2,
    };
  }
  // Shorten coast steps near potential event surfaces, including moving moons.
  function safeStep(s) {
    const b = B[s.body],
      r = norm(s.x, s.y),
      v = norm(s.vx, s.vy),
      edge = r - b.radius - b.atmosphere;
    const speed = v + Math.sqrt((2 * b.mu) / r);
    const orbit = elements(s),
      outer = orbit.ap + b.radius;
    let limit = orbit.pe > b.atmosphere + 2 ? 100000 : Math.max(0.3, (Math.max(0, edge) * 0.55) / speed);
    if (b.parent && outer >= b.soi) limit = Math.min(limit, Math.max(0.3, ((b.soi - r) * 0.55) / speed));
    for (const child of Object.values(B))
      if (
        child.parent === s.body &&
        outer >= child.distance - child.soi &&
        orbit.pe + b.radius <= child.distance + child.soi
      ) {
        const p = relative(child.id, s.t);
        limit = Math.min(
          limit,
          Math.max(
            0.3,
            ((norm(s.x - p.x, s.y - p.y) - child.soi) * 0.55) / (speed + child.distance * child.rate),
          ),
        );
      }
    return Math.min(limit, 100000);
  }
  return { relative, absolute, inFrame, elements, coast, patch, telemetry, safeStep, TAU };
})();
