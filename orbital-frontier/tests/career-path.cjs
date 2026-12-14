const assert = require('node:assert/strict');
const { OF } = require('./physics.cjs');
const { agency: A, flight: F, orbits: O } = OF;
const a = A.fresh('career');
function launch(ids) {
  a.design = { name: 'Player-built test', stages: OF.stack.split(ids) };
  assert.equal(A.launch(a), '');
  A.experiment(a, a.active, 'Temperature');
  F.stage(a.active);
}
function simulate(limit, act) {
  let s = a.active;
  for (let i = 0; i < limit * 4 && s.status !== 'lost' && s.status !== 'landed'; i++) {
    F.advance(s, 0.25);
    act(s);
    A.credit(a, s);
  }
  console.log({
    status: s.status,
    failure: s.failure,
    maxAlt: Math.round(s.maxAlt),
    duration: Math.round(s.t - s.start),
    funds: a.funds,
    science: a.science,
  });
  assert.equal(s.status, 'landed', s.failure);
  A.finish(a, 'recover');
}
A.accept(a, 'spark');
A.accept(a, 'return');
launch(['chute', 'pod', 'thermo', 'solid']);
simulate(1000, (s) => {
  const v = O.telemetry(s);
  if (v.alt > 300 && !s.events.weather) A.experiment(a, s, 'Temperature');
  if (v.vr < 0 && v.alt < 800 && !s.chute) F.deploy(s);
});
assert.ok(A.research(a, 'liquid'));
assert.ok(A.research(a, 'guidance'));
for (const id of ['high', 'weather', 'canopy', 'space']) A.accept(a, id);
launch(['chute', 'pod', 'thermo', 'ring', 'tank', 'tank', 'engine']);
a.active.throttle = 0.6;
simulate(1600, (s) => {
  const v = O.telemetry(s),
    e = O.elements(s);
  if (e.ap > 90000 && s.stages.length > 1) {
    s.throttle = 0;
    F.stage(s);
  }
  if (A.env(s).includes('atmosphere')) A.experiment(a, s, 'Temperature');
  if (v.vr < 0 && v.alt < 1000 && !s.chute) F.deploy(s);
});
assert.ok(a.done.includes('space'));
assert.ok(a.science >= 16);
assert.ok(A.research(a, 'orbital'));
console.log(
  'PASS first two missions unlock liquid flight, attitude hold and orbital technology without repeating an altitude mission',
  { funds: a.funds, science: a.science, contracts: a.done },
);
