'use strict';
OF.tutorials = (() => {
  const A = OF.agency,
    F = OF.flight,
    O = OF.orbits;
  // Each lesson condition is checked against the live agency and active craft.
  const lessons = [
    [
      [
        (a) => a.contracts.includes('spark') || a.done.includes('spark'),
        'Open Contracts and accept First light for a launch advance.',
      ],
      [
        (a) => a.active,
        'In Assembly bay, read about each part. Add a capsule, one parachute, one solid motor and a thermometer, then select Launch vehicle.',
      ],
      [
        (a, s) => s?.events.ignition,
        'On the pad, record a surface temperature in Experiments, then ignite the stage.',
      ],
      [(a, s) => s?.events.alt1 || a.milestones.alt1, 'Keep the motor upright and climb through 1 km.'],
    ],
    [
      [
        (a) => A.unlocked(a, 'liquid'),
        'Fly the starter, recover temperature readings, then research Liquid propulsion.',
      ],
      [(a, s) => s, 'Load Meridian II from Designs or build a two-stage liquid vehicle and launch it.'],
      [
        (a, s) => s?.events.space || a.milestones.space,
        'Ignite at full throttle. Stage when the first motor runs dry and climb through 70 km.',
      ],
    ],
    [
      [(a) => A.unlocked(a, 'liquid'), 'Unlock Liquid propulsion through Research.'],
      [
        (a, s) => s,
        'Build a two-stage liquid rocket. Put the decoupler between the upper engine and the lower tanks. Aim for at least 3,500 m/s delta-v and liftoff TWR above 1.',
      ],
      [
        (a, s) => s && O.elements(s).ap >= 80000,
        'Ignite upright. Pitch gradually east with D. Aim for a 45° tilt near 15 km and raise apoapsis above 80 km.',
      ],
      [
        (a, s) => s?.events.orbit || a.milestones.orbit,
        'Cut throttle and coast. Near apoapsis aim 90° from vertical and burn east until periapsis clears 70 km.',
      ],
    ],
    [
      [(a, s) => s?.events.orbit, 'Start from a stable Terra orbit and cut the throttle.'],
      [(a, s) => s?.node, 'Switch to the map. Click the cyan trajectory ahead of your vehicle.'],
      [
        (a, s) => s?.node && Math.hypot(s.node.pro, s.node.rad) > 1,
        'Set prograde to +50 m/s and inspect the amber trajectory.',
      ],
      [
        (a, s) => s?.events.nodeBurn,
        'Warp to the lead-in. Aim at the amber diamond, burn the requested delta-v and cut the engine.',
      ],
    ],
    [
      [
        (a, s) => s?.events.orbit,
        'Launch a vehicle with a vacuum engine and at least 1,600 m/s left in Terra orbit.',
      ],
      [
        (a, s) => s?.node || s?.events.lunaVisit,
        'Fit Luna in the map and place a node on the cyan orbit.',
      ],
      [
        (a, s) => s?.events.lunaVisit,
        'Try +680 to +800 m/s prograde. Adjust the node time for a Luna encounter, execute the burn and coast into its sphere.',
      ],
      [
        (a, s) => s?.events.lunaOrbit,
        'Near lunar periapsis, burn retrograde until the orbit closes above the surface.',
      ],
    ],
    [
      [
        (a, s) => s?.events.lunaOrbit,
        'Carry a parachute, heat shield, and return propellant into lunar orbit.',
      ],
      [
        (a, s) => s?.events.landing,
        'Lower periapsis, brake horizontally, then use throttle to touch down below 8 m/s or 16 m/s with legs.',
      ],
      [
        (a, s) => (s?.events.landing && s.body === 'Terra') || a.milestones.crewReturn,
        'Launch east, leave Luna opposite its motion around Terra, and use the map to target a 20–30 km Terra periapsis.',
      ],
      [
        (a) => a.milestones.crewReturn || a.history.some((m) => m.action === 'recover' && m.lunar),
        'Deploy the chute in the recovery window. Once landed, recover from Mission menu.',
      ],
    ],
  ];
  function current(a) {
    if (a.lesson == null || !lessons[a.lesson]) return null;
    let step = a.lessonStep || 0;
    const items = lessons[a.lesson];
    while (step < items.length && items[step][0](a, a.active)) step++;
    a.lessonStep = step;
    return {
      title: OF.guides[a.lesson][0],
      text:
        a.lesson === 2
          ? a.active
            ? orbitAdvice(a.active)
            : orbitBuildAdvice(a)
          : step === items.length
            ? 'Lesson complete.'
            : items[step][1],
      step: Math.min(items.length, step + 1),
      total: items.length,
    };
  }
  function orbitBuildAdvice(a) {
    if (!A.unlocked(a, 'liquid'))
      return 'Recover science from the first rocket flight, then research Liquid propulsion for throttleable engines, tanks and decouplers.';
    const d = OF.stack.normalize(a.design),
      parts = d.stages.flat(),
      has = (key) => parts.some((id) => OF.parts[id][key]);
    if (!has('crew') && !has('probe'))
      return 'Begin with a command capsule. Read the part information, then add it.';
    if (!has('chute')) return 'Add one recovery parachute above the capsule.';
    const upper = d.stages[0];
    if (!upper.some((id) => OF.parts[id].fuel && !OF.parts[id].solid))
      return 'Select the upper attachment group and add one T-400 liquid tank below the capsule.';
    if (!upper.some((id) => OF.parts[id].thrust && !OF.parts[id].solid))
      return 'Add a Merlin liquid engine below the upper tank. This is the engine that will finish the orbit.';
    if (d.stages.length < 2)
      return 'Add a decoupler layer below the upper engine. It will detach the lower stage when spent.';
    const lower = d.stages.at(-1);
    if (lower.filter((id) => id === 'tank').length < 3)
      return 'Select the lower attachment group. Add three T-400 tanks below its decoupler for the first-stage fuel supply.';
    if (!lower.some((id) => OF.parts[id].thrust))
      return 'Add a Merlin engine at the very bottom. Each stage now has its own tank and one engine.';
    const result = A.checkDesign(a);
    if (result.issues.length)
      return result.issues[0] + ' Drag the parts or decoupler to correct the physical order.';
    return (
      'Two-stage rocket ready. ' +
      Math.round(result.perf.dv) +
      ' m/s available. Accept an orbit or spaceflight contract, then launch. The live guide will call out turning, engine cutoff and circularization.'
    );
  }
  function orbitAdvice(s) {
    const v = O.telemetry(s),
      o = O.elements(s),
      perf = F.stats(s);
    const pitch = (Math.atan2(Math.sin(s.angle - v.angle), Math.cos(s.angle - v.angle)) * 180) / Math.PI;
    if (s.status === 'pad')
      return 'Record a surface temperature, then press Space to ignite the bottom stage. You steer manually with A / D.';
    if (s.status === 'lost')
      return s.failure + ' Revert to assembly from Mission menu and inspect the stack.';
    if (s.status === 'landed') return 'Recover this flight. Read its report, then try the ascent again.';
    if (!F.motors(s.stages.at(-1), 1).length && s.stages.length > 1)
      return 'Bottom motor empty. Press Space once to detach it at the decoupler and ignite the next stage.';
    if (o.pe > 70000 && o.energy < 0)
      return 'Orbit achieved! Periapsis is above the atmosphere. Press X to stop burning and inspect your closed path on the map.';
    if (o.energy >= 0)
      return 'Escape trajectory. Press X. Aim retrograde and reduce speed if you want a bound orbit around Terra.';
    if (perf.dv < 50)
      return 'Propellant exhausted before orbit. Recover or revert, then improve your mass and staging. Aim for at least 3,500 m/s at launch.';
    if (o.ap < 100000) {
      const target = Math.round(Math.min(74, Math.max(0, (v.alt - 1000) / 320)));
      return (
        'Raise apoapsis toward 100 km. Pitch ' +
        Math.round(pitch) +
        '° / target ' +
        target +
        '° east from vertical. ' +
        (pitch < target - 4
          ? 'Tap D to turn east.'
          : pitch > target + 4
            ? 'Tap A toward the target.'
            : 'Hold this direction with small corrections.') +
        ' Watch the apoapsis rather than altitude.'
      );
    }
    const b = OF.bodies[s.body],
      r = b.radius + v.alt;
    const cosE = (1 - r / o.a) / Math.max(o.e, 1e-8),
      sinE = (s.x * s.vx + s.y * s.vy) / (Math.max(o.e, 1e-8) * Math.sqrt(b.mu * o.a));
    const E = Math.atan2(sinE, cosE),
      mean = E - o.e * Math.sin(E);
    const time = ((Math.PI - mean + 2 * Math.PI) % (2 * Math.PI)) / Math.sqrt(b.mu / o.a ** 3);
    const needed = Math.max(0, Math.sqrt(b.mu / r) - v.vh),
      acceleration = perf.stages[0].thrust / perf.mass;
    const lead = Math.max(12, (needed / Math.max(0.1, acceleration)) * 0.55);
    if (v.vr > 0 && time > lead)
      return (
        'Apoapsis ' +
        Math.round(o.ap / 1000) +
        ' km reached. Press X and coast. ' +
        Math.round(time) +
        ' s to the top. Turn toward 90° east. Begin the horizontal burn about ' +
        Math.round(lead) +
        ' s before apoapsis.'
      );
    return (
      'Circularization burn now. Aim 90° east (' +
      Math.round(pitch) +
      '° currently), press Z and watch periapsis rise. Cut with X when periapsis clears 70 km. Vertical speed ' +
      Math.round(v.vr) +
      ' m/s, horizontal ' +
      Math.round(v.vh) +
      ' m/s.'
    );
  }
  return { current, orbitAdvice, orbitBuildAdvice };
})();
