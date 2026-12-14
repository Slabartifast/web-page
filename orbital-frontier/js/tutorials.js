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
      [(a, s) => s, 'Load Meridian II in the design library and launch.'],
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
      text: step === items.length ? 'Lesson complete.' : items[step][1],
      step: Math.min(items.length, step + 1),
      total: items.length,
    };
  }
  return { current };
})();
