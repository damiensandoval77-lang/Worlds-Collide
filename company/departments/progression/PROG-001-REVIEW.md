# PROG-001 independent implementation review

## Decision and evidence boundary

**PROG-001 implementation approved on the reviewed candidate. Source, focused Node checks, actual Chromium lifecycle/input checks and independent native-size visual review passed.** This is department acceptance, not publication or live-release approval.

Reviewer: `/root/review_missions_progression_v030`, independent of the progression builder. This review covers the Chapter 1 clear receipt and direct Replay increment, not the remaining Progression & Replayability queue or a production release.

The reviewed combined candidate is `83d5e09d55dcdb9d0b21d43822d39020e6292ddc`, tree `078b21a7ce8d721b726e4705a2052c30460249ba`, on `review/departments-v030`. Its focused Actions run is `50452430078`; Progression job is `155673380416`. The downloaded artifact metadata independently confirms that head SHA and run.

Builder source is `645e2565e31a92a6789e4c4627a475e1a8597a06`, based on v0.29 integration `51e7d91a432f5b7194c267fa528401491193b3a2`. The reviewed receipt, adapter, CSS, verification fixture and browser driver are byte-identical to the progression worktree copies. The reviewer also read the actual shared `rpg-combat.js`, `rpg-ui.js` and `apply-rpg.py` integration.

This component approval carries forward to current candidate `609ed3179e3e8b80106facde16a5577a9b3e134b`: the reviewer rechecked all three progression runtime fingerprints below unchanged after the mission verification corrections. The current local assembled HTML independently hashes to `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842`, matching Integration's declared runtime. The directly inspected progression renders remain the exact run `50452430078` evidence; this statement does not invent a second independent progression visual run.

## Source findings

No blocking runtime defect was found in the reviewed source.

- The existing `cleared` guard and sole `WC.gainXP(90)` call remain in the canonical finish wrapper. The wrapper captures the active hero/stage and before/after progress synchronously around that grant, before original finish creates the completion modal. The receipt is presented only for Chapter 1 after original completion and saving operations.
- Displayed XP is the actual `after.xp - before.xp`. Points earned are the change in total available-plus-spent point budget, not the current unspent balance. Frozen copies of rank/loadout/progress data prevent later spending or hero changes from changing this clear's receipt. Hero names are escaped before markup insertion.
- Replay calls canonical `start(capturedStage)` and grants nothing. Existing Next and Station callbacks are preserved. All three actions share one transient completion token, consumed before entering its callback. Reentrant, repeated and detached old handlers cannot navigate a later run. Callback failure leaves the token consumed.
- The existing modal wrapper invalidates the previous completion before replacement; successful close invalidates it after the rig-assets gate. `wcSetScreen('completion')` does not accidentally invalidate the newly created token. The adapter adds native buttons without a competing pointer or keyboard listener, preserving the menu's existing activation filter.
- Mastery write, campaign write and checkpoint removal retain their separate canonical behavior. The adapter never retries the grant or promises atomic persistence. It reads the sticky `storageOK` flag after completion and retains the generic saving-failure warning. Receipt refresh cannot replace a warning with a success claim.
- No persisted key, schema, rank budget, loadout, reward value, unlock or other hero record is changed by presentation. The receipt itself is transient and disappears on navigation/reload.

## Independently observed local verification

The reviewer ran the combined focused Node command recorded in `MIS-001-REVIEW.md`: **30 passed, 0 failed**. The **nine progression groups** use the actual mastery loader and grant functions, with spent points and custom loadouts, and verify immutable credited-hero data, escaped markup, token invalidation/consumption and invalid capture rejection.

| XP before | Actual XP after | Clear XP shown | Mastery after | Points earned | Progress |
| --- | --- | --- | --- | --- | --- |
| 0 | 90 | +90 | 1 | +0 | 90 / 120 XP |
| 100 | 190 | +90 | 2 | +1 | 70 / 120 XP |
| 1190 | 1200 | +10 | 11 | +1 | Max mastery |
| 1200 | 1200 | +0 | 11 | +0 | Max mastery |

All four rows passed independently. These focused tests do not establish that native menu actions, actual assembled campaign completion, storage-failure rendering or phone layouts work in a browser.

The browser acceptance source was reviewed. It stages the real Chapter 1 phase chain and boss, checks actual 3 + 2 + 1 enemy counts and two rescue interactions, isolates the clear grant from earlier kill XP, verifies native Replay/Next/Station and keyboard repetition, tests detached handlers, and injects mastery/campaign/checkpoint failures separately. Its reload assertions distinguish the keys that actually persisted. Session-only seeding prevents a reload from hiding failed writes.

## Rendered and native input acceptance

The reviewer downloaded artifact **`17295412142`**, `department-progression-50452430078`, through the GitHub connector. The ZIP's independently computed SHA-256 matches GitHub's recorded digest: **`4aee3a740a77e3a75ccdf373e065fb51acc422dea60348e74464c3ce893eb0dc`**. Archive entries were checked for absolute/traversal paths and symlinks before extraction.

Evidence is under `_qa/departments-v030/run-50452430078/department-progression-50452430078/`. The reviewer read both `departments/progression/report.json` and `progression/candidate-acceptance-report.json`. All **10 browser groups** passed, all case error arrays are empty, and all **13 screenshots** were opened and inspected as original images.

| Observed browser evidence | Result |
| --- | --- |
| Four actual Chapter 1 clear boundaries | The browser reproduced all four XP/mastery/point rows above through the real two-rescue campaign chain. One clear grant was observed; repeats/refresh did not award or write again. |
| Replay and navigation lifecycle | Native double click/taps, Enter repeat, Next and Station passed. A legitimate later replay clear awarded once. Old callbacks were rejected after navigation, dismissal, replacement and a new completion. |
| Three independent saving failures | Mastery failure reloaded at 100 XP with campaign completion saved; campaign failure reloaded at 190 XP with the old campaign; checkpoint-removal failure reloaded at 190 XP with the old boss checkpoint. None created a receipt or grant on reload. |
| Failure/retry/legacy lifecycle | Death, native checkpoint retry, abandon, reload and checkpoint continue preserved progression without a clear grant; existing normalization and legacy campaign handling passed. |
| Native 844×390 and 667×375 | Clear, warning, rapid Replay and portrait-to-landscape recovery passed at both sizes. All three native actions measured 44 pixels tall, uncovered and fully within the viewport. |

Visual inspection covered `candidate-boundary-{0,100,1190,1200}-clear.png`, `candidate-saving-{mastery,campaign,checkpoint}-warning.png`, and all three `candidate-touch-{844,667}-{clear,warning,orientation-recovered}.png` states. The credited hero and mastery level, large earned XP, earned point count and next-level progress are distinct and readable. The last-10-XP and already-capped states visibly show **+10 XP / +1 point** versus **+0 XP / +0 points**, with `Max mastery` in both. The generic saving warning remains readable in its contrasting color while the in-memory earned reward is still shown.

At 667×375 the receipt and all three destinations fit without scrolling, overlap, clipped footer or horizontal truncation; the 844×390 version also has clear margins. The completion focus outline is visible on the initial Next action. Orientation recovery retains the same complete warning layout. No visual correction is required for this increment.

No local Chromium was run because the environment lacks a working binary. The fixture's deterministic combat staging is not a human playtime measurement, and emulated touch is not physical iPhone/Safari acceptance. Full release and live checks remain Integration's responsibility.

## Reviewed runtime fingerprints

| File | SHA-256 |
| --- | --- |
| `features/progression/clear-receipt.js` | `7f35bb926b4fbf17a7888bbbe530cd07a5303ab7c77c2b6ba85e19c84b9c31ab` |
| `features/progression/completion-adapter.js` | `302e6762b02d1fed030dda28e0192a0250a543e0aa9f214ade11183ff962466a` |
| `features/progression/completion.css` | `5bbee23ad69069c76a9b7fb04b9c055d1408751f9c25f38995aab6e4e5d70e28` |

## Authorized queue-state refresh

Integration subsequently authorized a state-only update from `PROG-001: ready` to `PROG-001: review`. The reviewer independently verified the literal one-line backlog diff and a semantic comparison with that state reverted. All scope, acceptance, dependencies, priorities, titles, source paths and the other three queue states are unchanged. `BRIEF.md` and the original `REVIEW.md` are unchanged.

Backlog SHA-256 changed from `6c50106a7380ab3167370ba5ce41b01579a18a0e564e491454b6ff31d5b8afe0` to `71b5012747f95d3fadc00d4f2d633efc2f659425fcb2785c4916c75c8c51697b`. `review.json` retains the original design identity, status and findings; it updates only that reviewed-file digest and appends a `state_review` record naming this reviewer, the prior/new hashes, unchanged criteria, component report, preview source and pending live gates. `python company/studio.py validate --department progression` passed after the refresh. This validates coordination metadata, not gameplay or publication.

The queue remains in review despite this component approval because the complete candidate and publication gates are pending. This review does not close future tickets or authorize a claim that v0.30 is live.

## Public-run component evidence — 2026-12-19

**Decision: the public PROG-001 component evidence is accepted for the exact source and run below.** Reviewer: `/root/review_missions_progression_v030`. This appended decision supplements the historical candidate review; it does not close the overall release or any other department's live gate.

The reviewed public evidence is artifact **`17299988634`**, **`live-progression-50458562435`**, from production workflow run **`50458562435`** on `main`, source **`609ed3179e3e8b80106facde16a5577a9b3e134b`**. The reviewer independently computed the ZIP SHA-256, **`dddaa926020a87e6d61d033a36464359f95be0962a67ff3b542616b407487cc2`**, and matched it to the supplied GitHub artifact metadata. All archive paths were checked for traversal, absolute paths, backslashes and symlinks; all **15 extracted files** matched their archive entries byte for byte.

The inspected evidence is in `_qa/departments-v030/run-50458562435/live-progression-50458562435/`. The reviewer read `departments/progression/report.json` and `progression/live-acceptance-report.json`, confirmed that the embedded progression report equals the standalone report, and verified **10 passed cases**, **13 screenshots**, and an empty error array for every case. The report records the browser acceptance interval as `2026-12-19T08:15:12.790Z` through `2026-12-19T08:16:16.489Z`.

| Public-run observation | Bounded result |
| --- | --- |
| Actual clear XP and mastery boundaries | The four receipts retain the observed `0 → 90`, `100 → 190`, `1190 → 1200` and `1200 → 1200` XP transitions. Earned XP is respectively `90`, `90`, `10` and `0`; earned points are `0`, `1`, `1` and `0`. Faultline is the credited hero in each case. |
| Native navigation and completion lifecycle | The report passes native Replay double click, Next, Station and keyboard repetition, and rejects old callbacks after navigation, dismissal, replacement and a later completion. The separate failure/retry/legacy case passes death, native checkpoint retry, abandon, reload and native checkpoint continuation without manufacturing a clear reward. |
| Mastery write failure | Persisted and reloaded Faultline XP remains `100`, while campaign completion `[0]` and unlock `2` persist and the checkpoint is absent. |
| Campaign write failure | Persisted and reloaded Faultline XP is `190`, while campaign completion stays `[]` and unlock stays `1`; the checkpoint is absent. |
| Checkpoint removal failure | Persisted and reloaded Faultline XP is `190`, campaign completion `[0]` and unlock `2` persist, and the old stage-0 boss checkpoint at `(40, -180)` remains. These three distinct outcomes support the generic saving warning without implying atomic persistence. |
| Native touch at 844×390 and 667×375 | Clear, warning, rapid Replay and orientation recovery cases pass. In each recorded clear/warning/recovered geometry set, Next, Replay and Zenith Station are uncovered, have no overflow, and are 44 pixels tall within the viewport. |

The reviewer opened all **13 original PNGs**: `live-boundary-{0,100,1190,1200}-clear.png`, `live-saving-{mastery,campaign,checkpoint}-warning.png`, and `live-touch-{844,667}-{clear,warning,orientation-recovered}.png`. The visible receipts agree with the recorded boundaries: the last-10-XP case shows **+10 XP / +1 upgrade point**, while the capped case shows **+0 XP / +0 upgrade points**; both display `Max mastery`. The other receipts keep the hero, mastery, earned reward and remaining level progress legible and distinct.

The three desktop saving-failure images visibly retain the contrasting `Local saving unavailable in this browser.` warning alongside the in-memory reward and all three usable destinations. At both phone sizes, the clear and warning text, reward, progress and three-action row fit without clipping, overlap or scrolling. The initial Next focus outline is visible, and the orientation-recovered images retain the complete warning layout. No additional PROG-001 visual blocker was found in this public artifact.

This is an independent review of the public-run reports and rendered artifacts, not a new local browser execution or an independent re-fetch of the public page. Source and focused logic acceptance are already recorded above; exhaustive old source tests were not rerun. Combat is deterministically staged, and Chromium emulated touch does not establish physical-device, Safari, frame-rate or human playtime acceptance. Integration retains responsibility for the exact public-byte chain, the remaining live department gates and the final publication decision. Only this component review was appended; backlog states, `review.json`, runtime, tests, rewards, saves and future-ticket scope remain unchanged.
