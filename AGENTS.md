# Hollow Crypt — studio coordination

The user is the Studio Director and final approval authority. The primary Codex thread is the Producer / Technical Director. Use the eight custom specialists in .codex/agents when tasks can be delegated independently. Read studio/OPERATIONS.md and the current owner-approved task before acting.

## Workflow
- Inspect the current branch, working tree, existing instructions and relevant documents. Never assume a previous status remains current.
- Delegate bounded independent work to named specialists; start with read-only investigations or independent drafts. At most four active specialists per session; queue the rest. Do not spawn work merely to simulate activity.
- One writer per file or asset group. Shared index.html, renderer, manifests and save schema changes require producer sequencing. Use isolated worktrees for implementation when available; otherwise serialize writes. Review each diff before integration.
- Every work item requires scope, acceptance criteria, dependencies, owner role, observed status and evidence. Report blocked work honestly. A completed agent thread does not equal an accepted game feature.
- Manager instructions and approval decisions take precedence over proposed plans. Keep the private manager tracker separate from this public repository. Do not publish private feedback, account details, conversations, or management records.
- Never alter main, merge a release, publish, deploy, modify production saves or weaken permissions without explicit user authorization. Keep previews and testing isolated. No destructive Git operations.
- Check actual assets and test outputs. No generated test-result boards, invented progress percentages, invented timestamps, or claims of physical iPhone verification.
- Run targeted checks and the full applicable suite: for each tests/*.cjs (including nested files if any), execute node and record each result; verify JavaScript syntax and version/cache consistency. Inspect current CI configuration. Tests and review gates are separate.
- Status reports: department, task, state (queued/active/blocked/review/accepted), changes, verifiable evidence, unresolved risk, next step, and decision needed. Only report active for an actual live run. Do not silently turn queued work into completed work.

See studio/OPERATIONS.md for the specialist roster and starting instructions.
