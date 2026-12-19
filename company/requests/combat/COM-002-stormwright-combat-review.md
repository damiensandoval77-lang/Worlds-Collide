# COM-002 Stormwright: independent Combat design review

## Decision and exact scope

**Approve the proposed Stormwright envelope and presentation contract for bounded prototype preparation. No Combat design correction is required.** This does not approve implementation, rendered quality, balance, publication or another hero. The verified public-v0.30 baseline and Integration's exact shared-hook authorization remain prerequisites; COM-002 stays queued and the current release is unaffected.

Reviewer: `/root/review_combat_enemies_v030`, independent of builder `/root/combat_build_v030`, 2026-12-19. Independently read the proposal, separate World Art review, current resolver/input lifecycle, retained renderer and prospective assembly/verifier boundaries. No tests or renders were run.

| Reviewed document | SHA-256 independently matched |
| --- | --- |
| `COM-002-stormwright-pose-proposal.md` | `69e6af6395e2d712febd307f1de4e27fca6182c048a5469e77f269bea655c532` |
| `COM-002-stormwright-art-review.md` | `b7e42b81358216887e01383963098a4048f897e18733a886cfd0e73ca9efd937` |

## Authoritative timing, targets and links

The proposed mechanics match `chainWindup`, `chainTiming`, `chainDamage`, `chainRange` and `basicAttack()`:

| Zero-based step | Contact | Action end | Base damage | Range | Added contribution ends |
| --- | --- | --- | --- | --- | --- |
| 0 | 0.070 s | 0.370 s | 22 | 105 | 0.150 s |
| 1 | 0.085 s | 0.400 s | 26 | 110 | 0.185 s |
| 2 | 0.120 s | 0.520 s | 30 | 130 | 0.250 s |

Offsets are relative to the authoritative swing start. Contribution expiry cannot end the action, advance the chain or release its input lock. Preserve the one-second chain-reset rule, buffer priority, current `punch_right` clip scaling and 0.105-second action-transition blend.

The resolver selects at most two living primary targets using current range, facing and sight checks. Step 2 links from the first selected primary to at most two additional living visible targets within 135 units, excluding both primaries, for 18 base damage each. Preserve link origin/order, third-step push, Conductor multiplication and rounding, stun/boss handling, charge and rewards. The proposal correctly requests no resolver change, extra hit event or link-dependent pose amplification.

## Eligibility and confirmed-contact boundary

Use the current nonallocating `WC.combat.presentationState()` result. Require the positive safe-integer swing ID, basic action, hero 2, integer step 0–2, finite ordered timestamps and current time within the action. Clear all 57 output components on every call, including null, invalid and unselected profiles. Other heroes and Stormwright's non-basic actions receive zero contribution.

`resolveSwing()` sets `hit=true` before target selection, so that flag alone cannot authorize an accent. The proposal correctly requires resolved positive integer primary `confirmedHits`. Misses, wall rejection and prop/site-only contact retain normal follow-through. Extra lightning targets neither create another pulse nor increase its amplitude.

The anticipation and confirmed-contact pulses are nonoverlapping and zero at contact and their endpoints. A late observation samples absolute elapsed simulation time; it cannot replay contact from a new local clock. Repeated rendering is deterministic and cannot consume a hit. The accepted short envelopes must not be lengthened or amplified without review merely because an initial render is hard to read.

## Cancellation and pose history

Current clear-input, dodge, guard, reset, hero-switch and executed skill/ultimate paths invalidate the swing; the accessor also excludes pause, death, clear, mismatch and expiry. Immediate next-sample zero is therefore the correct boundary. Do not retain an old swing or ease its contribution into a new action. A merely queued ability leaves the current basic intact until existing execution/cancellation occurs. Inspect native pause/cancel results before any fixture restores active rendering.

The renderer stores its normalized base quaternion in `state.q` before composition. Preserve that order and `delta × sampledBase` normalization using retained scratch storage; never contaminate `state.q`, `state.from`, clip/rest data or root translation. Reusing the existing 57-float and four-float buffers is sufficient. Select one profile per frame, clear the buffer when none applies, and preserve Aegis's brace. Parent-arm rotation moves the attached staff even with zero direct hand delta; World Art's numerical acceptance does not establish visual clearance.

## Integration and remaining evidence

The proposed changes to `apply-rpg.py`, `game-performance.js`, query-only `rpg-verify.js` and `department-acceptance.cjs` are appropriately narrow, but are not leased by this review. Preserve Faultline's unchanged COM-001 sampler and `finisherPreview()` meaning; a Stormwright bypass must not disable Faultline. Keep the renderer's absent-WC math path, resource counters, existing verifier and broader gates. The current combat dispatch verifies COM-001 only and cannot be reported as COM-002 evidence.

Future acceptance must compare all three steps, stationary/moving hit, miss/blocked/prop-only cases, pre/post-contact cancellation, native chain/buffer execution, links and Conductor, and subsequent skills/ultimate. Require unchanged mechanical outcomes and resource use plus actual full-speed, native-size desktop/844×390/667×375 frames. No new draw calls, uploads or recurring pose allocation are authorized. Published-source binding, shared-hook agreement, independent visual acceptance and full regressions remain outstanding.

Current source hashes independently match the proposal: `rpg-combat.js` `59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04`; `game-performance.js` `ab8c92970c8bc8a8033ffa482739f360ec7d2b334687fe3753516c333d1666b7`; COM-001 sampler `407eef0d2fe3407a8868b43625b273d4afc153536706e2511d8c0b138a3dee0e`. Only this separate review file was written; proposal, runtime, tests, backlog and release state are unchanged.
