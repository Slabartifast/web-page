'use strict';
// Replay flight controls against the shipped designs. All movement, consumption,
// staging, SOI changes and touchdowns go through the production simulation.
const assert = require('node:assert/strict');
const { OF } = require('./physics.cjs');
const { flight: F, orbits: O, bodies: B, agency: A } = OF;
function ascent(design) {
  const s = F.create(design);
  F.stage(s);
  let coast = false;
  for (let i = 0; i < 9000; i++) {
    s.omega = 0; // The test pilot actively cancels rotation before commanding its next attitude.
    const v = O.telemetry(s),
      o = O.elements(s);
    if (!coast) {
      const tilt = Math.min(74, Math.max(0, (v.alt - 1000) / 320));
      s.angle = v.angle + (tilt * Math.PI) / 180;
      if (o.ap > 100000) {
        coast = true;
        s.throttle = 0;
      }
    } else {
      s.angle = v.angle + Math.PI / 2;
      const circular = Math.sqrt(B.Terra.mu / (B.Terra.radius + v.alt));
      const acceleration = F.stats(s).stages[0].thrust / F.mass(s) || 20;
      if (v.vr < Math.max(30, ((circular - v.vh) / acceleration) * v.g * 0.53) || v.alt > 99500)
        s.throttle = 1;
      if (o.pe > 75000 && o.energy < 0) {
        s.throttle = 0;
        return s;
      }
    }
    if (!F.motors(s.stages.at(-1), 1).length && s.stages.length > 1) F.stage(s);
    assert.notEqual(s.status, 'lost', s.failure);
    F.advance(s, 0.25);
  }
  assert.fail(
    'Failed to insert into low Terra orbit. ' +
      JSON.stringify({
        state: O.telemetry(s),
        orbit: O.elements(s),
        fuel: F.stats(s).fuel,
        status: s.status,
      }),
  );
}
function burn(s, delta, angle) {
  s.omega = 0;
  s.angle = angle;
  s.throttle = 1;
  s.lit = true;
  for (let i = 0; i < 12000 && delta > 0.005; i++) {
    let engines = F.motors(s.stages.at(-1), 1);
    if (!engines.length) {
      assert.ok(s.stages.length > 1, 'Available propellant');
      F.stage(s);
      engines = F.motors(s.stages.at(-1), 1);
    }
    const accel = engines.reduce((n, e) => n + e.thrust, 0) / F.mass(s),
      dt = Math.min(0.3, delta / accel);
    F.advance(s, dt);
    delta -= accel * dt;
  }
  s.throttle = 0;
}
function coastUntil(s, test, limit, step) {
  const end = s.t + limit;
  while (!test(s) && s.t < end - 1e-6 && s.status === 'flight') F.advance(s, Math.min(step, end - s.t));
  assert.ok(test(s), 'Coast event reached');
}
function transfer(s, delay, dv, destination) {
  F.advance(s, delay);
  burn(s, dv, Math.atan2(s.vy, s.vx));
  coastUntil(s, (q) => q.body === destination, 15000, 120);
}
assert.ok(ascent(OF.library[1][1]).events.orbit);
console.log('PASS Two-stage liquid career vehicle reaches stable Terra orbit');
const s = ascent(OF.library[2][1]);
let lunar = null,
  error = Infinity;
for (let i = 0; i < 100; i++) {
  const candidate = F.clone(s);
  try {
    transfer(candidate, (O.elements(s).period * i) / 100, 770, 'Luna');
  } catch {
    continue;
  }
  const pe = O.elements(candidate).pe;
  if (pe > 15000 && Math.abs(pe - 100000) < error) {
    lunar = candidate;
    error = Math.abs(pe - 100000);
  }
}
assert.ok(lunar, 'A safe lunar transfer exists with the supplied vehicle.');
Object.assign(s, lunar);
coastUntil(s, (q) => O.telemetry(q).vr > -8, 9000, 4);
const v = O.telemetry(s),
  circularSpeed = Math.sqrt(B.Luna.mu / (B.Luna.radius + v.alt));
burn(s, v.speed - circularSpeed, Math.atan2(-s.vy, -s.vx));
const orbit = O.elements(s);
assert.ok(orbit.energy < 0 && orbit.pe > 0 && orbit.ap + B.Luna.radius < B.Luna.soi);
console.log('PASS Powered transfer, Luna encounter and capture');
let home = null,
  bestReturn = null;
error = Infinity;
for (const dv of [460, 490, 530, 565, 600, 650]) {
  for (let i = 0; i < 100; i++) {
    const candidate = F.clone(s);
    try {
      transfer(candidate, (orbit.period * i) / 100, dv, 'Terra');
    } catch {
      continue;
    }
    const pe = O.elements(candidate).pe;
    if (Math.abs(pe - 27000) < error) {
      home = candidate;
      bestReturn = { delay: (orbit.period * i) / 100, dv };
      error = Math.abs(pe - 27000);
    }
    if (error < 4000) break;
  }
  if (error < 4000) break;
}
if (bestReturn && error >= 4000) {
  const centre = bestReturn;
  for (let j = -20; j <= 20; j++) {
    for (let d = -10; d <= 10; d += 5) {
      const candidate = F.clone(s);
      try {
        transfer(
          candidate,
          Math.max(0, centre.delay + (orbit.period * j) / 2000),
          centre.dv + d,
          'Terra',
        );
      } catch {
        continue;
      }
      const diff = Math.abs(O.elements(candidate).pe - 27000);
      if (diff < error) {
        home = candidate;
        error = diff;
      }
      if (error < 3000) break;
    }
    if (error < 3000) break;
  }
}
assert.ok(
  home && error < 7000,
  'A safe Terra return corridor exists. ' +
    JSON.stringify({ error, pe: home && O.elements(home).pe, orbit }),
);
Object.assign(s, home);
assert.ok(O.elements(s).pe > 20000 && O.elements(s).pe < 35000);
// Separate the propulsion hardware before re-entry, leaving the shielded capsule.
while (s.stages.length > 1) F.stage(s);
for (let i = 0; i < 50000 && s.status === 'flight'; i++) {
  const v = O.telemetry(s);
  F.advance(s, v.alt > 71000 ? Math.min(120, F.stepLimit(s)) : 1);
  if (v.vr < 0 && v.alt < 1600 && v.speed < 270 && !s.chute) F.deploy(s);
}
assert.equal(s.status, 'landed', s.failure);
assert.equal(s.body, 'Terra');
const a = A.fresh('career');
a.milestones.lunaVisit = true;
A.accept(a, 'lunar');
a.active = s;
assert.ok(A.finish(a, 'recover'));
assert.ok(a.done.includes('lunar'));
console.log('PASS Return injection, atmospheric entry, parachute recovery and lunar contract');
