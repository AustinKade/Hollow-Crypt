# Hollow Crypt — isolated Warrior QA 1

Source: v0.6.6-art.3-dev.9, commit 24b3920fceef38a9ed40b5e28664d076fce88d0b. Generated QA version: v0.6.6-art.3-warrior-qa.1. This branch builds a standalone one-file derivative. Original index.html, art assets, renderer, production manifest and production service worker are unchanged. Do not merge or deploy this test package to production.

## Open the test build

Download the workflow artifact hollow-crypt-warrior-qa-1 and extract it. Open index.html in a desktop browser, or serve the extracted folder from a local HTTP server/private test host. All twelve active art atlases are embedded. No external requests or installation are needed by the game. On iPhone, the Files/Quick Look preview may not execute JavaScript; use an HTTP(S) browser-served copy of the file instead. The GitHub artifact is not a live hosted preview. Browser test output and a browser screenshot are included if verification passes.

For local serving on a trusted computer: in the extracted directory run python -m http.server 8000 --bind 127.0.0.1 and open http://127.0.0.1:8000/. To test on a phone, serve from a trusted LAN interface and use the computer's LAN address; avoid exposing the server to the internet. Existing game deployments are not changed.

## QA-only behavior

- Fresh memory-only save with key hollowCryptWarriorQA066Art3. No access to browser localStorage, production backups or production service workers. Reload resets the test; save import/export is disabled. No real progression is carried forward.
- Sword, Axe, Mace quick-select in camp, with the same level-12 Rare test weapon affixes (+20 Damage, +80 Health, +8 Armor). The actual weapon-specific multipliers and abilities remain intact; these test affixes are not production balance.
- All five floors unlocked. Direct boss entry skips clearance, places the player safely just inside the arena through the actual gate logic, and does not award kills or clearance loot. Original boss stats and encounter logic remain in use. Start at 100 Resolve for Guard tests. Pause > Leave test (QA) exits a locked arena without requiring victory.
- Stable floor seed per floor for easier comparisons (12345 + 100 × floor, subject to ordinary validation). The QA overlay reports the recent average rendered frame interval, estimated FPS, p95 frame interval and mean draw time over up to 120 samples. These are local measurements, not a guaranteed FPS target or benchmark. Pauses and gaps reset the window. Overlay is optional.
- Camp > Inspect sprite frames steps through the actual loaded atlas poses by weapon, state, direction and numbered frame. The live readout reports the requested pose and atlas index when available. A failed or missing asset retains the existing fallback. Inspecting poses does not change the combat state.

## iPhone retest

Use Art foundation in Settings. Choose each weapon and inspect all eight directions. For each of five floors, enter the dungeon and walk/strike/Guard/take damage; repeat in its actual boss arena. Enable diagnostics and observe sustained performance, then disable it to verify responsive controls. Compare against Classic visuals if necessary. Test pause/resume, orientation change, and safe QA exit. Observe frame skips, incorrect facing, sliding feet, visible equipment changes, and duplicated weapon silhouettes. For a duplicate, report weapon, floor/arena, direction, state and atlas index if visible, or a screenshot of the inspector. The earlier duplicate-mace report remains open: automated one-draw tests do not establish semantic pixel correctness.

Use the physical iPhone to accept visual continuity and sustained performance. Desktop Chromium smoke checks only verify executable packaging and basic behavior; they cannot certify Safari or device performance. Test shortcuts and test items do not imply approved gameplay changes.
