# Hollow Crypt — Art Foundation

Build target: **v0.6.6-art.1**

Scope: first character-art integration into the playable game
Status: implementation reference; verification and deployment results are recorded separately below.

## Purpose and implemented scope

This stage brings the existing Warrior art prototype into the game's character-rendering path. It establishes an adapter that can accept additional character assets while the game's combat and movement systems continue to own player state.

- Warrior **Sword** and **Axe** assets are available to the presentation adapter. An unequipped Warrior uses the Sword visual fallback selected by `equippedArtWeapon()`.
- Directional poses receive procedural movement and combat-presentation inputs from the running game.
- Unsupported combinations, including Rogue, Mage, and Warrior weapons without an art entry, retain the existing character renderer.
- Settings provides **Character visuals → Visual style → Art foundation / Classic**, with a loading or fallback message. The selection lasts for the current session.
- The service-worker file list includes the art renderer and both atlases alongside the game assets.

This is the first in-game use of the prototype's assets. It does not establish a new art direction or change the approved world and lore.

## Source and provenance

The source is pinned to [`preview/art-prototype` commit `9a406187b8a7d229ecbbe43f18d18c4db97b1873`](https://github.com/AustinKade/Hollow-Crypt/blob/9a406187b8a7d229ecbbe43f18d18c4db97b1873/art-preview.html), specifically `art-preview.html` declarations `ART.sword` and `ART.axe`. Their image bytes are extracted into:

- `assets/art-foundation/warrior-sword.webp`
- `assets/art-foundation/warrior-axe.webp`

The source assets are reused byte-for-byte. Exact dimensions, hashes, directional crops, and anchor information belong in [the asset provenance reference](assets/art-foundation/README.md) and the manifest in `art-renderer.js`. Those records are the source of truth for asset geometry; this document does not duplicate them.

The separate [private art lab](https://hollow-crypt-art-lab.reedyplum256.chatgpt.site) remains the reference for the prototype. A playable art-foundation preview has its own deployment record and should be identified by its exact tested build.

## Integration architecture

`art-renderer.js` exposes the presentation interface through `globalThis.HollowCryptArt`. The main game uses its `load()`, `status()`, and `drawHero(context, actor)` methods. The adapter is called from the existing character rendering path rather than replacing world simulation.

| Integration point | Responsibility |
|---|---|
| `equippedArtWeapon()` | Resolve the equipped weapon family from the existing equipment data; select the default Warrior Sword visual when no weapon is equipped. |
| `preloadArt()` | Start asset loading, refresh status, and handle loading failures. |
| `artStatusText()` / `refreshArtStatus()` | Explain whether art is loading, ready, disabled, or unavailable. |
| `artSettingsUI()` / `wireArtSettings()` | Render and connect the session-scoped visual-style control. |
| `drawArtHero(context, actor)` | Pass the existing world position, class, weapon, facing, movement, time, attack progress, guard, and invulnerability state to the art renderer. |
| `sprite(e, hero)` | Use the art result only when `drawArtHero()` returns `true`; otherwise draw the existing character sprite. Enemy rendering continues through its existing paths. |

The adapter reads current gameplay state. It does not calculate attacks, spend resources, choose targets, move the character, change collision, or award progression. The existing render ordering still determines how the player overlaps enemies and the world.

Asset loading and drawing failures select the classic path. The renderer returns `false` after a drawing failure so the classic sprite can be drawn. An unexpected exception that reaches the game adapter disables that adapter for the session and updates its status. Loading-state fallback is important on slower connections: the player must remain visible and controllable while an atlas is unavailable.

### Extension point

Additional art should be registered inside the art renderer with explicit class/weapon support and documented crops and anchors. Keep the `drawHero()` success/fallback contract and the main game's authoritative coordinates. Separate authored animation frames can later replace the pose transforms without moving damage, cooldowns, collision, or save logic into the renderer.

Every additional class or weapon needs its own readable directional set and a verified fallback. Do not reuse a Sword or Axe silhouette for an unsupported weapon merely to avoid the fallback path.

## Known limitations

- **Warrior Sword and Axe only.** This is not a complete class or equipment-art migration.
- **Directional poses with procedural movement effects.** These are not complete authored idle, walk, attack, guard, hit, and death animation cycles.
- **Original world geometry, camera, collision, and enemy visuals remain.** The character art does not turn the game into an isometric projection. A future projection change would need a separate world/input/occlusion design.
- The camp character model and other interface artwork are not the target of this combat-sprite integration.
- Attack presentation derives from existing effect state; it is not a new combat animation state machine and must not be treated as the authority for hit timing.
- The Classic/Art choice is intentionally session-scoped in this stage. It is not a new save-format preference.
- Asset and fallback code being present is not evidence of successful iPhone rendering, offline installation, or unchanged device performance. Those require the checks below on the candidate build.

## Focused iPhone QA checklist

**Results are unrecorded here.** Run on the isolated candidate preview, record device/iOS/browser, exact build, and whether testing in Safari or a home-screen installation. Use a test save or an explicitly exported copy of a real save. Do not clear production site data.

- [ ] **Load and fallback:** open the candidate, enter a dungeon as Warrior, and verify that the character remains visible while art loads. Check the Settings status after loading.
- [ ] **Sword directions:** move and stop in each supported direction with the default or equipped Sword. Check facing, size, feet/ground alignment, and movement transitions.
- [ ] **Axe directions:** equip an Axe and repeat. Confirm the displayed weapon changes and that equipment switching does not leave a stale Sword pose.
- [ ] **Combat readability:** use basic attacks, a special, Guard, and movement near an enemy. Check that the pose remains readable alongside the existing attack cues and that visual movement does not suggest a different hit position.
- [ ] **Damage feedback:** take a controlled hit and check that invulnerability feedback remains visible without leaving the character permanently transparent or invisible.
- [ ] **Unsupported combinations:** select Rogue, Mage, and a Warrior weapon without a matching art entry. Confirm that the classic character remains visible and playable.
- [ ] **Visual-style control:** switch between Art foundation and Classic at camp, then re-enter combat. Verify immediate, understandable status and the documented reset on a new session.
- [ ] **World overlap:** pass walls, doors, scenery, enemies, and floor edges. Check visual anchoring and overlap while confirming the original collision boundaries remain readable.
- [ ] **Floor and boss scenes:** sample each existing floor and its boss arena. Confirm that the larger character silhouette does not obscure essential telegraphs, health information, or touch controls.
- [ ] **Responsiveness:** compare a matched encounter in Art and Classic on the same device and settings. Record any added stutter, delayed touch response, or visual instability; do not infer an iPhone pass from a desktop browser result.
- [ ] **Lifecycle:** pause, background, resume, and return to camp. Check for stuck movement effects, incorrect facing, missing art, or a jump in presentation after resuming.
- [ ] **Saved state and updates:** export/reload the test save and verify class, gear, progression, and recovery controls. On an installed candidate, check the new asset cache and an offline reopen after a successful online load; an unavailable update manifest must fail gracefully.

If missing-asset behavior is tested through developer tools, record it as a separate controlled browser check. Do not deliberately corrupt a player's save or production cache to simulate it.

## Verification and deployment record

Recorded for the first integration candidate; physical-device acceptance remains separate:

| Item | Result / evidence |
|---|---|
| Candidate branch and build | `dev/art-foundation` · `0.6.6-art.1`, based on narrative/save foundation `36fcd92ca9910d9355ca48b155d6e08a501d66df` |
| Automated checks | All 31 existing suites passed locally (14.17 seconds). New art suite passed 402 assertions in 15 scenarios; 32 suites total. |
| Browser graphics and interaction check | Managed preview in cloud Chrome: boot, ready asset status, Art/Classic selection, real Floor 1 entry, directional Warrior rendering after movement, and pause verified. Application errors were not observed in the inspected console; browser-extension metadata errors were separate. This is not an iPhone performance result. |
| Private preview target | https://hollow-crypt-art-foundation.reedyplum256.chatgpt.site — publication status and deployment identifier are recorded by Sites. |
| iPhone acceptance | Not yet recorded |
| Remaining limitations | Only Sword/Axe Warrior poses migrated; complete animation, other characters, scenery migration, and iPhone acceptance remain. |

## Next logical migration stage

Complete the Warrior's supported weapon silhouettes and author a coherent set of directional animation states, using this adapter as the boundary with gameplay. Validate size, anchors, telegraphs, and mobile performance before expanding the same pattern to Rogue and Mage. Environment and enemy-art migration should follow a separate, explicit scope so the visual expansion can be evaluated without silently changing the camera or world rules.
