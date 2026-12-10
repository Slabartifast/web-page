# Tower Defense

- The user wants every completed game change published to `Slabartifast/web-page`, branch `main`, under `tower defense/`. Verify the GitHub Pages deployment before reporting publication as complete. Preserve newer remote changes, including the parent site's score integration.
- The editable source is this folder. `.github-sync` is the publication checkout for the larger website, not the main game source. Never publish its other website folders as part of a game change.
- Run `node scripts/pathing-regression-test.mjs` for navigation changes and `node scripts/runtime-regression-test.cjs` for behavior/collision changes. The latter needs Playwright and Chrome; its environment variables are documented in README.md.
- Run `node scripts/combat-regression-test.cjs` to compare combat with the frozen v91 rules. Never regenerate the reference fixtures to conceal a regression. Run `node scripts/ui-regression-test.cjs` for placement, zoom and server score submission.
- Zoom controls belong below the game menu actions. Keep world rendering, picking, grid culling, lighting and minimap bounds consistent at every zoom level.
- The selected tile is always the upper-left footprint tile. Preview, resource checks and actual construction must agree. Research is stored as `researchResource`. Torch must remain in the shared buildables catalog.
- The website owns the leaderboard. Preserve the `community-tower-score` parent message and result entry; do not restore a local leaderboard or write local ranking entries on submission.
- Enemy priorities: raiders target town; wolves pursue the living knight and otherwise town; brutes and packleaders select the closest eligible target; rats retain their random target behavior. Preserve the existing ranged/artillery rules.
- Access the planner through `window.__mountedVillageDefenseRoutingBridge`. Functions inside the historical feature closures are not available to later feature closures. Do not restore a silent straight-line fallback.
- Keep terrain collision separate from live buildings. Only friendlies pass intact gates. Route around structures if possible; breach a blocking structure when the selected target is otherwise sealed off. Never teleport a stalled enemy through obstacles.
- Route geometry, movement collision and attack range must agree. Add completion/attack regressions, not assertions that an enemy merely moved.
