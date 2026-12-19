# SHIP-001 independent implementation and visual review

## Current decision

**Pending corrected rendered/input acceptance.** The source review and independent pure lifecycle tests found no component blocker. The earlier timed screenshots do not prove visible service-arm motion, and the corrected native camera framing and cancellation route still require their actual Actions evidence. No integration, release or live approval is recorded yet.

- Independent editor: `/root/review_art_ship_v030`.
- Builder: `/root/ship_build_v030`.
- Implementation commit: `70b1f2769394f7c2cc5ea710fa663ae1d1aa1b0b`.
- Corrective commit: `02794ade042a11e03ba114c13505a2ac422ba6ad`.
- Pending integrated preview: `184598c89173ac3fb90d080718945d7420dd5c82`, run `50453073681`.

## Source and pure checks actually performed

Read the exact department brief, first-ticket acceptance, original design review, owned module/tests/handoff and shared integration in `ship-activity-adapter.js`, `spaceship-hub.js` and the service query observations in `rpg-verify.js`. Confirmed that all five handoff files in the root checkout are byte-identical to the corrected department worktree.

Independently ran `node tests/spaceship/service-diagnostic.test.cjs`: **18/18 groups passed**. These cover the 72-unit start range and grounding/sight requirements, canonical `kind:none` fallback, one accepted start, three-second simulation boundary at 30/60/120 Hz, invalid/oversized ticks, suspension flags, running cancellation strictly beyond 140 units, completed same-visit persistence, scene/visit invalidation, same-world roster/hero continuity, stale provider identity, immutable caller state and conservative arm geometry bounds.

The source keeps one transient state machine and does not call storage, reward, campaign-completion or station-discovery APIs. The shared adapter reuses the existing Use pointer owner; it revalidates current context and provider/visit identity on release. It excludes only the technician's own named collider from sight testing. Other ship solids and original player collision remain authoritative. Canonical interaction feedback retains priority.

The rendered arm consumer reuses the original limb/joint/claw primitives. The pose sampler retains its objects/arrays and confines motion to the unchanged service-arm volume. Grounding is required only to start, so ordinary movement/jump/combat remain available. No runtime camera takeover is introduced: the player chooses the view, and the new idle hint says `DRAG TO VIEW ARM · DIAGNOSE`.

| Corrected root file | SHA-256 |
| --- | --- |
| `features/spaceship/service-diagnostic.js` | `e30605adf40aed8b09ec3e054e0c96039d74b37ca5e2782fafa477f218a5f0ef` |
| `tests/spaceship/service-diagnostic-acceptance.cjs` | `e1beac4c0f6c14db139cc415a103483e2876d706c3f61f233ce6e784a205316b` |
| `tests/spaceship/service-diagnostic.test.cjs` | `785763c9ee157f1c532fcc02220f4d6ad03ad077b468af0c86f3def62bb669ef` |
| `company/departments/spaceship/IMPLEMENTATION_SHIP_001.md` | `3f5147c8580b2a7cebc17aedfa84f15c9d700414d49686f21e4fda038cfcdb42` |
| `company/requests/spaceship/service-diagnostic-v030.md` | `be79701046283fa37d95725931167ea5c1a9ed0cf759c6f579bf67a96aa55b14` |

## Earlier visual blocker and proposed correction

The editor opened the actual `service-desktop-idle.png` and `service-desktop-manual-orbit.png` from run `50451578533`. Both show the technician, hero and northern wall. The arm is outside the image. A working timer and completion message in those images are insufficient to accept the promised visible diagnostic.

The corrected verifier first records the ordinary approach, then uses trusted native mouse/touch drag input to frame the existing arm before both baseline and candidate timed captures. It projects the actual arm bounds and joint/limb points, rejects intervening solids and hero/UI coverage, samples the actual WebGL framebuffer in that region, and saves full frames plus supplementary arm crops. No simulation time may pass during framing. This is an appropriate acceptance correction; its projected/pixel assertions still need to pass in the browser and the resulting motion must be examined independently.

The verifier also uses the collision-safe route `(-230,-285) → (-170,-285) → (-170,-190)` and reverse. It requires a recorded actual cancellation tick outside 140 units, before three simulation seconds and with zero completions. The earlier stale copied route to X -140 collided with existing `spare-components`; that failure is not accepted or waived.

## Required remaining evidence

Review the corrected baseline/candidate desktop, 844×390 and 667×375 approach, idle/start/intermediate/complete/cancel and manual-orbit images. Confirm that the service is visibly distinct from the existing idle arm, that useful hero/arm silhouettes and Use placement remain readable, and that timed browser checks pass all native-input, pause/portrait, provider, transition, resource and save cases.

Combined six-hero, ship/camera/input, campaign/save, release-candidate and public-byte/live gates remain the coordinator's responsibility. No local browser was launched during this review. Chromium touch emulation and software rendering do not establish physical iPhone/Safari acceptance or phone FPS. This editor modified only this review report and the separate ART-001 implementation review.
