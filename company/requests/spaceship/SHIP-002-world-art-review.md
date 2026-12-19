# SHIP-002 independent World Art design review

## Decision

**Approve the existing-art preservation boundaries and the matched-render evidence requirements, with a required baseline approach/camera study before response runtime construction. Native-size gesture readability is not approved.** The current source establishes a small, bounded change to existing forearm motion; it does not establish that either proposed approach exposes that motion or that the new timing will read as an acknowledgment.

Reviewer: `/root/art_build_v030`, acting as an independent World Art editor for this Spaceship proposal. The reviewer did not author SHIP-002. Review date: 2026-12-19. Exact proposal SHA-256: `423e2847941c43dee3a74f44185c53b29f160af53a49bd02a1c8f6c7ea1f3a27`, including its separate Missions/Progression and Living Spaceship decisions.

This is a future design decision. SHIP-002 remains queued; this review supplies no runtime lease, implementation approval, visual pass or backlog transition. It does not add a condition to, or delay, the current v0.30 deployment. The baseline study must use the exact verified live v0.30 build once Integration records it.

## Source inspected and verified

The four hashes in the proposal were recalculated and match. Source inspection covered `spaceship-hub.js`'s `crew()`, `workingCrew()`, `commonsFeatures`, `commonsFurniture()`, `stationLayout()` collider registration, `addSolid()` and the actual `wcDrawHubConsoles()` render path; and `ship-activity-adapter.js`'s `canSee()`, state/priority routing, response message dispatch and release ownership. The campaign fragment and queue were hash-checked as the proposal's provenance; Missions and Progression remain the authorities for their already recorded decisions.

| Source | Verified SHA-256 |
| --- | --- |
| `spaceship-hub.js` | `8067f7286e13fbedae40424416f8f5494e8d93962c43d06aaee4d671595cf388` |
| `ship-activity-adapter.js` | `89dd9f1157f79e7f1d0fdebf4224cb146f3c99e7df43427e8a205d0b28ed4fcf` |
| `build-parts/part-013.txt` | `78a38935b95db3779b3a6ce11348008e5d55e9eb2bb957befe2b42275e384007` |
| `company/departments/spaceship/backlog.json` | `58842c878d2817140617cc20c66911a59c83070561e7c52bcaee96b3dd1e1176` |

The immutable fragment was not edited. No new imagery, material, model, shader, geometry or animation was authored for this review.

## What the actual crew primitives establish

`crew()` leaves the torso, head, upper arms and elbows unchanged when `work` changes. Each lower arm runs from local `[q * 12, 35, 6]` to `[q * 9, 32 + work * (q === 1 ? 3 : 1), 13 + work * 2]`. Thus the proposed override changes the lower-arm endpoint position and the existing connecting primitive; it does not produce a raised-arm wave, head turn or body acknowledgment. The skin-colored endpoint has an existing radius of two units, and the other lower-arm radius remains 2.8.

| Selected role | Existing loop | Right endpoint vertical range / full travel | Left endpoint full vertical travel | Both endpoints' full local depth travel |
| --- | --- | --- | --- | --- |
| Navigation | `sin(time * 0.8) * 0.4` | 30.8–33.2 / 2.4 units | 0.8 units | 1.6 units |
| Dispatch | `sin(time * 1.9) * 0.6` | 30.2–33.8 / 3.6 units | 1.2 units | 2.4 units |

These are source-derived world-space dimensions, not measured screen pixels. Non-overshooting interpolation within the stated ranges stays within the original work envelope, without adding primitives. Its silhouette and resource cost still need actual rendered verification. The ordinary loop periods are approximately 7.854 simulation seconds for Navigation and 3.307 seconds for Dispatch. Dispatch's ordinary work already has a cadence near the proposed 2.8-second response, so extrema and numeric state changes alone cannot prove that the response is perceptually different from normal work.

Both selected calls use `ang = Math.PI`. In `crew()`'s transform, local forward depth maps toward decreasing world z. Navigation's proposed approach `(225, -15)` is 58 units toward increasing z from `(225, -73)`; Dispatch's `(-216, 6)` is likewise 58 units behind `(-216, -52)`. Both fit the proposed 72-unit activation radius. Neither arithmetic result proves a route, a camera solution, or visible hands. The torso and hero can obscure the forearms from that side; furniture can obstruct alternate views. These are risks inferred from the geometry, not newly observed rendering defects.

The actual sight test traces from player height 55 to the anchor's proposed height 60 and exempts only the selected crew collider. It is an appropriate target-eligibility test after deck/visit validation, but it cannot establish visibility of forearm motion near height 32 or of the crew in the final camera frame. Keep collision/sight correctness and visual acceptance as separate observations.

## Required baseline study before construction

Use the unchanged selected crew in the verified live v0.30 build. Do not implement a response provider or work override in order to perform this feasibility study.

1. **Record the actual approach.** At 1100 × 650, 844 × 390 and 667 × 375, walk to each proposed rear approach using the existing movement input. Record the default resulting camera and a second player-chosen view reached through ordinary manual orbit. Capture full gameplay frames with hero, selected crew, furniture, destination labels and control UI visible. Record hero identity, position/facing, global simulation clock, camera state, source identity and artifact hashes. Check real routes with all six heroes; a camera that works only for a selected small silhouette is insufficient.
2. **Observe the complete existing motion envelope.** At each role and size, retain an uncut full-frame sample covering at least eight simulation seconds after arrival so Navigation's complete original work cycle and Dispatch's complete cycle are observable. Record the actual work values/clock at the extrema and representative full frames. Inspect at native size whether either hand is hidden, whether visible forearm motion survives at that scale, and whether the hero or UI obscures it. Crops and projected measurements may supplement the full views; a nonzero value or pixel difference is not an art pass.
3. **Study a bounded lateral alternative if the rear approach fails.** The following are measurement starting points only. They stay 58 units from the unchanged crew, with no anchor, facing, geometry or radius change. Reach them through real ground movement and test the actual furniture, body and camera constraints; none is approved by this source review.

| Role | First lateral point to study | Second lateral point to study |
| --- | --- | --- |
| Navigation | `(167, -73)` | `(283, -73)` |
| Dispatch | `(-274, -52)` | `(-158, -52)` |

4. **Record a feasibility decision.** A separate editor must identify the accepted full views and explain whether the existing forearms are observable from an ordinary, comfortable playing view at both phone sizes. Keep the failed rear views if a lateral choice is needed; do not replace them with a close crop or debug framing. A readable second manual view does not by itself establish that the ordinary activation approach communicates a response. Any revised approach needs a discoverable, reachable path and an honest account of what the arriving player sees. Manual camera control must remain optional player input, with no scripted turn or hidden framing relaxation.

If the baseline cannot expose the existing hands/motion at normal phone size, return the visual promise for revision before writing the response runtime. Do not enlarge `work`, turn or relocate the crew, move furniture, change materials/lighting, weaken collision/opacity/framing, or add labels/effects under this proposal. A bounded alternative is a separately revised dialogue-only increment at these same two anchors, retaining the unchanged original work loops and withdrawing the hand-acknowledgment claim; that scope reduction needs the proposal owners' recorded decision. It is not silently approved here.

## Candidate evidence after baseline feasibility

The proposal's matched-build, matched-clock, pre-Play freeze, common input prelude and real camera requirements are sound. Keep the idle control unactivated and pair it with the candidate using the same global clock, hero pose/location/facing, room and visible objects. The 2.8-second sequence needs full-frame motion as well as stills at both holds, the transition between limits, and settled return to ordinary work. Show the existing cadence beside the response cadence so the editor can judge acknowledgment rather than continued work. A difference in sample values is necessary diagnostic evidence, not acceptance by itself.

The independent implementation review must still cover both roles, all six heroes, all three viewport sizes, all approved milestone lines and both neutral lines. The editor must be able to identify the responding crew and read the actual status copy while hero and controls remain usable. Check the full line for wrapping/clipping at 667 × 375 and 844 × 390; any shortened copy that changes meaning returns to Missions. The two milestone variants may use the same gesture; the text is the sole proposed distinction in meaning.

Retain actual movement and camera input during a response, pause/resume, leave/reset and canonical-feedback replacement evidence. Preserve the ship editor's starting-work capture and return-to-current-loop continuity requirements. Inspect the first and last visible frame around activation, ordinary completion and invalidation for a snap. Never clear or re-emit global feedback merely to make the response dominate a newer canonical action.

## Resource and spatial constraints

Approve the proposed measurement boundaries: actual Command and Operations room renders, identical warmed-up conditions, finite counters, and no increase in draw calls, streamed vertex bytes, hero-upload bytes/count, texture bytes or crew primitive/vertex counts. Preserve all crew primitives/colors/body dimensions/positions/facing, furnishings, solids, deck paths and lift routes. Preserve the engineering technician and accepted SHIP-001 diagnostic unchanged.

The selected workers are drawn in `wcDrawHubConsoles()` through `workingCrew()`, separate from the `stationMesh` path cached at rebuild. Measure that actual per-frame path; a cached room mesh count, Engineering's budget, or mission static-cache measurements cannot substitute for these rooms. The proposed unchanged primitive count bounds expected resource demand but is not a measured performance result. Retain the no-recurring-allocation/upload/rebuild requirements and the full combined regressions. Headless Chromium/SwiftShader observations must remain distinct from physical iPhone/Safari or device FPS claims.

## Outcome and limits of this review

The scope is technically bounded and the final evidence plan is appropriate. The added pre-construction feasibility study is required because the proposed rear approaches and tiny waist-height motion may not support the promised player-visible acknowledgment. A successful baseline study permits consideration of the existing-work-scalar candidate; it does not pre-approve that candidate's visual quality.

Only this review document was written. No runtime, test, source lease, proposal text, backlog, reward/save state, or release file was changed. No SHIP-002 browser capture, native visual pass, hardware test or runtime test is claimed. The current v0.30 deployment continues under its existing gates.
