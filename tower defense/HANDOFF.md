# Current checkpoint — v95, 10 December 2026

- v95 extracts town/research drawing/layout/hit regions into tower-defense-town-screen.js and tower-defense-research-screen.js. Preserve adapter order and current-state/helper callbacks. Renderers still update click regions and scroll limits.
- Targeted check: ./scripts/check.ps1 -Suite render. 28 desktop/mobile states compare identical pixels, Canvas commands, hit regions and balances with original v94 functions in the same browser. Job/research/scroll/close clicks are tested. References are test-only; do not rewrite original bodies to hide differences.
- Active layering remains: town V11 underneath V66 plus V75 locks; research V33, V64, V65 all run. These are active underpainting, not dead code. Next step: one renderer/layout owner per screen before removing old chains.
- node scripts/architecture-audit.cjs: HTML ~24.3k lines, 42 historical installers, 305 overrides/150 targets, 60 hooks, six scope bridges. Twelve inspected legacy candidates total 714 lines; complete dead-code total is unknown. See STATUS.md for evidence/limits and call diagram.
- Prior modules: v94 economy/research; v93 menus/input/resources/storage; v92 combat/placement/zoom; v91 navigation. Rules, storage formats, priorities and guards remain unchanged.
- Source is this folder; .github-sync publishes only game/workflow to Slabartifast/web-page main. Preserve newer website changes; verify Actions/Pages and live v95 before declaring publication complete.
- Full checks: render28, economy194, systems127, combat130, engine105, routes29, standalone resource/storage/input and UI. publish.ps1 runs all once with concise output.
- Playwright: C:/Users/ojj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright; Chrome: C:/Program Files/Google/Chrome/Application/chrome.exe. Set TD_PLAYWRIGHT_MODULE and TD_CHROME. One agent; targeted tests during edits; one full final check.
