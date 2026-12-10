# Current checkpoint — v93, 10 December 2026

- Complete: building menus and core input extracted; shared resources and backward-compatible storage/progression services. HTML reduced by 827 lines. Runtime and combat rules retained.
- Baseline publication: `c911e1b`. Local folder is editable source; `.github-sync` publishes only the game and its workflow to `Slabartifast/web-page`, main. Later unrelated website changes must be preserved.
- Tests: 127 frozen v92 system scenarios; 130 frozen v91 combat scenarios; 105 engine scenarios; 29 routing tests; storage/resource/input and UI suites. Fixtures must never be rewritten to hide changes.
- Final follow-up: restore original synthetic-tap boundary (32px, strictly under 900ms) and cached action-button lookup. UI viewport tests stub OS fullscreen to avoid asynchronous resizing; production fullscreen is unchanged.
- Tools: existing Playwright at `C:/Users/ojj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright`; Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`. Use `TD_PLAYWRIGHT_MODULE` and `TD_CHROME` environment variables.
- Efficient checks: `./scripts/check.ps1 -Suite quick` or the affected suite; publish with `./scripts/publish.ps1 -Message '...'` once ready. Verify latest GitHub Actions and Pages before reporting completion.
- Remaining architecture: some drawing, production/research effects and historical adapters remain in HTML. Mobile portrait layout and large-wave performance remain separate work.
