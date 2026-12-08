# The Hollow Crypt v0.6.3 — release candidate

Not published. Stable main: 7eae23b0e2b4f3c4ee4181c9635469e6f44ecc28. Accepted QA preview: 43208554a9e1ca1206138e0821213ce58e09d73c.

## Release notes
- Five distinct dungeon bosses, 25 attacks, phase mechanics, boss HUDs and procedural portraits.
- Mandatory dungeon clearance, sealed arenas, locked combat and victory reopening.
- Boss Bestiary research, shared across classes, with schema 2 migration.
- Dynamic water, chain tether, vulnerability and combat effects.
- Stationary auto-attacks on destructibles; enemy priority retained.
- Fog rendering fixes, full arena illumination and camera fit during locked combat; discovered sealed gate red minimap marker and one-time opening notice.

## QA
User-reported iPhone retests: HC-063-001 6/6; HC-063-002–005 15/15 (fog 4, gate 4, arena 7). All passed. Sixteen automated suites: 18,408 assertions passed using mocked DOM/canvas. Dedicated legacy save/class roundtrip: 15 assertions. No real production-origin upgrade or rollback browser test performed. Preview save is intentionally isolated; no automatic transfer to production.

## Release procedure (requires explicit approval)
Verify main still at stable SHA; compare candidate against main; publish candidate atomically to main; verify GitHub Pages deployment, version.json, manifest, service worker, existing save and offline reload on iPhone. Do not clear site data.

## Rollback
If critical defects occur, restore the stable tree from 7eae23b0e2b4f3c4ee4181c9635469e6f44ecc28 in a new main commit (no force push). Verify Pages deployment and service worker cache refresh. Save data is not rolled back by code rollback; v0.6.2 may discard new boss research when saving, so preserve a backup of the production localStorage value before rollback where possible. Do not delete browser storage. Verify actual device behavior before declaring rollback complete.
