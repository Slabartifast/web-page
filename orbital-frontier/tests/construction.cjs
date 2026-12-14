'use strict';
const assert = require('node:assert/strict');
const { OF, check, near } = require('./physics.cjs');
const { flight: F, agency: A, orbits: O } = OF;
check('Screenshot configuration is physically split and cannot lift on its SRB', () => {
  const a = A.fresh('sandbox');
  a.design = {
    name: 'Screenshot reproduction',
    stages: [['chute', 'pod', 'tank', 'tank', 'thermo', 'engine', 'ring', 'solid'], ['ring']],
  };
  const r = A.checkDesign(a);
  assert.equal(a.design.stages.length, 3);
  assert.ok(r.issues.length);
  assert.equal(r.perf.twr, 0);
  a.design.stages.pop();
  const second = A.checkDesign(a);
  assert.ok(second.perf.twr < 1);
  const s = F.create(a.design);
  F.stage(s);
  F.advance(s, 60);
  near(O.telemetry(s).alt, 0, 0.01, 'SRB cannot lift this mass');
  near(F.stats(s).fuel, 2500, 0.01, 'The upper liquid tanks remain completely full');
  assert.equal(s.stages.length, 2);
});
check('Blocked nozzles and stacked axial engines cannot supply hidden thrust', () => {
  for (const ids of [
    ['pod', 'tank', 'engine', 'solid'],
    ['pod', 'tank', 'engine', 'engine'],
    ['pod', 'tank', 'engine', 'tank'],
    ['pod', 'solid', 'solid'],
  ]) {
    const a = A.fresh('sandbox');
    a.design = { name: 'Unsafe', stages: [ids] };
    assert.ok(A.checkDesign(a).issues.length);
    const s = F.create(a.design);
    assert.equal(F.motors(s.stages[0], 1).length, 0);
    F.stage(s);
    assert.equal(s.status, 'lost');
    assert.ok(s.failure.includes('destroyed'));
    const live = F.create(a.design);
    live.lit = true;
    live.status = 'flight';
    F.step(live, 0.1);
    assert.equal(live.status, 'lost', 'Old or imported active invalid designs also fail');
  }
});
check('Physical separators isolate upper engines and fuel until separation', () => {
  const d = { name: 'Physical stack', stages: [['chute', 'pod', 'short', 'engine', 'ring', 'solid']] };
  const s = F.create(d);
  assert.equal(s.stages.length, 2);
  const upper = s.stages[0].find((p) => p.id === 'short'),
    mass = F.mass(s);
  F.stage(s);
  F.advance(s, 2);
  near(upper.fuel, 500, 0.000001, 'Upper stage isolated');
  assert.ok(F.mass(s) < mass);
  F.stage(s);
  assert.equal(s.stages.length, 1);
  assert.ok(s.lit);
  F.advance(s, 1);
  assert.ok(upper.fuel < 500);
});
check('Old designs migrate by physical layers while agency progress is retained', () => {
  const a = A.fresh('career');
  a.funds = 12345;
  a.science = 9;
  a.tech.push('liquid');
  a.design = { name: 'Old group', stages: [['pod', 'tank', 'engine', 'ring', 'solid']] };
  a.designs = [F.clone(a.design)];
  const restored = A.validate(JSON.parse(JSON.stringify(a)), 'career');
  assert.equal(restored.design.stages.length, 2);
  assert.equal(restored.designs[0].stages.length, 2);
  assert.equal(restored.funds, 12345);
  assert.equal(restored.science, 9);
});
check('Attitude hold is research-gated in simulation and launches', () => {
  const a = A.fresh('career');
  a.design = F.clone(OF.starter);
  A.launch(a);
  const s = a.active;
  assert.equal(s.guidance, false);
  s.status = 'flight';
  s.x += 100000;
  s.angle = 0.5;
  s.assist = 'Hold';
  s.lit = false;
  s.hold = 0;
  F.step(s, 0.1);
  assert.equal(s.assist, 'Manual');
  near(s.angle, 0.5, 0.0001, 'No free attitude hold');
  s.guidance = true;
  s.assist = 'Hold';
  F.step(s, 0.1);
  assert.ok(s.angle < 0.5);
  const next = A.fresh('career');
  next.tech.push('guidance');
  next.design = F.clone(OF.starter);
  A.launch(next);
  assert.equal(next.active.guidance, true);
});
check('Satellite research, equipment, orbit, solar power and deployment rewards', () => {
  const a = A.fresh('career');
  a.science = 100;
  assert.equal(A.research(a, 'satellite'), false);
  for (const id of ['liquid', 'guidance', 'orbital', 'satellite']) assert.ok(A.research(a, id));
  assert.ok(A.unlocked(a, OF.parts.solarSmall.tech));
  assert.ok(A.unlocked(a, OF.parts.comms.tech));
  const s = F.create({ name: 'Relay One', stages: [['probe', 'battery', 'solarSmall', 'comms']] });
  s.status = 'flight';
  s.x = OF.bodies.Terra.radius + 120000;
  s.vy = Math.sqrt(OF.bodies.Terra.mu / s.x);
  assert.ok(A.satelliteStatus(s).every((item) => item.ok));
  s.ec = 100;
  const dark = s.ec;
  F.advance(s, 20);
  assert.ok(s.ec < dark, 'Eclipse uses stored charge');
  s.x = -720000;
  s.y = 0;
  s.vx = 0;
  s.vy = Math.sqrt(OF.bodies.Terra.mu / 720000);
  const before = s.ec;
  F.advance(s, 20);
  assert.ok(s.ec > before, 'Sunlight recharges the battery');
  a.milestones.orbit = true;
  A.accept(a, 'sat');
  a.active = s;
  assert.ok(A.finish(a, 'park'));
  assert.ok(a.done.includes('sat'));
  assert.equal(a.fleet.length, 1);
  assert.ok(a.fleet[0].events.satellite);
});
