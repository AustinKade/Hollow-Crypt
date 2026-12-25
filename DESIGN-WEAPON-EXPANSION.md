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
