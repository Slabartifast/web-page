'use strict';
const assert = require('node:assert/strict');
const { OF } = require('./physics.cjs');
const { agency: A, flight: F, orbits: O, tutorials: T } = OF;
const a = A.fresh('career');
a.tech.push('liquid');
// Built in the order requested by the guide, using one physical stack.
a.design = {
  name: 'Learning orbit',
  stages: [['chute', 'pod', 'thermo', 'tank', 'engine', 'ring', 'tank', 'tank', 'tank', 'engine']],
};
assert.equal(A.launch(a), '');
const s = a.active;
F.stage(s);
F.advance(s, 0.1);
const phases = new Set();
for (let i = 0; i < 12000; i++) {
  const text = T.orbitAdvice(s),
    v = O.telemetry(s);
  assert.ok(!text.includes('NaN'));
  if (text.includes('Orbit achieved')) {
    phases.add('orbit');
    break;
  }
  assert.equal(s.status, 'flight', s.failure);
  let target;
  if (text.includes('Bottom motor empty')) {
    F.stage(s);
    phases.add('stage');
  } else if (text.includes('Circularization burn now')) {
    s.throttle = 1;
    target = 90;
    phases.add('circularize');
  } else if (text.includes('Press X and coast')) {
    s.throttle = 0;
    target = 90;
    phases.add('coast');
  } else if (text.includes('Raise apoapsis')) {
    s.throttle = 1;
    target = Number(text.match(/target (\d+)°/)[1]);
    phases.add('turn');
  } else assert.fail('Unexpected guidance ' + text);
  if (target !== undefined) {
    const aim = v.angle + (target * Math.PI) / 180,
      error = Math.atan2(Math.sin(aim - s.angle), Math.cos(aim - s.angle));
    s.angle += Math.max(-0.08, Math.min(0.08, error)); // A/D rate for this 0.1 second interval.
  }
  F.advance(s, 0.1);
}
for (const phase of ['turn', 'stage', 'coast', 'circularize', 'orbit'])
  assert.ok(phases.has(phase), 'Guide reached ' + phase);
assert.ok(O.elements(s).pe > 70000);
assert.equal(s.guidance, false);
console.log('PASS first orbit reached by following live guidance with manual steering', {
  seconds: Math.round(s.t),
  periapsis: Math.round(O.elements(s).pe),
  apoapsis: Math.round(O.elements(s).ap),
});
