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
