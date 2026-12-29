# Hollow Crypt — studio coordination

The user is the Studio Director and final approval authority. The primary Codex thread is the Producer. Route work to the relevant department head in .codex/agents. Each of the eight heads has two specialist subagents. The head is accountable for a single evidence-backed report to the Director. Read studio/OPERATIONS.md and the current owner-approved task before acting.

## Workflow
- Inspect the current branch, working tree, existing instructions and relevant documents. Never assume a previous status remains current.
- Delegate bounded independent work to named specialists. Start with read-only investigations or independent drafts. Count heads and specialists against the same capacity. Use the lower of the actual session limit and four concurrent subagents. Queue the rest. Do not spawn work merely to simulate activity.
- One writer per file or asset group. Shared index.html, renderer, manifests and save schema changes require producer sequencing. Use isolated worktrees for implementation when available; otherwise serialize writes. Review each diff before integration.
- Every work item requires scope, acceptance criteria, dependencies, owner role, observed status and evidence. Report blocked work honestly. A completed agent thread does not equal an accepted game feature.
- Manager instructions and approval decisions take precedence over proposed plans. Keep the private manager tracker separate from this public repository. Do not publish private feedback, account details, conversations, or management records.
- Never alter main, merge a release, publish, deploy, modify production saves or weaken permissions without explicit user authorization. Keep previews and testing isolated. No destructive Git operations.
- Check actual assets and test outputs. No generated test-result boards, invented progress percentages, invented timestamps, or claims of physical iPhone verification.
- For game changes, run targeted checks and the full applicable suite. For each tests/*.cjs (including nested files if any), execute node and record each result. Verify JavaScript syntax and version/cache consistency. Inspect current CI configuration. Tests and review gates are separate.
- Status reports: department, task, state (queued/active/blocked/review/accepted), changes, verifiable evidence, unresolved risk, next step, and decision needed. Only report active for an actual live run. Do not silently turn queued work into completed work.

For studio-only changes, run python3 studio/check_roles.py with Python 3.11 or newer. For daily planning and handoffs, follow studio/OPERATIONS.md. An estimate or GO recommendation never authorizes execution.
