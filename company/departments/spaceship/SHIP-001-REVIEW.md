# SHIP-001 independent implementation and visual review

## Current decision

**Accepted as a bounded component for integration.** The corrected candidate and unchanged idle-arm control pass the desktop and two phone-layout native-input/rendered checks. Independent inspection of the final matched sequences finds the diagnostic visibly distinct and readable, with identical clock, camera, player, bounds and renderer-resource conditions in all 15 timed comparisons. The earlier camera-framing and control-clock blockers are resolved. Combined release-candidate and public/live approval remain pending with the coordinator.

- Independent editor: `/root/review_art_ship_v030`.
- Builder: `/root/ship_build_v030`.
- Implementation commit: `70b1f2769394f7c2cc5ea710fa663ae1d1aa1b0b`.
- Corrective commit: `02794ade042a11e03ba114c13505a2ac422ba6ad`.
- Integrated candidate inspected: `184598c89173ac3fb90d080718945d7420dd5c82`, run `50453073681`, job `155675499926`.
- Candidate artifact: `17295358649`, `department-spaceship-50453073681`.
- Candidate artifact ZIP SHA-256: `829c3f5c0cf90bf26b78436903145670dc47511b019a39a7e6581403cc4e4ab0`.
- Final matched-control source: `23b4b38dd688a89fbd7213dffd337a7e1787acef`, release run `50454263907` (#71), spaceship job `155679274283`.
- Final matched artifact: `17296432104`, `candidate-spaceship-50454263907`.
- Final matched artifact ZIP SHA-256: `3c0cd93ef7da5e65c567def3708aab3246cfc4be04561c6846c8537b3c9dcb22`.

## Source and pure checks actually performed

Read the exact department brief, first-ticket acceptance, original design review, owned module/tests/handoff and shared integration in `ship-activity-adapter.js`, `spaceship-hub.js` and the service query observations in `rpg-verify.js`. At the corrected handoff inspection, confirmed that all five handoff files in the root checkout were byte-identical to the corrected department worktree. The subsequent shared-clock verifier correction is separately reviewed and bound below.

Independently ran `node tests/spaceship/service-diagnostic.test.cjs`: **18/18 groups passed**. These cover the 72-unit start range and grounding/sight requirements, canonical `kind:none` fallback, one accepted start, three-second simulation boundary at 30/60/120 Hz, invalid/oversized ticks, suspension flags, running cancellation strictly beyond 140 units, completed same-visit persistence, scene/visit invalidation, same-world roster/hero continuity, stale provider identity, immutable caller state and conservative arm geometry bounds.

The source keeps one transient state machine and does not call storage, reward, campaign-completion or station-discovery APIs. The shared adapter reuses the existing Use pointer owner; it revalidates current context and provider/visit identity on release. It excludes only the technician's own named collider from sight testing. Other ship solids and original player collision remain authoritative. Canonical interaction feedback retains priority.

The rendered arm consumer reuses the original limb/joint/claw primitives. The pose sampler retains its objects/arrays and confines motion to the unchanged service-arm volume. Grounding is required only to start, so ordinary movement/jump/combat remain available. No runtime camera takeover is introduced: the player chooses the view, and the new idle hint says `DRAG TO VIEW ARM · DIAGNOSE`.

| Corrected source in the inspected preview | SHA-256 |
| --- | --- |
| `features/spaceship/service-diagnostic.js` | `e30605adf40aed8b09ec3e054e0c96039d74b37ca5e2782fafa477f218a5f0ef` |
| `tests/spaceship/service-diagnostic-acceptance.cjs` | `e1beac4c0f6c14db139cc415a103483e2876d706c3f61f233ce6e784a205316b` |
| `tests/spaceship/service-diagnostic.test.cjs` | `785763c9ee157f1c532fcc02220f4d6ad03ad077b468af0c86f3def62bb669ef` |
| `company/departments/spaceship/IMPLEMENTATION_SHIP_001.md` | `3f5147c8580b2a7cebc17aedfa84f15c9d700414d49686f21e4fda038cfcdb42` |
| `company/requests/spaceship/service-diagnostic-v030.md` | `be79701046283fa37d95725931167ea5c1a9ed0cf759c6f579bf67a96aa55b14` |

## Earlier visual blocker and correction

The editor opened the actual `service-desktop-idle.png` and `service-desktop-manual-orbit.png` from run `50451578533`. Both show the technician, hero and northern wall. The arm is outside the image. A working timer and completion message in those images are insufficient to accept the promised visible diagnostic.

The corrected verifier first records the ordinary approach, then uses trusted native mouse/touch drag input to frame the existing arm before both baseline and candidate timed captures. It projects the actual arm bounds and joint/limb points, rejects intervening solids and hero/UI coverage, samples the actual WebGL framebuffer in that region, and saves full frames plus supplementary arm crops. No simulation time may pass during framing. The browser assertions and independent image inspection below resolve this blocker.

The verifier also uses the collision-safe route `(-230,-285) → (-170,-285) → (-170,-190)` and reverse. It requires a recorded actual cancellation tick outside 140 units, before three simulation seconds and with zero completions. The earlier stale copied route to X -140 collided with existing `spare-components`; that failure is not accepted or waived.

## Corrected candidate evidence inspected

The editor downloaded the 50-file artifact, independently matched its ZIP digest and GitHub run/head metadata, and safely extracted it under `_qa/departments-v030/run-50453073681/department-spaceship-50453073681/`. The original `candidate-acceptance-report.json` hash is `f6c903332985acdf99cb35b7ce75c69c654944534ef4306f8fccefac6844541e`.

Opened all **27 full-frame PNGs and 21 original arm crops**. For each of desktop 1100×650, touch 844×390 and touch 667×375, this covers approach, framed idle, start, 0.75/1.5/2.25-second samples, complete, second manual view and cancellation. The small crops supplement the full playable views; they are not the basis for native-size approval alone.

- The ordinary approach retains a readable `DRAG TO VIEW ARM · DIAGNOSE` hint. Actual manual camera input then places the arm to the hero's left with clear joint, limb and claw silhouettes. No timer, player relocation or automatic runtime camera turn substitutes for that input.
- The diagnostic's amber joint, upward and lateral arm travel, narrowing claw and mint ready state are visible at both native phone sizes. The nearby progress/ready text, completion response and cancellation response remain readable. The hero and controls remain visible and do not cover the arm in the reviewed diagnostic frames.
- The second manual view retains a clear completed arm. The cancel views show the player beyond the bay and the explicit restart message without an orphan diagnostic prompt.

All **15 browser groups** passed with no recorded page/game/GL errors. All six heroes completed the native ground approach on all three layouts. The recorded native cancellation occurs about **1.2 simulation seconds** after start at **141.487 units**, with one cancellation and zero completions. The completed cycle records one start and one completion at exactly three elapsed simulation seconds. Pause/portrait, outside/cancelled/airborne release, concurrent movement/look, provider identity, scene/deck/training/rebuild and reload checks pass.

Each framed candidate sample retains **four draw calls, 487,920 non-hero stream bytes and a 551,240-byte Faultline upload**. At 667 pixels wide, the four timed arm intervals contain 1,565, 1,124, 1,349 and 1,408 changed framebuffer pixels within the projected limb/joint masks; this supports the visible motion observed in the actual images. Every checked arm sight point has no intervening solid, hero overlap or UI overlap. The activity-only save comparison passes.

## Matched-control correction

The shared runner originally invoked only the candidate service path, so the preview artifact above contained no newly framed baseline sequence. The old off-camera idle screenshots could not fill that gap. The coordinator added an explicit `baselineOnly:true` control followed by the candidate path, each with distinct artifact prefixes.

An idle-arm control on the same exact combined build is valid for this bounded intervention: while the service remains `idle`, `visual.override` is false and the unchanged renderer uses the original sine-wave arm points/colors/claw span. The comparison therefore holds other departments, geometry, materials, controls and renderer constant. It must be described as an unchanged idle-arm control, not an entire old-version build.

The editor identified one additional fixture mismatch in the preview candidate report: the captured cycle starts at game time 7.75 (7.7936 in one touch context) after the six-hero approach prelude. A baseline path that skips that prelude starts at a different global clock and idle-wave phase. The coordinator moved baseline capture after the identical prelude and froze simulation before Play in both contexts. The corrected runner compares player, camera, game time, hero bounds and resource counters, and requires baseline `idle` with zero starts. These are acceptance-fixture changes; the runtime three-second service and native routes remain intact.

The editor subsequently inspected that exact correction in source. Baseline and candidate now share the complete sight/approach prelude and pre-Play freeze. The runner captures the idle control separately, preserves its report, and compares all 15 timed pairs for clock within `1e-8`, player position, hero bounds, actual camera eye/target/anchor/boom/safe distance/opacity/FOV, and finite equal draw/upload counters. The baseline must remain idle with `visual.override=false` and zero starts. Existing native-input, motion, lifecycle and three-second assertions remain intact. This source correction and its final browser output are accepted. Reviewed verifier SHA-256: `190b617b8b0e8b868551da431e27b665c612ba08a8881238ffc291d6ada3db1a`; runner SHA-256: `f5dc471c571ef8ce2f7b7c8d1d1d1bbe250590a6af2e54af77734394eaf4415d`.

## Final matched evidence and independent acceptance

The editor downloaded the final 90-file artifact, independently verified the exact ZIP digest and GitHub artifact run/head metadata, and safely extracted it under `_qa/departments-v030/run-50454263907/candidate-spaceship-50454263907/`. All **17 browser groups** pass with no recorded page/game/GL errors. This includes the original candidate requirements, a separately captured idle control, and explicit matched-condition parity.

| Final artifact report | SHA-256 |
| --- | --- |
| `service-diagnostic/candidate-baseline-acceptance-report.json` | `5d8b89570b0659a5638ef2d3765d28b316197b64eea9f86ea0a0131116c7357b` |
| `service-diagnostic/candidate-acceptance-report.json` | `2d9793c6e7e0dc98477469e3576a141f64eeac5e4c418c216e1d1bd926aae1e2` |
| `departments/spaceship/report.json` | `a8035a74020a60bab2185dab12594ba86ab906c4c4b8431a5941967da9f63f43` |

Independently recomputed every one of the **15 timed comparisons** from the original JSON, rather than relying solely on the runner's pass flag. At each of 1100×650, 844×390 and 667×375, the five sample times are approximately 7.75, 8.50, 9.25, 10.00 and 10.75 seconds. Their stored floating-point values match exactly between control and candidate. Player position, hero pixel bounds, projected arm bounds, all specified actual camera fields and finite draw/upload counters also match exactly. Every control sample remains `idle`, with elapsed zero, `visual.override=false`, zero starts, zero completions and zero cancellations. Thus ordinary idle-wave motion is present in the control without accidentally exercising the diagnostic.

Opened **36 original full-frame PNGs from the final artifact**: all 15 timed control/candidate pairs, the two phone manual-view controls, the desktop manual-view control, and the 844 candidate approach, second manual view and cancellation. Also opened **four original 667-pixel arm crops** covering matched 1.5- and 2.25-second samples. These supplement the 27 full frames and 21 crops already examined from the earlier corrected candidate; this review does not claim inspection of every PNG in the final artifact.

In the matched sequences, the control retains its small original idle movement and dark joint. The candidate shows a visibly larger lifting/sweeping gesture, amber active joint and mint ready state. The distinction is readable in the full playable view at both phone widths and on desktop. The hero, controls and arm remain clear; progress, ready and cancellation feedback retain their intended placement. The final samples preserve four draw calls, 487,920 non-hero stream bytes and the same hero-upload resources, with no growth relative to the control. No new component visual blocker was found.

The local runtime module and corrected ship verifier/shared runner were rehashed at final review and still match the accepted hashes above. **SHIP-001 is accepted as the bounded service-diagnostic component.** Its status stays `review` while the coordinator binds all departments to the exact combined release and verifies public delivery.

Combined six-hero, ship/camera/input, campaign/save, release-candidate and public-byte/live gates remain the coordinator's responsibility. No local browser was launched during this review. Chromium touch emulation and software rendering do not establish physical iPhone/Safari acceptance or phone FPS. This editor modified the two component review reports and the explicitly authorized state-only backlog/review metadata; source, runtime and acceptance tests remained read-only.

## Current public artifact review — production #73

**SHIP-001's current public component evidence is independently accepted for source `609ed3179e3e8b80106facde16a5577a9b3e134b`. No component blocker remains.** The actual diagnostic is visible under player-controlled framing, completes once after three simulation seconds, and retains the matched idle control, native-input, lifecycle, spatial and resource contracts. The coordinator owns the final complete-release decision and ticket-state transitions; this review changes no backlog or design-review metadata.

| Public evidence | Exact reference |
| --- | --- |
| Main workflow | [Production run 50458562435 (#73)](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50458562435) |
| Source recorded in artifact/workflow metadata | `609ed3179e3e8b80106facde16a5577a9b3e134b` |
| Public spaceship job | `155710100891`, `Verify live spaceship increment`, completed successfully |
| Artifact | `17299828556`, `live-spaceship-50458562435` |
| Independently recomputed ZIP SHA-256 | `91181370a3e5ae3cba99196eb5591ceb3d0fd42e20df07c6d07001b54d17f6de` |

The editor inspected the 90-file artifact under `_qa/departments-v030/run-50458562435/live-spaceship-50458562435/`, recomputed its ZIP digest, and checked the saved GitHub artifact and final workflow metadata for the exact run, main source and successful public job. Both original service reports and the combined **17-group** department report pass. All three layouts record empty error lists and the reviewed frames contain no game error, GL error or context loss.

Independently recomputed all **15 current idle-control/active comparisons** from the original reports. For desktop 1100×650, touch 844×390 and touch 667×375, the paired clocks match exactly at approximately 7.75, 8.50, 9.25, 10.00 and 10.75 seconds. Position, hero pixel bounds, projected arm bounds and actual camera eye/target/anchor/boom/safe distance/opacity/FOV match exactly. Every idle control has elapsed zero, no visual override and zero starts/completions/cancellations. Candidate elapsed samples are 0, 0.75, 1.5, 2.25 and 3 seconds within numerical tolerance; the final sample is `complete` at exactly 3, with one start, one completion and no cancellation.

All **18 hero/layout approaches** are present and grounded. Each layout records native input for initial framing and a second manual view. The real walk-away case cancels at about **1.2 simulation seconds**, at **141.487033 units**, with one cancellation and zero completions. The recorded pause/portrait and stale rebuild/deck/training/mission-release cases pass, and the successful browser groups retain cancelled/outside/airborne release, simultaneous movement/look, provider/reset/reload and activity-only save checks. No extra local browser or old source-test rerun was used to make this decision.

The candidate's conservative arm volume is unchanged. All compared limb/joint sight samples have no intervening solid, hero overlap or UI overlay, and their sampled elbow/end positions stay inside that volume. Full hero opacity remains one. All compared render counters are finite and equal, retaining **four draw calls, 487,920 non-hero stream bytes and one 551,240-byte Faultline upload**, without added static uploads, cache rebuilds or recurring dynamic-array/pose-storage allocation. The 667-wide timed intervals record 1,565, 1,124, 1,349 and 1,408 changed arm-mask pixels; these measurements supplement the actual visible motion rather than substituting for its review.

The editor opened **14 current original full-frame PNGs**: the matched 1.5-second idle/active pair in each of the three layouts; start and complete at both phone widths; the 667 manual view and cancellation; the 844 approach; and desktop completion. The ordinary approach clearly offers the manual-view hint. In the framed views, the arm's larger lift, amber active joint and mint ready state are visible at native phone size; the progress/ready and cancellation text remain readable, with the hero and controls clear. The second manual view retains the completed arm. No new visual blocker was found.

For carried evidence, 61 of the 87 current PNGs are byte-identical to the previously reviewed matched-control artifact. Of the 26 differing PNGs, 25 full frames differ only inside the small HUD portrait tile; the remaining arm crop differs at its upper edge while its corresponding full frame is byte-identical. Current full-frame inspection and the independently recomputed scene/timing comparisons support acceptance. This addendum does not claim that every current PNG was reopened or that the complete archive is image-identical to the earlier one.

| Current report | SHA-256 |
| --- | --- |
| `service-diagnostic/live-baseline-acceptance-report.json` | `148deb1da951cf2773f28b9994182b3c0296c88132a2deabaddd69c4a18f60d6` |
| `service-diagnostic/live-acceptance-report.json` | `26a0f6e476315b8a4034be0bf82aed2c60d0d793022556adf93e565351e9e661` |
| `departments/spaceship/report.json` | `b7ad126bcaf606dfec106493764b74bd4dff1d0f62fe2679e40e834290b02ca3` |

The current public source and rendered diagnostic therefore satisfy this department's bounded acceptance. The evidence is Chromium desktop/native browser touch emulation with software rendering; no physical iPhone/Safari, phone FPS or broader future-ship-feature completion is claimed. Only this component-review evidence was updated in this public-review pass.
