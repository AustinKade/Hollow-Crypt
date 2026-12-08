# The Hollow Crypt — Master Development Roadmap

Approved 2026-12-08. Stable baseline v0.6.3.1, production commit e76f7120ed241b742c2425b8b9fde6fb5d8181bb. Production iPhone QA 35/35; automated suites 20/20. The original major milestones were reconstructed in conversation; intermediate additions below are approved planning objectives, not implementation authorization.

## Completed milestones
| Version | Objective |
|---|---|
| v0.1.0 | Core engine |
| v0.2.0 | Graphics and combat |
| v0.3.0 | Branching skill trees |
| v0.4.0 | Equipment and loot |
| v0.5.0 | First dungeon |
| v0.6.0–v0.6.3.1 | Additional classes, dungeon refinement, bosses, bestiary, graphics and performance |

## Approved future roadmap
| Version | Objective | Scope |
|---|---|---|
| v0.6.4 | Combat expansion | Class-specific mechanics, weapon-dependent attacks, additional active abilities, enemy telegraphs, status effects, balancing |
| v0.6.5 | Equipment and progression | Named equipment, boss-exclusive loot, set bonuses, additional attributes, enhancement and crafting foundations |
| v0.6.6 | Worldbuilding and lore | Main narrative, crypt history, enemy/boss origins, lore journal, environmental storytelling, camp characters and NPC foundations |
| v0.7.0 | Second dungeon | New environment, enemies, bosses and hazards |
| v0.7.1 | World navigation | World map, entrances, travel and area unlocks |
| v0.7.2 | Exploration | Secrets, optional encounters, hidden treasures and puzzles |
| v0.7.3 | NPCs and quests | Merchants, characters, objectives and rewards |
| v0.7.4 | World integration | Narrative progression, interconnected locations and balancing |
| v0.8.0 | Optional prestige | Permanent rewards; retain central RPG progression |
| v0.8.1 | Advanced specialization | Expanded skill paths and builds |
| v0.8.2 | Advanced crafting | Enhancement, rare materials and masterwork items |
| v0.8.3 | Endgame challenges | Enhanced difficulty and optional elite bosses |
| v0.8.4 | Progression balancing | XP, loot, economy and difficulty |
| v0.9.0 | Audio | Sound effects, ambient music and boss themes |
| v0.9.1 | Visual polish | Animation, particles, transitions and UI |
| v0.9.2 | Optimization | Rendering, memory and battery |
| v0.9.3 | Accessibility | Controls, text scaling, audio and visual options |
| v0.9.4 | Native application | iOS packaging, integration and save compatibility |
| v0.9.5 | Commercial preparation | Monetization, privacy, licensing and store assets |
| v0.9.6 | Beta testing | TestFlight, device compatibility and external playtesting |
| v0.9.7 | Release candidate | Final defects and acceptance |
| v1.0.0 | Official release | Complete cohesive gameplay experience |

Investigate App Store architectural requirements during v0.6.x; defer full packaging and commercial preparation to v0.9.x. The project remains an isometric soulslike RPG, not a roguelike. Interconnected exploration and permanent character progression are core goals.

## v1.0.0 proposed acceptance criteria
Complete primary narrative; multiple interconnected dungeon environments; distinct playable classes; branching specializations; expanded loot and equipment; crafting and enhancement; unique bosses and enemies; optional prestige; complete audio/visual presentation; stable saves; mobile optimization; platform compliance and release testing.

## Required lifecycle
1. Requirements and feature approval.
2. Isolated development branch.
3. Staged implementation.
4. Automated regression.
5. Cloudflare QA preview deployment.
6. Interactive iPhone QA.
7. Defect resolution and retesting.
8. Production release candidate.
9. Explicit production approval.
10. Deployment and smoke testing.
11. Persistent documentation and closure.

Preserve player saves, production stability, automated coverage and rollback readiness. Never treat roadmap approval as approval to implement a detailed feature plan or deploy production.

## v0.6.4 planning stages
1. Audit existing combat and abilities.
2. Weapon-dependent mechanics.
3. Warrior expansion.
4. Rogue expansion.
5. Mage expansion.
6. Status effects and interactions.
7. Enemy and boss balancing.
8. Integration, regression and QA.
