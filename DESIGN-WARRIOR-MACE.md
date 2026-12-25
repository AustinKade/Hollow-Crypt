# Warrior Mace — approved visual family and cosmetic variants

Approved December 23, 2026. The canonical Warrior Mace is a one-handed flanged steel war mace (Option A). A warhammer is an approved future cosmetic appearance within the Mace family, not an additional combat weapon type. The three Warrior families remain Sword, Axe and Mace; the planned primary roster remains nine families.

## Canonical appearance

- Compact steel head with six sturdy, clearly readable flanges arranged radially about the shaft; worn steel, restrained gothic engraving and dark recesses.
- Short reinforced dark-wood haft, metal grip bands and pommel cap; the same proportions, attachment points, material palette and grip in each directional frame.
- Maintain the existing Warrior's face, dark hair, steel armor and burgundy cape. The mace must be recognizable at the existing logical character scale, distinct from the long Sword and broad double-sided Axe.
- No chain or oversized spikes for the default appearance. Keep the head and shaft geometry fixed rather than redrawing a different weapon in each pose.

## Combat contract

The existing Mace profile in index.html is damage 1.10, attack-speed multiplier 0.90, range multiplier 0.90 and stagger coefficient 0.25. These are current implementation values, not newly approved balance changes. Preserve existing damage, attack cadence, reach, stagger, boss/status resistance, Guard, Resolve, specials, hitboxes, targeting, RNG and save semantics throughout the artwork pass. Existing Mace is slightly faster than Axe (0.90 versus 0.80); do not change that in order to communicate weight visually.

Mace identity remains close-range concentrated impact and disruption, while Axe retains cleave and Sword retains balanced handling. Armor break or additional stagger tuning is a proposed later balance feature only; not implemented or approved by choosing the visual design.

## Art acceptance

Target eight facing directions in S, SW, W, NW, N, NE, E, SE order; four distinct grounded walk frames and four contact/follow-through/recovery/ready attack frames per direction, plus one Guard and one positive-damage recoil pose per direction. Use compact forceful strikes rather than broad axe sweeps. Existing provisional presentation duration is 0.34 s for attacks and 0.18 s for hit reactions, with 44 logical units per stride. Contact must coincide with existing immediate damage; visual motion must never delay or duplicate gameplay actions. Review all silhouettes, ground anchors, consistent body scale, transparency and weapon geometry before integration. Use selective weapon-local loading, optional asset failure fallbacks and real-game tests. Dedicated visual and sustained iPhone QA remain separate acceptance gates.

## Warhammer appearance (future cosmetic system)

A compact one-handed warhammer with a broad flat striking face and reinforced short haft is the first approved Mace appearance variant. The exact head decoration, colors and unlock/acquisition method remain proposed. Larger two-handed-looking variants require separate visual/readability review and must not imply altered equipment rules.

The mechanical family stays Mace. Store appearance separately from combat family when the cosmetics system is implemented; do not append Warhammer to existing weapon-base arrays or introduce an independent stat/ability profile. Appearance changes must not affect the item identity, rarity, enhancement, affixes, equipment slots, reach, hitbox, cadence, damage, stagger, resource generation or ability eligibility. An unavailable appearance falls back to the default Mace artwork; never silently substitute gameplay family. Reuse the Mace animation timing and motion, ideally with independently reusable weapon sprites/rigs once supported. A cosmetic may use a different visible impact effect but cannot affect combat or obscure important telegraphs.

Before release, compare default Mace and Warhammer under identical seeded simulation inputs, including damage, cooldowns, stagger, resource consumption, collisions and saves. Verify equip/unequip, appearance switching, import/export and missing-asset fallback. The skin is a planned feature; no cosmetic UI, new combat mechanic, asset, migration or production deployment is part of this design approval.


## Approved mockup and base candidate review

The user approved the corrected turntable `hollow_crypt_warrior_turntable_and_mace.png`: a single elongated, angular flanged head, not a rounded ball, stacked heads or duplicated striking masses. The six-flange visual specification and existing combat contract remain authoritative.

The first transparent 4 × 2 ready-pose candidate has eight correct directions and eight complete, isolated figure silhouettes; packed to 512 × 256 lossless WebP (85,102 bytes, 0.5 MiB raw RGBA) with estimated boot anchors and 102-pixel body reference height. However, the generated head has a squat barrel-like appearance with less pronounced angular flanges than the approved mockup. It is a **review-only candidate**, not approved production art. Do not register or precache it. Two generated presentation boards are also excluded. The next generation must preserve the approved elongated angular head on an otherwise matching transparent sprite sheet. No runtime, equipment or balance changes occurred.

Review files: [candidate atlas](assets/art-foundation/candidates/warrior-mace-base-candidate.webp) and [inspection metadata](assets/art-foundation/candidates/mace-base-review.json).


## Initial active Mace candidate (art.3-dev.7)

User approved the improved base, walk and attack artwork. Ready poses, 28 valid walking frames and 32 attack frames are registered in the isolated art development build. The four incorrect NW walking frames are deliberately excluded; matching NW base pose is the temporary fallback. Dedicated Guard and hit poses remain outstanding because the generated boards were unsuitable. Use the existing Mace procedural fallback for these states. This is a candidate, not completion of final art/device QA. No stat or cosmetic-system changes.


## Art.3-dev.8 northwest correction

Four NW walking poses added to the active candidate, retaining all seven previously accepted directions and the existing attack atlas. All eight facing directions now have authored walk and attack cycles. Mace Guard and hit remain procedural; two unsuitable generated reaction boards were rejected. The reported duplicate-weapon frame has not been localized or altered. Preserve current gameplay, cosmetic-only warhammer plan, and final visual/device acceptance gates.


## Art.3-dev.9 reaction art

Added eight Guard and eight hit poses to the active Mace candidate; all basic directional clips now registered. Existing approved walking and attack atlases were not changed. The earlier duplicate-weapon report remains open pending exact frame identification. The new reaction art has a single visible mace per pose, slight grip/detail variation and a torso twist in the NW recoil. No combat, save, Warhammer cosmetic or device acceptance changes.
