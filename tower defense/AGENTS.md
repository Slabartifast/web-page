# Tower Defense

## Efficient continuation

- Start by reading `HANDOFF.md`, checking publication checkout status/log, and reading only the relevant module. Do not inventory the full HTML again unless the task requires it.
- Prefer one agent by default; use parallel agents only when their separate tasks justify the extra context cost.
- During development run `./scripts/check.ps1 -Suite quick` or the affected `ui`, `systems`, `combat`, or `runtime` suite. It prints summaries and keeps full logs only on failure. Run the full publication checks once after the final code change; do not repeat passed suites without a relevant change or failure.
- Keep progress messages and tool output short. Update `HANDOFF.md` at completed checkpoints so a resumed session can continue without reconstructing the history. Never include credentials there.

## Game invariants

- Town/research rendering lives in `tower-defense-town-screen.js` and `tower-defense-research-screen.js`. Run `./scripts/check.ps1 -Suite render` for pixels, canvas commands, hit regions and real interactions against captured v94 functions in the same browser. Fixtures are test-only; do not rewrite their original bodies to conceal differences. Renderers still populate hit regions/clamp scroll and must retain those effects.
- Rendering still has intentional legacy underpainting. Preserve hook order until a separate consolidation verifies a single screen owner. `node scripts/architecture-audit.cjs` inventories historical layers and candidates; uncalled/test-uncovered code is not automatically dead or safe to delete.

- The user wants every completed game change published to `Slabartifast/web-page`, branch `main`, under `tower defense/`. Verify the GitHub Pages deployment before reporting publication as complete. Preserve newer remote changes, including the parent site's score integration.
- The editable source is this folder. `.github-sync` is the publication checkout for the larger website, not the main game source. Never publish its other website folders as part of a game change.
- Run `node scripts/pathing-regression-test.mjs` for navigation changes and `node scripts/runtime-regression-test.cjs` for behavior/collision changes. The latter needs Playwright and Chrome; its environment variables are documented in README.md.
- Run `node scripts/combat-regression-test.cjs` to compare combat with the frozen v91 rules. Never regenerate the reference fixtures to conceal a regression. Run `node scripts/ui-regression-test.cjs` for placement, zoom and server score submission.
- Run `node scripts/systems-regression-test.cjs` for frozen v92 menu, construction, maintenance, research, input and progression behavior, plus real reload/corrupt/denied storage. Also run the standalone `resources-regression-test.cjs`, `storage-regression-test.cjs` and `input-regression-test.cjs` suites after system changes.
- All resource balances and mutations use the shared resource service, including the `research` to `researchResource` mapping. Never use research unlocks as a numeric balance. Preserve price/rate/rounding rules; purchases must be atomic.
- City economy/research changes require `./scripts/check.ps1 -Suite economy`. Frozen v93 scenarios protect food thresholds, housing, upkeep, jobs/recruitment, repair order/distribution, dawn income, every research entry, repeated levels and end-of-wave research rounding. Preserve historical hook order and late-bound gathering/repair callbacks.
- All browser persistence uses the shared storage service and existing keys/formats. Keep old score blobs only for save compatibility; they must not restore a local leaderboard or block server submissions.
- Register gameplay listeners through the shared input registry at their existing installation positions. Late viewport and feature handlers must resolve dynamically; keep the originally installed native mousemove/click handler identity. Do not reorder capture/bubble callbacks or remove the 1100 ms duplicate-action guard.
- Zoom controls belong below the game menu actions. Keep world rendering, picking, grid culling, lighting and minimap bounds consistent at every zoom level.
- The selected tile is always the upper-left footprint tile. Preview, resource checks and actual construction must agree. Research is stored as `researchResource`. Torch must remain in the shared buildables catalog.
- The website owns the leaderboard. Preserve the `community-tower-score` parent message and result entry; do not restore a local leaderboard or write local ranking entries on submission.
- Enemy priorities: raiders target town; wolves pursue the living knight and otherwise town; brutes and packleaders select the closest eligible target; rats retain their random target behavior. Preserve the existing ranged/artillery rules.
- Access the planner through `window.__mountedVillageDefenseRoutingBridge`. Functions inside the historical feature closures are not available to later feature closures. Do not restore a silent straight-line fallback.
- Keep terrain collision separate from live buildings. Only friendlies pass intact gates. Route around structures if possible; breach a blocking structure when the selected target is otherwise sealed off. Never teleport a stalled enemy through obstacles.
- Route geometry, movement collision and attack range must agree. Add completion/attack regressions, not assertions that an enemy merely moved.
