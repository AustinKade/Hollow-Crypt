# Studio operating model

This branch contains project-scoped Codex custom-agent definitions, not running agents or new GitHub identities. The coordinator is the primary Codex thread. These instructions do not create a separate sandbox or bypass the parent session's permissions. Agent configurations inherit the user's selected model and permission policy; the four-thread cap is a starting point to control cost and merge conflicts.

| Agent name | Department | Mission |
|---|---|---|
| art_animation | Art & Animation | Character, weapon, environment art direction and animation asset production. |
| gameplay_design | Gameplay & Systems Design | Combat feel, weapon balance, progression and player systems. |
| engineering | Gameplay & Engine Engineering | Implement game code, rendering, animation adapters and save compatibility. |
| narrative | Narrative & Worldbuilding | Lore, quests, characters, dialogue and campaign canon. |
| level_design | Level & Environment Design | Dungeon encounters, overworld routes, scenery and readable spatial layout. |
| ux_audio | UI, UX & Audio | Mobile usability, interface, accessibility, sound and feedback. |
| quality_assurance | Quality Assurance | Independent regression, visual defect reproduction and device acceptance. |
| build_release | Build, Release & Operations | CI, reproducible packages, save isolation, preview delivery and release gates. |

## Start the studio

Use an up-to-date Codex desktop or CLI client with the repository checked out on a trusted working copy of studio/operations. If using other development branches, bring in only the approved studio configuration files rather than merging gameplay changes automatically. Keep approval prompts enabled. The official subagent guide is https://developers.openai.com/codex/subagents .

Start one main project thread with:

> Act as Hollow Crypt's Producer. Read AGENTS.md and studio/OPERATIONS.md. Spawn independent department agents for a read-only kickoff: art_animation checks the flagged direction audit and defines replacement assets; gameplay_design assesses Bow balance and test cases; quality_assurance reviews independent acceptance and the open Warrior device gate; build_release verifies current branch and isolated preview options. Use at most four concurrent specialists. Collect evidence, keep implementation and production deployment out of scope, and present the Studio Director with a status report and decisions before changing anything.

Follow a specialist's activity using the desktop app's agent threads or the CLI's /subagents command. To steer, ask the main Codex thread to send the instruction to the named active agent. For example: "Ask art_animation to hold the next sheet until the eight-direction audit is approved." If the agent is not running, start a bounded task rather than inventing a progress update. Reopen work in new runs using saved task briefs and evidence. The user can stop or redirect active runs using supported client controls. Persistent tasks and live execution are distinct.

## Handoff and acceptance

Queued → Active (actual execution) → Review → Accepted (required human and automated gates). Blocked means a named dependency prevents advancement. A result is not accepted just because its agent finished.

Each handoff includes scope, base commit, worktree or branch, changed files, test commands/results, artifact or PR link, open defects, and requested decision. The producer resolves cross-department dependencies and file ownership. Record exact owner approvals and evidence on the private studio tracker; no invented percentages or unverified completion.

## Current milestone boundary

Rogue directional correction before remaining Dagger artwork; preserve the approved right-hand grip. Latest confirmed executable baseline is rogue-dev.5 with 44 passing regression suites; the subsequent directional audit is documentation-only. Warrior device acceptance, earlier duplicate-mace report, remaining Rogue walking/reaction art, Short sword/Bow art, and final Bow balance are not complete. The Director chooses when to proceed with dependent integration. Production remains unchanged.

The studio system does not replace human visual review, iPhone testing, or deployment approval.
