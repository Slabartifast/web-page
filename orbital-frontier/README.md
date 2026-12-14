# Orbital Frontier

Open `index.html` in a desktop or tablet browser. The start screen offers Continue, New career and Sandbox. New agencies begin with an empty assembly bay. Existing saves retain their vehicles and progress. The entire game runs locally from this directory. GitHub Pages can serve the same files directly. The game uses relative paths, system fonts, Canvas 2D and browser storage.

## Revision of the first-flight experience

The improvement plan follows the player's first mission in order.

1. Explain the game and preserve the choice to resume. The start screen introduces the build, flight and recovery loop, and confirms replacement of an existing autosave.
2. Teach construction through decisions. Part cards open specifications and advice. Adding a part is an explicit action. Installed parts have visible removal controls and a twenty-edit undo history. Basic validation blocks stacked axial solid motors, obstructed nozzles, missing stage separators and liquid engines without propellant tanks. Excess canopies, excess command pods and high TWR raise warnings.
3. Make flight readable. Ground equipment and the vehicle share a metre scale. The launch pad leaves the camera during ascent. Altitude-driven cloud layers, moving airflow, smoke, a longer exhaust plume and an on-screen scale bar provide visual references. Enable Sound in settings for engine rumble and air noise.
4. Connect the design to its behaviour. The simplified aerodynamic model estimates mass centre, pressure centre and rotational inertia from the actual parts. Airflow produces torque and extra broadside drag. Fin-equipped solid motors tend to align into the airflow. Unstable designs can overturn. Canopies inflate over time, pull the vehicle upright, and can be destroyed by engine exhaust or excessive dynamic pressure. Safe touchdown also requires a sufficiently upright vehicle.
5. End the mission clearly. Landing and vehicle loss open a result dialog. Recovery files observations and opens a flight report with funds, science, contract results and milestones. Results remain under Mission history. The flight journal shows accepted objectives, completed contracts, stored observations and recent achievement events.

The next development pass should balance the first three contracts through human play sessions, expand recovery and orbital tutorials through more human playtesting. The aerodynamic estimates use a compact 2D rigid-body approximation with forgiving coefficients. Planet surfaces remain spherical, and the visible mountains provide scenery. Docking, extraction and the wider technology tree still need the same depth of human playtesting as the opening missions.

## First flight

1. Open **Contracts** and accept **First light** and **Bring it home**. Each pays an advance.
2. In **Assembly bay**, read about each part. Add a capsule, one parachute, one solid motor and a thermometer, then launch. On the pad, open **Experiments** and record the surface temperature.
3. Press **Space** to ignite. Record another temperature in the atmosphere. The solid motor burns to exhaustion. Use 5× warp during the climb and descent.
4. Deploy the parachute while descending below 5 km and 280 m/s. Deploying around 500–1,000 m shortens the canopy ride.
5. After touchdown, choose **Recover & view report** in the landing dialog. Recovery returns a portion of the parts cost and files your science. Research **Liquid propulsion** for tanks, throttleable engines, decouplers and the optional **Meridian II** library design.

The flight handbook offers six guided lessons. A lesson follows actual actions and milestones while you play. You can end it at any time.

## Construction and flight

The builder shows a single stack from nose to tail. Drag the grip beside a part or decoupler to reorder it, including across stage boundaries. The up/down buttons provide a keyboard alternative. Click a row to select the group for new parts. The assembly bay installs radial equipment symmetrically. Use Rename to name the vehicle, × to remove a part, or Undo edit to reverse a change.

Physical decouplers define the stages. The lowest group ignites first. A later press of Space detaches that group at its decoupler and ignites the group above. Each stage has one axial engine with a clear nozzle and its own fuel supply. One external radial booster pair can supplement an axial engine. Multiple axial engines in one group or hardware below a nozzle block launch. Igniting such a configuration in an old or imported active flight destroys the vehicle through trapped exhaust.

Existing saved designs are regrouped by the locations of their physical decouplers. A misplaced decoupler may expose a construction error that must be corrected before the next launch. Agency funds, science and mission records are retained.

Gold markers show the full-fuel and empty-fuel mass centres. Cyan marks the pressure centre used by the simplified aerodynamic model. Pressure behind mass provides a restoring tendency for nose-first flight. This static check does not account for every flight attitude or guarantee orbital insertion.

All attitude assistance, including Hold, requires Flight systems research. Early career flight uses manual A/D steering. The Guide to first orbit button walks through construction, pitch targets, staging, coasting and a horizontal burn near apoapsis. Its advice uses the current trajectory and available thrust. It never applies flight controls for the player.

Satellite systems research requires Orbital engineering and Flight systems, and unlocks compact solar panels and a telemetry radio. Existing exploration solar arrays and antennas remain available through their original research nodes. A probe core, a solar panel, radio and stored charge form a working satellite. Batteries provide an eclipse reserve. A possible launch stack has the probe equipment at the top, a decoupler, a vacuum engine with its tank, another decoupler, then the lower-stage tanks and engine. Insert into the contract's 100–150 km orbit, detach the propulsion stage, and choose Deploy satellite from Mission menu. The readiness checklist explains any unmet conditions. Deployed probes remain controllable in Tracking station.

| Control | Action |
| --- | --- |
| A / D | Rotate counterclockwise / clockwise in the craft view |
| Shift / Ctrl | Increase / decrease throttle |
| Z / X | Full throttle / cut liquid engines |
| Space | Ignite, separate the lowest stage, or deploy the final parachute |
| M / P | Switch view / pause |
| Drag map / scroll | Pan / zoom about the pointer |
| Click cyan trajectory | Place a manoeuvre node at that future time |

All flight controls have on-screen equivalents. The green navball ring marks velocity. The amber diamond marks the planned burn direction. The spacecraft nose points toward the top of the instrument. Attitude assistance and automatic burns unlock in the research tree. Use a liquid engine for planned burns.

For a first orbit with Meridian II, launch upright, then pitch east progressively after 1 km. Aim for about 45° at 15 km and about 70° by 25 km. Stage when the lower engine runs dry. Cut the engine with apoapsis around 100 km. Coast toward apoapsis, point nearly horizontal and burn until periapsis clears 70 km. The cyan trajectory includes drag, fuel consumption and thrust at the current settings. Cut throttle to preview a coast.

In map view, set Luna as the target and choose **Fit target**. Add a node on the current trajectory and adjust its time, prograde delta-v and outward radial delta-v. Amber shows the post-burn projection, with a future target marker and a sphere-of-influence ring at closest approach. From low Terra orbit, start with +680 to +800 m/s prograde and move the node around the orbit until the planner reports a lunar encounter. The node preview models an instantaneous velocity change. Actual burns take time. Start a manual burn about half a burn duration before the node, then trim the outcome on the map. Time warp drops during burns and on approach to transition regions.

The **Luna Pathfinder** design unlocks with Heavy lift. Its four physical stages use one axial engine each and a detachable return capsule. Slow near lunar periapsis to capture. On the way home, plan a Terra periapsis around 20–30 km and carry a heat shield and parachute. Coasting shields provide extra entry drag. Terrain in the close camera depicts the landscape. Collision altitude follows the body's reference radius.

## Career, exploration and saves

- Contracts are optional. Milestones open further contracts. Research spends science and unlocks parts and flight aids.
- Each instrument rewards new combinations of body and environment. Keep data aboard until recovery for full credit, or fit an antenna and transmit for a reduced reward. Repeated readings from an archived site earn less.
- **Mission menu → Park & return to centre** leaves the vessel in the system. **Tracking station** resumes it. Parking a powered, equipped probe in the specified Terra orbit completes the satellite deployment objective.
- Solar arrays generate charge in sunlight. Crewed controls work without charge. Probes recover control when electricity returns.
- Two orbiting craft with docking ports can dock within 150 m at less than 4 m/s relative speed. The merged craft keeps both sets of modules, propellant, data and charge. A landed extractor can refill liquid tanks for 15 charge.
- Career and sandbox use independent browser records. Sandbox unlocks all technologies and waives launch fees.
- The settings button offers three manual slots per mode and JSON export/import. Autosave runs during flight and after agency changes. Load an exported file in its matching mode. Use export to move an agency between browsers or site addresses.
- A launch snapshot reverses mission expenditure, rewards and observations when reverting. At low funds the space centre offers a recovery grant.

## Architecture

The scripts load in the order shown in `index.html` and share the `OF` namespace. Classic scripts allow local HTML use as well as static hosting.

| File under `js/` | Responsibility |
| --- | --- |
| `catalog.js` | Editable body, part, contract, technology, design and handbook definitions |
| `orbits.js` | Circular celestial ephemerides, inertial frame changes, osculating elements and universal-variable Kepler propagation |
| `flight.js` | Vehicle mass, stage statistics, propellant flows, numerical integration, charging, drag, heating, chute and surface contacts |
| `planner.js` | Samples the production propagator, applies a proposed node impulse and reports the post-burn orbit and target approach |
| `agency.js` | Contract economy, research, science archive, recovery, design checks, fleet and save validation |
| `tutorials.js` | Optional lessons and their progression conditions |
| `art.js`, `map.js` | Procedural vehicle artwork, landscapes, navball, system map and trajectory overlays |
| `interface.js` | Assembly, libraries, career screens, research tree, settings and manual saves |
| `builder.js` | Inline stack editing, pointer drag for mouse/touch and physical decoupler layers |
| `pilot.js` | Fixed-time simulation clock, keyboard/touch flight controls, warp limits, node editing, burn execution and flight HUD |

Simulation quantities use metres, seconds, kilograms, newtons, kelvin and radians. The active state is relative to its dominant body. Planetary and lunar centres follow circular orbits. Inside a sphere of influence the vehicle experiences local inverse-square gravity. On a sphere change, its position and velocity are transformed at the same epoch. Celestial bodies have stationary, spherical surfaces in their local frames.

Powered and atmospheric flight use midpoint integration with short substeps. Outside air, unpowered flight uses analytical Kepler propagation with event-aware substeps. Predictions clone the vessel and run the same stepping code. Manoeuvre previews apply impulses to those cloned states. The active vessel uses real thrust and propellant for execution. A 30 Hz simulation clock is independent of Canvas rendering. Inactive game tabs pause. Parked vehicles advance to the agency clock on tracking or map access.

## Extending the game

**Parts.** Add a `part(id, name, category, tech, dryKg, cost, renderHeight, properties)` entry to `catalog.js`. Set `fuel` in kg, `thrust` in N, `isp` in seconds and `power` for charge capacity. Use `solid: true` for a self-contained motor, `experiment` for a science instrument or `side: true` for paired equipment. Radial values describe the installed pair. The catalog, statistics and launch checks read these definitions. Add custom geometry in `art.js` when a part needs its own silhouette.

**Contracts.** Add an array containing ID, title, measurable objective, prerequisite milestone, completion funds, science and event key to `OF.contracts`. Use null for an initial contract. Raise a new flight event in the code that observes the condition. `agency.credit` pays each accepted contract once. Advances are 20% of the completion award. Repeating orbital surveys come from `agency.list`.

**Bodies.** Define parents first. Call `body(id, parent, radius, surfaceGravity, orbitalDistance, initialPhase, atmosphereHeight, color, description)`. The constructor derives the gravitational parameter, orbital rate and sphere of influence. Ephemerides, tracking and the map use the registry automatically.

**Technology.** Add a node to `OF.tech` with its ID, label, science price, prerequisite IDs and unlock description. Add its position to the research diagram in `interface.js`. Assign its ID to the relevant parts or flight control.

## Validation

Run the complete deterministic suite with Node.js from this directory.

```sh
node tests/run.cjs
```

The suite checks circular orbits, ellipse/parabola/hyperbola energy conservation, time reversibility, Hohmann transfers, propellant flow, rocket-equation delta-v, trajectory agreement, SOI changes, staging, surface contacts, early career economics and science. It replays a multistage ascent and a separate Terra–Luna–Terra mission using the shipped library vehicles, engine burns, drag and parachute recovery. Run `node tests/physics.cjs` for the shorter core suite.
