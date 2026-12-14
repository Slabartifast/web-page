'use strict';
const OF = {};
OF.bodies = {};
function body(id, parent, radius, gravity, distance, phase, atmosphere, color, description) {
  const mu = gravity * radius ** 2,
    host = OF.bodies[parent];
  OF.bodies[id] = {
    id,
    parent,
    radius,
    mu,
    distance,
    phase,
    atmosphere,
    color,
    description,
    rate: host ? Math.sqrt(host.mu / distance ** 3) : 0,
    soi: host ? distance * (mu / host.mu) ** 0.4 : Infinity,
  };
}
body('Helios', null, 6e7, 22, 0, 0, 0, '#ffb95d', 'Central star');
body('Vesper', 'Helios', 460000, 7.3, 2.4e9, 1.8, 80000, '#dca67e', 'Dense atmosphere');
body('Terra', 'Helios', 600000, 9.81, 4e9, 0, 70000, '#72abbd', 'Home world');
body('Luna', 'Terra', 130000, 1.45, 5.2e6, 2.2, 0, '#bec7cf', 'Airless moon');
body('Minmus', 'Terra', 36000, 0.45, 1.15e7, 4.1, 0, '#85ceb2', 'Ice moon');
body('Ares', 'Helios', 320000, 3.45, 6.1e9, 3.5, 25000, '#dd8061', 'Thin atmosphere');
body('Jove', 'Helios', 1.9e6, 13, 1.16e10, 5, 160000, '#d8bc91', 'Gas giant');
body('Rhea', 'Jove', 115000, 1.2, 8.4e6, 0.5, 0, '#a9b0cf', 'Rocky moon');

OF.tech = [
  ['basic', 'Experimental rocketry', 0, [], 'Capsules, solid motors and recovery.'],
  ['liquid', 'Liquid propulsion', 7, ['basic'], 'Throttleable engines, tanks and decouplers.'],
  ['guidance', 'Flight systems', 6, ['basic'], 'Attitude control, batteries and radio links.'],
  [
    'satellite',
    'Satellite systems',
    10,
    ['orbital', 'guidance'],
    'Compact solar panels and a telemetry radio for long-lived satellites.',
  ],
  ['orbital', 'Orbital engineering', 16, ['liquid'], 'Vacuum engines, heat shields and probe cores.'],
  [
    'survey',
    'Exploration systems',
    14,
    ['guidance'],
    'Solar arrays, landing legs and survey instruments.',
  ],
  ['heavy', 'Heavy lift', 28, ['orbital'], 'Large tanks, high-efficiency engines and radial mounts.'],
  [
    'auto',
    'Deep-space guidance',
    32,
    ['orbital', 'survey'],
    'Automatic node execution and deep-space instruments.',
  ],
  [
    'station',
    'Orbital infrastructure',
    50,
    ['auto', 'heavy'],
    'Docking, ion propulsion and surface refuelling.',
  ],
];
OF.parts = {};
function part(id, name, category, tech, mass, cost, height, props = {}) {
  OF.parts[id] = { id, name, category, tech, mass, cost, height, drag: 0.032, heat: 1150, ...props };
}
part('pod', 'Pioneer capsule', 'Command', 'basic', 310, 620, 40, { crew: true, power: 90 });
part('probe', 'Probe core', 'Command', 'orbital', 70, 420, 17, { probe: true, power: 75 });
part('solid', 'Sparrow SRB', 'Propulsion', 'basic', 115, 360, 84, {
  fuel: 460,
  thrust: 19500,
  isp: 210,
  solid: true,
});
part('engine', 'Merlin liquid engine', 'Propulsion', 'liquid', 175, 740, 30, {
  thrust: 112000,
  isp: 302,
});
part('vac', 'Kestrel vacuum engine', 'Propulsion', 'orbital', 85, 920, 28, { thrust: 32000, isp: 365 });
part('deep', 'Atlas expander', 'Propulsion', 'heavy', 240, 1700, 37, { thrust: 220000, isp: 390 });
part('ion', 'Ion thruster', 'Propulsion', 'station', 60, 1950, 18, { thrust: 1900, isp: 1900, load: 2 });
part('tank', 'T-400 propellant tank', 'Fuel', 'liquid', 110, 290, 50, { fuel: 1250 });
part('short', 'T-160 compact tank', 'Fuel', 'liquid', 54, 175, 28, { fuel: 500 });
part('large', 'T-900 long tank', 'Fuel', 'heavy', 210, 570, 86, { fuel: 2900 });
part('chute', 'Recovery parachute', 'Recovery', 'basic', 24, 90, 14, { chute: true, drag: 0.006 });
part('shield', 'Ablative heat shield', 'Recovery', 'orbital', 65, 200, 11, { shield: true, heat: 2600 });
part('ring', 'Stack decoupler', 'Structure', 'liquid', 32, 95, 9, { separator: true });
part('adapter', 'Stack adapter', 'Structure', 'basic', 15, 40, 11);
part('radial', 'Twin radial boosters', 'Propulsion', 'heavy', 230, 740, 0, {
  side: true,
  solid: true,
  fuel: 920,
  thrust: 39000,
  isp: 210,
});
part('thermo', 'Thermometer', 'Science', 'basic', 8, 60, 0, { side: true, experiment: 'Temperature' });
part('baro', 'Barometer', 'Science', 'survey', 10, 90, 0, { side: true, experiment: 'Pressure' });
part('camera', 'Survey cameras', 'Science', 'survey', 18, 195, 0, { side: true, experiment: 'Imagery' });
part('sample', 'Sample container', 'Science', 'auto', 24, 130, 0, {
  side: true,
  experiment: 'Surface sample',
});
part('battery', 'Battery pack', 'Electrical', 'guidance', 25, 110, 14, { power: 650 });
part('solar', 'Solar arrays', 'Electrical', 'survey', 32, 250, 0, { side: true, solar: true });
part('radio', 'Antenna pair', 'Utility', 'guidance', 12, 130, 0, { side: true, radio: true });
part('solarSmall', 'Compact solar panels', 'Electrical', 'satellite', 12, 180, 0, {
  side: true,
  solar: true,
});
part('comms', 'Telemetry radio', 'Utility', 'satellite', 6, 85, 0, { side: true, radio: true });
part('legs', 'Landing legs', 'Utility', 'survey', 48, 160, 0, { side: true, legs: true });
part('wheel', 'Reaction wheel', 'Utility', 'guidance', 23, 180, 13, { wheel: true });
part('port', 'Docking port', 'Utility', 'station', 42, 350, 14, { dock: true });
part('drill', 'Resource extractors', 'Utility', 'station', 100, 680, 0, { side: true, drill: true });
OF.starter = { name: 'Pioneer I', stages: [['chute', 'pod', 'adapter', 'solid', 'thermo']] };
OF.library = [
  ['basic', OF.starter],
  [
    'liquid',
    {
      name: 'Meridian II',
      stages: [
        ['chute', 'pod', 'thermo', 'tank', 'engine'],
        ['ring', 'tank', 'tank', 'tank', 'engine'],
      ],
    },
  ],
  [
    'heavy',
    {
      name: 'Luna Pathfinder',
      stages: [
        ['chute', 'pod', 'thermo', 'shield'],
        ['ring', 'tank', 'tank', 'vac'],
        ['ring', 'tank', 'tank', 'tank', 'engine'],
        ['ring', 'tank', 'tank', 'tank', 'tank', 'tank', 'deep'],
      ],
    },
  ],
];
OF.contracts = [
  ['spark', 'First light', 'Ignite a motor and reach 1 km above Terra.', null, 1700, 3, 'alt1'],
  [
    'return',
    'Bring it home',
    'Recover a capsule after a flight above 100 m.',
    null,
    1200,
    2,
    'recovered',
  ],
  ['high', 'Sounding flight', 'Reach 10 km above Terra.', 'alt1', 2800, 5, 'alt10'],
  ['weather', 'Weather station', 'Record atmospheric science in flight.', 'alt1', 1500, 4, 'weather'],
  ['canopy', 'Under canopy', 'Deploy a parachute during a safe descent.', 'alt1', 1000, 2, 'chute'],
  ['space', 'Beyond the blue', 'Cross 70 km and recover on Terra.', 'alt10', 6200, 10, 'spaceReturn'],
  [
    'orbit',
    'Closing the loop',
    'Raise Terra periapsis above 70 km in a bound orbit.',
    'space',
    9000,
    14,
    'orbit',
  ],
  [
    'sat',
    'Our first satellite',
    'Deploy a powered probe with radio and solar panels in a 100–150 km Terra orbit. Use Deploy satellite in Mission menu.',
    'orbit',
    18000,
    10,
    'satellite',
  ],
  [
    'flyby',
    'Luna calling',
    'Transmit scientific data from inside Luna’s sphere of influence.',
    'orbit',
    16000,
    16,
    'lunaData',
  ],
  [
    'lunar',
    'Lunar orbit and return',
    'Enter a bound orbit around Luna and recover on Terra.',
    'lunaVisit',
    24000,
    24,
    'lunarReturn',
  ],
  [
    'lander',
    'Soft footprint',
    'Land an operational probe on Luna.',
    'lunaVisit',
    18000,
    20,
    'probeLanding',
  ],
  [
    'crew',
    'There and back',
    'Land a crew on Luna and bring them home.',
    'lunaVisit',
    36000,
    30,
    'crewReturn',
  ],
  ['ice', 'Ice survey', 'Enter the sphere of influence of Minmus.', 'lunaVisit', 22000, 18, 'minmus'],
  [
    'planet',
    'Another world',
    'Visit the sphere of influence of another planet.',
    'orbit',
    36000,
    28,
    'planet',
  ],
  [
    'dock',
    'Station assembly',
    'Dock two separately launched spacecraft in orbit.',
    'orbit',
    32000,
    20,
    'docked',
  ],
];
OF.milestoneNames = {
  alt1: 'First kilometre',
  alt10: 'Stratospheric flight',
  space: 'Edge of space',
  orbit: 'First Terra orbit',
  lunaVisit: 'First Luna encounter',
  lunaOrbit: 'Lunar orbit',
  landing: 'First off-world landing',
  planet: 'Interplanetary flight',
  recovered: 'First recovery',
  satellite: 'Satellite deployed',
  docked: 'First docking',
};
OF.guides = [
  [
    'Assembly & launch',
    'Start with an empty assembly bay. Select a part to read about it, then use Add part. Build a capsule with one parachute, one solid motor and a thermometer. Use Remove beside an installed part or Undo last edit to revise your design. Accept First light and Bring it home in Contracts, then launch.',
  ],
  [
    'Reaching space',
    'Ignite with Space. Your starter motor burns until empty. Record science during the climb. For higher flights, research Liquid propulsion and stack tanks above a liquid engine.',
  ],
  [
    'Orbital insertion',
    'Build a two-stage rocket with at least 3,500 m/s of delta-v. Launch upright. Turn gradually east with D, reaching about 45° above the horizon at 15 km. Push apoapsis above 80 km, coast, then burn horizontally near apoapsis until periapsis clears 70 km.',
  ],
  [
    'Planning a manoeuvre',
    'Coast in orbit and press M. Click the cyan path, then adjust the burn time and the prograde or radial change. The amber path previews the result. Warp to the lead-in and burn along the node direction.',
  ],
  [
    'Transfer to Luna',
    'From a low prograde Terra orbit, plan a prograde burn of about 680 m/s. Slide the node around your orbit until the preview shows a Luna encounter. Enter Luna’s sphere, then burn retrograde near lunar periapsis to capture.',
  ],
  [
    'Landing & return',
    'Reduce periapsis to the surface. Brake retrograde to cancel sideways motion, then land upright below 8 m/s, or 16 m/s with legs. To return, depart Luna opposite its motion around Terra. Adjust Terra periapsis inside the atmosphere, carry a shield, and deploy the chute below 5 km and 280 m/s.',
  ],
];
OF.glossary = {
  Apoapsis: 'The highest point of a bound orbit.',
  Periapsis:
    'The lowest point of a trajectory relative to the surface. A negative value crosses the body.',
  'Delta-v': 'The velocity change your remaining propellant can provide.',
  TWR: 'Thrust-to-weight ratio. More than 1 is needed to lift off.',
  Prograde: 'Along the velocity vector. Retrograde points the other way.',
  Radial: 'Outward from the centre of the body, or inward towards it.',
  SOI: 'Sphere of influence. Inside this region the simulation uses the local body’s gravity.',
  'Transfer window': 'The relative alignment that lets a transfer trajectory meet a moving target.',
};
