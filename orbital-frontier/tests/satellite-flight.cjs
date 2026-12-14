'use strict';
const assert = require('node:assert/strict');
const { OF } = require('./physics.cjs');
const { flight: F, agency: A, orbits: O, bodies: B } = OF;
const a = A.fresh('career');
a.science = 100;
for (const id of ['liquid', 'guidance', 'orbital', 'satellite']) assert.ok(A.research(a, id));
a.milestones.orbit = true;
A.accept(a, 'sat');
a.design = {
  name: 'Relay One',
  stages: [
    [
      'probe',
      'battery',
      'solarSmall',
      'comms',
      'ring',
      'tank',
      'vac',
      'ring',
      'tank',
      'tank',
      'tank',
      'engine',
    ],
  ],
};
assert.equal(A.launch(a), '');
const s = a.active;
F.stage(s);
let coast = false;
for (let i = 0; i < 7000; i++) {
  const v = O.telemetry(s),
    orbit = O.elements(s);
  if (A.satelliteStatus(s).every((item) => item.ok)) break;
  s.omega = 0;
  if (!coast) {
    s.angle = v.angle + (Math.min(74, Math.max(0, (v.alt - 1000) / 320)) * Math.PI) / 180;
    if (orbit.ap > 125000) {
      coast = true;
      s.throttle = 0;
    }
  } else {
    s.angle = v.angle + Math.PI / 2;
    const acceleration = F.stats(s).stages[0].thrust / F.mass(s);
    const seconds =
      (Math.sqrt(B.Terra.mu / (B.Terra.radius + v.alt)) - v.vh) / Math.max(1, acceleration);
    if (v.vr < Math.max(25, seconds * v.g * 0.55)) s.throttle = 1;
  }
  if (!F.motors(s.stages.at(-1), 1).length && s.stages.length > 1) F.stage(s);
  assert.notEqual(s.status, 'lost', s.failure);
  F.advance(s, 0.25);
}
assert.ok(
  A.satelliteStatus(s).every((item) => item.ok),
  'Reached the satellite contract orbit',
);
s.throttle = 0;
while (s.stages.length > 1) F.stage(s);
assert.equal(F.all(s).length, 4, 'Only the intended probe, battery, panels and radio remain');
assert.ok(A.satelliteStatus(s).every((item) => item.ok));
assert.ok(A.finish(a, 'park'));
assert.ok(a.done.includes('sat'));
assert.equal(a.fleet.length, 1);
const before = O.elements(a.fleet[0]);
A.track({ ...a, time: a.time + before.period * 3 }, a.fleet[0]);
assert.equal(a.fleet[0].status, 'flight');
assert.ok(a.fleet[0].ec > 0);
console.log(
  'PASS career research, physical satellite launch, orbital insertion, payload separation, contract reward and three persistent orbits',
  { periapsis: Math.round(before.pe), apoapsis: Math.round(before.ap) },
);
