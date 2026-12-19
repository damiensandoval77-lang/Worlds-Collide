# All-department improvement pass — v0.30 development

User direction: every department must keep improving after the v0.29 ship expansion. This pass advances one reviewed playable increment in each department. It does not mark the remaining roadmap complete or create an unattended agent service.

Baseline game: e00df9cacd68fd302c9e5e99a06d8c5fa78e6578 (verified v0.29). Coordinator baseline: 51e7d91a432f5b7194c267fa528401491193b3a2.

| Department | Increment | Current observed state |
| --- | --- | --- |
| Combat & Animation | COM-001: Faultline third-basic anticipation and confirmed-contact pose | 22 focused logic groups and desktop/844/667 rendered acceptance passed; independent editor accepted exact preview 3 component |
| World Art & Rendering | ART-001: Nightglass face, collar and scarf materials | Matched 18 baseline/18 candidate views passed and independently inspected; exactly 1,240 permitted color components change, all other model data identical |
| Living Spaceship | SHIP-001: technician-led service-arm diagnostic | 18 focused groups passed; corrected native camera framing, arm-region motion and safe walk-away fixture in preview 5; rendered acceptance pending |
| Enemy AI & Bosses | AI-001: fair ordinary-enemy attack turns in Chapter 1 | 9 focused logic groups, 16 browser groups and 27 inspected timed frames accepted by independent editor |
| Mission Design | MIS-001: two persistent survivor groups in Chapter 1 | 21 focused groups and all 12 native keyboard/touch routes passed; clear transfer fixture and literal paused-release correction under full state/render rerun |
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
