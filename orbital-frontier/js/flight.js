'use strict';
// The physical separator positions are the sole source of staging boundaries.
OF.stack = {
  split(parts) {
    const groups = [[]];
    for (const p of parts) {
      const id = typeof p === 'string' ? p : p.id;
      if (OF.parts[id].separator && groups.at(-1).length) groups.push([]);
      groups.at(-1).push(p);
    }
    return groups;
  },
  normalize(design) {
    design.stages = this.split(design.stages.flat());
    return design;
  },
  safety(group) {
    const axial = group.filter((p) => !OF.parts[typeof p === 'string' ? p : p.id].side);
    const ids = axial.map((p) => (typeof p === 'string' ? p : p.id));
    const motors = ids.filter((id) => OF.parts[id].thrust);
    if (motors.length > 1) return 'Multiple axial motors share one stage. Put a decoupler between them.';
    if (motors.length && !OF.parts[ids.at(-1)].thrust)
      return 'Engine exhaust is blocked by a part below its nozzle.';
    return '';
  },
};
OF.flight = (() => {
  const P = OF.parts,
    B = OF.bodies,
    O = OF.orbits,
    G = 9.80665;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const all = (s) => s.stages.flat();
  const has = (s, k) => s.stages.some((stage) => stage.some((p) => P[p.id][k]));
  const wet = (p) => P[p.id].mass + p.fuel;
  function create(design, time = 0) {
    const stages = OF.stack
      .split(design.stages.flat())
      .map((stage) => stage.map((id) => ({ id, fuel: P[id].fuel || 0 })));
    const s = {
      name: design.name,
      body: 'Terra',
      x: B.Terra.radius,
      y: 0,
      vx: 0,
      vy: 0,
      t: time,
      start: time,
      stages,
      angle: 0,
      hold: 0,
      assist: 'Manual',
      throttle: 1,
      lit: false,
      status: 'pad',
      chute: false,
      maxAlt: 0,
      heat: 290,
      ec: 0,
      events: {},
      samples: [],
      node: null,
      lock: false,
      auto: false,
    };
    s.ec = capacity(s);
    return s;
  }
  function capacity(s) {
    return all(s).reduce((v, p) => v + (P[p.id].power || 0), 0);
  }
  function mass(s) {
    return all(s).reduce((v, p) => v + wet(p), 0);
  }
  function aerodynamics(s) {
    let length = 0,
      weighted = 0,
      total = 0,
      pressure = 0,
      area = 0;
    for (const p of all(s)) {
      const d = P[p.id],
        height = (d.height || 8) * 0.075;
      const centre = length + (d.side ? 0 : height / 2),
        m = wet(p);
      weighted += centre * m;
      total += m;
      // Integral fins on solid motors shift the pressure centre toward the tail.
      const surface = d.solid ? height * 1.8 : height * 0.7;
      pressure += (centre + (d.solid ? height * 0.25 : 0)) * surface;
      area += surface;
      if (!d.side) length += height;
    }
    return {
      length,
      area: Math.max(0.3, area),
      lever: pressure / (area || 1) - weighted / (total || 1),
      inertia: Math.max(100, (total * length * length) / 12),
      massCentre: weighted / (total || 1),
      pressureCentre: pressure / (area || 1),
    };
  }
  function rotateInAir(s, dt, density, v) {
    s.omega = s.omega || 0;
    if (s.status !== 'flight') return;
    const shape = aerodynamics(s),
      speed = v.speed;
    const direction = Math.atan2(s.vy, s.vx);
    const error = Math.atan2(Math.sin(s.angle - direction), Math.cos(s.angle - direction));
    const q = 0.5 * density * speed * speed;
    const torque = -q * shape.area * shape.lever * Math.sin(error) * 0.09;
    let acceleration = torque / shape.inertia;
    if (s.chute) {
      const aim = direction + Math.PI,
        offset = Math.atan2(Math.sin(aim - s.angle), Math.cos(aim - s.angle));
      acceleration += offset * 2.5 - s.omega * 2;
      s.canopy = Math.min(1, (s.canopy || 0) + dt / 2.5);
    }
    s.omega += acceleration * dt;
    s.omega *= Math.exp(
      -dt * (density * 0.35 + (s.guidance && s.assist !== 'Manual' && control(s) ? 3 : 0.03)),
    );
    s.omega = Math.max(-4, Math.min(4, s.omega));
    s.angle += s.omega * dt;
    s.aoa = error;
    s.dynamicPressure = q;
  }
  function motors(stage, throttle, lit = true) {
    const tank = stage.some((p) => !P[p.id].solid && p.fuel > 0.000001);
    return stage
      .filter(
        (p) =>
          P[p.id].thrust &&
          (P[p.id].side || !OF.stack.safety(stage)) &&
          (P[p.id].solid ? p.fuel > 0.000001 : tank),
      )
      .map((p) => {
        const d = P[p.id],
          thrust = lit ? d.thrust * (d.solid ? 1 : throttle) : 0;
        return { p, thrust, flow: thrust / (d.isp * G) };
      });
  }
  function stats(s) {
    let m = mass(s),
      dv = 0,
      burn = 0;
    const stages = [];
    for (let i = s.stages.length - 1; i >= 0; i--) {
      const group = s.stages[i].map((p) => ({ ...p })),
        initial = m;
      let stageDV = 0,
        duration = 0,
        first = 0;
      for (let j = 0; j <= group.length; j++) {
        const engines = motors(group, 1),
          thrust = engines.reduce((v, e) => v + e.thrust, 0);
        if (!thrust) break;
        if (!j) first = thrust;
        const tanks = group.filter((p) => !P[p.id].solid && p.fuel > 0);
        const liquidRate = engines.reduce((v, e) => v + (P[e.p.id].solid ? 0 : e.flow), 0);
        const flow = engines.reduce((v, e) => v + e.flow, 0);
        const dt = Math.min(
          liquidRate ? tanks.reduce((v, p) => v + p.fuel, 0) / liquidRate : Infinity,
          ...engines.filter((e) => P[e.p.id].solid).map((e) => e.p.fuel / e.flow),
        );
        stageDV += (thrust / flow) * Math.log(m / (m - flow * dt));
        duration += dt;
        m -= flow * dt;
        consume(group, engines, dt);
      }
      stages.push({ i, dv: stageDV, burn: duration, thrust: first });
      dv += stageDV;
      burn += duration;
      m = initial - s.stages[i].reduce((v, p) => v + wet(p), 0);
    }
    const parts = all(s);
    return {
      mass: mass(s),
      cost: parts.reduce((v, p) => v + P[p.id].cost, 0),
      fuel: parts.reduce((v, p) => v + p.fuel, 0),
      dv,
      burn,
      stages,
      twr: mass(s) ? stages[0].thrust / (mass(s) * O.telemetry(s).g) : 0,
      parts: parts.length,
    };
  }
  function consume(group, engines, dt) {
    let liquid = 0;
    for (const e of engines)
      if (P[e.p.id].solid) e.p.fuel = Math.max(0, e.p.fuel - e.flow * dt);
      else liquid += e.flow * dt;
    for (const p of group)
      if (!P[p.id].solid && p.fuel) {
        const used = Math.min(p.fuel, liquid);
        p.fuel -= used;
        liquid -= used;
      }
  }
  function stage(s) {
    OF.stack.normalize(s);
    if (s.lock) return 'Staging is locked.';
    if (!['flight', 'pad', 'landed'].includes(s.status)) return 'Vehicle lost.';
    if (!s.lit) {
      const unsafe = OF.stack.safety(s.stages.at(-1));
      if (unsafe) {
        s.status = 'lost';
        s.failure = 'Engine ignition destroyed the vehicle. ' + unsafe;
        return s.failure;
      }
      if (!motors(s.stages.at(-1), 1).length) return 'No fuelled engine in this stage.';
      s.lit = true;
      s.events.ignition = true;
      return 'Engine ignition.';
    }
    if (s.stages.length === 1) return deploy(s);
    if (!s.stages.at(-1).some((p) => P[p.id].separator))
      return 'No physical decoupler to separate this stage.';
    s.stages.pop();
    s.ec = Math.min(s.ec, capacity(s));
    s.chute = false;
    s.lit = true;
    return 'Stage separated.';
  }
  function deploy(s) {
    if (!has(s, 'chute')) return 'No parachute installed.';
    if (s.chute) return 'Parachute already deployed.';
    const v = O.telemetry(s);
    if (!B[s.body].atmosphere || v.alt > 5000 || v.speed > 280 || v.vr >= 0)
      return 'Deploy while descending below 5 km and 280 m/s.';
    s.chute = true;
    s.canopy = 0;
    s.events.chute = true;
    return 'Parachute deployed.';
  }
  function direction(s) {
    const n = s.node;
    if (!n) return s.angle;
    return Math.atan2(n.dy, n.dx);
  }
  function align(s, dt) {
    if (!s.guidance) {
      s.assist = 'Manual';
      return;
    }
    const rad = Math.atan2(s.y, s.x),
      pro = Math.atan2(s.vy, s.vx);
    const aim = {
      Hold: s.hold,
      Prograde: pro,
      Retrograde: pro + Math.PI,
      'Radial out': rad,
      'Radial in': rad + Math.PI,
      Node: direction(s),
    }[s.assist];
    if (aim === undefined || !control(s)) return;
    const error = Math.atan2(Math.sin(aim - s.angle), Math.cos(aim - s.angle)),
      max = (has(s, 'wheel') ? 2.4 : 1.25) * dt;
    s.angle += Math.max(-max, Math.min(max, error));
  }
  function control(s) {
    return has(s, 'crew') || (has(s, 'probe') && s.ec > 0.05);
  }
  function rho(body, alt) {
    const b = B[body];
    return b.atmosphere && alt < b.atmosphere
      ? (body === 'Ares' ? 0.13 : body === 'Vesper' ? 1.8 : 1.2) *
          Math.exp(-Math.max(0, alt) / (b.atmosphere / 8))
      : 0;
  }
  function illuminated(s) {
    if (s.body === 'Helios') return true;
    const sun = O.inFrame('Helios', s.body, s.t),
      d = Math.hypot(sun.x, sun.y);
    return s.x * sun.x + s.y * sun.y > 0 || Math.abs(s.x * sun.y - s.y * sun.x) / d > B[s.body].radius;
  }
  function events(s) {
    const v = O.telemetry(s),
      b = B[s.body];
    s.maxAlt = Math.max(s.maxAlt, v.alt);
    if (s.body === 'Terra') {
      if (v.alt >= 1000) s.events.alt1 = true;
      if (v.alt >= 10000) s.events.alt10 = true;
      if (v.alt >= b.atmosphere) {
        s.events.space = true;
        const o = O.elements(s);
        if (o.pe >= b.atmosphere && o.energy < 0) s.events.orbit = true;
      }
    }
    if (s.body === 'Luna') {
      s.events.lunaVisit = true;
      const o = O.elements(s);
      if (o.pe > 0 && o.energy < 0) s.events.lunaOrbit = true;
    }
    if (s.body === 'Minmus') s.events.minmus = true;
    if (['Ares', 'Vesper', 'Jove', 'Rhea'].includes(s.body)) s.events.planet = true;
  }
  function step(s, dt) {
    OF.stack.normalize(s);
    if (s.status === 'lost') {
      s.t += dt;
      return;
    }
    const unsafe = OF.stack.safety(s.stages.at(-1));
    if (s.lit && unsafe) {
      s.status = 'lost';
      s.failure = 'Vehicle destroyed by trapped engine exhaust. ' + unsafe;
      s.t += dt;
      return;
    }
    align(s, dt);
    const b = B[s.body],
      v = O.telemetry(s),
      group = s.stages.at(-1);
    const engines = motors(group, control(s) ? s.throttle : 0, s.lit);
    const thrust = engines.reduce((v, e) => v + e.thrust, 0),
      m = mass(s);
    const solar = has(s, 'solar') && illuminated(s) ? 2 : 0;
    const drain =
      (has(s, 'probe') ? 0.015 : 0) +
      engines.reduce((v, e) => v + (e.thrust ? P[e.p.id].load || 0 : 0), 0);
    s.ec = Math.max(0, Math.min(capacity(s), s.ec + (solar - drain) * dt));
    if (s.status === 'pad' || s.status === 'landed') {
      if (thrust * Math.cos(s.angle - v.angle) <= m * v.g) {
        consume(group, engines, dt);
        s.t += dt;
        return;
      }
      s.status = 'flight';
      s.chute = false;
    }
    const density = rho(s.body, v.alt);
    rotateInAir(s, dt, density, v);
    if (s.chute && (thrust > 0 || 0.5 * density * v.speed * v.speed > 60000)) {
      s.chute = false;
      s.canopy = 0;
      s.events.chuteDamaged = true;
    }
    if (!thrust && !density) {
      Object.assign(s, O.coast(s, dt));
      s.heat = 290 + (s.heat - 290) * Math.exp(-dt / 18);
    } else {
      const shieldArea = v.vr < 0 && !thrust && has(s, 'shield') ? 2.5 : 0;
      const broadside = aerodynamics(s).area * Math.abs(Math.sin(s.aoa || 0)) * 0.06;
      const area =
        0.3 +
        broadside +
        shieldArea +
        all(s).reduce((val, p) => val + P[p.id].drag, 0) +
        (s.chute ? 240 * (s.canopy || 0.01) : 0);
      const applied = engines
        .map((e) => {
          const liquid = group.reduce((n, p) => n + (P[p.id].solid ? 0 : p.fuel), 0);
          const flow = engines.reduce((n, i) => n + (P[i.p.id].solid ? 0 : i.flow), 0);
          const available = P[e.p.id].solid ? e.p.fuel / e.flow : liquid / flow;
          return e.thrust * Math.min(1, Number.isFinite(available) ? available / dt : 1);
        })
        .reduce((a, b) => a + b, 0);
      const flow = engines.reduce((n, e) => n + e.flow, 0),
        midMass = Math.max(m / 2, m - (flow * dt) / 2);
      function acc(x, y, vx, vy) {
        const r = Math.hypot(x, y),
          g = -b.mu / r ** 3;
        const drag = (0.5 * rho(s.body, r - b.radius) * Math.hypot(vx, vy) * area) / midMass;
        return [
          g * x + (applied * Math.cos(s.angle)) / midMass - drag * vx,
          g * y + (applied * Math.sin(s.angle)) / midMass - drag * vy,
        ];
      }
      const [ax, ay] = acc(s.x, s.y, s.vx, s.vy),
        u = s.vx + (ax * dt) / 2,
        w = s.vy + (ay * dt) / 2;
      const [mx, my] = acc(s.x + (s.vx * dt) / 2, s.y + (s.vy * dt) / 2, u, w);
      s.x += u * dt;
      s.y += w * dt;
      s.vx += mx * dt;
      s.vy += my * dt;
      consume(group, engines, dt);
      const equilibrium = 290 + 0.00155 * Math.sqrt(density) * v.speed ** 2;
      s.heat = equilibrium + (s.heat - equilibrium) * Math.exp(-dt / 9);
    }
    s.t += dt;
    O.patch(s, s.t);
    const now = O.telemetry(s);
    const tolerance = has(s, 'shield') ? 2600 : 1150;
    if (s.heat > tolerance) {
      s.status = 'lost';
      s.failure = 'Vehicle lost to atmospheric heating.';
    }
    if (now.alt <= 0 && s.status === 'flight') {
      const limit = has(s, 'legs') ? 16 : s.chute ? 12 : 8;
      const landed =
        Math.abs(now.vr) <= limit &&
        Math.abs(now.vh) <= limit * 0.7 &&
        Math.cos(s.angle - now.angle) > 0.3 &&
        !['Helios', 'Jove'].includes(s.body);
      s.status = landed ? 'landed' : 'lost';
      s.failure = landed
        ? ''
        : 'Surface impact at ' +
          Math.round(now.speed) +
          ' m/s. ' +
          (Math.cos(s.angle - now.angle) <= 0.3
            ? 'Vehicle struck the ground sideways or inverted.'
            : 'Reduce vertical and horizontal speed before touchdown.');
      s.x = B[s.body].radius * Math.cos(now.angle);
      s.y = B[s.body].radius * Math.sin(now.angle);
      s.vx = 0;
      s.vy = 0;
      s.lit = false;
      s.throttle = 0;
      s.auto = false;
      s.omega = 0;
      if (landed && s.body !== 'Terra') {
        s.events.landing = true;
        if (s.body === 'Luna') s.events[has(s, 'crew') ? 'crewLanding' : 'probeLanding'] = true;
      }
    }
    events(s);
  }
  function powered(s) {
    return s.lit && motors(s.stages.at(-1), control(s) ? s.throttle : 0).some((e) => e.thrust > 0);
  }
  function stepLimit(s) {
    if (s.status !== 'flight' && !powered(s)) return Infinity;
    const v = O.telemetry(s),
      density = rho(s.body, v.alt);
    if (s.chute && density)
      return Math.min(0.12, (0.6 * mass(s)) / (120 * density * Math.max(v.speed, 1)));
    if (powered(s) || density) return 0.12;
    const eclipseStep = has(s, 'solar') ? Math.min(600, O.elements(s).period / 48) : Infinity;
    return Math.min(O.safeStep(s), eclipseStep);
  }
  function advance(s, seconds) {
    const end = s.t + seconds;
    for (let n = 0; s.t < end - 1e-7 && n < 200000; n++) step(s, Math.min(end - s.t, stepLimit(s)));
  }
  return {
    clone,
    create,
    has,
    all,
    mass,
    capacity,
    stats,
    motors,
    stage,
    deploy,
    direction,
    control,
    rho,
    illuminated,
    step,
    stepLimit,
    advance,
    powered,
    aerodynamics,
  };
})();
