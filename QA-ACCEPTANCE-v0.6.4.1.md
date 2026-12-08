# v0.6.4.1 QA acceptance — 2026-12-08

Accepted QA commit: 7943d9fdf4ff9a1b4a05cd34945dac4135687915
QA workflow: 48171293009 (28/28 suites passed; 140 new combat assertions).
Manual iPhone QA: 41/41 passed, 0 failed, 0 untested. No additional observations.

| Category | Passed |
|---|---:|
| Version and save compatibility | 4/4 |
| Weapon-dependent combat | 7/7 |
| Warrior | 4/4 |
| Rogue | 5/5 |
| Mage | 5/5 |
| Dungeon and boss encounters | 8/8 |
| Performance and interface | 8/8 |

All seven weapon profiles, all three class resources and actions, five bosses, survival, save persistence, gate collision, reward integrity, pause behavior, controls and observed performance accepted by tester. No new numerical FPS measurements supplied.

## Defects
HC-064-001: slow resource generation, high priority. Resolved with 1 point per second during active gameplay, existing action gains retained, ready indicator added. All three regeneration checks and difficulty acceptance passed. Closed. No additional defects reported.

## Production release gate
Production remains v0.6.3.1 at e76f7120ed241b742c2425b8b9fde6fb5d8181bb. Candidate built from tested development commit 1d004d5641cd989e03214008c5bb4f9f171eee5b with production save key, no QA overlay, version and cache updated. Require final production candidate regression and explicit user approval before merging or deploying. Preserve stable commit for rollback. After approval verify published version.json and update/save behavior. No production publication authorized by QA submission.
