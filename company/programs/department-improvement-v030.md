# All-department improvement pass — v0.30 development

User direction: every department must keep improving after the v0.29 ship expansion. This pass advances one reviewed playable increment in each department. It does not mark the remaining roadmap complete or create an unattended agent service.

Baseline game: e00df9cacd68fd302c9e5e99a06d8c5fa78e6578 (verified v0.29). Coordinator baseline: 51e7d91a432f5b7194c267fa528401491193b3a2.

| Department | Increment | Current observed state |
| --- | --- | --- |
| Combat & Animation | COM-001: Faultline third-basic anticipation and confirmed-contact pose | 22 focused logic groups and desktop/844/667 rendered acceptance passed in preview 2; independent editor reviewing actual sequences |
| World Art & Rendering | ART-001: Nightglass face, collar and scarf materials | 18 original views inspected; candidate changes exactly 1,240 permitted color components, all other model data identical; matched candidate render pending |
| Living Spaceship | SHIP-001: technician-led service-arm diagnostic | 18 focused groups and desktop cycle/resources passed; native walk-away fixture and visible arm framing returned to builder for correction |
| Enemy AI & Bosses | AI-001: fair, readable ordinary-enemy attack turns in Chapter 1 | 9 focused logic/actual-loop groups passed; integrated; actual browser trace pending independent review |
| Mission Design | MIS-001: two persistent survivor groups in Chapter 1 | 21 pure/canonical-engine groups passed in the integrated checkout; native route and rendered acceptance pending |
| Progression & Replayability | PROG-001: actual chapter-clear mastery receipt and direct replay | 9 receipt/actual-mastery groups passed; integrated; native completion/save-failure/visual acceptance pending |

Builders use the six existing company worktrees. All shared-source edits are serialized by the coordinator. A different editor reviews each implementation and actual rendered evidence. Branches and implementation handoffs persist for later sessions.

## Current preview

[Department preview 1](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50450896815), commit f7b8d90f0f1d574018c18e88c44855d923de958a, runs separate Art, Combat and Spaceship jobs. This is a development preview, not a publication or acceptance of the whole pass. Art captured original materials only. Combat touch and Spaceship baseline failures were traced to new test drivers using the wrong changed-contact convention; corrected without changing game input. The portrait fixture now waits for the resized game canvas.

[Preview 2](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50451578533), commit 146ae08604249809b46a0f07d0002c049dfa696e, passed Combat original/candidate acceptance in all three layouts and original service-bay captures. The service candidate exposed a test route into an existing spare-parts collider; its cycle frames also failed to show the arm, so actual visible motion remains unapproved. These findings are being corrected before a release candidate.

The local Chromium wrapper has no executable, and the standard Playwright browser cache is absent. Browser evidence comes from the existing GitHub Actions Chromium installation. No local browser pass is claimed.

## Release requirements

Preserve immutable build-parts, existing camera/movement/touch behavior, all six hero identities, the 25-room hub and its activities, campaign routes, canonical rewards and compatible saves. A test runner or fixture must not bypass the behavior it claims to exercise. Retain every existing full candidate and public-game regression, add focused department gates, inspect rendered before/after evidence, and record exact source/artifact hashes before promotion.

No department is live until its accepted integrated commit passes a release/** candidate and the normal main publication/public-byte/live-browser workflow.
