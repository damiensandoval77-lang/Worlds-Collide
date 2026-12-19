# MIS-001 independent implementation review

## Decision and evidence boundary

**MIS-001 implementation approved on candidate `609ed3179e3e8b80106facde16a5577a9b3e134b`. Source, focused Node checks, all five focused Chromium groups and independent inspection of all twelve final native-size images passed.** The earlier 667×375 transfer visibility hold is resolved by verified ordinary native camera input from actual route arrivals. This is acceptance of one bounded mission increment, not a public-release or universal automatic-camera-polish claim.

Reviewer: `/root/review_missions_progression_v030`, independent of the mission builder. This review covers the bounded two-group Meridian rescue increment, not the remaining Mission Design queue or a production release.

**Accepted evidence:** candidate `609ed3179e3e8b80106facde16a5577a9b3e134b`, tree `7797b8e33de5eb432cd8d86aaa5e55c72d79376c`, branch `release/living-worlds-v030-visual`, run `50455975246`, Missions job `155684516753`, artifact `17297056821`. The downloaded artifact independently confirms the head SHA and run. Its full results and image review are recorded below.

The earlier review history remains below so the corrections and withheld approvals are auditable: `83d5e09d55dcdb9d0b21d43822d39020e6292ddc` / run `50452430078` stopped at an invalid query-fixture position; `184598c89173ac3fb90d080718945d7420dd5c82` / run `50453073681` passed state checks but stopped at an invalid camera contact ID.

Candidate `23b4b38dd688a89fbd7213dffd337a7e1787acef` / run `50454263907` passed its native camera contact fix and produced twelve images, but its unmatched 667×375 angle left the transfer formation obscured. Approval was withheld until the final ordinary-camera evidence resolved that finding.

Builder source is `bb538edfef77b7c5ffe20bb634029fff66cebbf8`, based on v0.29 integration `51e7d91a432f5b7194c267fa528401491193b3a2`. Integration also supplied the strict original-or-exactly-integrated input-hook VM correction `dc5f58b`. The reviewed mission runtime, hook request, fixture and browser driver are byte-identical to the mission worktree copies.

## Source findings

No blocking runtime defect was found in the reviewed source.

- The state module accepts only the exact objective ID, numeric version 1 and an array of strings. It filters unknown group IDs, deduplicates them and emits a bounded canonical order. Invalid extensions restore a safe 0/2 task; old and later-phase checkpoint behavior remains with the canonical engine.
- Context and activation use the same nearest-pending-group resolver, with the existing 85-unit range, line of sight, task/stage/training checks and carry priority. Activation revalidates the current state. The pilot owns the whole Chapter 1 task branch, so a rescued original site cannot fall through to the old one-site completion path. Faultline's nearby vehicle fallback is explicit.
- First rescue constructs one complete checkpoint in memory before its single existing storage write. The second rescue claims completion once and calls canonical `completeSite()`. Restore captures the checkpoint before reset and restores the normalized objective after the original map/encounter recovery. A valid 2/2 task checkpoint reaches exactly one reinforcement transition.
- The shared Use pointer wrapper captures one authoritative context and compares keyed mission identity at release, including generation and group. It rejects changed targets and keyed-to-unkeyed context changes while retaining the existing pointer owner, canceled contact handling and compatibility-click filter. No separate mission pointer listener was added.
- World groups, SAFE labels, HUD count and minimap markers all read the same state. The formations use existing renderer primitives and introduce no collision solids. The adapter's authored box heights were checked against the renderer's bottom-height convention.
- The canonical opening wave, two reinforcements, relay, boss and final reward path remain intact. The mission module does not grant XP, change mastery, write campaign/control saves or add a second storage key. Hero switching does not reset the rescue state.

## Independently observed local verification

The reviewer ran:

```sh
node --test tests/missions/meridian-rescue.test.cjs tests/missions/meridian-rescue-campaign.test.cjs tests/progression/clear-receipt.test.cjs
```

Result: **30 passed, 0 failed**, comprising **21 mission groups** and nine progression groups. Mission coverage includes both rescue orders, idempotency, actual phase/enemy counts, one-write partial checkpoints, death/hub/reload recovery, valid 2/2 normalization, old/malformed payloads, failed checkpoint writes, carried-object/vehicle priority, stale/range/sight guards, phase and suspension guards, hero switching, replay, state-driven feedback, unchanged rewards and all six heroes' collision-derived ground-grid connectivity.

These are pure and source-derived canonical-engine VM checks. Ground-grid connectivity is not proof that browser input reaches the destinations. The browser driver was separately read: it exercises all six heroes in keyboard and emulated touch modes, native Use, both orders, canonical later phases and checkpoint/input failure cases. Its deterministic enemy resolution is objective/input/navigation coverage, not twelve fully played combat clears.

## Rendered and native input acceptance

The reviewer downloaded artifact **`17294623832`**, `department-missions-50452430078`, through the GitHub connector. Its independently computed ZIP SHA-256 matches GitHub's digest: **`e3a2ba46a1365ebfed27247b75c8a4c79f0dde8d4d8e83f6a2c2eaa88a408afc`**. Entries were checked for absolute/traversal paths and symlinks before extraction under `_qa/departments-v030/run-50452430078/department-missions-50452430078/`.

The reviewer read `departments/missions/report.json` and `candidate-meridian-report.json`, and opened `candidate-meridian-failure-touch.png`. Both keyboard and touch all-six route groups passed: all twelve records retain three opening enemies, two reinforcements and exactly one canonical rescue-completion transition, with alternating rescue order. The successful partial-save case also recorded one complete 1/2 checkpoint and the same durable payload after actual reload. This is substantive native objective/navigation evidence, while combat remains deterministically resolved by the fixture.

### Resolved placement and pause-fixture findings

The driver failed at `verifyStateAndRenders()` line 168, `place(GROUPS[1], true)`, before the changed-target release assertion. The fixture maps every group ID to `{x: group.x, y: group.y + 55}`. For the transfer group this is **(440, 340)**, which the actual campaign's collision guard rejects. The failure is a test setup error, not evidence that the runtime destination is unreachable: all twelve real-input routes had already reached it successfully. The same hardcoded approach would also block the later transfer screenshot setup.

Requested correction: preserve the preferred south approach when it is clear and has line of sight; otherwise select an actual clear, in-range, line-of-sight endpoint from the existing route search. Retain the collision assertion and `keepContacts` semantics. Do not move the runtime group or remove/relax its guard. Rerun the complete native/state/render verifier afterward.

Related harness finding: `upUse()` called `run()` before touch release. In the pause case this artificially unpaused the engine with its pause overlay still open. This is a coverage correction; no production pause defect was observed.

The exact revised fixture/driver diff was independently inspected and accepted: 13 insertions and three deletions. Group placement now checks real 21-radius collision clearance, movement clearance and line of sight before using the preferred pose; fallback reuses `pathTo()`'s clear endpoint within 60 units and with line of sight. Collision assertions, runtime group coordinates and `keepContacts` are unchanged. Touch release no longer calls `run()`, and the pause case explicitly asserts true before release, true afterward and false only after native Resume. The revised browser run subsequently passed these state checks.

### Corrected-state rerun and remaining camera-driver blocker

The reviewer downloaded **artifact `17295936807`**, `department-missions-50453073681`, from run `50453073681`, job `155675500392`, and independently confirmed head `184598c89173ac3fb90d080718945d7420dd5c82`. Its ZIP SHA-256 matches GitHub: **`d3bc0edf4fe94b7604b8bdf23d224236eb67029843a26d9b4f41e3c218e1a139`**. Safe extraction is under `_qa/departments-v030/run-50453073681/department-missions-50453073681/`.

Both JSON reports were read. All twelve actual keyboard/touch routes passed again. All thirteen recorded checkpoint/input state cases passed: successful 1/2 persistence, stale/canceled/range/pause/vehicle/sight guards, Carry/Throw priority, failed checkpoint write with same-session 1/2 versus reloaded durable 0/2, old/malformed/duplicate payloads and later-phase recovery. A restored 2/2 task produced exactly one transition and two live reinforcements. Browser error arrays are empty.

That run's remaining failure was in the native camera driver: Chromium rejected `Input.dispatchTouchEvent` contact ID **32** before the first orbit. Integration changed that independent camera contact to **15**, retaining stick 11, Use 14 and every assertion. The reviewer inspected the correction, which passed in the later candidate. This was a test protocol correction; it required no runtime change.

The reviewer opened `candidate-meridian-844x390-crossing-0of2.png` and its identical failure frame. The 0/2 objective, nearby civilian label and Use prompt are readable. The default camera view is dominated by a building facade, with civilians visible through the character cutout. That partial run did not reach the other site, 1/2, rotations, reinforcements or 667×375 images.

### Earlier complete candidate evidence and resolved visual finding

The reviewer independently downloaded **artifact `17296920517`**, `candidate-missions-50454263907`, confirmed its exact head/run metadata, and verified ZIP SHA-256 **`5a64ba2711489557977a4d1940338658aba0b8e3334f8c5f88c5518770513697`** against GitHub. It was safely extracted under `_qa/departments-v030/run-50454263907/candidate-missions-50454263907/`.

Both complete JSON reports were read. All five automated groups passed, retaining all twelve native routes, thirteen checkpoint/input states and twelve screenshots. Every original screenshot was opened separately, covering crossing 0/2, crossing rotation, crossing SAFE 1/2, transfer prompt 1/2, transfer rotation and reinforcements at both 844×390 and 667×375.

The HUD count, SAFE label and cleared-group ring, Use prompt, minimap state and two-enemy reinforcement objective are readable at both sizes. Crossing rotations show the full three-person gold formation. At 844×390 the rotated transfer view shows the different cyan formation and medical case.

**Finding that blocked this earlier candidate:** `candidate-meridian-667x375-transfer-prompt-1of2.png` exposes mainly one civilian head through the cutout; `candidate-meridian-667x375-transfer-rotated-1of2.png` still has most of the group and its medical-case landmark hidden by a building. Those two 667×375 views did not establish a readable distinct transfer formation. Automated state/capture success did not resolve that result; the later evidence below did.

The south crossing screenshot pose `(440,55)` is artificial and differs from the actual native route endpoints near `(400,40)` or `(480,40)`. Its facade cannot be generalized to every normal approach. The transfer fixture uses a route-planner endpoint, while actual native transfer routes arrive near `(420,240)` or `(400,241)`; the transfer therefore needs a specific arrival/view check.

The first narrow correction is to use matched observed camera yaw for the native rotation at both viewport sizes. Actual input turns by `-dx * .006 * sensitivity`, but the driver drags `viewport.width * .16`: approximately 0.810 radians at 844 pixels versus 0.640 at 667. The smaller viewport has not reached the angle that cleared the building in the larger capture. Requested evidence is the actual native route arrival plus an ordinary native orbit that reveals the transfer group at 667×375, recording position/yaw. Retain the blocked view as a known observation. If ordinary camera control cannot expose the group, correct the runtime camera or site placement; do not waive the visual criterion.

### Corrected visual-evidence source and final acceptance

Integration submitted candidate `609ed3179e3e8b80106facde16a5577a9b3e134b`, tree `7797b8e33de5eb432cd8d86aaa5e55c72d79376c`, on `release/living-worlds-v030-visual`. The reviewer fetched the verification file at both that commit and `23b4b38dd688a89fbd7213dffd337a7e1787acef`, reviewed the exact delta, and verified that the local revised file matches Git blob `b3e5038d8f120b3cde1eb01144e4d7707b49f6c0` byte for byte.

The correction is accepted as an evidence improvement: every screenshot arrival now uses the existing actual native `walkTo()` route, including the return during reinforcements; each image records its viewport, position, camera yaw/pitch/view, phase, rescue count and prompt. Both sizes use the same native 135.04-pixel drag, and each of the four drags must measure the expected signed 0.81024-radian change within 0.02. Every previous route, state and capture assertion remains. No direct camera-state assignment or visual waiver was added.

The reviewer independently downloaded final **artifact `17297056821`**, `candidate-missions-50455975246`, and verified its ZIP SHA-256 against GitHub: **`f1346ef6f9fa2f6ddcacbff30cd1a8c79f49c1fa41f02c3e53db0dc635ab9145`**. It was safely extracted under `_qa/departments-v030/run-50455975246/candidate-missions-50455975246/`. Both full JSON reports were read and every one of the twelve original images was opened. The complete result is five passing groups, twelve passing native routes, thirteen passing checkpoint/input states, twelve documented views and four measured native drags.

| Final view evidence | 844×390 and 667×375 result |
| --- | --- |
| Crossing route arrival | Actual position `(400.4127, 41.8080)`, 0/2 HUD, named gold destination and Use prompt. |
| Crossing native rotation | Observed yaw approximately `+0.810240`; the gold three-person formation, beacon and painted crossing marks are recognizable. Touch controls partially cover the far figure, without hiding the group's identity or interaction. |
| Crossing rescue | HUD changes to 1/2; civilians disappear, the SAFE label/ring remains and the rescue prompt clears. |
| Transfer route arrival and rotation | Actual position `(400.4127, 241.9652)`; observed ordinary native yaw approximately `-0.810240`. Both sizes show the complete cyan three-person formation, beacon and medical case. The 667×375 visibility hold is resolved. |
| Reinforcements after native return | The objective visibly changes to two reinforcements; report state records count 2 and one canonical transition. A live enemy is visible during the return capture. |

All four measured camera deltas agree with the signed 0.81024-radian target to much better than the required 0.02 tolerance. In particular, the accepted 667 transfer image uses a clear ordinary camera view (`blockedBy: null`) from the actual walk arrival, not a moved site, direct camera assignment or staged screenshot position. Pending and SAFE feedback, Use, minimap state and the reinforcement objective remain readable at both sizes.

**Known visual limitation:** the automatic north-facing city views still show foreground facades with character cutouts. Manual camera control exposes the formations clearly, as the final native evidence demonstrates. This approval does not certify that every automatic city-camera angle is polished; that framing remains a useful follow-up improvement. It is no longer an unresolved visibility blocker for this bounded increment.

At final review the mission runtime/hook hashes below were rechecked unchanged, as were the progression runtime hashes. The local assembled `_site/index.html` independently hashes to `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842`, matching Integration's declared current runtime. The corrected visual driver changes verification evidence only.

No local Chromium was run: the environment has no working browser binary. No physical iPhone/Safari, phone frame-rate, complete campaign regression or live deployment result is claimed.

## Reviewed runtime fingerprints

| File | SHA-256 |
| --- | --- |
| `features/missions/meridian-rescue.js` | `d4bb279159b3099bf6e2d94c30d54c94d6ff5d6f9642d88c7f72d6f9729b29d1` |
| `features/missions/meridian-rescue-adapter.js` | `1bfcae14154d2ad2df9cfd2f17ec60f51548a33c3300c49ac713101fb105a1ed` |
| `company/requests/missions/MIS-001-hooks.json` | `df3f539c456a8d98854ed913acdebb4a4af456a4b4d110bf166dc82921be8574` |

## Authorized queue-state refresh

Integration subsequently authorized a state-only update from `MIS-001: ready` to `MIS-001: review`. The reviewer independently verified the literal one-line backlog diff and a semantic comparison with that state reverted. All scope, acceptance, dependencies, priorities, titles, source paths and the other three queue states are unchanged. `BRIEF.md` and the original `REVIEW.md` are unchanged.

Backlog SHA-256 changed from `40f570f463f060a5fcc11ddf218a685e99d00d60f9c742d119d113128f795dc5` to `13dbeb26f1f25e91b021ed4d1a259cededb4a11142bd6980b9c7bcfc887382c3`. `review.json` retains the original design identity, status and findings; it updates only that reviewed-file digest and appends a `state_review` record naming this reviewer, the prior/new hashes, unchanged criteria, component report, preview source and pending live gates. `python company/studio.py validate --department missions` passed after the refresh. This validates coordination metadata, not gameplay or publication.

The queue remains in review despite this component approval because the complete candidate and publication gates remain Integration's responsibility. No future Mission Design ticket is closed by this review.

## Public-run component evidence — 2026-12-19

**Decision: the public MIS-001 component evidence is accepted for the exact source and run below, with the existing automatic-camera limitation retained.** Reviewer: `/root/review_missions_progression_v030`. This appended decision supplements the candidate review and does not close the overall release or any other department's live gate.

The reviewed evidence is artifact **`17299808768`**, **`live-missions-50458562435`**, from production workflow run **`50458562435`** on `main`, source **`609ed3179e3e8b80106facde16a5577a9b3e134b`**. Integration identifies the corresponding live job as `155710100888`. The reviewer independently computed the ZIP SHA-256, **`46fe307a3ecb022b73c1f60f5d1c6cce8f385b3fdd5b96301036975ad93fd6ce`**, and matched it to the supplied GitHub artifact metadata. All archive entries were checked for traversal, absolute paths, backslashes and symlinks; all **14 extracted files** matched their archive entries byte for byte.

Evidence is under `_qa/departments-v030/run-50458562435/live-missions-50458562435/departments/missions/`. The reviewer read `report.json` and `live-meridian-report.json`, confirmed that the embedded mission report equals the standalone report, and inspected all **12 original native-size images**. The complete report records **five passing groups**, **12 native routes**, **13 checkpoint/input states**, **12 documented views** and **four native camera drags**. The department interval is `2026-12-19T08:15:12.121Z` through `2026-12-19T08:20:32.030Z`.

| Public-run evidence | Independent review result |
| --- | --- |
| Six heroes with keyboard and touch ground routes | Both input modes cover all six heroes, both rescue orders, the relay and boss. Every route records three opening enemies, two reinforcements and exactly one canonical completion transition. The report identifies native keyboard/CDP touch for navigation and rescue/relay input, with canonical `hurt` used to resolve fixture waves. |
| Partial checkpoint and saving failure | The one-group checkpoint reloads with the same rescued group. The failed checkpoint write records one rescue in the current session, zero after reload, and unchanged durable state. This preserves the distinction between session progress and a saved rescue. |
| Legacy and malformed checkpoints | Old task checkpoints start at zero groups; duplicate known and unknown IDs normalize to one group; wrong ID, wrong version and a non-string entry normalize to zero. A complete task payload enters `fight2` once with two enemies. Old `fight2`, relay and boss checkpoints retain their phase-specific behavior. |
| Shared native Use lifecycle | The report passes stale-target, lost-range, pause, vehicle and sight cancellation, along with canonical Carry/Throw priority and no extra reward. These are the same bounded input cases reviewed in the candidate source. |
| Actual arrival and equal native orbit | Both viewport sizes record crossing arrival `(400.4127, 41.8080)` and transfer arrival `(400.4127, 241.9652)`. Each native drag has magnitude `135.04` pixels and produces the expected signed yaw change of approximately `0.81024` radians. The observed four deltas match that target within the retained `0.02` tolerance. |

Visual inspection covered each `live-meridian-{844x390,667x375}-` image for crossing 0/2, crossing rotation, crossing SAFE 1/2, transfer prompt 1/2, transfer rotation and reinforcements. The 0/2 and 1/2 objective counts, gold/cyan destination labels, Use prompt, SAFE feedback and minimap state remain readable at both sizes. Successful rescue removes that group's civilians and prompt while retaining its SAFE label and ring. The reinforcement capture visibly changes the objective to two remaining enemies and shows an actual enemy at the returned crossing position.

The rotated crossing views show the three-person gold formation, beacon and crossing markings. Touch controls overlap part of the far civilian, but the group's identity and interaction remain recognizable. The rotated transfer views show the distinct three-person cyan formation, beacon and medical-case landmark. In particular, `live-meridian-667x375-transfer-rotated-1of2.png` resolves the previously blocked small-phone case from the recorded native arrival, with yaw **`-0.8102400512695312`** and camera **`blockedBy: null`**. The automatic and rotated images are both retained; this finding does not substitute a favorable pose for the ordinary approach evidence.

**Retained limitation:** the automatic north-facing city camera still presents large foreground facades and a character cutout at these arrivals. The public images demonstrate that ordinary manual camera movement exposes both rescue formations; they do not demonstrate polished automatic framing from every approach. This remains an explicit follow-up improvement rather than a newly resolved automatic-camera feature. No additional MIS-001 visibility blocker was found in this public artifact.

This acceptance reviews the public-run reports and original rendered artifacts; it does not claim a new local browser run, an independent re-fetch of the public page, physical iPhone/Safari coverage, device frame rate or human playtime measurement. Previously accepted source and focused logic tests were not exhaustively rerun. Integration retains the exact public-byte chain, remaining department live gates and final publication decision. Only this component review was appended; no backlog, `review.json`, runtime, test, save, reward or future-ticket state changed.
