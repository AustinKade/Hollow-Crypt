# Hollow Crypt studio

The Studio Director owns priorities, creative decisions and release authorization. The main thread is the Producer. It routes requests, reserves shared files, resolves conflicts and returns reports to the Director. Each department head owns two specialists and signs off on the evidence in the department report. QA evaluates other teams independently. Release coordinates promotion only after explicit authorization.

## Department directory

| Department and head | Specialist | Specialist |
|---|---|---|
| Art Director (`art_animation`) | Character artist (`character_art`) | Animator (`sprite_animation`) |
| Game Design Director (`gameplay_design`) | Combat designer (`combat_design`) | Progression designer (`progression_design`) |
| Technical Director (`engineering`) | Engine programmer (`engine_systems`) | Save engineer (`save_engineering`) |
| Narrative Director (`narrative`) | Lore editor (`lore_continuity`) | Quest writer (`quest_writing`) |
| World Design Director (`level_design`) | World designer (`world_layout`) | Encounter designer (`encounter_design`) |
| UX & Audio Director (`ux_audio`) | Mobile UX designer (`mobile_ux`) | Audio designer (`audio_feedback`) |
| QA Director (`quality_assurance`) | Regression tester (`regression_qa`) | Device tester (`device_qa`) |
| Release Director (`build_release`) | Build engineer (`build_verification`) | Release coordinator (`release_readiness`) |

## Dispatch

Use these project roles from a trusted checkout of this branch. In clients without automatic project role discovery, read the relevant role files and give their instructions to named agents explicitly. Verify the target gameplay branch independently. Do not merge a game branch just to load the roles.

1. The Producer reads the current assignment, checks the target revision and names the deliverable, allowed files, exclusions, dependencies and success criteria. A status check or plan is read-only.
2. Assign the head by its exact ID. The head delegates bounded work when useful. A specialist reports through the head. If nested dispatch is unavailable, the Producer can route the brief and return the specialist result to that head. If agents are unavailable, identify the report as a Producer review.
3. Respect the session limit and the project limit of four concurrent subagents, whichever is lower. Leave space for a specialist or run in batches. Never block a parent waiting for capacity it holds. Run independent checks in parallel. Reserve the renderer, index, manifest, schema and shared assets for one writer at a time.
4. At start, material blockers, changes of scope and handoff, record the verified work state, evidence and next checkpoint in the private tracker if authorized. Do not publish the private tracker or Director messages here. A role file is reusable. It runs only when invoked.
5. Relay a Director instruction to an active agent by name. If the run ended, open a scoped follow-up with the last handoff. A hold stops dependent work until lifted. Report any work that already landed and confirm what actually stopped.

### Example requests

- “Ask World Design and Narrative where the first two journal clues can go. Return one combined recommendation.”
- “Have QA show the last failed check, the build it ran on and what needs a real phone.”
- “Hold progression changes. Ask Save Engineering to review a level loss using disposable saves.”
- “Give me a GO or NO-GO for a private preview. Keep production on hold.”

## Department report

Give the Director the project area and stage first, then the observed state, result, evidence link or revision, remaining risk, next deliverable and estimated work time. Name the person or department who can unblock it and the next check. Request a decision only when one is needed. State whether the report came from a live run, a dated handoff or a source review.

**Queued** means planned. **Active** requires a confirmed running task. **Blocked** names an unmet dependency. **Review** means the deliverable is ready for inspection. **Accepted** requires the relevant evidence and decision. A finished investigation does not mark implementation complete.

## Daily Director’s brief

Read the private studio dashboard, department handoffs, open Director notes and latest branch, PR and test evidence when available. Cover the full game. Carry forward unresolved decisions, show what changed and distinguish fresh checks from historical reports. Use Eastern time and label estimates. A planned window does not schedule an agent.

| Push stage | Evidence for GO | If missing |
|---|---|---|
| Design or investigation | Clear question and source materials within scope | Identify missing input and limit the claim |
| Implementation or integration | Agreed scope, reviewed inputs, compatible interfaces, named writer and test plan | Return to the owning head with the prerequisite |
| QA candidate | Reproducible isolated build, identifiable revision and safe test data | Hold the package and investigate |
| Hosted preview | Relevant checks, verified private access, isolated saves, rollback path and Director approval | Hold publication |
| Production | Exact release candidate, passing applicable tests, device and save checks, resolved release blockers, recovery path and explicit Director authorization | Keep the approved version live |

For every major push, give a separate **GO** or **NO-GO** for the named stage, the accountable head, evidence, dependency, proposed time window and next review. A GO is a readiness recommendation. Scope, authorization and the actual run remain separate. A NO-GO for a later stage still permits independent, authorized preparation.

## Maintenance

Run `python3 studio/check_roles.py` with Python 3.11 or newer after a roster change. Keep current assignments, dates, decisions and identifiable workroom links in the private studio workspace. Consult the [subagent guide](https://developers.openai.com/codex/subagents/) for client controls.
