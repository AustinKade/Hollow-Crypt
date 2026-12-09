# v0.6.5 detailed balance proposal — pending owner approval

Baseline v0.6.4.1. Retain eight slots, six rarities, item levels 1–18, weapon profiles, permanent progression and existing save data.

## Named equipment
Additional boss reward, not replacement for guaranteed ordinary drop. Floor chances 15/18/20/22/25%; uniform choice among that boss's three catalog entries; tenth consecutive eligible clear without named drop guarantees one, tracked per boss. Reset counter on named award. Legendary floors 1–4, Mythic floor 5. Class/slot restrictions remain. Named identities stable; effects are bounded, do not bypass boss immunity.
| Floor | Name | Base/slot | Effect |
|---|---|---|---|
|1|Kingsfall Blade|Warrior sword|10% damage against staggered enemies|
|1|Crown of the Fallen|Warrior helmet|8% max HP|
|1|Royal Signet|All ring|10% gold earned|
|2|Marrowfang|Rogue dagger|20% bleed damage|
|2|Ossuary Staff|Mage staff|10% special damage|
|2|Architect's Pendant|All amulet|10% XP earned|
|3|Warden's Judgment|Warrior mace|10% damage against ordinary elites|
|3|Unbroken Bulwark|Warrior shield|5 percentage points active guard reduction, cap 70%|
|3|Ironbound Greaves|Warrior boots|8% armor|
|4|Tidecaller's Wand|Mage wand|15% chill effectiveness within existing cap|
|4|Drowned Mantle|Mage chestplate|10% barrier capacity|
|4|Ring of the Deep|All ring|25% relative reduction in water movement penalty|
|5|Sovereign's Ruin|Warrior axe|15% relative cleave damage|
|5|Voidstep|Rogue short sword|10% relative positional bonus|
|5|Heart of the Abyss|All amulet|20% passive resource regeneration|

## Sets
Four armor slots per class, rare or higher; 10% of eligible rare+ ordinary armor rolls from floors 2–5 become a matching class set piece. No named item counts as set piece unless explicitly defined (none initially). Ironbound: 2 pieces +10% armor, 4 pieces Guard cost 20. Shadowweave: 2 +5% movement speed, 4 Evade cost 20. Arcane Covenant: 2 +10% special damage, 4 Ward cost 20. Recompute from equipped unique slots, no permanent stat mutation. HUD shows actual cost. Duplicate named effects do not stack; existing status and cooldown caps remain.

## Enhancement and crafting
+0 to +5; each rank +5% of original numeric item attributes, round once when computing stats, preserve base values; no random failure or destruction. Costs for next rank: gold 100/200/400/800/1600; Iron Shards 2/4/6/8/10; Crypt Essence 0/0/1/2/3. Costs fixed across rarities for initial QA. Salvage explicitly confirmed, only unequipped unlocked items; yield rarity index + 1 shards. Boss clear yields 1 essence, once per kill. Materials cap 9999 each; overflow explicitly reported, no silent loss. No full crafting recipes or rerolling in this milestone; establish recipe definitions and material UI.
Full pack: ordinary drop existing auto-sale unchanged; named/set items go to persistent claim stash (max 20; when full, suspend special award and preserve pity eligibility, notify player; never silently sell special item). Require atomic reward handling and save validation. Claim only with free inventory slot. No inventory-cap expansion in initial proposal.

## Acceptance
All 28 baseline suites plus new schema, migration, seeded loot, pity, set, effects, enhancement and transaction tests. Preserve old saves and original IDs. Older runtime must accept serialized base items; optional metadata ignored or retained, document downgrade loss risks and preserve export backup. Test full stash, full inventory, locked items, death, duplicate rewards, invalid imports, pause, all classes/floors and survival. Device QA for tooltips, controls, economy and performance. No production or QA publication without applicable approval. Values are initial tuning proposals, not implemented or balanced results.
