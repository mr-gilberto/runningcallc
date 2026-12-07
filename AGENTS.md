# Project instructions

Read `ARCHITECTURE.md` and `SOURCES.md` before changing the training engine.

Keep all calculations in the shared domain modules. Keep seconds per kilometre distinct from seconds per repetition. Never show training-zone letters as the only explanation of a session. Show warm-up, work, recovery, cooldown and total duration without requiring a details click.

Keep goal projections separate from estimates based on a recent performance. Method labels must describe actual behaviour; do not add a method selector whose options only rename the same plan. Cite primary sources and preserve upstream licences.

The user requires buildless HTML/CSS/JavaScript on GitHub Pages. Keep the active frontend native, the domain engine in browser-compatible ES modules and every local URL relative. Do not add React, Vite, bundling or compilation requirements to this frontend. Preserve the existing Sites identity and static publishing integration. Historical API adapters and scaffold tooling are compatibility-only. Do not add databases, accounts or services without a concrete requirement. Run `npm test`, `npm run typecheck` and static/browser checks after relevant changes. `npm run build` only copies the optional Sites package; GitHub Pages needs no build.
