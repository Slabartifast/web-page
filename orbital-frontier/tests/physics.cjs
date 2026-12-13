'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const context = vm.createContext({});
for (const name of ['catalog', 'orbits', 'flight', 'planner', 'agency']) {
  vm.runInContext(readFileSync(path.join(__dirname, '../js', name + '.js'), 'utf8'), context);
}
const OF = vm.runInContext('OF', context);
const { bodies: B, orbits: O, flight: F, agency: A, planner: M } = OF;
function near(value, expected, tol, msg) {
  assert.ok(Math.abs(value - expected) <= tol, msg + ' · ' + value + ' vs ' + expected);
}
function check(name, run) {
  run();
  console.log('PASS ' + name);
}
function circular() {
  const s = F.create({ name: 'Test orbiter', stages: [['pod', 'thermo', 'tank', 'vac']] });
  s.status = 'flight';
  s.x = B.Terra.radius + 100000;
  s.vy = Math.sqrt(B.Terra.mu / s.x);
  return s;
}
check('Circular orbit, full period and velocity', () => {
  const s = circular(),
    e = O.elements(s);
  near(e.pe, 100000, 1e-6, 'Pe');
  near(e.ap, 100000, 1e-6, 'Ap');
  const q = O.coast(s, e.period);
  near(q.x, s.x, 1e-5, 'x');
  near(q.y, 0, 1e-5, 'y');
  near(q.vy, s.vy, 1e-7, 'vy');
});
check('Elliptical, parabolic and hyperbolic energy conservation', () => {
  for (const f of [0.92, Math.SQRT2, 1.55]) {
    const s = circular();
    s.vy *= f;
    s.vx = 0;
    const E = O.elements(s).energy;
    for (let i = 0; i < 200; i++) Object.assign(s, O.coast(s, 11.7));
    near(O.elements(s).energy, E, 0.03, 'specific energy');
    for (let i = 0; i < 200; i++) Object.assign(s, O.coast(s, -11.7));
    near(s.y, 0, 0.15, 'reversibility');
  }
});
check('Analytical Hohmann transfer and node forecast', () => {
  const s = circular(),
    r = s.x,
    r2 = 1.6e6,
    a = (r + r2) / 2,
    mu = B.Terra.mu;
  const dv = Math.sqrt(mu * (2 / r - 1 / a)) - s.vy,
    n = { time: 0, pro: dv, rad: 0 };
  const plan = M.calculate(s, n, 'Luna');
  near(plan.orbit.ap, r2 - B.Terra.radius, 0.1, 'forecast Ap');
  const q = O.coast(plan.p, Math.PI * Math.sqrt(a ** 3 / mu));
  near(Math.hypot(q.x, q.y), r2, 0.1, 'transfer radius');
  near(q.vx, 0, 0.001, 'tangency');
});
check('Fuel flow, changing mass and rocket equation', () => {
  const s = circular(),
    m = F.mass(s),
    p = OF.parts.vac,
    stats = F.stats(s);
  near(stats.dv, p.isp * 9.80665 * Math.log(m / (m - 1250)), 0.001, 'delta-v');
  s.lit = true;
  s.throttle = 0.45;
  F.advance(s, 5);
  near(m - F.mass(s), (p.thrust * 0.45 * 5) / (p.isp * 9.80665), 0.0001, 'fuel usage');
});
check('Prediction agrees with actual coast and powered atmosphere', () => {
  for (const s of [circular(), F.create(OF.starter)]) {
    if (s.status === 'pad') F.stage(s);
    const forecast = M.path(s, 'Luna', 30),
      p = forecast.data.at(-1);
    F.advance(s, 30);
    near(Math.hypot(p.x - s.x, p.y - s.y), 0, 1, 'position');
    near(p.t, s.t, 0.001, 'time');
  }
});
check('Career launch, altitude contract, recovery, science and research', () => {
  const a = A.fresh('career');
  A.accept(a, 'spark');
  A.accept(a, 'return');
  assert.equal(A.launch(a), '');
  const s = a.active;
  A.experiment(a, s, 'Temperature');
  F.stage(s);
  for (let i = 0; i < 3000; i++) {
    F.advance(s, 0.25);
    A.credit(a, s);
    const v = O.telemetry(s);
    if (v.alt > 300 && !s.events.weather) A.experiment(a, s, 'Temperature');
    if (v.vr < 0 && v.alt < 550 && !s.chute) F.deploy(s);
    if (s.status === 'landed' || s.status === 'lost') break;
  }
  assert.equal(s.status, 'landed', s.failure);
  assert.ok(s.maxAlt > 10000);
  assert.ok(A.finish(a, 'recover'));
  assert.ok(a.done.includes('spark') && a.done.includes('return'));
  assert.ok(a.funds > 6500);
  assert.ok(a.science >= 12);
  assert.ok(A.research(a, 'liquid'));
  A.validate(JSON.parse(JSON.stringify(a)), 'career');
});
check('Patch into Luna and preserve inertial state at the boundary', () => {
  const s = circular();
  s.t = 530;
  const moon = O.relative('Luna', s.t);
  Object.assign(s, { x: moon.x + B.Luna.soi * 0.999, y: moon.y, vx: moon.vx - 100, vy: moon.vy + 240 });
  const x = s.x,
    vx = s.vx;
  assert.equal(O.patch(s, s.t), 'Luna');
  near(s.x + moon.x, x, 0.00001, 'position');
  near(s.vx + moon.vx, vx, 0.00001, 'velocity');
});
check('Surface landing thresholds and recovery protection', () => {
  const s = F.create(OF.starter);
  s.body = 'Luna';
  s.status = 'flight';
  s.x = B.Luna.radius + 0.04;
  s.vx = -1;
  F.advance(s, 0.1);
  assert.equal(s.status, 'landed');
  const v = F.create(OF.starter);
  v.status = 'flight';
  v.x += 1;
  v.vx = -90;
  F.advance(v, 0.1);
  assert.equal(v.status, 'lost');
});
check('Separation discards lower stage and preserves upper stage fuel', () => {
  const s = F.create({
    name: 'Two stage',
    stages: [
      ['pod', 'tank', 'vac'],
      ['ring', 'tank', 'engine'],
    ],
  });
  F.stage(s);
  F.advance(s, 1);
  s.lock = true;
  F.stage(s);
  assert.equal(s.stages.length, 2);
  s.lock = false;
  F.stage(s);
  assert.equal(s.stages.length, 1);
  near(F.stats(s).fuel, 1250, 0.001, 'upper tank');
});
module.exports = { OF, check, near, circular };
