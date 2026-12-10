# Current checkpoint — v97, 10 December 2026

- Audited six legacy production candidates. Removed five (V6 original, V9, V10, housing V66, wrapper V69): 195 old body lines plus the unused V69 base handle. Kept the required local binding declaration.
- Important correction: V11 is ACTIVE. finishWaveV9 closes over the V6-local applyTownProduction, finally assigned to V11. The global window.applyTownProduction is a separate V79 path, not normal wave production. Both rules preserved. Global assignment is now explicit.
- Targeted check: ./scripts/check.ps1 -Suite economy. All 194 frozen v93 results unchanged; added route tracing and a probe that temporarily makes the global API throw while local wave completion still succeeds. Never regenerate fixtures to hide differences.
- Prior v96 single screen renderers/shared models remain intact; render28/all-card interactions and model cache checks retained. v95/v94/v93 modules and older combat/navigation unchanged.
- The bounded candidate list is fully resolved: five deleted, one active. This does not prove the rest of the game has no dead code. Other historical wrappers, commented layers and scope bridges remain. See STATUS.md for scope/call evidence.
- Full checks: render, economy194, systems127, combat130, engine105, routes29, standalone resources/storage/input/layout and UI. publish.ps1 runs once with concise output.
- Source is this folder; .github-sync publishes game/workflow to Slabartifast/web-page main. Preserve newer website changes; verify Actions/Pages and public v97 before reporting completion.
- Playwright: C:/Users/ojj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright; Chrome: C:/Program Files/Google/Chrome/Application/chrome.exe. Set TD_PLAYWRIGHT_MODULE and TD_CHROME. One agent, relevant reads, targeted tests, one full final check.
