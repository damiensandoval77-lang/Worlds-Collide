# Worlds Collide v0.30 — Living Worlds release record

## Current release state

**Final public acceptance is pending.** All seven pre-publication jobs in production #73 passed. Version 0.30 is now served at the public URL and its exact byte comparison passed. The normal, unparameterized player page displays V0.30 and Board Zenith enters the rendered Operations Commons. The full public-game suite is running; the six live department jobs remain pending. Tickets are not marked live until all required gates and live-evidence reviews finish.

Play: https://damiensandoval77-lang.github.io/Worlds-Collide/

| Binding | Value |
| --- | --- |
| Accepted version | `0.30-living-worlds` |
| Accepted game commit, now on main | `609ed3179e3e8b80106facde16a5577a9b3e134b` |
| Accepted source tree | `7797b8e33de5eb432cd8d86aaa5e55c72d79376c` |
| Assembled HTML | 1,596,032 bytes |
| HTML SHA-256 | `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842` |
| Accepted candidate | [Workflow #72](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50455975246) |
| Production | [Workflow #73](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50458562435) |
| Prior verified public version | `0.29-expanded-zenith`, commit `e00df9cacd68fd302c9e5e99a06d8c5fa78e6578` |

The normal main verification, six department candidate jobs, deployment, exact public-byte comparison, full public-game verification and six public department jobs are all required. No gate has been waived. A source commit on main alone does not establish public acceptance.

## Player-facing changes

This pass adds one playable improvement from each of the six studio departments. The [company board](https://github.com/damiensandoval77-lang/Worlds-Collide/blob/company/integration/company/BOARD.md) records the current candidate or live state and links the acceptance evidence.

| Department | Player-facing change |
| --- | --- |
| Combat & Animation | Faultline's third basic attack has a clearer anticipation pose and a brief upper-body accent when it actually hits an enemy. |
| Enemy AI & Bosses | Ordinary enemies in Meridian take fair attack turns, retaining their warning time and leaving a short gap between attacks. |
| World Art & Rendering | Nightglass's warmer face, darker collar and lighter violet scarf separate more clearly in ship and mission lighting. |
| Living Spaceship | The Engineering technician can start a three-second service-arm diagnostic. Drag the camera to view the arm; the cycle can be watched and interrupted. |
| Mission Design | Meridian has two survivor groups. Rescue them in either order; a successful checkpoint save retains the first rescue across reloads. |
| Progression & Replayability | Meridian's clear screen reports the mastery XP and skill points actually gained from the chapter-clear reward, with Replay, Next Chapter and Return to Zenith actions. |

The rescue still leads to the existing two-enemy reinforcement wave, relay and boss. The clear receipt respects the mastery cap and reports saving failures. Replaying starts the chapter through the existing campaign path. The optional service cycle grants no reward and returns to idle on a new Engineering visit. These changes preserve the existing movement, manual camera, touch layout preferences, six hero kits, ship geometry and canonical reward amounts.

Each increment has its own branch, builder, independent editor and focused acceptance. The release workflow runs all six department gates alongside the existing rendered ship, six-hero, controls, save and campaign checks; public verification repeats the department checks against the deployed game. Later department tickets remain in the queue, with individual scope and acceptance criteria.

The Nightglass change is a subtle material pass, not a character redesign: exactly 1,240 allowed color components change in nine ranges; Nightglass geometry and rig remain unchanged, and the other five heroes' mesh arrays remain byte-identical in this material comparison. Broader model work remains on the roadmap. The earlier manual camera, movement/joystick refinements, configurable touch layout and expanded three-deck, 25-room Zenith are preserved. The [v0.29 ship release](ship-expansion-release.md) records that previous expansion; it is not counted as new v0.30 work.

## Candidate acceptance

[Candidate #72](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50455975246) passed all seven required jobs on the exact game commit above. Its full regression recorded 97 RPG groups, 98 ship screenshots, 20 real-input ship sequences, all six hero rendering/play checks and the mission-input smoke check. Full candidate artifact `17297314889` has ZIP SHA-256 `a523709d55a88bd94898a46687e056f28d631776e133081b114b4043409407a9`.

The focused logic suites contain 79 groups: Combat 22, Enemies 9, Missions 21, Progression 9 and Service 18. A separate art test checks the permitted material-array changes. Repeating a suite in several jobs is not counted as additional distinct coverage.

| Independent review | Evidence assessed |
| --- | --- |
| [Combat](../departments/combat/COM-001-REVIEW.md) | Matched stationary/moving hit, miss and cancellation sequences across desktop and both phone layouts; authoritative contact, phase identity and unchanged mechanics. |
| [Enemies](../departments/enemies/AI-001-REVIEW.md) | Nine logic groups, sixteen browser groups and twenty-seven timed frames, including a twelve-second mixed-enemy sequence, warning/contact fairness, defenses and lifecycle. |
| [World Art](../departments/world_art/ART-001-REVIEW.md) | Eighteen original and eighteen candidate ship/mission views at three sizes, exact color accounting and unchanged noncolor/model data. |
| [Spaceship](../departments/spaceship/SHIP-001-REVIEW.md) | Eighteen hero/layout approaches, seventeen browser groups, fifteen matched idle/active pairs, actual visible arm motion, lifecycle and unchanged renderer resources. |
| [Missions](../departments/missions/MIS-001-REVIEW.md) | Twelve actual keyboard/touch hero routes, thirteen state cases and twelve final native-arrival phone views, either rescue order, partial checkpoints and canceled/stale interactions. |
| [Progression](../departments/progression/PROG-001-REVIEW.md) | Nine logic groups, ten browser groups and thirteen original images, XP/point boundaries, three real storage-failure cases and native completion actions. |

The mission editor rejected an earlier small-phone view because a building obscured the transfer group. The final verifier walks the real route and uses equal native camera-drag distances at both phone widths. Independent review accepted the corrected originals. Automated success did not substitute for that visual decision. The [development program](department-improvement-v030.md) retains the earlier findings and corrections.

## Public acceptance evidence

Pending production #73. Record the exact public-byte result, public RPG/gameplay outcome, six live department artifacts and independent live-evidence decisions before marking tickets live.

## Practical limits

- Browser acceptance uses Chromium desktop and emulated touch, including 844×390 and 667×375. Physical iPhone/Safari behavior and device FPS remain unmeasured.
- The full suite checks mandatory approaches for all six heroes in all eight chapters: 48 hero/chapter combinations and 144 targets. This is route-reachability evidence. The campaign gameplay script is a smoke check; it does not establish 48 complete campaign combat playthroughs.
- The accepted Meridian manual-camera views reveal the civilians and landmark. Automatic north-facing city views still use facade cutouts; broader automatic city framing remains an improvement area.
- ART-001 is one modest material pass. Remaining hero art, wider animation work, later encounters and further ship activities remain on the roadmap.
- CI elapsed time and software-renderer counters are not physical-device performance measurements.

## Continuing department work

Six department branches/worktrees preserve separate builder and independent editor responsibilities. The coordinator integrates shared source. Four concurrent execution slots support the coordinator plus three specialists, so construction and review proceed in waves. Branches and handoffs persist; no unattended agent service is claimed.

The next bounded handoffs cover Stormwright's three basic poses, Meridian ranged-enemy spacing, Faultline's material study, two crew responses to Chapter 1 completion, one Nocturne disarm encounter, and reproducible mastery-pacing measurements. These are future preparation, not additional implemented features. Exact design approvals, dependencies and source bindings are linked from the [company board](../BOARD.md).

Six first increments remain under release acceptance. Eighteen subsequent tickets retain their original scope and dependencies. Actual release evidence and independent state review must precede a live-state transition.
