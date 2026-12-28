# Hollow Crypt — Art Foundation

Build target: **v0.6.6-art.2**

Scope: Warrior Sword animation on the playable art foundation
Status: implementation reference; verification and deployment results are recorded separately below.

## Purpose and implemented scope

This stage adds authored Warrior Sword frames to the real dungeon game. The presentation adapter consumes movement and combat events while the existing game continues to own player position, damage, cooldowns, and saves.

- Warrior **Sword** and **Axe** assets are available to the presentation adapter. An unequipped Warrior uses the Sword visual fallback selected by `equippedArtWeapon()`.
- Sword walking and basic attacks use four separate frames for each of eight directions. Guard and hit feedback each use one authored pose per direction.
- Axe keeps its accepted eight directional poses and procedural presentation. Full Axe animation and other classes are later milestones.
- Unsupported combinations, including Rogue, Mage, and Warrior weapons without an art entry, retain the existing character renderer.
- Settings provides **Character visuals → Visual style → Art foundation / Classic**, with a loading or fallback message. The selection lasts for the current session.
- The service worker caches the game core first, then attempts each optional art asset independently. One missing art file does not prevent core installation.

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

The adapter reads gameplay state and records presentation-only movement/action events. It does not calculate attacks, spend resources, choose targets, move the character, change collision, or award progression. The existing render ordering still determines how the player overlaps enemies and the world.

Asset loading and drawing failures select the classic path. The renderer returns `false` after a drawing failure so the classic sprite can be drawn. An unexpected exception that reaches the game adapter disables that adapter for the session and updates its status. Loading-state fallback is important on slower connections: the player must remain visible and controllable while an atlas is unavailable.

### Extension point

Additional art should be registered inside the art renderer with explicit class/weapon support and documented crops and anchors. Keep the `drawHero()` success/fallback contract and the main game's authoritative coordinates. Authored Sword clips are described in `art-animation-manifest.js`. Each clip uses a constant body scale and reviewed per-frame ground anchors. Adding a clip does not move damage, cooldowns, collision, or save logic into the renderer.

Every additional class or weapon needs its own readable directional set and a verified fallback. Do not reuse a Sword or Axe silhouette for an unsupported weapon merely to avoid the fallback path.

## Known limitations

- **Warrior Sword and Axe only.** This is not a complete class or equipment-art migration.
- **First Sword animation pass.** Walk and basic slash have four frames per direction; Guard and recoil have one pose per direction. Idle remains a directional pose. Separate death, idle breathing, and special-attack body cycles are not implemented.
- Generated artwork has been inspected for direction, silhouette, alpha, and anchors. It remains prototype-quality art: cape, face, and stride continuity still warrant human polish.
- **Original world geometry, camera, collision, and enemy visuals remain.** The character art does not turn the game into an isometric projection. A future projection change would need a separate world/input/occlusion design.
- The camp character model and other interface artwork are not the target of this combat-sprite integration.
- Attack presentation starts from a committed basic-attack event. The first frame depicts contact/recovery because the existing game applies melee damage immediately. Spin, Bash, and Earth retain their existing effects; this pass does not give those actions separate body-animation clips.
- The Classic/Art choice is intentionally session-scoped in this stage. It is not a new save-format preference.
- Asset and fallback code being present is not evidence of successful iPhone rendering, offline installation, or unchanged device performance. Those require the checks below on the candidate build.

## Focused iPhone QA checklist

**The user reported that art.1 worked well. The new art.2 animation-specific device checks remain open.** Run on the isolated candidate preview, record device/iOS/browser, exact build, and whether testing in Safari or a home-screen installation. Use a test save or an explicitly exported copy of a real save. Do not clear production site data.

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
| Initial art.1 user playtest | User reported “Alright works great!”; this is positive initial playtest feedback, not a full device performance or all-floor certification. |
| Remaining limitations | Only Sword/Axe Warrior poses migrated; complete animation, other characters, scenery migration, and iPhone acceptance remain. |

## Animation event contract

`actor.animation` contains `{state, phase, facing}`. Frame selection is stateless in the renderer. The main game records presentation state separately from save data.

- Walking phase advances with actual controlled movement after collision and bounds, once per simulation step. A full cycle covers 40 world units; moving against a wall does not animate a stride. Enemy knockback is not counted as walking.
- Every accepted basic melee/prop attack records its own start time and facing. The visual sequence lasts 0.26 simulation seconds and restarts on each new attack. It never delays damage or input.
- The three actual HP-deduction paths record recoil only when damage is positive. Dodges and full absorption do not produce a false hit pose. Recoil lasts 0.16 simulation seconds.
- State priority is hit, attack, Guard, walk, idle. Movement and attacks remain mechanically available regardless of the chosen visual state.
- Paused simulation freezes clip progress. A new run, floor reposition, or class/weapon change clears stale visual events.
- Missing optional clips fall back to an available weapon pose; unavailable weapon artwork falls back to the original character renderer. Asset readiness is independent per file.

## Art.2 verification record

| Check | Result |
|---|---|
| Local gameplay regression | All 31 legacy suites passed after the simulation hooks were added. |
| Animation and fallback checks | Animation: 12 scenarios / 1,160 assertions. Foundation: 15 scenarios / 408 assertions. Together with legacy suites: 33 suites. |
| Browser observation | Cloud Chrome loaded v0.6.6-art.2, reported all animations ready, entered the real Floor 1, and displayed a Sword prop-strike sequence and north/east movement with clean sprite transparency. Direction changes and pause were checked. No application error was present in the inspected logs; extension metadata errors were separate. |
| Device acceptance | Physical iPhone frame pacing, touch feel, all directions in sustained combat, and art continuity are still open. The browser observation is not a performance benchmark. |
| Asset cost | Five atlases total 4,660,988 bytes compressed, approximately 30 MiB decoded RGBA before browser overhead. |
| Delivery | Same isolated art-foundation branch, draft PR, and owner-private Site. Remote commit, CI, and deployment identifiers are recorded in the publication receipt. |

## Next logical migration stage

Complete the Warrior's supported weapon silhouettes and author a coherent set of directional animation states, using this adapter as the boundary with gameplay. Validate size, anchors, telegraphs, and mobile performance before expanding the same pattern to Rogue and Mage. Environment and enemy-art migration should follow a separate, explicit scope so the visual expansion can be evaluated without silently changing the camera or world rules.


## Art.3-dev.1 — Selected-weapon asset residency

This preparatory build limits decoded image references owned by the renderer to the active supported weapon. Sword loads its base pose and three optional animation sheets; Axe loads its base pose alone. Classic, Rogue, Mage, and unsupported Warrior weapons request no art. Changing equipment or class in camp, toggling Classic, and entering a run synchronize the selected group. A pending request is settled and detached when its group is released; late callbacks cannot repopulate a released image. Missing clips continue to use the appropriate standing pose or classic fallback.

The old load() method remains an explicit all-atlas diagnostic for tests; gameplay calls selectWeapon(). status() reports the current requested count, ready count, selected group and estimated raw RGBA bytes for the selected and resident assets. These are estimates from dimensions, not a measurement of device RAM. The browser may retain decoded/cache data internally after the renderer drops references. Service-worker offline precaching remains independent from Image decoding.

No art pixels or gameplay/save rules are modified in this step. No new Axe/Mace animations, browser benchmark, or physical iPhone test is claimed. The prior private preview remains art.2 until this candidate is deployed and checked. Subsequent work adds new weapon frames, then other classes using this loading boundary.


## Art.3-dev.2 — Independent weapon clips and Axe pose motion

The renderer now validates and registers separate Sword and Axe clip descriptors, each with its own walk/attack/reactions sheet. Assets must use their own weapon-local IDs and relative paths; malformed crops, duplicate source indices, mismatched direction rows, and cross-weapon references are rejected without disabling the other weapon. Walk and attack can contain 2–8 reviewed frames per direction; Guard and hit can contain 1–4. The selected weapon loader requests only its own registered assets.

The shipped Axe still uses its existing directional pose atlas. It now has deterministic distance-driven walking motion (44 logical units per cycle), a 0.38-second contact/follow-through/recovery transform, a modest Guard lean and a 0.18-second hit recoil. These are **procedural pose transformations**, not new walking or axe-swing sprite frames. The Sword keeps its authored animation and original timings. The 0.38-second visual interval does not delay damage, change hitboxes or change attack cooldowns. A new accepted attack restarts the visual and locks its own facing. Mace has a provisional visual timing profile only; it remains classic until its base art exists.

To register future authored Axe art, add reviewed descriptors named AxeWalk, AxeAttack and AxeReactions to art-animation-manifest.js (following the existing Sword schema), using assets/art-foundation/warrior-axe-walk.png or .webp, warrior-axe-attack.png or .webp, and warrior-axe-reactions.png or .webp. Each clip must supply eight distinct direction rows, validated crop rectangles, reviewed ground anchors and a constant reference height. Add the exact files to the optional service-worker cache and extend physical-asset tests. Synthetic clip fixtures test the renderer contract only; they are not production artwork. No new sprite images have been published in this commit.

All changes remain in the isolated art branch; device QA and private publication are separate.


## Approved roster expansion

The Rogue gains a Bow (ranged physical precision) and the Mage gains a Grimoire (primary runic casting, distinct from the off-hand Spellbook). Each class now has three planned primary weapon families. The [nine-weapon expansion specification](DESIGN-WEAPON-EXPANSION.md) records the approved roster, art sequence, compatibility hazards and provisional implementation gates. Existing numeric weapon bases must be normalized without reinterpreting old equipment before new families are introduced. This is a design-only addition; the current art.3-dev.2 runtime and publication are unchanged.


## Art.3-dev.3 — Axe authored walking candidate

Generated a four-frame, eight-direction Axe walk sheet; inspected its 32 cell silhouettes and transparent composite. Repacked to 448 × 928 WebP (124,508 bytes, 1,662,976 raw RGBA bytes) with constant body scale and per-frame boot anchors estimated from the original image. The actual asset is registered as AxeWalk and selected only with Axe; the earlier pose-based combat fallback remains. All source frame geometry and provenance are recorded in assets/art-foundation/axe-walk-review.json. This is candidate artwork: the bulkier armor and beard differ slightly from the earlier pose, and gait, anchor alignment across idle/move transitions, and sustained iPhone frame pacing still need review. Two attempted attack-sheet generations produced design boards instead and were excluded. No authored Axe attacks/Guard/recoil or Mace assets are claimed. Publication remains separate.


## Art.3-dev.4 — Approved double-sided broadaxe revision

Replaces both the earlier Axe base atlas and authored walk candidate with artwork derived from the user's visually approved 32-frame double-sided broadaxe sheet. All eight direction rows contain complete dominant figure silhouettes without strong-alpha cell-edge contact. Packed at half source resolution with a common 102-pixel body reference height and a row-level ground baseline, with horizontal anchors estimated from the torso rather than weapon extents. The 32-frame walk atlas is 448 × 928 (168,366 bytes) and the matching eight-pose base atlas is 448 × 232 (41,464 bytes). The latter uses low-stride frames from the same sheet as temporary ready poses, not separately authored standing art. Together they require approximately 1.98 MiB of raw RGBA storage when referenced by the renderer, versus approximately 7.59 MiB for the prior Axe group. Browser memory is not measured by these estimates.

The canonical visual target is a heavy double-sided broadaxe with paired broad crescent steel blades, fixed central socket, dark wooden shaft and consistent proportions. The approved generated sheet retains minor detail variation and perspective-dependent occlusion; exact frame-to-frame geometric identity is not claimed. Attack, Guard and recoil remain procedural transformations of the matching base poses. The earlier inconsistent attack candidate is not included. Save format, weapon behavior, damage timing, cooldowns and existing Sword artwork are unchanged. Mace artwork, separately authored Axe combat/standing poses, device QA and private deployment remain open. Future equipment skins should use an independently reusable weapon asset or rig rather than independently redrawing its silhouette in each frame.


## Art.3-dev.5 — double-sided broadaxe attack candidate

Adds a four-frame contact/follow-through/recovery/ready attack sequence for all eight directions, matched to the approved broadaxe visual target. The 887 × 1774 source has 32 independent dominant alpha silhouettes. Connected-component isolation rather than rigid cell clipping retains extended axe heads. Each component was repacked at half resolution into a 512 × 1024 lossless WebP (369,776 bytes; 2 MiB raw RGBA), using a common 102-pixel body reference height and row ground line. Boot-centered x anchors are estimated from the lower silhouette. Source and packed SHA-256, crop coordinates and review limitations are in assets/art-foundation/axe-attack-broadaxe-review.json. Active Axe group now holds approximately 3.98 MiB raw RGBA in total, excluding browser overhead. All files load independently, and a failed attack sheet retains the revised matching pose. Existing .38 s attack presentation begins at the real immediate hit; no combat timing, balance, collision or save changes. The generated weapon silhouette is substantially more consistent but is not an identical independent weapon layer. Reaction generation produced a labeled board instead of an atlas, so Guard/hit remain procedural. Dedicated idle, reaction art, Mace, private publication and physical phone review remain open.


## Art.3-dev.6 — Axe directional Guard and recoil candidate

Added 16 authored poses (eight directions, one Guard and one hit pose per direction) from a new transparent 4 × 4 source. The 1295 × 1214 source contains 16 independent connected strong-alpha silhouettes with no strong-alpha contact at cell borders. Retained the four-pixel near-silhouette fringe, removed alpha ≤ 8, repacked using a single 0.4 source scale and boot-centered ground estimates into a 512 × 512 lossless WebP (212,432 bytes; 1 MiB raw RGBA). Each clip uses the same 102-pixel reference height as the Axe walk and attack. Both are single poses, not multi-frame reaction cycles. Active Axe raw image footprint is approximately 4.98 MiB. The four atlases are independently loaded only for the selected weapon. Missing reaction art falls back to the prior grounded pose transforms. The new sprites have paired crescent blades but minor head ornamentation and grip variations; NW hit has a slight torso twist. No physical-device or final visual QA claim. Damage, resource, Guard, dodge and save rules are unchanged. Existing temporary standing poses remain, and Mace artwork is the next milestone. See the dedicated art-axe-reactions suite and reaction review metadata.


## Approved Mace design and Warhammer cosmetic

The canonical Mace is the compact one-handed six-flanged steel design with a dark reinforced haft. Warhammers are approved appearance variants of the Mace family, never a new combat family or separate balance profile. Keep the existing Mace gameplay profile during art integration and leave any additional armor-break tuning for later approval. See [DESIGN-WARRIOR-MACE.md](DESIGN-WARRIOR-MACE.md) for visual consistency, animation coverage and cosmetic parity gates. No Mace asset or skin has been integrated by this documentation change.


## Mace base candidate review (not integrated)

Eight isolated ready poses were generated and mechanically inspected, but the head remains more barrel-like than the user's approved angular mace. The candidate and provenance are retained under assets/art-foundation/candidates for review only; no renderer registration, service-worker precaching or gameplay changes. The existing art.3-dev.6 runtime and previously passed regression checks are unaffected by this candidate-only commit. See DESIGN-WARRIOR-MACE.md for the next art acceptance target.


## Art.3-dev.7 — Mace initial active candidate

The user accepted the improved base, walk and attack mockups. The existing 8-direction review-only base atlas is promoted to the active development candidate (identical bytes, still pending final device acceptance). Packed walk and attack sheets from the approved sources as 512 × 1024 lossless WebP files: 290,492 and 336,840 bytes respectively. The northwest walk row visibly faces northeast, so its four frames are excluded and the actual NW ready pose is used as a procedural fallback. No mirrored sprites or invented frames. The other seven walking directions have 28 distinct source frames; all eight attack directions have 32. Two attempted Guard/hit generations returned reference boards and were excluded. Both reactions use the Mace base-pose transforms pending dedicated art. Ground anchors are estimates; minor head and grip variation, faint source shadow and visual transitions remain to review. Shared body reference height 102, active group estimated 4.5 MiB decoded RGBA. The existing 0.34-second presentation duration and all authoritative combat/save behavior remain unchanged. No new Warhammer skin or gameplay family. See mace-walk-attack-review.json and art-mace.cjs. No production or private preview publication.


## Mace duplicate-weapon QA (art.3-dev.7 follow-up)

User reported two maces appearing in several attack-combo pictures. Inspected the 32 source poses and the exact packed Mace attack WebP from this revision, SHA-256 d5a51dd9f9e91f7d446c190c365d95224ff368f9e8818cc8c7b631656448e23c. No unambiguous second physical mace was identified in those actual runtime crops during the visual review. Earlier generated presentation boards include apparent doubled weapon silhouettes and misleading completion labels; they are not registered or cached by the game. Do not use them as a gameplay atlas or completion evidence.

The full renderer clears the canvas before painting, draws the sorted player once, and skips the classic character after successful authored art. The attack effect draws separately as an arc, not a weapon sprite. Added a dedicated integration regression that checks all 32 direction/phase combinations in both survival and dungeon draws with an active arc effect, checks the exact expected crop and exactly one hero atlas draw, verifies the opaque frame clear precedes the hero, and checks repeated rendering leaves simulation unchanged. This is a draw-contract test, not automatic pixel recognition.

Preserve the current accepted assets until an exact duplicate can be localized; do not silently replace good frames or claim the user-observed defect resolved without a matching reproduction. The numbered review sheet uses actual packed frames, not regenerated art. Northwest Mace walk, dedicated Guard/recoil artwork, live preview publication and iPhone visual/performance acceptance remain open. No gameplay or runtime asset changes in this QA-only commit.


## Art.3-dev.8 — Mace northwest walking correction

Added four newly authored NW walk poses from a transparent back-left-facing strip to the previously empty row of the existing 512 × 1024 Mace walk atlas. The new lossless WebP is 327,786 bytes. Exact decoded RGBA comparison verified that every pixel outside the corrected row is unchanged; the 28 accepted frame crops and indices remain identical. NW now selects frames 28–31 with the existing 102-pixel body reference height and distance-driven gait. Removed the temporary empty-NW validation exception. All eight Mace walking and attack directions are registered. Ready/attack art, Mace mechanics, Guard/recoil procedural fallbacks, and saves are unchanged. Two reaction generation attempts returned misleading presentation boards and were excluded, not treated as assets or verification evidence. The new gait has similar first/third poses, estimated boot pivots, and still needs visual and device acceptance. The duplicate-mace report is still open pending an identifiable affected frame; the attack atlas is unchanged. See mace-nw-walk-review.json for provenance. No private preview or production publication.


## Art.3-dev.9 — Mace Guard and recoil candidate

Sixteen distinct authored Mace reaction poses (one Guard and one hit per direction) now fill the remaining basic clip states. The 1263 × 1246 source has sixteen separate dominant strong-alpha connected components; only three stray strong-alpha pixels outside those components. Extracted each complete figure rather than clipping by nominal grid edges, retained a five-source-pixel near-component fringe with alpha > 8, and packed at common 0.36 source scale into 512 × 512 lossless WebP (202,800 bytes; 1 MiB raw RGBA). Reference height 102 and estimated boot pivots match the existing Mace rendering convention. The selected Mace group now references approximately 5.5 MiB of decoded RGBA, not a measured browser heap footprint. Existing Mace ready/walk/attack assets and combat rules remain unchanged; fallback still works on load failure. NW hit twists toward a side view and minor grip/head detail differences remain. The 16 new poses visibly show one mace each; the earlier attack duplicate report remains unresolved pending localization, since the attack atlas was not altered. Single poses, not multi-frame reaction animations. All three Warrior weapon families now have basic directional art coverage in development; final visual/device QA, special/death art, cosmetic system, and preview publication remain separate milestones.


## Rogue-dev.2 — Dagger directional ready candidate

Added eight isolated Dagger ready poses from the approved Rogue concept direction, reordered from the generated clockwise sheet into S, SW, W, NW, N, NE, E, SE. Eight independent dominant alpha components were extracted with a small fringe, retaining the dagger tip crossing its nominal cell boundary. Packed to 512 × 256 lossless WebP (66436 bytes; 0.5 MiB decoded RGBA), common reference height 102, estimated ground pivots. NW weapon is hidden behind the body; no artificial blade added. The alternate generation repeats facing angles and was excluded. Class-specific weapon asset routing and selected-weapon loading now include Dagger. Distance-based bob, attack and hit lean are temporary pose transformations only, not articulated clips. Short sword and Bow remain Classic. Evade art, authored walk/attack/hit, final visual and device acceptance remain outstanding. No combat, save or deployment changes.


## Rogue-dev.3 — partial Dagger attack candidate

Twenty authored attack poses from two transparent sources: four each for S, SW, W, NW and N. Packed to 512 × 1024 lossless WebP (204,064 bytes; 2 MiB raw RGBA) using connected-component isolation, a five-pixel source fringe and estimated lower-silhouette foot pivots, at source scales 0.176 and 0.38 with common referenceHeight 102. NW right-hand dagger is mostly occluded by torso and cloak, with a small blade tip during follow-through; no horizontally mirrored art. N poses include some torso yaw and grip/transition continuity still needs visual/device review. NE/E/SE are intentionally empty in this candidate. Strict validation accepts only that explicitly declared Dagger attack exception, while all other clips still require all eight directions. Loaded partial art reports partial; those directions and failed attack loads use the matching Dagger base fallback. The existing 0.20-second visual duration and immediate damage event are unchanged. Walking concept is approved but no valid transparent walk atlas has been integrated. Earlier generated boards with illustrative verification labels were excluded. No new combat, save or production/preview publication changes.


## Rogue-dev.4 — east attack strip

Added four isolated east-facing contact/follow-through/recovery/ready poses to the unused east row of the existing 512 × 1024 lossless WebP. Verified exact decoded RGBA equality outside the east row against the prior atlas; all 20 original frame rectangles and indices remain unchanged. The current atlas contains 24 actual poses in six directions, with estimated boot anchors and the existing referenceHeight 102. East lunge silhouette is extended and slightly more crouched; continuity still needs device/visual review. The atlas is 246,356 bytes, with the same 2 MiB decoded image estimate as before. NE and SE remain explicit fallbacks; the validation exception now allows only those two missing rows. Other generated boards were excluded, and their printed completion or test labels are not evidence. Attack presentation duration is still 0.20 s; combat mechanics, save format, walking and reaction art are unchanged. No published build changes.


## Rogue-dev.5 — completed directional Dagger attack candidate

Added eight authored NE/SE poses to the existing 512 × 1024 lossless atlas. All 24 previous frames and the decoded RGBA pixels outside rows 5 and 7 are unchanged. The new source is a transparent 1774 × 887 sheet with eight distinct connected silhouettes, packed at a shared 0.25 scale, with estimated boot anchors and referenceHeight 102. Each new row orders source columns 2,1,3,4 so the most extended thrust is visible at the existing immediate damage event; no attack windup or combat change. There are now 32 authored attack frames across all eight directions. Removed the temporary partial-direction validation exception; invalid/incomplete descriptors and image failure retain the correct base fallback. Current atlas size 321,904 bytes, decoded estimate unchanged (2 MiB). Grip, stance, phase transitions and physical iPhone review remain outstanding. Walking, Evade and hit artwork remain unfinished; rejected presentation boards and their illustrative verification labels were not used. No save, combat, production or preview publication changes.


## Rogue directional visual acceptance gate

The user identified duplicate-looking orientations in concept reference boards. The exact ready and attack atlases were visually audited. Replace prior generated direction boards with the actual-asset compass and frame audit documented in [DESIGN-ROGUE-DIRECTION-ACCEPTANCE.md](DESIGN-ROGUE-DIRECTION-ACCEPTANCE.md). SW attack indices 4–7, N attack 16–18 and SE attack 28 are priority visual correction targets. Engine index/crop checks are not semantic orientation checks. Art review remains open; no game code or runtime assets changed by this audit.
