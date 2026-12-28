# Hollow Crypt — Nine primary weapon families

Approved design decision, 2026-12-22: add the Bow to the Rogue and the Grimoire to the Mage. Each class now has three signature primary weapon families in the planned roster. This document records the approved direction; the new weapons are not implemented or released.

| Class | Weapon | Combat identity |
|---|---|---|
| Warrior | Sword | Balanced melee, controlled strikes |
| Warrior | Axe | Broad cleaves, heavy follow-through |
| Warrior | Mace | Concentrated impact, stagger |
| Rogue | Dagger | Rapid close-range strikes, bleed |
| Rogue | Short sword | Precision and sustained melee |
| Rogue | Bow | Ranged physical precision, marks, positioning |
| Mage | Staff | Deliberate high-impact spellcasting |
| Mage | Wand | Rapid, mobile, efficient spellcasting |
| Mage | Grimoire | Runic spells, persistent effects and elemental interactions |

The roster describes each class's signature weapon families; it does not reverse the previously planned flexible campaign weapon eligibility rules. Legacy rules remain separate. Exact weapon stats, attack rates, ranges, damage coefficients and unlock requirements require balance tests.

## Bow

Use actual ranged physical projectiles and line-of-sight/collision rules. Preserve automatic basic attacks and existing Momentum identity. Give the bow clear draw/release/recovery visuals without silently changing attack damage timing. Mark, poison and precision synergies are intended; melee-only skills need explicit compatibility requirements or meaningful ranged variants. Proposed first pass: no separate consumable ammunition system; validate attack range, projectile travel, target loss, walls, gates, resource generation, boss resistance and safe recovery before committing numbers. Off-hand and two-handed-equipment rules remain open.

## Grimoire

A primary casting weapon distinct from the existing Mage off-hand Spellbook. Its visual direction is an open floating book, page movement, runic casting and restrained persistent magical effects. Preserve Arcane Charge and the existing elemental specialization identities. Limit simultaneous areas, tick frequency and secondary reactions; no recursive damage or resource loops. The exact primary attack and spell modifications, and off-hand interaction, remain to be designed and balanced. Existing Spellbooks must not be relabeled as Grimoires.

## Compatibility requirement

The current weapon mapping uses a numeric base field and modulo the weapon-name list length, including item naming, weapon behavior and art selection. Old Rogue and Mage items can contain base=2 even though their legacy weapon lists have two entries. Simply appending a third entry would silently turn some existing Daggers and Staffs into Bows and Grimoires.

Use stable, explicit family identifiers for new items and a versioned normalization of old item data. Resolve the legacy class/slot/base mapping using the original tables before introducing new values; preserve existing named-item identities and ownership. Keep migration deterministic, preserve recoverable original saves, and avoid duplicating or converting equipment without intent. Audit all item generation, validation, naming, equipping, stats, art, forge, storage, imports and legacy exports that depend on numeric bases. Do not introduce a new item into production until compatibility and downgrade behavior are specified and tested.

## Implementation sequence

1. Complete the Warrior Axe and Mace's authored art and verify the selected-weapon loading foundation.
2. Define and test stable weapon family resolution, including existing saves and unchanged legacy weapon behavior.
3. Implement and balance Bow alongside Rogue artwork and animation. Test real projectiles and compatible abilities, then add approved art.
4. Implement and balance Grimoire alongside Mage artwork and animation. Test elemental/resource interactions, then add approved art.
5. Expand textures, scenery and camera presentation. Add appearance identifiers independently of gameplay family so future equipment skins do not change weapon mechanics.

For all nine families, target eight directional poses, grounded locomotion, basic attack/cast, class defense, and hit reaction. Special and death sequences are later work. Use weapon-local assets, appropriate draw/release timing and a classic fallback. Validate mobile performance with the actual combat simulation; visual mockups do not constitute device QA.

## Acceptance gates

- Existing saves retain the same equipment names, family, stats and behavior, including old base=2 Rogue/Mage weapons and named items.
- Newly generated Bow and Grimoire items resolve consistently in inventory, combat, forge and the renderer; malformed data is rejected without destructive writes.
- Existing classes, weapons, save export/import and recovery tests continue to pass.
- Bow shots respect walls/gates and cannot acquire targets or generate repeated resource gains through invalid hits.
- Grimoire effects obey resource budgets, duration/area limits and nonrecursive status rules.
- New weapon artwork is optional; missing assets do not prevent gameplay. No unused weapon family is eagerly retained by the active renderer.
- Run dedicated iPhone QA in an isolated candidate build. Do not publish to production without separate approval.

The Bow/Grimoire additions, signature identities and general visual direction are approved. On December 23, 2026, the canonical six-flanged Mace and a future Warhammer cosmetic sharing unchanged Mace mechanics were approved. See [Warrior Mace and cosmetics specification](DESIGN-WARRIOR-MACE.md). Detailed mechanics, timing, balancing and migration implementation remain proposed constraints rather than final tuning decisions.


## Rogue development candidate 1 — explicit families and physical Bow

The Warrior QA device gate is still open; this work is isolated on dev/rogue-weapons, based on the completed art.3-dev.9 candidate. The original GEAR arrays and all legacy numeric mappings remain unchanged. A schema-0 item is interpreted by the frozen original class/base table, including base=2 Rogue dagger and base=2 Mage staff. Existing records are not rewritten merely to normalize their identity. Version-1 weapon identities require weaponFamilyVersion:1 plus a matching weaponFamily string. A new Bow is stored as Rogue Weapon with base:3 and weaponFamily:'bow'. Unknown, missing, mismatched and future explicit identities are rejected transactionally; non-weapon base:3 and family fields are rejected. Named loot retains its catalog base and discards incidental random family tags. Existing seven profiles remain unchanged.

Newly generated ordinary Rogue weapon items use their third roll outcome for Bow; old base=2 items remain daggers. This changes new Rogue loot distribution only, from two dagger outcomes and one short-sword outcome to one of each family. Bow tuning candidate: 1.05 damage multiplier, 0.70 attack-speed multiplier, 4.0 range multiplier (144 logical units at base), 440 logical units/sec arrow velocity. These are proposed prototype numbers, not final balance. No ammo system. Basic attacks release one non-homing arrow, travel through collision-checked substeps, stop at first valid enemy/prop or terrain/range expiry, and grant Momentum only through actual existing strike damage. Arrows do not use melee knockback or slash effects; positional damage uses the release origin. Sealed bosses and invalid/dead targets cannot grant a hit reward. Existing Rogue specials remain separate class techniques with their original ranges (including close-range Blade Flurry and existing Shadow Strike/Fan of Knives); off-hand rules are unchanged pending later balance. Classic bow and arrow presentation is temporary. Authored Rogue sprites, Grimoire, cosmetics, and device QA are not part of this candidate.

New Bow saves are not compatible with older base<=2 readers; no production migration, shared-save preview or downgrade is authorized. Preserve original exports before any eventual migration. No live deployment. The exact family reader is intentionally explicit instead of extending GEAR arrays or mutating old items.


## Rogue-dev.2 directional artwork

Registered eight Dagger ready poses with the approved leather armor and burgundy cloak, natural visible dagger grips, and class-correct selective loading. No new mechanics or balance changes. Authored walk, attack, Evade and hit clips, Short sword and Bow artwork remain pending.


## Rogue-dev.3 attack artwork

Five authored Dagger attack directions registered as a partial development candidate. A right-hand grip is the visual standard; when facing NW the torso/cloak should hide most of the weapon rather than depict it on the wrong side. Only S/SW/W/NW/N are currently authored, with matching base-pose fallback for NE/E/SE. No mirrored replacements, duplicate weapons or fabricated frame counts. Walking, remaining attack directions, Evade and hit artwork remain outstanding. Keep existing weapon behavior and the 0.20 s Dagger attack presentation duration.


## Rogue-dev.4 east attack artwork

East-facing attack art appended to the existing Dagger candidate. Six directions now authored (24 poses); NE and SE remain on matching base fallback. The prior 20 poses, their right-hand occlusion, and attack timing are preserved. No mirrored replacements or mechanics changes. Walking, diagonal attacks, Evade, hit artwork, and visual/device acceptance remain open.


## Rogue-dev.5 diagonal attacks

All eight Dagger attack directions now have four authored poses, with the NE/SE strips appended without changing the prior 24. Right-hand weapon continuity and NW body occlusion retained. Existing immediate hit timing and 0.20 s visual duration unchanged. Strict eight-direction validation restored. Walking, Evade and hit artwork and device acceptance remain open.


## Rogue directional visual acceptance gate

The user identified duplicate-looking orientations in concept reference boards. The exact ready and attack atlases were visually audited. Replace prior generated direction boards with the actual-asset compass and frame audit documented in [DESIGN-ROGUE-DIRECTION-ACCEPTANCE.md](DESIGN-ROGUE-DIRECTION-ACCEPTANCE.md). SW attack indices 4–7, N attack 16–18 and SE attack 28 are priority visual correction targets. Engine index/crop checks are not semantic orientation checks. Art review remains open; no game code or runtime assets changed by this audit.
