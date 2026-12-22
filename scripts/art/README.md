# Sprite-sheet inspection

`inspect_sprite_sheet.py` reads image pixels and writes JSON measurements. It never writes, crops, repacks, recolors, or generates image art. Pillow, NumPy, and SciPy must already be available in the chosen Python runtime.

## Proposed animation layout

Walk and sword-attack sheets: **four columns of actual poses × eight direction rows**. Rows are **S, SW, W, NW, N, NE, E, SE**. Optional guard and hit sheets use two columns with the same eight rows. Direction identity and phase order must be checked visually; the script does not infer either from appearance.

Run from the repository root, replacing the example filename with the actual generated source:

```bash
python3 scripts/art/inspect_sprite_sheet.py PATH_TO_WALK_SHEET.png \
  --columns 4 --rows 8 --layout direction-rows \
  --output /tmp/hollow-crypt-walk-inspection.json
```

For the existing single-pose reference atlas:

```bash
python3 scripts/art/inspect_sprite_sheet.py assets/art-foundation/warrior-sword.webp \
  --columns 4 --rows 2 --layout directions-grid
```

## What the report checks

- True alpha transparency, cell occupancy, and empty or nearly empty cells.
- Bounds above alpha 16, 90, and 220, so soft edges can be distinguished from the main silhouette.
- Occupied three-pixel bands at cell edges, indicating possible clipping or bleed into the next cell.
- Large disconnected components that may be a legitimate weapon/shadow or an accidental detached body part.
- A proposed foot contact band beneath the occupied-pixel median of the torso. It is explicitly an estimate and may be wrong when a weapon, cape, shadow, or lifted foot dominates those pixels.
- Within-direction silhouette-size changes. A high ratio warrants review; raised swords and extended limbs can legitimately expand a silhouette.
- Exact visible-pose duplication, ignoring transparent padding, plus integer-translation-aligned near-static comparisons. A repeated source pose shifted up and down should not be accepted as a walking or swinging animation.

The inspector does **not** resize source pixels or generate an automatically approved runtime manifest. In particular, full silhouette height is not a safe per-frame body scale: a raised sword would make the same character shrink. Choose a common body scale and manually verify the boot anchors against the original artwork before integration.

## Visual review required before acceptance

1. **Identity:** match the reference's short dark-brown hair, visible face, silver-gray plate and pauldrons, dark belt with brass buckle, brown boots, burgundy cape, and straight silver sword in the right hand. No accidental extra weapon, armor redesign, or face replacement.
2. **Grid:** every expected cell contains one complete figure. No clipped sword tips, boots, cloak, duplicated limbs, neighboring-cell fragments, text, registration marks, or baked checkerboard/background.
3. **Directions:** inspect all eight rows against the declared order; left/right direction pairs must not silently exchange the sword hand or reverse the costume.
4. **Walk:** the four source images show distinct leg and arm articulation—contact, passing, opposite contact, passing—with an intelligible loop. Merely translating, scaling, recoloring, or bobbing one pose does not pass.
5. **Attack:** verify the declared clip order and a consistent blade/body motion. The art.2 source order is contact, follow-through, recovery, ready, because the current attack applies damage immediately. Do not prepend a preparatory pose or reschedule damage to fit a different interpretation of the sheet. Reject repeated idle poses, disconnected swords, or inconsistent limb counts.
6. **Contact and scale:** compare head, shoulders, belt, and boots across phases. The body should not grow or shrink as the weapon rises. Verify the estimated anchor at actual source size and at the intended game scale.
7. **Alpha edges:** inspect the unchanged source on both light and dark display backgrounds. Check for halos, background remnants, hard cutouts, and overly faint boots or weapons. A numeric alpha pass alone is insufficient.
8. **In-game review:** after renderer integration, check foot alignment, direction transitions, attack readability, world overlap, and actual phone performance. Offline source inspection is not that approval.

Record the source file hash, measured grid, accepted/rejected status, defects, and any manually chosen anchors. Keep generated candidates identified honestly until the original images have passed review. No acceptance result is implied by this tooling.
