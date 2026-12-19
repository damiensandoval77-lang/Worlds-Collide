# COM-002 Stormwright: independent World Art numerical review

## Decision

**Approve the exact proposed numerical envelope for a bounded Stormwright prototype. No numerical correction is required at this stage.** This covers the signed A/H vectors, 21 bone rows, zero-bone set and phase equations in the author proposal bound below. It does not approve a rendered pose, aesthetic improvement, implementation, publication, or changes to another hero. Shared-hook authorization, Combat review and the verified public-v0.30 baseline binding remain separate prerequisites. No backlog state changes here.

- Reviewer: `/root/review_art_ship_v030`, independent of builder `/root/combat_build_v030`.
- Scope inspected: current hierarchy and clip data, mesh/bone assignments, retained renderer composition and the exact proposed three-step numerical envelope.
- Author proposal was read only. This review creates only this new document; no runtime or test source changed and no browser/render test ran.

## Exact bindings

| Reference | SHA-256 independently matched |
| --- | --- |
| `COM-002-stormwright-pose-proposal.md` | `69e6af6395e2d712febd307f1de4e27fca6182c048a5469e77f269bea655c532` |
| `portrait-mesh.js` | `19f3adde67db1c8aa20a1d94dcd492121ca72ebd5777e04998935d9eca6e4883` |
| `game-performance.js` | `ab8c92970c8bc8a8033ffa482739f360ec7d2b334687fe3753516c333d1666b7` |
| `features/combat/finisher-presentation.js` | `407eef0d2fe3407a8868b43625b273d4afc153536706e2511d8c0b138a3dee0e` |
| `rpg-combat.js` | `59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04` |
| Inspected candidate `_site/index.html` | `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842` |
| Exact embedded `rigdata` script text | `c4d6d942f96329a537f7a8581324e5aadeb21e7cf116edb2e11c3a9cbdec7d71` |

The assembled candidate and embedded rig hashes identify inspected data, not a verified public release. The actual 19-bone parent array matches the proposal; model index 2 contains the existing 13-frame `punch_right` clip with duration `0.4399999976158142`. The renderer already scales that clip to the authoritative action duration and retains Stormwright's 0.105-second action-transition blend.

## Numerical and composition findings

Independently checked all **21 rows**: each step uses exactly bones **1, 2, 3, 4, 5, 7, 8**, and every stated per-axis ceiling equals the larger absolute value of its A/H entries. Bones **0, 6, 9 and 10–18** receive no direct delta. The largest individual component is **0.170 radians**; signs and vector values are approved only as written, not as freely interchangeable alternatives.

The two smooth pulses are nonoverlapping, bounded and zero at their start/end and at contact. Their endpoint slopes are zero. Independently recomputed timing:

| Step | A peak | H peak | Contribution becomes zero | Unchanged action end |
| --- | --- | --- | --- | --- |
| 0 | 0.042 s | 0.090 s | 0.150 s | 0.370 s |
| 1 | 0.051 s | 0.110 s | 0.185 s | 0.400 s |
| 2 | 0.072 s | 0.1525 s | 0.250 s | 0.520 s |

Use the current resolver identity and timestamps. The H pulse requires authoritative positive integer primary `confirmedHits`; links never amplify or replay it. Delayed observation samples absolute elapsed time. A zero contribution before action end does not unlock a new attack early.

The proposed `delta × sampledBase` quaternion convention matches `composeInto()`. Preserve normalization and the renderer's existing order: cache the unmodified base in `state.q` before composition. Never feed adjusted quaternions into transition history, clips or rest matrices. Reuse the existing 57-float contribution and four-float quaternion buffers, clear every sample including ineligible frames, and select only one hero profile. Keep Aegis's brace and all unrelated behavior unchanged.

## Geometry findings and implementation limits

The right glove and staff shaft/crown use the same rigid bone-9 assignment, so their relative attachment is retained. Bones 1, 2, 7 and 8 still change the inherited arm/staff transform. At the third A peak, the sum of those local delta-quaternion rotation magnitudes is approximately **25.53°**. This is a conservative accumulated orientation bound, not a measured staff rotation, tip displacement or clearance result; the 9.74° largest individual component must not be presented as the total staff-motion limit.

Mantle panels/trim follow bones 16–18 under Chest 2, and the head/collar use distinct child/parent assignments. Consequently, zero direct hand/cape deltas do not establish elbow/wrist seam continuity, crown clearance, shoulder/collar clearance or mantle separation. Inspect the second step's opposite coil and both third-step peaks from front, side and rear three-quarter views. Retain geometry, weights, clips, root/hips/legs, collision, movement and gameplay range. A failed pose must be corrected through a reviewed envelope revision, not a relocated staff, new grip, altered weights, extra cape physics or camera change.

## Required future visual decision

**The prototype must earn a visible improvement at ordinary playing distance and normal gameplay speed.** At 844×390 and 667×375, with desktop comparison, the editor must be able to identify the intended compact first response, opposite second coil and stronger third preparation while preserving the established staff rhythm. Nonzero angles, changed pixel counts, isolated enlarged crops or slowed peak frames alone cannot establish that outcome. Keep full playable frames and complete timed stationary/moving sequences alongside the peak comparisons.

Show hit, miss, wall-blocked/prop-only contact, pre/post-contact cancellation, normal chain progression and subsequent skills/ultimate. Inspect native pause/cancel results before any active-render fixture restoration. Immediate next-frame zero on cancellation remains required; if its removal visibly snaps, revise the envelope through review without leaking an easing pose into the next action. No amplitude increase, sign change, timing extension or weakened framing rule is preapproved to make an imperceptible result visible.

Faultline's COM-001 contribution stays unchanged and enabled in both ART-002 material comparisons. Any shared-renderer delta needs exact isolation evidence and a refreshed source binding. The approved next implementation input is this exact envelope together with the author's capture/integration contract; actual native-size quality, clipping, resource parity, regressions and public delivery remain future acceptance. No current accepted release is reopened by this prototype review.
