# v0.6.4 Combat Expansion — approved 2026-12-08
Baseline: v0.6.3.1, main e76f7120ed241b742c2425b8b9fde6fb5d8181bb. All eight feature packages approved. No production publication authorized.

## Scope
1. Seven weapon profiles; use existing item base/name mapping, retain default class attacks when unequipped. Damage/speed/range multipliers: Sword 1/1/1, Axe 1.25/.8/1.05, Mace 1.1/.9/.9, Dagger 1/1/1, Short sword 1.2/.85/1.2, Staff 1/1/1, Wand .75/1.3/.9. Axe cleave, mace stagger, dagger bleed; staff/wand distinct projectile cadence. Preserve item attributes.
2. Warrior Resolve (0–100), pressure and defensive actions; guard, stagger and cleave.
3. Rogue Momentum (0–100), attacks and evasions; positional bonuses and collision-safe evade.
4. Mage Arcane Charge (0–100), successful attacks; elemental interactions and barriers.
5. Retain nine abilities and append Bulwark, Phantom Step, Arcane Barrier at index 3; preserve old indices and save semantics. Defensive action and selected special remain separate.
6. Status framework: bleed, burn, chill, stagger, vulnerability, guard, barrier; bounded duration/stacking, boss immunity to hard control, preserve existing boss-specific mechanics.
7. One contextual action button, resource HUD, no removal of automatic basic attacks. Support keyboard and touch.
8. Balance existing five bosses and enemies without changing arena sizes, core attack patterns or loot/XP progression. Initial tuning values subject to test results and QA.

## Mandatory acceptance
- v0.6.3.1 saves load; equipment attributes and rarity preserved; existing abilities/specializations work.
- Seven distinct weapon behaviors, three distinct class identities; new abilities in both modes.
- Boss resistance, wall/gate collision, no duplicate loot/XP, all five encounters functional.
- No noticeable iPhone performance regression.
- All 20 baseline regression suites and new combat tests pass.
- Cloudflare QA passes before production approval.

## Execution policy
Implement on dev/v0.6.4 in stages, run automated regression at each stage, preserve main, existing QA and rollback. Deploy only to QA after automated gates. Production requires separate explicit authorization. Document actual results and any deviations.
