# Oles Superfun Tower Defense

Open `tower_defense_demo_codex.html` locally, or serve this folder with any static HTTP server.

Published game: https://slabartifast.github.io/web-page/tower%20defense/tower_defense_demo_codex.html

## Code layout

- `tower_defense_demo_codex.html`: canvas game, legacy feature layers, UI and runtime integration.
- `scripts/tower-defense-content.js`: enemy, tower, upgrade and progression definitions.
- `scripts/tower-defense-state.js`: initial runtime state.
- `scripts/tower-defense-phases.js`: phase transitions.
- `scripts/navigation-geometry.js`: building footprints and distance to an attackable target.
- `scripts/tower-defense-pathing.js`: clearance graph, route following, terrain-safe breach planning and route invalidation.
- `styles/tower-defense.css`, `graphics/`: styling and assets.
- `arkiv/`: historical versions, not the published game.

The routing bridge is the supported interface between the historical gameplay closures and navigation. The router does not select enemy priorities. It receives the selected target and reaches its attackable boundary. If all walkable routes are closed by buildings, it plans through the terrain-only graph and approaches the first blocking structure to attack it. Destruction rebuilds the live map and invalidates routes.

Movement uses a half-tile navigation lattice, checked segments and exact corner waypoints. Clearance graphs are cached by map version, radius and faction. Moving targets trigger replanning when their position changes sufficiently. A fresh game state also discards old graphs.

## Tests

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
```

`TD_PLAYWRIGHT_MODULE` defaults to the normal `playwright` module. With no `TD_CHROME`, Playwright uses its installed Chromium. Screenshots are optional. The suite serves a temporary test-only runtime interface; that interface is never added to the shipped game. It checks the real AI, generated maps, collision, structure damage, priorities, and keyboard startup. It uses deterministic randomness and simulated time; it is not an exhaustive balance or frame-rate benchmark.

## Publication

The surrounding website lives in `Slabartifast/web-page`. This local folder is not itself a Git checkout; `.github-sync` is the checkout used for publication. Keep source edits here and publish the game directory with:

```powershell
./scripts/publish.ps1 -Message 'Describe the completed change'
```

The script runs the routing and syntax checks, updates the website checkout without rewriting remote history, copies the game files and the game's test workflow, commits them, and pushes `main`. It refuses a dirty publication checkout or unreviewed remote changes to the game. Browser validation should also be run before publishing behavior changes. Verify the Pages deployment separately; a successful push alone does not prove that the live page has updated.

See `STATUS.md` for the 10 December 2026 audit and remaining work.
