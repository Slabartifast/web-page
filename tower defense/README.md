# Oles Superfun Tower Defense

Open `tower_defense_demo_codex.html` locally, or serve this folder with any static HTTP server.

Published game: https://slabartifast.github.io/web-page/tower%20defense/tower_defense_demo_codex.html

## v104 campaign completion, fixed boss HP and cheaper collision queries

Clear wave20 to finish the campaign. The existing result screen offers score submission, Restart and **Continue · Endless**. Continuing preserves the city, resources, research and accumulated run log, starts preparations for21, and does not repeat dawn rewards. Scores remain furthest-wave results owned by the parent website. Every new run starts in campaign mode. Existing30-wave achievements are explicitly endless goals; four new medals cover campaign completion on each difficulty and the Triple Crown. Old IDs/unlocks remain compatible. Campaign medals require clearing20, not just starting it.

Boss HP has no random multiplier. Wave and difficulty scaling still apply; all other variance and RNG consumption remain unchanged. On Normal the fixed HP values are876.8(Warlord5),2796.8(Siege King10),3072.8(15) and3348.8(20).

`scripts/tower-defense-campaign.js` owns completion and continuation. `scripts/tower-defense-collision.js` builds a temporary main-frame cell index to avoid repeated scans through every building. Exact movement/segment geometry remains unchanged. Lookups re-read HP and gate type, construction/destruction invalidates the index, and standalone diagnostic calls retain the original fresh implementation. The index is discarded each frame; planner budgets remain3ms/8192steps.

`v104-regression-test.cjs` covers180 actual boss spawns, unrelated-stat/RNG parity,2838 fresh/indexed cell and physical-position probes, live deaths/gates/build/remove, campaign19/20/21 on all difficulties, actual mouse/touch Endless clicks, retained resources/telemetry, visible medals, records/reload, and one parent score message. Included in full/balance checks and CI. The frozen combat browser explicitly restores the historical bossHP factor, alongside its already documented university/Warlord exceptions; shipping rules have their own tests.

For an opt-in performance comparison, set `TD_PERF_REFERENCE_ROOT` to an **unchanged v103 game folder** and run `node scripts/performance-benchmark.cjs` with the documented Playwright/Chrome environment. It runs old/new/new/old with equal simulated time, RNG and planner work, checks exact final enemy position/HP trace parity, and saves JSON in the temporary directory. It is deliberately excluded from routine checks. Timing results are CPU workload samples, not FPS promises; production uses its normal cooperative time budget.

## v103 footprints, maintenance and economy tuning

Support buildings occupy exactly3x2 cells. Runtime flow/shading now receives the full shared building footprint grid, with natural terrain kept separate from live structures. Support foundations darken those same six cells. University attackers use edge distance and the shared router, avoiding the large-boss centre-distance dead zone. Priorities remain closest, strongest(maximum HP), boss first, and lowest current HP among visible enemies in range; nearby camp targeting still follows its existing rule.

The University opens a repair/salvage menu through the shared refresh provider; it stays open across real update frames. Research remains in Town. Repair restores120HP for18wood+12stone; salvage returns50%(90% with Deconstruction) of its original wood/stone, with no research refund. House repairs now cost12wood+4stone. Other manual repairs already charge stone. Town infirmary has three research levels costing5/10/15, unlocking2.5/5/7.5HP/s near town during waves after the existing3.2s damage delay. Dawn25HP and respawn healing are unchanged. New runs reset the research.

Gold upgrade prices retain the first two purchases, then add10%/20%/35% to the old third/fourth/fifth prices, before existing difficulty scaling. Knight paths still cap at3; tower/village paths at5. Kill/far rewards and dawn gold decrease5% starting at wave6, rounded as before; camp rewards and early waves remain unchanged. `tower-defense-balance.js` owns these values and the green/yellow/red health gradient. One entity bar sits above each unit/building; radial menus suppress world health bars, and results retain no bars.

Run `./scripts/check.ps1 -Suite balance` for v99 plus v103. The new shipping-runtime suite covers285 exact/insufficient-funds purchases across all difficulties and four active tower types,16 actual priority shots,24 university attack approaches through the main loop, exact footprints/shading, health/menu layering, repair/salvage, wave5/6 gold and three real research-card clicks/healing rates. Frozen fixtures remain unchanged: the combat harness explicitly replays only historical university centre geometry and Warlord settings; the new shipping geometry is independently exercised. Economy/system/view adapters allow only the approved new maintenance, healing-progress and presentation outcomes.

## v102 budgeted routing, population and repair fixes

Route searches, exact planning geometry, breach analysis and town distance fields now resume across frames. Main updates share a3 ms / 8,192-work-step budget; live collision remains synchronous and fresh. Valid paths continue while new ones are prepared, moving-target requests coalesce, and map/state changes cancel stale jobs. Incomplete town fields are unknown rather than unreachable. Town destination trees are shared across enemies and distance queries. Build-phase work prepares upcoming/previous collision radii; no-op map rebuilds and wave launch keep those caches, while changed geometry or collider identity invalidates them. Out-of-frame diagnostic calls remain synchronous. Reports include aggregate routing time/queue/completion statistics under `performance.routing`.

Knight deaths still cost2 villagers, with proportional losses among assigned and idle people. Destroyed occupied houses kill up to4 residents (base capacity10, houses in stable order); empty housing kills0. Both routes maintain job counts and log their losses. V11's leftover original repair budget now reaches houses, support buildings, torches and the university, without changing existing wall/tower priority, adding resources or adopting V79 production rules.

Each building has one health bar; no bars paint over defeat/victory. Preview enemy art fits a consistent36px box at each card's top-left. The result screen's Run log is positioned inside its actual panel, clear of Restart.

`pathing-budget-regression-test.cjs` covers deferred completion/breach, moving targets, cancellation, map changes, pending fields, geometry parity and casualties. Expanded browser reliability tests exercise actual death/destruction/finishWave entry points, every repair category, sprite bounds and result bars/buttons. Gold/trade and projectile research remain proposals, with no new balance unlocks in this release.

## v101 reliability and performance

Every new run now starts with fresh research, upgrades, resources, units and damage statistics. Historical records, achievements and preferences remain; legacy save keys/formats remain readable. Save/Load browser records never grants research to a run. This intentionally replaces v100's carryover behavior.

- `tower-defense-support.js` owns the active V6-local support update. Archers follow the knight and guards defend/patrol with the existing target priorities, stats and recruitment costs. Both use the shared collision-aware router. The independent V75 guard updater that cleared routes/velocity every frame is retired. Camp targeting remains available.
- Route grids resolve occupancy lazily and memoize identical tile queries for the lifetime of their graph, including friendly/gate/terrain-only distinctions. Construction, destruction, map changes and new runs invalidate the graph. Exact collision checks, breach rules and enemy priorities remain. Movement reads fresh collision state; cached planning does not replace physical collision.
- `tower-defense-motion.js` gives the knight fast, frame-rate-independent turning and braking without changing top speeds, prices or caps.
- `tower-defense-wave-screen.js` owns compact wave previews and shared button geometry. Run log sits inside the summary's upper-right corner. The menu button moved left; resource spacing follows measured number widths with fitting for large balances.
- Tower Lanterns now cuts real openings in the active night mask. Battle log paints once after that mask, before modal screens. Zoom remains consistent.

Use `./scripts/check.ps1 -Suite reliability` for restart/reload, actual support attacks around buildings, steering, 20 preview layouts, summary controls, night lighting and resource spacing. `runtime-cost-regression-test.cjs` checks direct-route work and steering at 30/60/120fps. These also run in full publication checks and CI. Old fixtures are retained; storage/system expectations explicitly allow only the requested research-reset change.

## v100 run insights, research and movement

Open **Run log** in the game menu's zoom/control row, or from the wave summary/defeat screen. **Copy log** exports a readable report plus JSON. Clipboard denial falls back to selecting the text for manual copying. Copy before starting a new run or reloading; reports are kept in memory and are never uploaded.

- `scripts/tower-defense-run-log.js` owns recording and the responsive DOM report. It records effective HP damage (overkill excluded), whole-wave and engaged DPS, damage by source and individual tower/soldier ID, kills, actual enemy counts/HP, boss lifetimes, reinforcements, purchases/resource changes, recruited/built/current entities, lost versus sold buildings, knight deaths, wave times and restored research. Reports include wall/simulation time and per-wave CPU/long-frame data. Pause time is excluded from combat time. The last 2,000 general events are retained with an explicit omitted count; purchases, waves, bosses, losses and cumulative statistics remain separate and complete for the run. No per-hit event history is allocated.
- Logistics costs 5/10/15/20/25 research and has a five-purchase limit per run. Display and payment use the same calculation. Other research rates/prices stay unchanged. Crop rotation was not observed to jump multiple levels in mouse/touch tests. In v100, saved progression could restore level 2, after which one legitimate purchase reached 3 (removed in v101); reports record restored levels and every purchase's before/after levels. Research's pointer guard is 1,100ms and secondary/right-button pointers cannot buy.
- Horse training now changes real speed: 152/270/388/506 px per simulated second at levels 0–3 without cavalry. The V10 acceleration floor and V9 continuous input drag had limited trained movement to about 164. Declared speed values, training prices and level caps are unchanged. Idle braking and collision remain active.
- Projectile collisions use an ordered spatial broad phase, with linear fallback for small/dense groups. Exact hit checks, splash/piercing order and newly spawned enemies stay covered. Cosmetic limits: 160 floaters, 120 rings, 100 splats; random draws are preserved. Unchanged DOM status updates are checked at 10Hz, with dirty updates immediate on the next frame. Physics time steps/AI rules are unchanged. These reduce work; long-run device-specific stutter still needs frame data.
- Removed the town research-button tracker and old fast-clear score text; added visible tower strengths alongside footprints. No extra late-wave HP changes were made.

Use `./scripts/check.ps1 -Suite insights` for mouse/touch research, restored levels, logistics, movement, actual damage attribution/boss summons, visible previews and clipboard/fallback tests. `run-log-regression-test.cjs` covers telemetry accounting/memory boundaries and 300 spatial-query comparisons. Frozen references are untouched: explicit comparison adapters allow the requested two logistics results and presentation changes only. The full existing balance/navigation/combat/economy/system/render/UI checks remain required.

## v99 first balance patch

- Tower construction now atomically pays its existing wood/stone cost on every wave. Invalid placement, short balances and stale menus cannot charge or create a tower.
- Crowd additions copy ordinary enemies only; wave 10 has one Siege King while retaining its crowd count.
- Warlord: base HP 800, first summon after 12s, subsequent base interval 9s. Existing interval variation, pack and 15-cycle limit remain.
- Wave 5 spawn intervals are 20% longer after existing crowd tuning. Other prices, growth rates and difficulty modifiers are unchanged.
- `./scripts/check.ps1 -Suite balance` checks 120 transactions, real input, all 20 wave queues and actual Warlord timing/cap/HP on three difficulties, plus completion after all reinforcements die. `balance-v98-fixture.json` is a frozen measured reference. Never regenerate it to hide changes.
- The systems127 comparison explicitly adjusts only construction-cost expectations in seven snapshots: four builds and three subsequent archer maintenance outcomes; the original v92 fixture stays untouched.
- The v91 combat suite explicitly restores historical Warlord content only in its isolated test browser to protect unrelated legacy combat behavior. The balance suite independently tests shipping v99 content. Other fixtures remain unchanged.

## Code layout

- `scripts/tower-defense-town-screen.js`, `scripts/tower-defense-research-screen.js`: one renderer per screen; retained details/locks are private drawing sections.
- `scripts/tower-defense-screen-layouts.js`: the shared cached geometry model used by both rendering and input, with normalized scroll and definition-based invalidation.

- `tower_defense_demo_codex.html`: canvas game, legacy feature adapters, drawing and runtime integration.
- `scripts/tower-defense-content.js`: enemy, tower, upgrade and progression definitions.
- `scripts/tower-defense-state.js`: initial runtime state.
- `scripts/tower-defense-phases.js`: phase transitions.
- `scripts/navigation-geometry.js`: building footprints and distance to an attackable target.
- `scripts/tower-defense-pathing.js`: clearance graph, route following, terrain-safe breach planning and route invalidation.
- `scripts/tower-defense-targeting.js`: enemy target priorities, random target lifetime, ranged/artillery choices and tower priorities.
- `scripts/tower-defense-enemy-combat.js`: one enemy controller with explicit rule precedence, melee/ranged attacks, summoning and cooldowns.
- `scripts/tower-defense-combat.js`: damage, rewards, tower firing and projectile collisions/impacts. Dependencies are passed explicitly; callbacks resolve the latest game handlers.
- `scripts/tower-defense-placement.js`: upper-left footprints, resource checks and cell occupancy shared by preview and construction.
- `scripts/tower-defense-view.js`: map zoom, accessible controls, shortcuts and preference storage.
- `scripts/tower-defense-build-menu.js`: construction categories, live catalog choices, radial menu models, context routing and base menu action dispatch. Adapters keep later building types and research rules live.
- `scripts/tower-defense-input.js`: keyboard, pointer and phase routing, town/research interactions, duplicate-action guards and the listener registry. Feature listeners register at their original positions to preserve capture/bubble order.
- `scripts/tower-defense-resources.js`: shared resource balances, atomic purchases, rewards, refunds and signed production/upkeep changes. The `research` cost maps to `researchResource`, separately from research unlocks.
- `scripts/tower-defense-economy.js`: jobs/recruitment, housing/forecast, separate V11 wave-completion and V79 direct production, food/upkeep/population growth, repair distribution and dawn gold calculation.
- `scripts/tower-defense-research.js`: research access/purchases/effects/progress, gather-rate upgrades and dawn research awards. Historical adapters preserve effect and hook order.
- `scripts/tower-defense-storage.js`: persisted keys, lazy browser storage access, safe raw/JSON operations and progression snapshots/save/load/clear. Existing data formats and keys are unchanged.
- `styles/tower-defense.css`, `graphics/`: styling and assets.
- `arkiv/`: historical versions, not the published game.

The routing bridge is the supported interface between the historical gameplay closures and navigation. The router does not select enemy priorities. It receives the selected target and reaches its attackable boundary. If all walkable routes are closed by buildings, it plans through the terrain-only graph and approaches the first blocking structure to attack it. Destruction rebuilds the live map and invalidates routes.

Movement uses a half-tile navigation lattice, checked segments and exact corner waypoints. Clearance graphs are cached by map version, radius and faction. Moving targets trigger replanning when their position changes sufficiently. A fresh game state also discards old graphs.

## Tests

Production has two distinct bindings: actual wave completion retains the V6-local V11 implementation, while the separately exposed global direct API uses V79. The five retired V6/V9/V10/V66/V69 implementations are removed. The economy suite traces both routes and verifies that replacing the global API cannot change wave completion. Do not conflate the bindings or regenerate fixtures to hide a balance change.

The render suite checks 28 desktop/mobile states against retained v95 foreground controls and layouts, excluding intentionally retired underpainting. It asserts one paint per active screen and shared layout identity; clicks every research card, jobs, info, scrolling and close; rejects clipped-card clicks and stale hit regions. screen-v95-fixtures.json contains original test-only renderer sources. Historical v94 references remain test data, not shipped renderers. TD_SCREENSHOT_DIR saves evidence. Browser plugin unavailable; existing Playwright/Chrome is used.

The active wave-completion V11 body now lives in `TowerDefenseEconomy.createWaveProduction`, with fresh state and explicit dependencies. It is intentionally separate from V79. The 64-case `wave-production-regression-test.cjs` compares it with the frozen v97 body; the original economy194/combat130/systems127 fixtures are unchanged. The old gameplay scenarios use `frozen-gameplay-setup.cjs` only in their test server to retain the original startup/random sequence; real startup is covered independently.

`interface-v98-regression-test.cjs` checks direct start on the forest theme, retained difficulty, all guide text and footer spacing on desktop/mobile, real guide navigation, and every capped knight/tower/village upgrade. Costs and fictitious next improvements become red MAX at the existing cap. Repeatable actions remain repeatable. Gathering research uses red MAX at level 3; unlocked technologies keep their Active status. The cosmetic map selection screen is skipped.

For concise development checks use `./scripts/check.ps1` (quick checks only), or add `-Suite ui`, `systems`, `economy`, `combat`, `runtime`, or `full`. Configure the browser environment below for browser suites. Successful checks print one line each; failed checks retain a complete temporary log. Use targeted suites while editing, then the normal complete checks when publishing. `HANDOFF.md` records the current checkpoint for efficient continuation.

Node.js 24 is used for these checks. No dependencies are needed for the routing suite:

```powershell
node scripts/pathing-regression-test.mjs
```

The browser suite uses Playwright and Chrome. Install Playwright in your preferred development tools directory, or use an existing installation:

```powershell
$env:TD_PLAYWRIGHT_MODULE = 'C:/path/to/node_modules/playwright'
$env:TD_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:TD_SCREENSHOT_DIR = 'C:/path/to/test-evidence'
node scripts/runtime-regression-test.cjs
node scripts/combat-regression-test.cjs
node scripts/ui-regression-test.cjs
node scripts/systems-regression-test.cjs
node scripts/economy-regression-test.cjs
```

Resource, storage and listener behavior also have standalone tests with no browser dependency:

```powershell
node scripts/resources-regression-test.cjs
node scripts/storage-regression-test.cjs
node scripts/input-regression-test.cjs
```

The systems suite compares 127 menu, construction, maintenance, upgrade, research, keyboard and progression scenarios with frozen unchanged v92 references. It additionally verifies progression across a real reload and startup with corrupt or denied storage. References are not regenerated during ordinary tests. Recording requires an explicitly supplied unchanged v92 directory through `TD_SYSTEMS_REFERENCE_ROOT` and `--record`; existing references must remain identical.

New resource transactions should use the shared service. `spend()` checks the complete purchase before changing any balances. `gain()` grants nonnegative rewards, `change()` applies signed deltas, and `set()` preserves existing clamping rules. Invalid amounts and unknown resource names fail explicitly. Keep prices, rounding, production rates and research effects in gameplay definitions/callers.

New storage uses the shared keys and service; do not rename keys or silently discard existing saves. Use safe reads for preferences; retain explicit save-failure feedback for progression. New listeners use the shared input registry and resolve replacement state/current handlers through callbacks. Do not reorder legacy listeners or replace the installed original mousemove/click functions with later wrappers.

`TD_PLAYWRIGHT_MODULE` defaults to the normal `playwright` module. With no `TD_CHROME`, Playwright uses its installed Chromium. Screenshots are optional. The suites serve temporary test-only runtime interfaces; those interfaces are never added to the shipped game. They check the real AI, generated maps, collision, damage, priorities, keyboard startup, adjacent construction, zoom and the parent website score message. They use deterministic randomness and simulated time; they are not exhaustive balance or frame-rate benchmarks.

`combat-v91-fixtures.json` freezes 130 scenarios captured from the game before combat extraction: all ten enemy types, target changes, cooldowns, damage, summoning, all four tower types, priorities, splash/piercing shots and siege impacts. Do not regenerate it to hide differences. Recording requires an explicitly supplied unchanged baseline HTML via `TD_BASELINE_HTML` and `--record`; existing references must stay identical.

## Zoom and scores

Open the game menu (`...`) to find map zoom below the menu actions. `+` / `-` zoom in/out; `0` or the percentage button restores 100%. Range: 50–160%. The preference survives a reload. Camera rendering, grid culling, lighting, picking and the minimap use the same zoom.

The website owns the server leaderboard. The game keeps result/name entry and sends `community-tower-score` to its same-origin parent; it does not save local leaderboard entries. Standalone play gives a clear message to use the website for submission. Browser achievements, research and personal best records remain separate from the removed leaderboard.

## Publication

The surrounding website lives in `Slabartifast/web-page`. This local folder is not itself a Git checkout; `.github-sync` is the checkout used for publication. Keep source edits here and publish the game directory with:

```powershell
./scripts/publish.ps1 -Message 'Describe the completed change'
```

The script runs routing, syntax, standalone system tests and all six browser suites, updates the website checkout without rewriting remote history, copies the game files and the game's test workflow, commits them, and pushes `main`. Configure the browser variables above first. `-SkipBrowserTests` is available only for a revision whose browser suites have already passed. It refuses a dirty publication checkout or unreviewed remote changes to the game. Verify the Pages deployment separately; a successful push alone does not prove that the live page has updated.

See `STATUS.md` for the 10 December 2026 audit and remaining work.

Economy/research regression references freeze 194 scenarios from unchanged v93. Use the economy suite for targeted work. It covers dawn production, housing, jobs, recruitment, repairs, income and all research entries and levels. Recording requires TD_ECONOMY_REFERENCE_ROOT and --record; existing references must remain identical.
