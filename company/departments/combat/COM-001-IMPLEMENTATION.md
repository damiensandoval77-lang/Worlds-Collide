# COM-001 implementation handoff

## Implemented

The owned module adds a compact shoulder/torso anticipation accent to Faultline's third basic and a short pose accent after confirmed enemy contact. It samples authoritative simulation time and contributes only upper-body rotations to the retained rig. Misses and prop/site-only contact keep normal follow-through. The module clears the retained output on every ineligible frame and cannot grant rewards or alter combat mechanics.

The implementation uses the existing 0.16-second impact and 0.64-second duration. It creates no new attack state machine, animation timer, input binding or save schema. Base damage (46) and range (120) remain in the existing resolver.

The exact shared integration contract is [COM-001-integration.md](../../requests/combat/COM-001-integration.md). Root owns those shared adapters and the final publication.

## Delivered files

| Path | Purpose |
| --- | --- |
| `features/combat/finisher-presentation.js` | Pure sampler and retained-buffer quaternion composition |
| `tests/combat/finisher-presentation.test.cjs` | Twelve isolated phase, eligibility, rotation and storage-contract groups |
| `tests/combat/finisher-resolver.test.cjs` | Ten groups that execute the actual integrated combat resolver in a VM with recorded engine-effect stubs |
| `tests/combat/finisher-presentation-verify.cjs` | Desktop and two phone-size actual-render/input verifier, plus unchanged-baseline capture mode |

## Observed checks

- `node tests/combat/finisher-presentation.test.cjs`: **12 groups passed**.
- `node tests/combat/finisher-resolver.test.cjs <coordinator rpg-combat.js>`: **10 groups passed**, against SHA-256 `d50e38d2b93a50b61d0be6e6af7eefc5729ec30009b41679e53baa51009fef06`.
- Syntax checks for both resolver and browser verifiers passed.
- Unchanged local v0.29 assembly completed with original immutable-build checksum verification.
- The baseline browser command failed at browser launch: `/usr/bin/chromium` had no `/usr/lib/chromium/chromium` executable. No page was opened, and no baseline screenshot or rendered improvement is claimed.

The VM checks verify exact contact timing/damage, monotonic swing identity, true enemy-hit counts, prop/site-only resolution, blocked sight, nonallocating current-record reads, cancellation, lifecycle rejection, and isolation from a later skill/ultimate. Recorded engine-effect stubs are not actual collision or visual evidence.

## Browser verifier scope

The verifier stages the existing real practice lane and uses native keyboard or simultaneous touch contacts for movement and attacks. It records windup, contact and recovery for stationary hit, moving hit, miss and dodge cancellation at 1100×650, 844×390 and 667×375. Integrated runs produce matched baseline-disabled/feature-enabled screenshots at the same simulation time, compare actual WebGL pixels, verify unchanged gameplay snapshots and check draw-call/allocation counts.

It also checks the original 120-unit targeting boundary, wall rejection, subsequent skill/ultimate isolation, pause/resume, reset, hero switch, death, other heroes, saved state and trusted input delivery. The query-gated preview affects only the new presentation contribution.

Commands from the relevant assembled worktree:

```sh
node tests/combat/finisher-presentation.test.cjs
node tests/combat/finisher-resolver.test.cjs
CHROMIUM_EXECUTABLE=/usr/bin/chromium node tests/combat/finisher-presentation-verify.cjs --baseline
CHROMIUM_EXECUTABLE=/usr/bin/chromium node tests/combat/finisher-presentation-verify.cjs
```

Use the environment's verified Chromium executable or normal Playwright installation. The above executable path describes the attempted builder command, not an assertion that the executable is installed everywhere.

## Status and remaining review

Owned implementation and focused deterministic verification are complete. The coordinator's actual resolver adapter passed its focused contract tests. Integrated renderer/assembly registration, working-browser execution, independent visual/implementation review, existing full candidate regression, and public deployment acceptance remain required. This file does not mark COM-001 live or alter the hash-bound setup brief/backlog review. No existing shared source, immutable build part, department brief, backlog, setup-review hash or remote branch was changed by this builder.
