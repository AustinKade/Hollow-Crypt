# v0.6.5 — Equipment and progression expansion (proposed implementation plan)
Baseline: production merge b4a62980d12750d0e6f46f22b15dab2c496b59a9, v0.6.4.1. Accepted QA: 41/41; automated 28/28. Live production v0.6.4.1 confirmed by project owner on 2026-12-08. Release accepted; HC-064-001 closed.

## Existing architecture audit
Eight equipment slots; six rarities; item level 1–18; inventory capacity 40; eight attribute types; class-specific equipment; random item generation; boss guaranteed drop with minimum rarity 2. Existing saves strictly validate item fields, attributes, IDs and class compatibility. Full packs auto-convert ordinary drops to gold.

## Proposed stages (detailed design approval required)
1. Schema and migration: optional metadata for named items, set membership, enhancement and materials. Preserve all legacy gear, IDs, lock state, inventory and equipped slots. Define safe downgrade/export behavior.
2. Named items: data-driven catalog, deterministic identity, explicit tooltips, unique bounded effects.
3. Boss-exclusive loot: distinct tables for all five bosses, retain guaranteed ordinary drop; proposed rates and full-pack handling to be approved.
4. Equipment sets: class-appropriate set pieces, two-/four-piece thresholds, recompute bonuses from equipped pieces only.
5. Expanded attributes: bounded effects integrated with existing combat and status framework; avoid unbounded stacking and boss exploits.
6. Enhancement: gold and material costs, preview, deterministic success, cap, no accidental item destruction; preserve lock semantics.
7. Crafting foundations: material ledger and acquisition, recipe definitions; defer advanced crafting to v0.8.2.
8. Economy, integration, regression, isolated QA and iPhone acceptance.

## Proposed acceptance gates
Legacy save round trip; no lost or duplicated equipment, materials, gold or rewards; class/slot validation; full pack behavior; named drops restricted to intended sources; set bonus equip/unequip reversibility; enhancement cost atomicity and cap; no stat exploits; all 28 existing suites plus dedicated tests; all five floors and survival; no mobile performance regression. Production remains isolated until explicit release approval.

Exact catalog, drop rates, set effects, enhancement costs/caps and material rules require approval before implementation. No gameplay changes in this planning commit.
