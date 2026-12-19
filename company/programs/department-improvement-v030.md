# All-department improvement pass — v0.30 development

User direction: every department must keep improving after the v0.29 ship expansion. This pass advances one reviewed playable increment in each department. It does not mark the remaining roadmap complete or create an unattended agent service.

Current result: **v0.30 is live and accepted**, with one shipped increment from every department. The final public evidence is recorded below and in the [release record](living-worlds-release.md).

Baseline game: e00df9cacd68fd302c9e5e99a06d8c5fa78e6578 (verified v0.29). Coordinator baseline: 51e7d91a432f5b7194c267fa528401491193b3a2.

| Department | Increment | Current observed state |
| --- | --- | --- |
| Combat & Animation | COM-001: Faultline third-basic anticipation and confirmed-contact pose | 22 focused logic groups and desktop/844/667 rendered acceptance passed; independent editor accepted exact preview 3 component |
| World Art & Rendering | ART-001: Nightglass face, collar and scarf materials | Matched 18 baseline/18 candidate views passed and independently inspected; exactly 1,240 permitted color components change, all other model data identical |
| Living Spaceship | SHIP-001: technician-led service-arm diagnostic | 18 focused groups and 17 browser groups passed; independent editor accepted all 15 matched idle/active pairs, full frames, motion, lifecycle and resource evidence |
| Enemy AI & Bosses | AI-001: fair ordinary-enemy attack turns in Chapter 1 | 9 focused logic groups, 16 browser groups and 27 inspected timed frames accepted by independent editor |
| Mission Design | MIS-001: two persistent survivor groups in Chapter 1 | 21 focused groups, all 12 native routes and 13 state cases passed; independent editor accepted all 12 corrected native-arrival/equal-angle phone views |
| Progression & Replayability | PROG-001: actual chapter-clear mastery receipt and direct replay | 9 focused groups, 10 browser groups and all 13 original images independently accepted, including cap and real storage-failure cases |

Builders use the six existing company worktrees. All shared-source edits are serialized by the coordinator. A different editor reviews each implementation and actual rendered evidence. Branches and implementation handoffs persist for later sessions.

## Current preview

[Department preview 1](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50450896815), commit f7b8d90f0f1d574018c18e88c44855d923de958a, runs separate Art, Combat and Spaceship jobs. This is a development preview, not a publication or acceptance of the whole pass. Art captured original materials only. Combat touch and Spaceship baseline failures were traced to new test drivers using the wrong changed-contact convention; corrected without changing game input. The portrait fixture now waits for the resized game canvas.

[Preview 2](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50451578533), commit 146ae08604249809b46a0f07d0002c049dfa696e, passed Combat original/candidate acceptance in all three layouts and original service-bay captures. The service candidate exposed a test route into an existing spare-parts collider; its cycle frames also failed to show the arm, so actual visible motion remains unapproved. These findings are being corrected before a release candidate.

The local Chromium wrapper has no executable, and the standard Playwright browser cache is absent. Browser evidence comes from the existing GitHub Actions Chromium installation. No local browser pass is claimed.

## Release requirements

Preserve immutable build-parts, existing camera/movement/touch behavior, all six hero identities, the 25-room hub and its activities, campaign routes, canonical rewards and compatible saves. A test runner or fixture must not bypass the behavior it claims to exercise. Retain every existing full candidate and public-game regression, add focused department gates, inspect rendered before/after evidence, and record exact source/artifact hashes before promotion.

No department is live until its accepted integrated commit passes a release/** candidate and the normal main publication/public-byte/live-browser workflow.

## Preview 3 and corrected follow-up

[Preview 3](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50452430078), source `83d5e09d55dcdb9d0b21d43822d39020e6292ddc`, passed Art, Combat, Enemies and Progression. Independent editors opened the original rendered sequences and receipts. The mission job passed all six heroes' native keyboard and touch ground routes to both groups, relay and boss, then rejected a query-only transfer setup inside an existing building. The correction uses the same verified ground planner's clear endpoint when the preferred approach is blocked. A separate editor finding removed an unwanted test-helper resume before releasing a canceled Use contact, adding explicit pause-state assertions.

[Preview 5](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50453073681), source `184598c89173ac3fb90d080718945d7420dd5c82`, runs the complete Mission acceptance again and the corrected Spaceship acceptance. The latter now uses native mouse/touch orbit before the cycle and requires actual arm-region pixel motion, unobstructed projected bounds and original full-frame/crop evidence. Preview 4 was superseded while queued/running by the stricter native pause check.

The original 24-ticket queue is preserved. This release implements the six first increments; it does not claim completion of the remaining five-hero art work, later encounters, crew responses or wider campaign rollout. Each next ticket keeps its own cross-department review requirements.

## Combined release candidate and visual correction

[Candidate run 71](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50454263907), source `23b4b38dd688a89fbd7213dffd337a7e1787acef`, passed all six department browser jobs and the retained full-game regression: 98 ship screenshots, 20 real-input ship sequences, 97 RPG groups, all six hero rendering/play checks and the mission-input smoke check. Its full evidence artifact is `17297162900`, ZIP SHA-256 `10e1d8e1db2273b05731cf81e8a9ec4bb3826eb9c7b12acb21d6d63e07dddd6f`. The spaceship editor independently verified artifact `17296432104`, ZIP SHA-256 `3c0cd93ef7da5e65c567def3708aab3246cfc4be04561c6846c8537b3c9dcb22`, and accepted all 15 matched idle/active pairs with exact clock, position, camera, projected bounds and renderer-resource equality. Both controls use the existing game geometry; the idle control has no service override or lifecycle events.

The mission editor rejected the first 667×375 transfer-group screenshots because an existing building obscured the civilians and medical-case landmark. Automated gameplay success did not override that finding. The visual driver now walks the actual clear routes instead of placing the hero at an artificial first-group pose, records arrival/camera/prompt metadata, and uses the same native 135.04-pixel camera drag on both phone sizes. The previous viewport-proportional drag produced different viewing angles. Each corrected drag asserts its actual measured camera rotation; no direct camera setter or visibility bypass was added.

[Candidate run 72](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50455975246), source `609ed3179e3e8b80106facde16a5577a9b3e134b`, reruns every required gate with that one verifier correction. All six of its department browser jobs passed, including the final matched service diagnostic. Its mission automation and independent review of all 12 new native-arrival views passed. The retained full-game regression subsequently passed on this exact commit, as recorded below. Artifact `17297056821` matches ZIP SHA-256 `f1346ef6f9fa2f6ddcacbff30cd1a8c79f49c1fa41f02c3e53db0dc635ab9145`. At the 667-pixel transfer arrival, the native yaw of −0.810240 radians reveals all three cyan civilians, beacon and medical case. Automatic north-facing views still use facade cutouts; this is acceptance of ordinary manual-camera visibility, not a claim that all automatic city framing is polished. The assembled game is unchanged from the earlier candidate: version `0.30-living-worlds`, 1,596,032 bytes, SHA-256 `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842`.

Candidate #72 completed successfully: all six department jobs and the retained full verification job passed. Full evidence artifact `17297314889` has ZIP SHA-256 `a523709d55a88bd94898a46687e056f28d631776e133081b114b4043409407a9`. The full job again recorded 97 RPG groups, 98 ship screenshots, 20 real-input ship sequences, all six hero rendering/play checks and `MISSION INPUT SMOKE PASS`.

On December 19, 2026 at 2:13 AM America/New_York, Integration and main were fast-forwarded to the exact accepted commit `609ed3179e3e8b80106facde16a5577a9b3e134b`, using expected prior heads and no force. [Production workflow #73](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50458562435) identifies that exact main commit and is running. v0.30 is not yet confirmed public. All first-increment tickets remain in `review` until publication, exact public-byte comparison and every public-game gate pass.


## Final public acceptance

Production #73 completed all **fourteen required jobs** successfully on December 19, 2026 at **3:21 AM Eastern** (`2026-12-19T08:21:07Z`), on the exact accepted main commit `609ed3179e3e8b80106facde16a5577a9b3e134b`. The assembled and public HTML both hash to `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842`. The normal player page displays V0.30 and Board Zenith enters the rendered Operations Commons.

The public-core suite passed 97 RPG groups, all six hero rendering/play checks and the mission-input smoke check. All six live department jobs passed. Independent editors verified the six public artifact ZIP digests and inspected current original images and report metadata; every bounded component was accepted. The [release record](living-worlds-release.md) and [acceptance data](v030-public-acceptance.json) retain exact jobs, artifacts, review hashes and limits.

The six first tickets move from `review` to `live` only after those outcomes. Independent state reviews preserve each original design approval, hash the changed backlog, and verify that only the first state changed. All eighteen later tickets retain their original scope, criteria and dependencies. Next-iteration design and measurement preparations are linked from the company board; no future implementation or unattended service is claimed.

The earlier rejected mission view remains part of this history. Current manual camera input exposes the rescue formations, while broader automatic city framing remains an improvement area. Nightglass remains a modest material refinement, and actual physical iPhone/Safari performance remains unmeasured. These limits are retained alongside the successful v0.30 release gates.
