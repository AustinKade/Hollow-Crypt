# Rogue directional art acceptance — visual audit 1

Source build: v0.6.6-rogue-dev.5, commit `7ebfe0a0666e92e469e187d90564b1c71efc9dd2`. The user identified duplicate-looking facing angles in the generated reference images. The previous generated presentation boards are superseded as direction references: printed labels and PASS/completion statements are not evidence of actual orientation or integration.

![Ready-pose compass reference](assets/art-foundation/reviews/rogue-direction-guide.webp)

![Actual runtime attack-frame audit](assets/art-foundation/reviews/rogue-attack-direction-audit.webp)

Both review images were assembled from the actual packed WebP assets and their registered crop rectangles, not generated as new concept art. Ready atlas SHA-256: `240cffd40039b1ba1df5b6e0f16d9d14b48c52d27129b3c2861475da4002db70`. Attack atlas SHA-256: `0bbbbf2e3e23d02684187c8ae19daf59626a77338c19f219d8333b977c358bd2`. Review images are documentation only, never loaded or precached by the renderer.

## Direction contract

Screen space, with x right and y down. Keep the camera angle, anatomy, armor, proportions and right-hand weapon identity fixed. Use a genuinely different body orientation for each nominal 45-degree step. The ready-pose compass is the visual baseline, not a claim that every existing pose is final.

| Direction | Required silhouette |
|---|---|
| N | Direct back; cape/back dominant, face hidden. |
| NE | Rear three-quarter facing up/right; back dominant, right side readable. |
| E | Right-facing profile, neither back nor front three-quarter. |
| SE | Front three-quarter facing down/right; chest and face more visible than E. |
| S | Direct front; face and chest visible, right hand on viewer's left. |
| SW | Front three-quarter facing down/left; torso clearly turned left, not another S. |
| W | Left-facing profile; not a front or rear diagonal. |
| NW | Rear three-quarter facing up/left; torso/cape occlude the right-hand dagger in ready/walk and most compact attack phases. |

Do not horizontally flip the complete armed sprite to fill a missing direction. Body/weapon occlusion may change naturally during a strike, but the principal heading must remain readable; a horizontal weapon tip alone does not establish facing.

## Open visual issues

This is a subjective visual triage of the current runtime crops, not automatic semantic image classification. Priority candidates for targeted revision:

| Target | Atlas frame indices (zero-based) | Observed issue |
|---|---|---|
| SW attack | 4, 5, 6, 7 | Four poses read too much like S. Rotate head, shoulders, hips and stride toward screen-left/front three-quarter. |
| N attack | 16, 17, 18 | Initial three poses have too much leftward yaw and overlap NW visually. Retain direct-back heading while allowing natural arm motion. |
| SE attack | 28 | Extended contact reads almost like E. Preserve front-right chest/face visibility and diagonal attack direction. |

Reinspect the entire set after replacement, including neighboring NE/E/SE and NW/W/SW pairs. These eight flagged crops are a first-pass correction target, not an exhaustive list of every possible visual issue. Existing frame indices, combat duration (0.20 s) and authoritative hit timing should be preserved when replacing art. Preserve the earlier acceptable NW weapon occlusion. Do not replace good frames purely to change a label.

## Acceptance gate

1. Establish/inspect the eight ready directions side by side in compass order before generating new clips.
2. Generate isolated transparent silhouettes in small directional groups, rejecting boards and repeated or wrong facings.
3. Compare each authored pose against its ready reference and adjacent directions. Verify one right-hand dagger where visible, natural hand attachment, consistent camera and body scale, ground pivot and distinct front/profile/rear rotations.
4. Rebuild review sheets programmatically from the exact packed assets and clip indices; never use generated progress boards as verification.
5. Run geometry, manifest, actual draw-selection and simulation-parity regressions; require separate human visual review and physical-device acceptance. A passing automated test cannot prove an image depicts the correct orientation.

Hold expansion of new Rogue animation families until this visual correction pass is reviewed. Walking concept approval is not a packed walking atlas. Evade and hit artwork remain incomplete. No runtime, balance, save, branch deployment or published game changes are included in this documentation-only audit; last verified executable remains rogue-dev.5.
