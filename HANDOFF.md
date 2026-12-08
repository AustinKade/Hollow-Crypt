# Hollow Crypt development handoff

Updated 2026-12-08.

## Status
- QA branch: `preview/v0.6.3`; tested source commit `01bb3ffaa54a1f64b0d0589e57f4beda4100b6c3`.
- HC-063-006: resolved in manual iPhone QA (19/19 checks, approximately 33 FPS ±1 on all five boss arenas). Formal tracker location not yet identified.
- Historical automated results reported in prior session: 19 suites, 20,858 regression assertions and 1,215 dedicated performance assertions passed. Not rerun in current session.
- Production merge and deployment are NOT authorized.

## Release requirements
- Preserve production localStorage key `hollowCryptStandalone`; QA uses `hollowCryptPreview063`. Do not migrate or overwrite QA saves.
- Remove QA banner and FPS instrumentation from production candidate, including per-frame calculations; retain diagnostics in QA preview.
- Verify save schema compatibility and service worker cache behavior.
- QA branch was six commits ahead and one behind main before this documentation commit. Review divergence before any future authorized integration.

## Testing
Self-contained `index.html` with Node.js regression scripts; no root package.json found. Run `node tests/stage5b-arena-view.cjs`, `node tests/hotfix-0631.cjs`, `node tests/hotfix-0631-arena-cache.cjs` and all other recovered tests. Full inventory and fresh execution remain pending.

## Release notes (candidate)
Static arena graphics caching, optimized water/fog/minimap rendering, reduced arena drawing operations and resolved observed iPhone arena slowdown. Arena dimensions, illumination, combat and existing QA saves passed manual checks. Production save compatibility remains pending.

## Next steps
Recover full test inventory and executable checkout; locate issue tracker; prepare isolated production candidate; rerun all tests and verify save compatibility. Do not modify main or deploy production without explicit authorization.

## Release candidate verification update — 2026-12-08
- Branch `release/v0.6.3.1`: production diagnostics removed, production save key restored.
- GitHub Actions run 48157436315 passed all 20 scripts (20,884 reported checks, including 41 save checks), production configuration and syntax checks. Tests use mocked DOM/canvas and synthetic saves.
- Recovered missing `tests/stage5c-save.cjs` and prior release record from main. Reconstructed issue tracker records HC-063-001–006 accepted.
- Main observed at `8f01dba3398e5375790758db8239ed69a3a6a6f2`; actual deployed version/hosting configuration not independently confirmed. Before publication verify current hosting target and rollback baseline; preserve production saves. Actual production-origin upgrade, service worker/offline reload and iPhone smoke test remain unperformed.
- No merge or production deployment authorized. GitHub Actions workflow is test-only, scoped to release branch pushes.

## Production acceptance — 2026-12-08
- Published production source: `e76f7120ed241b742c2425b8b9fde6fb5d8181bb` (main), merged from reconciled candidate `30ff2bdc5d1cf3bfef709c228a5e10e0a69b0119` after run 48158848428 passed 20/20 suites (20,884 reported checks).
- Owner confirmed live v0.6.3.1 and passed all 35/35 production iPhone smoke checks, zero failures: deployment 5/5, save compatibility 7/7, dungeon performance 5/5, arena performance 7/7, graphics/mechanics 6/6, PWA/stability 5/5.
- Owner observation: Everything is still running as intended and all the wrinkles ironed out.
- HC-063-006 production accepted. QA and rollback branches retained. No additional gameplay changes required for this milestone. Actual deployment confirmation is based on owner device QA; no independent Pages deployment record was obtained.
- Next milestone not yet selected. Keep main stable until separately authorized. This acceptance update is documentation on the release branch only.
