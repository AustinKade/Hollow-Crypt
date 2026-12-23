# Hollow Crypt — Warrior artwork on-demand loading experiment

Branch: `dev/art-on-demand` (branched from `dev/art-foundation` at `v0.6.6-art.2`)

**Status:** isolated development candidate, not released or deployed. `main` and the existing art-foundation preview are unchanged.

## Motivation

The previous art.2 loader requested both Warrior weapon pose atlases and three Sword animation atlases at startup, regardless of the player's class and weapon. These five images have an approximate combined **30 MiB decoded RGBA allocation**, before browser and rendering overhead. That figure is theoretical (width × height × four bytes), not an actual iPhone memory measurement.

## Implemented loading behavior

- **Warrior Sword:** preload the Sword pose, Sword walk, and Sword attack atlases. Keep the reactions atlas deferred.
- **Warrior Axe:** preload only the Axe pose atlas.
- **Other classes / unsupported weapons:** do not fetch Warrior art; keep the existing classic character renderer.
- **Guard and damage reactions:** request Sword reactions on first use. While unavailable or loading, display the directional Sword pose rather than blocking combat.
- **Weapon/class change or re-enabling art:** request the new applicable weapon's assets without resetting saved data.
- **Explicit full preload:** `HollowCryptArt.load()` still requests every atlas, retains its cached-promise contract, and reuses existing or pending asset requests.
- **Per-asset failures:** fail back to usable poses or the classic renderer. A broken optional atlas never affects the game's position, HP, damage, collision, or save behavior.
- **Offline:** existing service worker independently caches optional art files. They may be downloaded to the offline cache without being decoded by the active page.

## Expected impact and limitations

When the initial active class is Warrior Sword, only **three** of the five atlases are decoded before reactions, approximately three-fifths of the old five-atlas allocation if all atlases have comparable dimensions. Axe-only and unsupported-class starts require less. These are capacity estimates, **not** measured peak memory, GPU texture footprint, download time, or frame rate.

This first implementation **does not evict already loaded artwork on later weapon switches**. A session that uses both weapons and Sword reactions can still reach the old five-image decoded footprint. Disposal, artwork atlas repacking, and authored Axe/Mace animation remain subsequent work.

The first guard or hit may briefly show the base directional pose before the reactions atlas finishes loading. This is an explicit non-blocking fallback; inspect whether the transition is readable on an actual iPhone.

## Verification plan

Automated:

- `tests/art-on-demand.cjs` checks selective Sword/Axe requests, reaction activation, reuse by legacy full preload, unsupported-class fallback, per-asset failure, and game integration hooks.
- Run the complete existing regression collection, HTML and art module syntax gates, and CI before evaluating a public or private QA preview.
- No existing save keys or gameplay rules are intentionally changed.

Physical iPhone QA (still required):

1. Launch as Warrior Sword on Wi-Fi, then on a throttled connection; verify base sprite, walk, and first strike appear reliably.
2. Guard and take a hit; confirm nonblocking fallback, reaction art eventual readiness, and no incorrect hit timing.
3. Swap Sword ↔ Axe and switch to Rogue/Mage in a test save. Confirm visible art or classic fallback without a stuck/hidden character.
4. Run a matched Floor 1 and boss-arena encounter with Classic and on-demand art; compare device memory pressure, stutter, touch response, and overheating, using measured diagnostics if available.
5. Test returning from background, offline cached reopen, update installation, and save export/import without touching production site data.

## Shipping gate

Do not merge into `dev/art-foundation`, deploy this code as the art.2 preview, or alter `main` until the complete CI run and an isolated device QA pass. If promoted, assign a new build/version identifier and service-worker cache name before deployment so testers cannot confuse this branch with art.2.
