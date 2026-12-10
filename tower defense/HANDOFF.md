# Current checkpoint — v94, 10 December 2026

- v94 extracts active city economy/research into tower-defense-economy.js and tower-defense-research.js. Adapters preserve hook order, current-state callbacks, rates, costs, rounding and persistence.
- New targeted check: ./scripts/check.ps1 -Suite economy; 194 frozen unchanged-v93 scenarios. Never regenerate references to hide regressions. Recording requires TD_ECONOMY_REFERENCE_ROOT pointing to unchanged v93.
- Prior completed work: v93 menus/input/resources/storage; v92 combat/placement/zoom; v91 navigation. Tap guard remains 32px/under 900ms; preview/town guard remains 1100ms. UI tests isolate OS fullscreen; production fullscreen is unchanged.
- Source folder is editable; .github-sync publishes only game/workflow to Slabartifast/web-page, main. Preserve newer website changes. Verify Actions/Pages and live v94 before reporting publication complete.
- Full suite: 194 economy, 127 system, 130 combat, 105 engine scenarios; 29 route tests; standalone resources/storage/input; UI browser tests. publish.ps1 runs all once with concise output.
- Playwright: C:/Users/ojj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright; Chrome: C:/Program Files/Google/Chrome/Application/chrome.exe. Set TD_PLAYWRIGHT_MODULE and TD_CHROME.
- Keep usage low: relevant modules only, one agent, targeted tests during edits, one full final check. No new dependencies.
- Remaining: drawing/UI and inactive historical production layers in HTML; mobile portrait layout and large-wave performance remain separate work.
