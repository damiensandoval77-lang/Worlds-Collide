# COM-002: Stormwright three-step pose proposal

## Decision requested and evidence status

Builder: `/root/combat_build_v030`. Scope: **Stormwright only, hero index 2, existing basic steps 0–2**. This document proposes exact upper-body contribution bounds for Combat and World Art review. **Every amplitude and intended visual effect below is prospective and unmeasured.** No pose has been implemented, rendered, approved or published by this preparation. COM-002 remains queued; this document changes no runtime, tests, backlog or current release.

The proposal follows `COM-002-stormwright-first.md`, including its independent World Art preparation review. Runtime authoring still requires the reviewed numerical envelope, Integration's exact shared-hook decision/lease, and the published-v0.30 commit/public-byte/live-run binding. The inspected candidate and local source hashes below do not establish those publication gates. Faultline's accepted COM-001 sampler stays unchanged and enabled for ART-002; this proposal adds no other hero profile.

## Bound source snapshot

Inspected root checkout HEAD: `894e3b32adf92841e73370c7fe3f3a72fbaa2339`. Source facts in this proposal refer to these exact files, not an assumed deployment commit.

| Inspected file | SHA-256 |
| --- | --- |
| `company/requests/combat/COM-002-stormwright-first.md` | `da06bebf8925835b716d27d9b19bb4b2f5d3df51595e2cd6f234e70dfa9992fa` |
| `rpg-combat.js` | `59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04` |
| `game-performance.js` | `ab8c92970c8bc8a8033ffa482739f360ec7d2b334687fe3753516c333d1666b7` |
| `portrait-mesh.js` | `19f3adde67db1c8aa20a1d94dcd492121ca72ebd5777e04998935d9eca6e4883` |
| `features/combat/finisher-presentation.js` | `407eef0d2fe3407a8868b43625b273d4afc153536706e2511d8c0b138a3dee0e` |
| `apply-rpg.py` | `8403635912346e4a72c28e5301a787fb0361da96b0a8e3085c2a1c192acca516` |
| `rpg-verify.js` | `36428d43b7af02a993087d82de1b213821b08c11b47486cc20d5271b87368953` |
| `department-acceptance.cjs` | `f5dc471c571ef8ce2f7b7c8d1d1d1bbe250590a6af2e54af77734394eaf4415d` |

The inspected `_site/index.html` candidate SHA-256 is `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842`, matching the preparation handoff. Its exact `rigdata` script text hashes to `c4d6d942f96329a537f7a8581324e5aadeb21e7cf116edb2e11c3a9cbdec7d71`. Reading that JSON confirmed the hierarchy below and Stormwright's existing thirteen-frame `punch_right` clip, whose stored duration is `0.4399999976158142` seconds. `rigAnimation()` already scales this clip into each authoritative action duration. The proposal preserves that scaling and the existing 0.105-second Stormwright action-transition blend. No generated asset or immutable build part was changed.

Integration must rebind any changed shared source before authoring and record the verified published baseline separately. This inspection does not infer the outcome of production #73.

## Existing mechanics remain authoritative

| Basic step | `swing.step` | Contact after `started` | Action duration | Base damage | Range | Existing clip |
| --- | --- | --- | --- | --- | --- | --- |
| First | 0 | 0.070 s | 0.370 s | 22 | 105 | `punch_right` |
| Second | 1 | 0.085 s | 0.400 s | 26 | 110 | `punch_right` |
| Third | 2 | 0.120 s | 0.520 s | 30 | 130 | `punch_right` |

These values come from `chainDamage`, `chainRange`, `chainTiming`, `chainWindup` and `basicAttack()`. Preserve the one-second chain-reset rule, three-step progression, attack lock, input buffer and queued-ability priority. Do not shorten recovery or advance a later step when a contribution reaches zero.

`resolveSwing()` keeps its living-target, range, facing and line-of-sight selection, at most two primary targets, ordinary stun, and existing third-step push. The third step links from its first selected primary target to at most two additional living, visible enemies within 135 units, excluding the primary targets, for 18 base damage each. Keep `hurt()`'s Conductor multiplier, rounding, boss handling, charge and rewards unchanged. Only the resolver creates damage and link events. Link count never scales the pose amplitude or creates a second contact pulse.

Use the **current** object returned by existing `WC.combat.presentationState()`: `id`, `action`, `hero`, zero-based `step`, `started`, `at`, `until`, `hit` and `confirmedHits`. This is the existing nonallocating authority. Do not identify a basic from the shared clip, `p.combo`, an event-history copy or an old swing reference. `hit` means resolution ran; only positive authoritative `confirmedHits` permits the contact accent. Misses, blocked sight, and prop/site-only contact receive the existing clip's normal follow-through.

## Contribution convention and phase envelope

Proposed future owned file: `features/combat/basic-poses.js`. Its Stormwright sampler should use the **already established** `sampleInto(swing, now, angles)` contribution contract and existing `composeInto(angles, bone, x, y, z, w, out)` composition convention. The new file and its registration do not exist in the inspected source; no new runtime namespace or query API is assumed by this proposal.

All table vectors are **XYZ radians added as a quaternion contribution**, not replacement Euler poses. Follow the current `composeInto` multiplication exactly: build the same XYZ delta quaternion and left-compose `delta × sampledBase`, then normalize. Axes belong to that parent-relative rig transform, not screen or camera directions. The stated visual intentions and signs require rendered confirmation; a changed sign is a revised proposal, not an automatic approval.

Use two nonoverlapping smooth pulses, with no oscillation, overshoot, hold or contact replay. Let `S(u)=u*u*(3-2*u)` and let `P(u,k)` be zero outside `0<u<1`, `S(u/k)` before peak `k`, and `1-S((u-k)/(1-k))` afterward. For `t=now-started` and `W=at-started`:

- Anticipation: `A × P(t/W, 0.60)`, only while `started <= now < at` and `hit !== true`.
- Confirmed contact/recovery: `H × P((now-at)/C, 0.25)`, only after `hit === true` with a positive integer `confirmedHits`. `C` is the proposed duration in the next table, bounded by `until-at`.
- At every other time, output exact zeros. The two pulses never add to each other. Each component therefore stays between the minimum and maximum of zero, its A value and its H value, and within the stated absolute ceiling.

The table gives nominal offsets from `swing.started`. Actual sampling uses the authoritative timestamps; it cannot rewrite them. Contribution phase boundaries are mathematical values, not a claim that a rendered frame exists exactly at every boundary.

| Step and intended distinction | Anticipation rise / return | Existing contact | Confirmed accent rise / recovery | Maximum contribution span; zero remainder |
| --- | --- | --- | --- | --- |
| First: compact staff preparation and short response | 0–0.042 s / 0.042–0.070 s | 0.070 s | 0.070–0.090 s / 0.090–0.150 s (`C=0.080`) | No contribution after 0.150 s; zero through 0.370 s |
| Second: modest opposite torso coil and wider right-arm line | 0–0.051 s / 0.051–0.085 s | 0.085 s | 0.085–0.110 s / 0.110–0.185 s (`C=0.100`) | No contribution after 0.185 s; zero through 0.400 s |
| Third: stronger preparation and longer settled response | 0–0.072 s / 0.072–0.120 s | 0.120 s | 0.120–0.1525 s / 0.1525–0.250 s (`C=0.130`) | No contribution after 0.250 s; zero through 0.520 s |

Every pulse starts and ends at zero with zero endpoint slope. The contribution is also zero at the contact threshold; the original clip and existing effects still depict the authoritative strike. The small H pulse follows confirmed resolution without delaying or repeating contact. On a miss only anticipation is added; recovery stays on the unchanged clip. A late resolver observation samples the absolute current phase, never starts a fresh H pulse.

## Proposed per-step angular bounds

The exact affected-bone set is **1, 2, 3, 4, 5, 7, 8**. Bones **0, 6, 9, 10–18** receive zero direct contribution on every frame. Root translation, bone offsets, geometry, weights, clips, hips and legs remain unchanged. In particular, neither hand is directly rotated and no mantle bone is directly adjusted.

All numbers below are proposed radians. A and H are signed peak vectors; the final column is the per-axis absolute ceiling over the entire action. The largest proposed individual component is 0.170 rad, approximately 9.74 degrees. These local bounds do not establish a measured world-space staff-tip displacement or a collision-free pose.

### First basic (`step=0`)

| Bone | A: anticipation peak (x, y, z) | H: confirmed-contact peak (x, y, z) | Absolute ceiling (x, y, z) |
| --- | --- | --- | --- |
| 1 Spine | `(-0.015, -0.020, 0)` | `(0.010, 0.010, 0)` | `(0.015, 0.020, 0)` |
| 2 Chest | `(-0.035, -0.060, 0)` | `(0.025, 0.035, 0)` | `(0.035, 0.060, 0)` |
| 3 Head | `(0.015, 0.030, 0)` | `(-0.010, -0.015, 0)` | `(0.015, 0.030, 0)` |
| 4 LeftUpperArm | `(-0.025, 0, 0.025)` | `(0.020, 0, -0.015)` | `(0.025, 0, 0.025)` |
| 5 LeftForearm | `(-0.025, 0, 0)` | `(-0.015, 0, 0)` | `(0.025, 0, 0)` |
| 7 RightUpperArm | `(-0.100, -0.020, -0.025)` | `(0.085, 0.015, 0.020)` | `(0.100, 0.020, 0.025)` |
| 8 RightForearm | `(-0.070, 0, 0)` | `(-0.035, 0, 0)` | `(0.070, 0, 0)` |

### Second basic (`step=1`)

| Bone | A: anticipation peak (x, y, z) | H: confirmed-contact peak (x, y, z) | Absolute ceiling (x, y, z) |
| --- | --- | --- | --- |
| 1 Spine | `(-0.015, 0.025, 0)` | `(0.010, -0.015, 0)` | `(0.015, 0.025, 0)` |
| 2 Chest | `(-0.025, 0.080, 0)` | `(0.030, -0.055, 0)` | `(0.030, 0.080, 0)` |
| 3 Head | `(0.010, -0.035, 0)` | `(-0.010, 0.025, 0)` | `(0.010, 0.035, 0)` |
| 4 LeftUpperArm | `(-0.035, 0, -0.025)` | `(0.025, 0, 0.015)` | `(0.035, 0, 0.025)` |
| 5 LeftForearm | `(-0.035, 0, 0)` | `(-0.020, 0, 0)` | `(0.035, 0, 0)` |
| 7 RightUpperArm | `(-0.090, 0.040, 0.055)` | `(0.110, -0.030, -0.045)` | `(0.110, 0.040, 0.055)` |
| 8 RightForearm | `(-0.085, 0, 0.020)` | `(-0.045, 0, -0.015)` | `(0.085, 0, 0.020)` |

### Third basic (`step=2`)

| Bone | A: anticipation peak (x, y, z) | H: confirmed-contact peak (x, y, z) | Absolute ceiling (x, y, z) |
| --- | --- | --- | --- |
| 1 Spine | `(-0.025, -0.020, 0)` | `(0.020, 0.015, 0)` | `(0.025, 0.020, 0)` |
| 2 Chest | `(-0.060, -0.100, 0)` | `(0.055, 0.065, 0)` | `(0.060, 0.100, 0)` |
| 3 Head | `(0.025, 0.045, 0)` | `(-0.020, -0.030, 0)` | `(0.025, 0.045, 0)` |
| 4 LeftUpperArm | `(-0.055, 0, 0.040)` | `(0.045, 0, -0.025)` | `(0.055, 0, 0.040)` |
| 5 LeftForearm | `(-0.045, 0, 0)` | `(-0.025, 0, 0)` | `(0.045, 0, 0)` |
| 7 RightUpperArm | `(-0.170, -0.025, -0.040)` | `(0.145, 0.020, 0.030)` | `(0.170, 0.025, 0.040)` |
| 8 RightForearm | `(-0.120, 0, 0)` | `(-0.060, 0, 0)` | `(0.120, 0, 0)` |

## Staff, arms and mantle: inherited motion is part of the review

The actual parent array is `[-1,0,1,2,2,4,5,2,7,8,0,10,11,0,13,14,2,16,17]`.

| Geometry or body part | Existing parent path | Consequence of the proposed offsets |
| --- | --- | --- |
| Right glove and all staff shaft/crown surfaces | Hips 0 → Spine 1 → Chest 2 → RightUpperArm 7 → RightForearm 8 → RightHand 9 | Spine, chest, upper arm and forearm deltas accumulate at the staff. Zero direct bone-9 offset does not preserve its world-space pose or reach. |
| Left glove | 0 → 1 → 2 → LeftUpperArm 4 → LeftForearm 5 → LeftHand 6 | The free hand moves with its arm. This proposes no second-hand staff grip or IK constraint. |
| Blue/silver mantle panels, trim and back inlay | 0 → 1 → 2 → CapeTop 16 → CapeMid 17 → CapeTip 18 | Chest/spine changes propagate through the unchanged animated mantle chain. Zero direct cape offsets do not prove separation from the shoulders, staff or legs. |
| Head and neck/collar | Head 3 is a child of Chest 2; collar geometry uses 2 | Small head counter-rotation is only an intended gaze correction. Inspect neck/collar continuity under the changed parent transform. |

`portrait-mesh.js` assigns the right glove and staff to bone 9 with the same rigid weight convention, so the proposal preserves their existing relative attachment. The rest-model staff shaft extends approximately from `hand.y-16` to `hand.y+22`, with its crown reaching about `hand.y+27.8`; that long lever makes small inherited rotations visible. These are mesh-coordinate extents, not gameplay range units or measured final reach. The upper/lower arm segments use bones 7/8, so new elbow or wrist seam exposure is still possible despite stable glove/staff attachment.

World Art must inspect front, side and rear three-quarter motion for palm/shaft alignment, wrist and elbow continuity, crown clearance, apparent strike direction, shoulder/collar intersections and mantle separation. Include the strongest third-step anticipation and confirmed-contact peaks, and the second step's opposite coil. Do not repair a failed silhouette by moving the staff mesh, changing weights, adding a second grip, changing collision/range, or adding cape physics within this ticket. Revise the proposed angles through review if the actual sequence needs it.

## Eligibility, cancellation and settling

Clear all 57 retained angle components at the start of **every** sampling call, including invalid input. Accept only a positive safe-integer current swing ID, `action==='basic'`, `hero===2`, integer step 0–2, finite ordered timestamps `started < at < until`, and `started <= now < until`. The existing presentation-state accessor supplies null on pause, clear, death, guard, mismatch, absence or expiry. Do not allocate or retain a historical swing to replace that null.

Normal settling uses the exact smooth returns above and reaches zero well before each unchanged action end. Pre-contact dodge, guard, input clear, scene reset, hero switch, death and an executed skill/ultimate must produce zero contribution on the next sampled frame. Post-contact interruption also clears immediately: there is no after-cancel easing, lingering staff accent or replay queue. An ability that is only queued preserves the current basic until the existing engine actually executes/cancels it.

Retain the renderer's current ordering: cache the normalized, unmodified base quaternion in `state.q` before applying any contribution. Never write adjusted values to `state.q`, `state.from`, the clip or rest matrices. Existing transitions then interpolate baseline poses. Review cancellation near both proposed peaks for a visible snap; any correction must stay inside the approved bounds and cannot carry a pose into the next action.

Pause produces zero output while paused. Exercise the native pause path before any test-harness repair. If a verification-only pause leaves an otherwise current swing alive, resuming samples its absolute simulation timestamp; it must not rewind an envelope, resolve again or extend its deadline. Expired/replaced/null swing state stays zero. Repeated renders at the same time are identical and do not consume a contact or change gameplay.

## Narrow Integration request, not a granted lease

| Exact shared file / current boundary | Smallest prospective change |
| --- | --- |
| `apply-rpg.py`, current module concatenation | Include the future owned `features/combat/basic-poses.js` after the existing WC creation and COM-001 module, using the existing asserted assembly path. No `build-parts/**` edit. |
| `game-performance.js`, `rigPose()` and existing retained presentation buffers | Read the current authoritative swing once and select the existing Faultline sampler or the future Stormwright sampler by explicit eligibility. Reuse the existing 57-float angle and four-float quaternion storage and unchanged stateless `composeInto`; only one profile contributes per hero/frame. Clear the reused angle buffer even when no profile is selected. Keep COM-001's sampler restricted to Faultline's third basic. Preserve the existing compose order and unchanged Aegis brace. No new draw, GPU upload, transition mutation or recurring allocation. |
| `rpg-verify.js`, query-gated observations | Integration must approve a Stormwright-only observation/bypass hook before its verifier is written. Existing `__wcRPG.finisher()` observes only COM-001; it does not verify this proposal. Keep `finisherPreview()`'s existing Faultline-only meaning and behavior. No new hook name is assumed here. |
| `department-acceptance.cjs`, existing combat dispatch | Add the future focused Stormwright verifier alongside the existing Faultline verifier; keep COM-001 and all broader release gates. Register only once an implementation and reviewed hook exist. |

No resolver change is requested: `rpg-combat.js` already exposes the needed unique action identity and primary-target count. No mesh, input, control layout, camera, movement, collision, save, reward or resource mutation is needed. Integration owns namespace/export selection, preview gating and these shared edits. It should reject stale source bindings before authoring; this document grants no lease.

## Proposed matched evidence and acceptance

Future captures use desktop **1100×650** and emulated touch **844×390** and **667×375**, with identical camera, player/world state, authoritative action times and input sequence between baseline and candidate. The baseline disables only the future Stormwright contribution; Faultline's accepted contribution remains enabled. Record exact source/assembled hashes, commands, browser version, viewport, simulation timestamps and action ID. No emulated capture establishes physical iPhone/Safari acceptance.

| Required case | Evidence and comparison |
| --- | --- |
| Each step: stationary and moving hit | Complete matched sequence at all three viewports, including anticipation peak, just before contact, contact, H peak, H recovery, contribution zero and action end. Inspect the actual rendered frames and movement, not only angle arrays. |
| Each step: miss, wall-blocked enemy, prop/site-only contact | Same sequence without H; no phantom enemy contact or link. Preserve normal clip follow-through. |
| Each step: cancellation and lifecycle | Cancel before contact at/near A peak and after contact at/near H peak; verify next-frame zero and no later contact after a pre-contact cancel. Cover native pause/resume, guard, reset, death and hero switching. |
| Third-step links and Conductor | Compare 0/1/2 primary-target and 0/1/2 extra-link fixtures, sight/range exclusions and Conductor on/off. Damage, rounding, event count, link origin, charges and target identities stay identical. H depends on primary `confirmedHits`, with one unchanged envelope regardless of links. |
| Chain and subsequent actions | Native first→second→third input, held attack and buffered skills; confirmed third hit followed by each existing skill and the ultimate. No inherited angles, repeat links, altered cadence or resource behavior. |
| Isolation and render cost | Unchanged other heroes, Faultline COM-001, Stormwright non-basic actions, root/leg transforms and movement trajectory. After warm-up, matched existing resource counters show no added draw calls, hero uploads or recurring pose-storage allocation. |

Use simulation timestamps for exact boundary assertions and a documented maximum one-update-step tolerance for observed rendered frames; retain the original contact thresholds. Pure sampler checks should cover exact zeros, every numerical ceiling, pulse continuity, immutable inputs, repeated sampling, invalid identity/timestamps, expiry and normalized quaternion composition. Integrated resolver fixtures must establish unchanged mechanical outcomes independently of the image comparison.

The existing verification helpers pause after `action()`/`advance()`. For intended active-render samples, freeze the clock and then use the **existing** `configure({running:true})`, `refreshHUD()` and `render()` methods as appropriate; do not describe an unsupported `configure({paused:false})` API. Inspect native pause/cancel outcomes before restoring active rendering. A pixel-probe redraw is not itself the final unpaused screenshot state.

Current `node department-acceptance.cjs combat` runs COM-001 only. It must not be reported as COM-002 evidence until Integration adds the new verifier without removing the old one. Capture harness creation/execution, numerical profile approval, actual World Art/editor frame review, shared lease, full regressions and publication remain pending. This preparation performed source reads, hierarchy/clip inspection and hashes only.
