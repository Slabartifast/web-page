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
  assert.fail('Failed to insert into low Terra orbit.');
}
function burn(s, delta, angle) {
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
transfer(s, 1848.6409729253023, 770, 'Luna');
coastUntil(s, (q) => O.telemetry(q).vr > -8, 9000, 4);
const v = O.telemetry(s),
  circularSpeed = Math.sqrt(B.Luna.mu / (B.Luna.radius + v.alt));
burn(s, v.speed - circularSpeed, Math.atan2(-s.vy, -s.vx));
const orbit = O.elements(s);
assert.ok(orbit.energy < 0 && orbit.pe > 0 && orbit.ap + B.Luna.radius < B.Luna.soi);
console.log('PASS Powered transfer, Luna encounter and capture');
transfer(s, 4359.81916558896, 530, 'Terra');
assert.ok(O.elements(s).pe > 20000 && O.elements(s).pe < 35000);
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
