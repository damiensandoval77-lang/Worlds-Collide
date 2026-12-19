# COM-001 independent implementation and visual review

## Decision

**Accepted for integration: the first Faultline third-basic presentation increment. No component blocker found. Publication still requires the combined candidate and public-release gates.**

Reviewer: independent implementation editor /root/review_combat_enemies_v030. Review date: 2026-12-19, America/New_York. This review does not approve the later combat queue. No runtime, tests, backlogs or review.json were changed by this editor.

## Provenance

| Item | Exact reference |
| --- | --- |
| Local integration baseline | 51e7d91a432f5b7194c267fa528401491193b3a2, with intentional integration changes |
| Builder commit | a8a27234a67aadd2d5045171445320ee007a991d |
| Final reviewed preview source | 83d5e09d55dcdb9d0b21d43822d39020e6292ddc |
| Final preview tree | 078b21a7ce8d721b726e4705a2052c30460249ba |
| Final run / job | 50452430078 / 155673380594 |
| Final artifact ID | 17295710748 |
| Final ZIP SHA-256 | f503b22181b1b8201223911889b45b9952afa398a683c23aee7b721fcf46f62d |
| Final candidate-report.json SHA-256 | a4b2f021a017deb23bebc0bb2fa33b5415dc29de7120f6d1f0f3b2b2012b93d4 |
| Final departments/combat/report.json SHA-256 | d6b593a1dcef5283d271e7415acc4b48fc9f3a560411fd87e5e20f94c769c4a9 |
| Earlier visual source | 146ae08604249809b46a0f07d0002c049dfa696e |
| Earlier run / job / artifact | 50451578533 / 155670711459 / 17295156840 |
| Earlier ZIP SHA-256 | e39006a56dfdc1ec96028ea7b796161571eb2236e91b3a61e8a34cb7329b557e |

[Final preview run](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50452430078).

Artifacts are under _qa/departments-v030/run-RUN/department-combat-RUN/combat-finisher/. The coordinator verified the earlier ZIP. This editor downloaded the final ZIP through GitHub, independently matched its digest and safely extracted it after rejecting traversal, symlinks and excessive sizes.

## Source findings

The actual resolver supplies an authoritative basic-action identity, monotonic swing ID, simulation start/contact/expiry times and selected enemy-contact count. The sampler requires Faultline, third basic and a valid live basic swing. The processed-phase boolean alone cannot trigger a contact accent. Miss, prop/site-only resolution and blocked sight cannot falsely claim confirmed enemy contact.

Damage 46, range 120, impact at 0.16 seconds and action duration 0.64 seconds are unchanged. Target selection, movement, knockback, rewards and resources stay in their existing paths. The presentation getter reuses the live record instead of allocating event-history snapshots every rendered frame.

The sampler clears retained output every call. Anticipation stays inside the authoritative windup; contact is bounded to remaining action time and at most 0.135 seconds. Only upper-body rotations contribute. Root, hips, legs, hands and gear are untouched.

The renderer adds one retained 57-float contribution buffer and one four-float quaternion buffer per model; the allocation counter correctly increases from ten to twelve. It saves the base smoothed quaternion before composing the accent into scratch storage, preventing contamination of later transition history. Static math verification handles an absent WC. No new draw call is added.

The browser verifier tracks separate movement/attack fingers with Chromium changed-contact events, checks trusted attack input and continued held movement, and compares paired enabled/disabled renders at the same simulation state. No input mapping or save schema is introduced by this component.

## Focused checks independently rerun

Command: node --test tests/combat/finisher-presentation.test.cjs tests/combat/finisher-resolver.test.cjs tests/enemies/attack-director.test.cjs.

Exit status was successful. Combat contributes **12 sampler groups and 10 actual-resolver VM groups**, all passing. AI's nine groups are recorded separately. Node's outer TAP count does not count all groups inside the two combat files.

These cover phase boundaries, invalid identity/time, immutable input, stale-buffer clearing, wrong hero/action/step, normalized quaternion composition, exact zero-contribution baseline, deterministic relative time, short recovery, retained buffers, actual contact timing/damage, sight/range rejection, non-enemy outcomes, getter allocation behavior, lifecycle rejection, dodge/reset cancellation, following skill/ultimate isolation and expiry without rewards. Engine-effect stubs in the VM are supplemented by actual browser evidence.

## Actual browser and visual evidence

Both final reports pass. The final artifact has 72 matched images across desktop 1100×650 and emulated touch 844×390 and 667×375. Each layout reports four scenarios, ten lifecycle cases and no page errors. The earlier run also supplies 36 baseline images and 72 paired candidate images.

| Final layout/scenario | Changed windup pixels | Changed contact pixels | Changed recovery pixels |
| --- | ---: | ---: | ---: |
| Desktop, stationary hit | 8,243 | 7,610 | 0 |
| Desktop, moving hit | 9,012 | 7,595 | 0 |
| 844×390, stationary hit | 3,002 | 2,782 | 0 |
| 844×390, moving hit | 2,984 | 2,773 | 0 |
| 667×375, stationary hit | 2,781 | 2,593 | 0 |
| 667×375, moving hit | 2,760 | 2,571 | 0 |

Every miss/cancel contact and recovery pair has zero changed pixels. Browser assertions also retain 46 hit damage, zero miss/cancel damage, no premature damage, the 119/121 targeting boundary around range 120, wall rejection, saved-value equality and lifecycle cleanup. Paired frames add no draw calls, repeated pose storage allocation or dynamic render arrays.

### Images directly opened

The editor directly viewed 24 earlier-run PNGs, using the local- prefix:

- Desktop stationary hit: paired windup/contact and after recovery.
- 844 stationary hit: paired windup/contact and after recovery.
- 667 moving hit: paired windup/contact and after recovery.
- 844 miss contact; 844 cancel contact/recovery.
- 667 miss windup/contact/recovery; 667 cancel windup/contact/recovery.

The final artifact was compared by normalized filenames and bytes: 12 PNGs are identical and 60 differ, so full cross-run image identity is not claimed. The editor additionally opened six final candidate- frames: desktop stationary windup/contact, 844 stationary windup/contact, and 667 moving windup/contact.

The windup gives a clearer raised-arm and shoulder preparation. Contact squares the upper body while feet remain planted relative to the underlying pose. The emphasis is readable at both touch widths; moving attacks continue translating. Recovery retains the established follow-through, and paired pixel equality confirms the accent has settled. Cancellation returns to dodge/movement without a delayed finisher. Misses retain the existing empty strike and ground ring with no added confirmed-contact accent. The latest spot-checks retain this behavior. No detached limbs, unexpected body scaling or new camera displacement is visible in the reviewed frames.

This is a modest first presentation increment. Chromium emulated touch does not establish physical-phone latency or ergonomics, and not every artifact frame was manually viewed.

## Reviewed local source hashes

| File | SHA-256 |
| --- | --- |
| features/combat/finisher-presentation.js | 407eef0d2fe3407a8868b43625b273d4afc153536706e2511d8c0b138a3dee0e |
| rpg-combat.js | 59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04 |
| game-performance.js | ab8c92970c8bc8a8033ffa482739f360ec7d2b334687fe3753516c333d1666b7 |
| rpg-verify.js | 36428d43b7af02a993087d82de1b213821b08c11b47486cc20d5271b87368953 |
| tests/combat/finisher-presentation.test.cjs | cdf9662a57d598f679334003369d32b70b6f2929378494707c4c4646118c9550 |
| tests/combat/finisher-resolver.test.cjs | 3b3cac96a938682717430dc62a402e532522f7e35fb9f0325d198be888dbf661 |
| tests/combat/finisher-presentation-verify.cjs | 64bbbc79438027da2fab6d3dd4c660fe0a92cadc5e3b78e8fe62c235cbd7db48 |

## Release boundary

The exact combined-preview component is accepted. Integration owns the remaining full candidate regressions and public verification. A relevant subsequent source change needs review of its effect. This report makes no live-deployment claim and does not complete future combat tickets.

## Exact-source candidate rerun: release run 71

On 2026-12-19, independent editor /root/review_combat_enemies_v030 confirmed the following successful rerun through GitHub job and artifact metadata:

| Item | Reference |
| --- | --- |
| Candidate commit | 23b4b38dd688a89fbd7213dffd337a7e1787acef |
| Candidate tree | 84dcda5c321da62e21f6f74425f20ef4f6d459ab |
| Release run / number | 50454263907 / 71 |
| Combat job / conclusion | 155679274235 / success |
| Artifact ID / name | 17296735134 / candidate-combat-50454263907 |
| GitHub-recorded artifact SHA-256 | 74578f7e3aa403229addb2306b4d473bfa3dbe44be097d1d69cfe24a41090b7f |

[Exact-source rerun](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50454263907).

Complete remote-tree comparison against the prior integration review found only the mission touch-driver correction, service comparison staging and spaceship-only runner assertions. Combat runtime and its verifier are unchanged. Existing assembled HTML still hashes to aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842. The detailed delta audit is recorded in company/programs/v030-integration-review.md.

This update records the successful current job and published artifact metadata; the manual visual evidence remains the directly inspected frames described above. The current archive was not downloaded again and no new image inspection is claimed. Component acceptance carries forward. Full candidate completion and subsequent public verification remain required before live status.

## Public component acceptance: production run 73

On 2026-12-19, independent editor `/root/review_combat_enemies_v030` **accepts COM-001 on the published build** after checking its current public reports and critical original render sequences. This decision covers Faultline's third-basic presentation increment. Integration retains responsibility for the complete release and ticket-state transition. The preceding 9,835 bytes remain unchanged, SHA-256 `a31ca35087548c7c49c2c195813405c2676bca2eaca93f2ad2440f71e9cdb03d`.

| Binding | Exact reference |
| --- | --- |
| Public game | https://damiensandoval77-lang.github.io/Worlds-Collide/ |
| Production run / branch | `50458562435` / `main` |
| Published source | `609ed3179e3e8b80106facde16a5577a9b3e134b` |
| Accepted source tree | `7797b8e33de5eb432cd8d86aaa5e55c72d79376c` |
| Artifact ID / name | `17300725205` / `live-combat-50458562435` |
| Independently calculated ZIP SHA-256 | `718aaa7abd6c09aa1ac58b0c942cd9fa0741e654f4eee934f30ff08f083c9c90` |
| Public department `report.json` SHA-256 | `64fa8641423866ee154a7b71b231d867c8b33636ddc78349a327fa38a720a8d8` |
| Public finisher `live-report.json` SHA-256 | `6e226b2e3a7ed7811d717646e90f87dbc33aa18ca2de44f5719f69631828a5dc` |

The saved GitHub artifact metadata binds the archive to this run and source; its digest matches the local ZIP calculation. All 74 extracted files match their archive members. Current evidence is under `_qa/departments-v030/run-50458562435/live-combat-50458562435/`. The reviewed workflow supplies the deployment's Pages URL as `GAME_URL` to the live department job. Integration's completed public-core verification provides the exact public-byte and retained gameplay binding: 1,596,032-byte HTML, SHA-256 `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842`. This editor did not launch another browser or repeat the accepted source tests.

Both public reports pass. There are **six department groups, three successful layouts, four scenarios and ten lifecycle cases per layout, and 72 paired PNGs**. Desktop is 1100×650; touch layouts are 844×390 and 667×375. All recorded input events are trusted, and each layout has an empty page-error list. The native attack and held-movement inputs run within the existing staged training fixture and controlled simulation clock.

The current captures retain the authoritative **0.16-second windup and 0.64-second action**. The 119-unit boundary target takes 46 damage; the 121-unit target and wall-obstructed target take none. Stationary and moving hit scenarios confirm two and three targets respectively, with unchanged damage per struck target. Miss and cancellation deal zero damage. The pose settles with no retained swing; the subsequent skill, ultimate, reset, hero-switch and death cases have zero finisher contribution. The pause/resume case also passes.

All 36 paired render samples have equal simulation time, player/enemy state and progression/campaign values. Every recovery pair, and every miss/cancel contact pair, records zero changed pixels. Hit anticipation/contact samples remain visibly different; for example, 667 moving-hit windup/contact change 2,760/2,571 pixels. Paired renders retain five draw calls and zero new dynamic-array or pose-storage allocations. The earlier source review remains the basis for the retained buffer and transition-history safeguards.

**Nineteen current public original PNGs were directly opened:** desktop and 844 stationary-hit paired windup/contact frames; 667 moving-hit paired windup/contact plus after-recovery; and the 667 miss and cancel after-windup/contact/recovery sequences. The anticipation still changes the upper-body silhouette clearly at both touch widths. Confirmed contact adds the bounded shoulder/arm emphasis while the underlying lower-body pose and movement remain intact. The moving sequence continues across the course; recovery retains its ordinary follow-through. Misses retain the empty strike without the confirmed-contact accent. Cancellation resumes the underlying dodge/movement without a late finisher. No new limb separation, body scaling or camera displacement is visible in the inspected sequences. Some peripheral training enemies sit beneath the existing touch controls; the reviewed hero pose and primary contact remain visible.

This public acceptance does not imply manual inspection of all 72 PNGs, physical-device performance or ergonomics, Safari validation, a complete campaign playthrough, or completion of COM-002 and later combat work. No runtime, tests, backlog or `review.json` changed. **No public COM-001 blocker was found.**
