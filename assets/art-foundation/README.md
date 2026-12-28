# Art foundation: Warrior pose and animation assets

This folder contains the Sword and Axe Warrior poses extracted from the supplied standalone Hollow Crypt art prototype, plus generated Sword animation candidates for art.2. The renderer is at the repository root in art-renderer.js; art.2 clip metadata is in art-animation-manifest.js.

## Provenance

The two WebP payloads were decoded directly from the prototype's const ART entries named sword and axe. Their bytes are unchanged. The source prototype was supplied for this project; additional upstream creation metadata is not recorded in that file.

Pinned source used for extraction: prototype-source-head.html.

Source SHA-256: 3080a4af57cf7f141d3bf5009a4e21640e9421224d832c78e8566cbece30a455

| File | Source key | Dimensions | Bytes | SHA-256 |
|---|---|---|---:|---|
| warrior-sword.webp | sword | 1774 × 887 | 170,332 | 95289389e1844b2efd37e29c7bac86a66178db12cefb59c2a872f029aadcf43a |
| warrior-axe.webp | axe | 1774 × 887 | 189,520 | 7c29e80ffa7216c1e0e87a7ad14158f801a2f3089cf7d232e1eddf79df77a287 |

Both images were visually inspected before direction mapping and foot anchors were selected. Each atlas has four columns and two rows, with eight poses in this order:

| Frame | Direction | Facing angle in the existing world |
|---:|---|---|
| 0 | South | π/2 |
| 1 | Southwest | 3π/4 |
| 2 | West | π |
| 3 | Northwest | −3π/4 |
| 4 | North | −π/2 |
| 5 | Northeast | −π/4 |
| 6 | East | 0 |
| 7 | Southeast | π/4 |

Angles use the existing screen/world axes: positive x to the right, positive y downward. The renderer does not change the world's projection or camera.

## What the original WebP images contain

These are **directional pose atlases**. Each direction contains one standing pose. They are not complete walking, guarding, or attack animation sets.

Movement uses a small procedural bob of the whole pose. Attack progress adds a subtle lean around the foot pivot; the existing game's attack effects remain responsible for its combat presentation. Guard adds a small opposing lean, and invulnerability can fade the pose. These effects do not add animation frames or simulate weapon contact.

Only Warrior with Sword or Axe is supported. Other classes, Mace, other weapon types, unknown values, and a missing weapon return false from the renderer so the caller can use the classic sprite. The game adapter may deliberately map an unequipped Warrior to the class's default Sword before calling the module. Axe retains this pose-based presentation. Sword's art.2 states use the animation assets below when available.

Armor appearance, shields, character customization, separate limb animation, other classes, and other weapons are future asset work. The source artwork includes minor per-pose proportions and some baked shading. The renderer supplies a small ground shadow and preserves the asset's pixels.

## Original WebP bounds and foot anchors

The base-pose manifest is embedded once in art-renderer.js and exposed through HollowCryptArt.manifest. There is no runtime alpha scan. The optional art.2 metadata module contributes separately measured clips to the same presentation manifest.

The measurements were calculated offline with Pillow from the unchanged WebP pixels:

1. Divide the atlas into its 4 × 2 cells using integer boundaries: floor(column × width / 4), floor(row × height / 2), and the corresponding next boundaries.
2. Within each cell, find the bounds of pixels with alpha greater than 90.
3. Add two source pixels of padding around those bounds, clipped to the original cell. These padded bounds become sx, sy, sw, and sh.
4. Inspect the lowest max(18, round(alpha-height × 0.09)) source-pixel band. The midpoint between its first and last occupied x positions supplies the foot center.
5. Set footY to the bottom of the alpha bounds relative to the padded source rectangle. footX is the measured foot center relative to that rectangle.
6. Record bodyHeight as the unpadded alpha height. The renderer scales this height to 46 logical pixels.

The lower band contains the boots/ground contact rather than the full-width weapon silhouette. This avoids shifting the body sideways when changing directions or switching between the two source atlases.

At rest, the renderer places that foot anchor exactly at the caller's x,y. The body extends upward. Rotation is around this contact point. Movement bob lifts the visual pose by at most 0.8 logical pixels while its shadow remains at the contact point; collision and actor coordinates remain unchanged.

Frame fields:

| Field | Meaning |
|---|---|
| direction | One of S, SW, W, NW, N, NE, E, SE. |
| sx, sy, sw, sh | Source rectangle in atlas pixels, including two-pixel padding. |
| footX, footY | Contact anchor relative to the source rectangle. |
| bodyHeight | Unpadded alpha height used for consistent displayed height. |

The source rectangle is drawn at scale = manifest.logicalHeight / frame.bodyHeight, with destination origin −footX × scale, −footY × scale. Canvas translation supplies the caller's world position.

## Art.2 Sword animation sources and review

These three PNGs were generated for this project using the existing Sword appearance as the reference. They were copied from their generated source files without modifying, repacking, recoloring, or synthesizing any image pixels.

| File | Source generation basename | Grid | Dimensions | Bytes | SHA-256 |
|---|---|---|---|---:|---|
| warrior-sword-walk.png | exec-4da455e7-1604-4b59-8e82-9bb24234b747.png | 4 columns × 8 rows | 887 × 1774 | 1,401,864 | 95cf5229ebf4ca67bc316cff5fd97dc1ba51ce5fb589550d204708b98c489a45 |
| warrior-sword-attack.png | exec-d97b6054-4335-464e-b861-5bff62decef1.png | 4 columns × 8 rows | 887 × 1774 | 1,334,991 | 1454d80ef66a17a6b954675684315277ccf0ebd8321117ab42ea552cd8a19e1e |
| warrior-sword-reactions.png | exec-8dedde58-41da-40aa-9af1-e0258b4eaf10.png | 2 columns × 8 rows | 1024 × 1536 | 1,564,281 | c9d0aa12ae51266230d214f675910006a495b51134d73e1a621cd689255a9df4 |

Rows are S, SW, W, NW, N, NE, E, SE. Walk and attack use all four columns in their original order. **Attack begins with contact, followed by follow-through, recovery, and ready.** The game applies damage immediately; inserting a preparatory pose before that contact would misrepresent existing timing. The reactions sheet uses Guard in column 1 and Hit in column 2.

### Actual source inspection findings

- All 80 expected cells contain a figure. There are no exact or near-static adjacent pose duplicates under the inspector's thresholded, translation-aligned checks. The source images show articulated legs and weapon/arm changes, not a translated copy of the standing atlas.
- South and North walking views visibly alternate the forward leg. Side-view contact poses are less easy to distinguish from a still sheet; direction transitions, gait continuity, and the four-frame loop remain subject to actual playback review. Numeric image differences are not a gait-quality approval.
- The walking figures retain the dark hair, silver-gray plate, dark belt, brown boots, burgundy cape, and right-hand sword of the reference. Minor generated changes in proportions, hands, armor details, and cape shapes remain visible between poses. These are candidate production assets, not a claim of final frame consistency.
- The first attack cell in the NE and E rows reaches its cell's right boundary. Core sword pixels remain in that cell, with a one-pixel low-alpha tip in the empty neighboring gutter. Those two source rectangles include three pixels of padding beyond the logical cell boundary to preserve the tip. No neighboring figure enters either rectangle.
- The reactions PNG has genuine transparency. Brown RGB values outside the figures have alpha 0 in inspected samples; the left margin, center gutter, and right margin have maximum alpha 1 and no pixels above alpha 16. A viewer showing the RGB beneath alpha can misleadingly display a brown background.
- Low-alpha pixels and soft fringes are present in all sheets. Walk has approximately 30.1% of all pixels at alpha 1–16; attack has 7.9%; reactions has 4.2%. These are mostly extremely faint RGB remnants, not fully opaque scenery. Whether any colored edge remains visible must be judged through normal alpha compositing on the game's gray/dark surfaces. Source inspection alone does not record that in-game visual pass.

### Art.2 crop, anchor, and scale decisions

The read-only inspector at scripts/art/inspect_sprite_sheet.py measures cell occupancy, alpha bounds, edge contact, component separation, tentative foot positions, and translated pose differences. Its output is a review aid; it does not alter art or automatically approve an animation.

Art.2 source crops use the reviewed main silhouette above alpha 90 plus three pixels of padding, with room retained for the ground pivot. Integer floor boundaries handle the 887 × 1774 grid's unequal one-pixel cell widths/heights. FootX and footY are relative to each selected source crop.

Walk uses a consistent ground pivot within each direction, selected from the contact poses, so lifting a boot does not force the entire source figure back to the floor. Attack and reactions use the reviewed boot centers with a consistent ground height within each direction. These initial anchors must be checked in playback for unwanted lateral shifts, floating feet, or clipping.

All four Sword clips initially use **referenceHeight = 184 source pixels**, giving scale = 46 / 184. The value was chosen from the upright head-to-boot size of the contact/attack poses and remains constant through each clip. Full alpha-bounds height never determines a frame's scale: raising the sword must not shrink the character.

Guard and Hit have shorter silhouettes, roughly 170–179 pixels, because the generated poses bend the knees or lean. Retaining 184 avoids automatically enlarging those compressed poses to standing height. This is an initial calibration choice, not proof that cross-clip head/armor scale matches perfectly; compare it in the composited game view before final acceptance.

The three PNGs add 4,301,136 compressed bytes. Together with both original WebPs, the source assets total 4,660,988 bytes and approximately 30 MiB of decoded RGBA pixels before browser-specific overhead. Load time and device performance still require the candidate's actual browser and iPhone checks.

## Module interface

The browser global is globalThis.HollowCryptArt, which is window.HollowCryptArt in a browser. CommonJS receives the same API through require.

~~~js
const art = window.HollowCryptArt;
const loading = art.load();
await loading;

const drawn = art.drawHero(ctx, {
  x: hero.x,
  y: hero.y,
  cls: 'Warrior',
  weapon: 'Sword',
  facing: hero.dir,
  moving: true,
  time: presentationTimeSeconds,
  attack: 0,            // normalized 0..1 attack presentation progress; 0 is idle
  guard: false,
  invulnerable: false,
  animation: {state: 'walk', phase: 0.25, facing: hero.dir}
});
if (!drawn) {
  // Call the existing classic renderer.
}
~~~

- load(options) starts at most one load attempt per module instance. All later calls return the same Promise.
- The preload getter returns that Promise and starts default loading if necessary.
- ready is a boolean getter indicating that at least one supported image is usable; it does not mean that every clip is ready.
- status() returns state, ready, loaded, total, pending, degraded, errors, per-asset states, and per-animation states. State is idle, loading, ready, or error. The art.2 total includes the two base atlases and three registered animation sheets.
- manifest is deeply frozen.
- directionForFacing(radians) returns the frame index. Invalid angles use South as a presentation default.
- drawHero(ctx, actor) returns true only if it drew a supported loaded presentation. It returns false for unsupported input, no usable fallback, or a canvas drawing exception.
- actor.animation selects a Sword clip with state, normalized phase, and optional locked facing. Walk loops; attack is non-looping; Guard and Hit select their single authored poses. A missing or failed optional clip falls back to a loaded standing pose instead of pretending that procedural bobbing is an authored Sword animation.

For tests or an alternate asset host, load accepts an imageFactory, baseUrl, and timeoutMs. imageFactory creates an Image-compatible object. baseUrl is the directory prefix before the manifest's relative asset paths. The first call selects these options; later calls use the same attempt.

The default base is the external renderer script's directory when document.currentScript is available, otherwise the document-relative asset path. Each image must load at the dimensions recorded in the manifest. The normal timeout is 15 seconds; an explicitly supplied finite timeout is constrained to 1–60,000 milliseconds.

Load attempts settle independently; the shared Promise completes when all registered attempts finish. A usable asset can render while optional sheets are pending. Errors appear in status rather than causing an unhandled rejection. Clip fallback, standing-pose fallback, and finally the classic renderer keep unsupported or unavailable presentations explicit. A page reload creates a fresh load attempt.

## Rendering boundaries and performance

The module reads no game saves, writes no game state, and consumes no gameplay random numbers. It does not move actors, choose attacks, alter damage, change collision, or change the camera. All visual timing comes from the caller.

Canvas state is enclosed in save/restore, including the error path. At most one source-image draw and one small shadow are used for a hero pose. Image smoothing is disabled within that saved context.

The original two WebPs total 359,852 bytes and approximately 12 MiB decoded RGBA. The art.2 totals are recorded above. This foundation preserves both the imported and generated files; repacking or reducing their resolution would be a separate asset-production step.

The Sword clips add discrete source poses; the Axe remains the accepted directional/procedural presentation. Neither establishes animation coverage for every class, weapon, ability, or death state. Assess the candidate at actual phone size alongside enemies, attack telegraphs, lighting, and camera. This asset record does not mark browser or iPhone acceptance as passed.


### Axe walk candidate (art.3-dev.3)

- `warrior-axe-walk.webp`: 448 × 928, 124508 bytes. SHA-256: `c119e0cd2ca98287e2f0f4c4a5a77d48ba46b8e113b2c337c6ce1ef331ff0905`.
- Source generated RGBA PNG: 887 × 1774, SHA-256 `78f6489d2c5835901ac1afb17072199f7a399d31df3526db2a19c998c04f6621`.
- Thirty-two cells in S, SW, W, NW, N, NE, E, SE order. Repacked and downsampled with Lanczos to ~2× game size; alpha ≤ 8 discarded, dominant silhouette bounds padded, row ground line retained, boot center estimated per frame. Fixed referenceHeight 94.
- See `axe-walk-review.json` for crop metadata and per-cell source measurements. Source and portable package also retained separately; candidate is not final character-continuity or iPhone approval. No new attack sheet is included.


### Broadaxe revision (art.3-dev.4)

This supersedes the earlier Axe assets and their historical measurements above. Both current files use the approved source `a_detailed_consistent_high_quality_pixel_art_spr.png` (887 × 1774 RGBA; SHA-256 `a4b7821133b1d1a8d8bba7c434d0fe0ced251bd85b76bc390ffe9e9337f6c80e`).

| File | Dimensions | Bytes | SHA-256 |
|---|---|---:|---|
| warrior-axe-walk.webp | 448 × 928 | 168366 | `9d5de01d5e6ba87d52c1cea9510b9edef9077205b7e787c3eb0e31950baef3ff` |
| warrior-axe.webp | 448 × 232 | 41464 | `3fb38899ed9498936c7f334fcb262bf38465f951730e20928e35e81077bf921c` |

Per-cell alpha inspection, connected figure mask with four-pixel allowance, alpha ≤ 8 removed, half-size Lanczos repack, constant reference height 102 and estimated torso-centered pivot with common row sole line. Both atlases share crop scale and anchor coordinates. The base atlas temporarily selects low-stride source poses (column indices 1,1,3,1,1,1,3,1 in S, SW, W, NW, N, NE, E, SE order); it is not an independently authored idle sequence. See `broadaxe-review.json` for the complete source and packed frame metadata. `axe-walk-review.json` describes the superseded asset for historical provenance. Final gait, weapon detail, combat transitions and phone performance require device review.


### Double-sided broadaxe attack candidate (art.3-dev.5)

- `warrior-axe-attack.webp`: 512 × 1024, 369776 bytes; SHA-256 `6b21be37421e7ebb9d67cfb4eba48e6ed3f347f0b64f6c41c82b76373a597cd2`.
- Source `a_detailed_high_resolution_game_sprite_atlas_on_a.png`: 887 × 1774 RGBA; SHA-256 `3f6878f0c84d6d62066b8dea663abe18e1775eeaec21ff95a19ad64904e4bd4e`.
- Thirty-two dominant alpha components (8 directions × 4 phases) isolated with nearest-component masking and a four-pixel soft fringe; alpha ≤8 excluded; Lanczos half-resolution packing. Reference height 102; per-row ground line and estimated lower-silhouette x anchors. See `axe-attack-broadaxe-review.json` for geometry and provenance.
- Candidate artwork; source uses paired crescent steel blades but minor weapon detail and grip variation remain. No separately authored Guard or recoil sheet is accepted. This is not a phone performance or final art acceptance result.


### Double-sided broadaxe reactions (art.3-dev.6)

- `warrior-axe-reactions.webp`: 512 × 512, 212432 bytes, SHA-256 `769798c2953942a09969e0228d6343adb25f135ac1dae2dc681ce6f3f8199f8a`.
- Source `a_clean_high_resolution_sprite_sheet_game_asset.png`: 1295 × 1214 RGBA; SHA-256 `48fa79579ee9e0cb4b0230351d739c5bf56a4e0e104b528d3f1bebbe0589aa17`.
- Eight direction pairs in S, SW, W, NW, N, NE, E, SE order. Guard at even indices; hit at odd indices. Each source cell has one dominant component and no strong-alpha boundary contact. Common 0.4 scale, Lanczos, estimated boot pivot; referenceHeight 102. Review metadata: `axe-reactions-review.json`.
- Single authored poses. Minor broadaxe engraving/grip variations remain; visual transitions and iPhone performance are not yet approved.


### Mace active development candidate (art.3-dev.7)

- Base: same 512 × 256 WebP bytes as candidates/warrior-mace-base-candidate.webp (85,102 bytes). The review-only copy is retained for provenance.
- Walk: 512 × 1024, 290492 bytes; SHA-256 43ca593c5075d61e7175565ec9cde05f11fede08e7011092685578e4fe33369e. Seven directional rows; NW omitted.
- Attack: 512 × 1024, 336840 bytes; SHA-256 d5a51dd9f9e91f7d446c190c365d95224ff368f9e8818cc8c7b631656448e23c. Eight rows, four contact/recovery poses per row.
- Full source hashes, crop measurements, estimated pivots and limitations in mace-walk-attack-review.json. Repack used dominant connected silhouettes, retained soft alpha fringe and per-sheet constant resampling. Shared 102 reference height. Guard/hit use pose fallback; device QA remains open.


### Mace NW walk revision (art.3-dev.8)

- Current `warrior-mace-walk.webp`: 512 × 1024, 327786 bytes, SHA-256 `05174ff286e6847542af7c0e450b4062358a8bd9196f4726cf3c80763ae2d669`. Supersedes the earlier seven-direction candidate.
- Source: `a_clean_transparent_background_checkerboard_tran.png` (2172 × 724, RGBA), SHA-256 `6516d71bd011d0d0e53b546d0cc51f8873583e6cf3d56784d014a5bf68d52441`. Four complete isolated NW-facing poses, packed into row 3. Estimated lower-silhouette ground pivots and constant 102 reference height; source scale ~0.183.
- Lossless WebP exact encoding preserved all decoded RGBA outside row 3. Prior frame indices/crops retained; new NW sequence is [28,29,30,31]. See `mace-nw-walk-review.json`. Earlier review JSON remains historical. Mace Guard/hit stay procedural; attack art unchanged. Final phone and gait review remain open.


### Mace reaction atlas (art.3-dev.9)

- `warrior-mace-reactions.webp`: 512 × 512, 202800 bytes; SHA-256 `44fd644afeec9d215506f0ee1d9624d2c5514a172a38e65d72d9e791d84d1f11`.
- Source `a_clean_transparent_background_sprite_sheet_image.png`: 1263 × 1246 RGBA. Exact source hash, crops and estimated boot anchors in `mace-reactions-review.json`.
- Sixteen dominant connected silhouettes in S, SW, W, NW, N, NE, E, SE pairs. Guard even indices, recoil odd. Packed common 0.36 scale; 102 reference height. Each state has one authored pose per direction, no new multiframe cycle. Visual/device acceptance and previously reported attack artifact remain open.


### Rogue Dagger base candidate (rogue-dev.2)

- `rogue-dagger.webp`: 512 × 256, 66436 bytes; SHA-256 `240cffd40039b1ba1df5b6e0f16d9d14b48c52d27129b3c2861475da4002db70`.
- Source `a_clean_character_sheet_asset_sheet_on_a_transpare.png`: 1536 × 1024 RGBA, source SHA-256 `7f52ca2a47ec4f78b183afd647d154b5e33c1f7e2c718475da0a63b5d703d6c8`.
- Eight independent connected silhouettes; engine direction order, common 0.22 resampling and estimated lower-silhouette ground pivots. NW blade occluded. Ready poses only, with procedural motion fallback. See `rogue-dagger-ready-review.json` for crop and source provenance. Device review still required.


### Rogue Dagger partial attack atlas (rogue-dev.3)

- `rogue-dagger-attack.webp`: 512 × 1024, 204064 bytes, SHA-256 `d5d16fea3306a25aecbc9ca0c946246a4cd5d6475acb2def0cd4221901b79d2b`.
- Twenty isolated source components, from a 2172 × 724 south strip and a 1312 × 1199 four-row SW/W/NW/N sheet. Five-pixel near-component fringe, common reference height 102, per-source constant resampling, estimated boot pivots. The remaining rows are transparent. Exact provenance and crop data in `rogue-dagger-attack-review.json`.
- Four contact/follow-through/recovery/ready frames per authored direction. NW dagger occlusion retained; three missing directions use procedural base-pose fallback. Minor orientation, grip and transition variations remain to review. No separate authored walk or reaction assets yet. Device QA is separate.


### Rogue Dagger east attack revision (rogue-dev.4)

- Current `rogue-dagger-attack.webp`: 512 × 1024 lossless, 246356 bytes; SHA-256 `367b4bd3c9e245d6236e2f3665f2c5d6572e796d7779b368e3541c0ccd7d27e7`.
- Four independent east-facing source components from `a_clean_png_sprite_strip_style_image_on_a_transpa.png` (2172 × 724 RGBA). Near-component fringe and common 0.195 resampling, lower-silhouette estimated ground pivots. Appended indices 20–23 in row 6. Exact decoded pixels outside that row unchanged; referenceHeight 102.
- Full source hashes, crop metadata and previous asset provenance in `rogue-dagger-attack-east-review.json`. NE/SE remain fallback; original walk and reaction states are unfinished. Final visual and device QA required.


### Rogue Dagger diagonal attack revision (rogue-dev.5)

- Current `rogue-dagger-attack.webp`: 512 × 1024 lossless WebP, 321904 bytes; SHA-256 `0bbbbf2e3e23d02684187c8ae19daf59626a77338c19f219d8333b977c358bd2`.
- Eight independent source components from `a_clean_spritesheet_style_image_on_a_transparent_b.png` (1774 × 887 RGBA). Common 0.25 resampling and estimated lower-silhouette boot pivots, referenceHeight 102. NE appended at indices 24–27 and SE at 28–31, packed into rows 5 and 7 respectively. Prior 24 crops and all decoded pixels outside those rows verified unchanged.
- Source column sequence 2,1,3,4 (one-based) places fully extended thrust at immediate contact. Review and exact provenance: `rogue-dagger-attack-diagonals-review.json`. All eight attack directions now registered. Final visual/device QA, walking and reaction artwork remain outstanding.
