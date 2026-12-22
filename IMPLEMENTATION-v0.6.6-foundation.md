# v0.6.6-dev.1 — Narrative and save foundation

Date: December 22, 2026

## Why this stage exists

The forthcoming lore journal needs discoveries that survive reloads, distinguish observation from story resolution, and can be added to existing characters safely. The old load path could fall back to a fresh in-memory character after an invalid save, while a later write could replace the stored source. Imports also adopted their candidate before knowing whether it had been saved.

This stage implements the narrative data layer and protected persistence before adding the journal screen or environmental interactions.

## Implemented scope

- Fifteen stable narrative entries: ten environmental records and five observable boss descriptions. The content is available to the data layer; it is not yet a player-facing journal.
- Independent discovery and read states, duplicate-safe mutations, supported bestiary backfill, and separate inactive story-anchor/Sundering fields.
- Known story data is validated. Unknown entry IDs/fields are retained; invalid or newer optional narrative payloads stay opaque and read-only while the valid character remains usable.
- Existing primary save identity remains `hollowCryptStandalone`. Existing fourth abilities still use `combatAbility` in serialized compatibility exports.
- The first original stored payload is preserved before the upgraded save is written. Its key is the primary key plus `Backup066`.
- Explicit imports/restores preserve a different displaced primary at the separate `Recovery066` key. That is the most recently replaced source, not unlimited undo history. Neither operation overwrites the immutable original backup.
- Whole-save load failures quarantine the source, prevent accidental saves and run entry, and expose exact raw recovery export. Unreadable storage, absent storage, and corrupt/empty stored content are distinct cases.
- Imports validate a separate candidate and adopt it only after a successful write. Backup or primary-write failure leaves the live character and durable primary unchanged.
- File imports have selection-token, revision, state-snapshot, and camp-view guards across asynchronous file reads. Selecting the same file again after failure is supported.
- Save operations check the last observed primary before writing; detected external changes block stale writes and route to Settings. localStorage does not provide atomic cross-tab compare-and-set, so this is a conflict-detection guard rather than a guarantee against every simultaneous-write race.
- Settings offers retry, session export, raw source export, backup export, replaced-save export, and deliberate backup restoration. Update & Restart proceeds only after a successful save.
- Malformed progression containers and non-string class values are rejected, preventing accepted structures from losing progression during JSON serialization.

## Preserved behavior

This stage does not change character XP formulas, skill trees, class resources, equipment slots, enhancements, enemy generation, combat inputs, boss mechanics, or death rewards. The eight equipment slots still include Off-hand. Ordinary boss records cannot resolve an anchor or trigger the Sundering. There is no new XP/item reward for the narrative registry.

The journal interface, Examine controls, physical lore placement, and immediate new-encounter observation hooks are subsequent work. Existing supported boss observations are backfilled when a valid save is loaded or imported. No new overworld, race, party, or conversion system is activated.

## Public narrative API

All narrative helpers accept the whole save object.

| Function | Contract |
|---|---|
| `freshNarrative()` | Independent schema-1 defaults. |
| `narrativeStatus(save)` | missing, supported, invalid, or future. |
| `initNarrative(save)` | Add defaults only if the property is absent. |
| `unlockNarrative(save,id,source)` | Record a supported new fact once; no persistence side effects. |
| `backfillNarrative(save)` | Use known, normalized supported bestiary evidence only. |
| `markNarrativeRead(save,id)` | Change the read state of a known discovery once. |
| `discoveredNarrative(save)` | Return known discovered entries without exposing undiscovered titles. |
| `discoverLore(id,source)` / `readLore(id)` | Copy the narrative candidate and commit it transactionally; failed writes do not mutate live narrative. |

The pure APIs are a preparation layer. Runtime interaction code must still verify proximity, encounter state, and the correct observation source before invoking them.

## Save recovery details

The original backup is the first stored payload encountered when this stage first saves or explicitly replaces a character. It is a raw byte-for-byte text snapshot, not a synchronized account backup. Restoring validates that payload and writes its compatible upgraded form to the primary; the raw backup itself remains unchanged.

If loading cannot read the primary at all, normal writes remain blocked. Retry first rereads and validates the actual stored state; it must not replace it with the fresh fallback. If parsing/validation fails, recovery export uses the original rejected bytes, including an empty string, rather than serializing fallback state.

Malformed/newer optional narrative data is preserved as JSON data, with a visible compatibility message and disabled narrative mutations. A malformed whole character is not silently repaired into a new character.

## Verification

Before implementation, all 30 existing regression suites passed.

The targeted `tests/stage066-narrative-save.cjs` suite currently passes 328 assertions across 28 scenarios covering existing character fields, all eight slots, fourth abilities, exact backups, narrative idempotency, source-aware backfill, opaque future data, invalid saves, read/write faults, stale writes, imports/restores, narrative transaction rollback, asynchronous import races, recovery navigation, and save-gated restart.

All 30 old test storage mocks were changed from a single shared value to key-aware storage. Their original gameplay assertions remain in place. This is needed to exercise the original/backup/recovery keys honestly.

The development workflow now watches `dev/v0.6.6` and recognizes the foundation version. Its production-configuration gate retains save-key compatibility and rejects QA-only markers; behavioral storage coverage replaces the old count of two string-literal occurrences.

After implementation, all 31 suites passed locally (the 30 existing suites plus the new foundation suite), in 14.07 seconds for the final complete run. The development configuration checks and inline JavaScript syntax checks also passed. No result here implies a physical iPhone test.

### Browser limitation

A real-DOM smoke test was attempted on a loopback-only test origin, but neither available Chromium path contained an executable browser. Playwright's bundle is absent; the system launcher points to a missing binary. No page opened and no real-browser application checks passed. Do not treat this environment failure as either an application failure or a clean-browser pass.

The targeted suite exercises actual Settings handlers and verifies the rendered control IDs in the generated markup, but that is not a replacement for a real browser/device check.

## Next implementation stage

1. Add Journal through the existing camp navigation.
2. Render only known discoveries with unread/read state and clear back navigation.
3. Add separate Examine input without reusing Guard/Evade/Ward.
4. Place lore objects after base generation using independent deterministic choices, preserving geometry and combat random sequences.
5. Record new boss observations before encounter cleanup, including the immediate final-floor completion path.
6. Run relevant integration checks and obtain actual browser/iPhone evidence before the QA/release workflow.

Source and canon references: the Library lore bible v1.1, gameplay reference v1.0, and development handoff v1.0. The latter defines HC-066-001/002 and later milestones. This commit is the first implementation stage, not the completed v0.6.6 release.

