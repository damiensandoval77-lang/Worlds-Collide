# MIS-001 independent implementation review

## Decision and evidence boundary

**Source, focused Node checks and all twelve actual keyboard/touch route runs passed. The remaining Chromium state/render acceptance is blocked by a query-fixture placement failure. MIS-001 is not yet approved for promotion by this review.**

Reviewer: `/root/review_missions_progression_v030`, independent of the mission builder. This review covers the bounded two-group Meridian rescue increment, not the remaining Mission Design queue or a production release.

The reviewed combined candidate is `83d5e09d55dcdb9d0b21d43822d39020e6292ddc`, tree `078b21a7ce8d721b726e4705a2052c30460249ba`, on `review/departments-v030`. Its focused Actions run is `50452430078`; Missions job is `155673380633`. The job failed after the two all-six route groups; its downloaded artifact independently binds that head SHA and run.

Integration's corrected candidate is `184598c89173ac3fb90d080718945d7420dd5c82`, run `50453073681`. The reviewer inspected its exact mission fixture/driver correction in both worktrees; its full browser result and visual set remain pending.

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

### Blocking fixture correction

The driver failed at `verifyStateAndRenders()` line 168, `place(GROUPS[1], true)`, before the changed-target release assertion. The fixture maps every group ID to `{x: group.x, y: group.y + 55}`. For the transfer group this is **(440, 340)**, which the actual campaign's collision guard rejects. The failure is a test setup error, not evidence that the runtime destination is unreachable: all twelve real-input routes had already reached it successfully. The same hardcoded approach would also block the later transfer screenshot setup.

Requested correction: preserve the preferred south approach when it is clear and has line of sight; otherwise select an actual clear, in-range, line-of-sight endpoint from the existing route search. Retain the collision assertion and `keepContacts` semantics. Do not move the runtime group or remove/relax its guard. Rerun the complete native/state/render verifier afterward.

Related harness finding: `upUse()` called `run()` before touch release. In the pause case this artificially unpaused the engine with its pause overlay still open. This is a coverage correction; no production pause defect was observed.

The exact revised fixture/driver diff was independently inspected and accepted: 13 insertions and three deletions. Group placement now checks real 21-radius collision clearance, movement clearance and line of sight before using the preferred pose; fallback reuses `pathTo()`'s clear endpoint within 60 units and with line of sight. Collision assertions, runtime group coordinates and `keepContacts` are unchanged. Touch release no longer calls `run()`, and the pause case explicitly asserts true before release, true afterward and false only after native Resume. The full rerun is still required; source correction alone does not complete acceptance.

The failure occurred before the required twelve 844×390 and 667×375 acceptance captures. Their independent visual review remains pending. The lone failure image cannot approve both groups, 0/2 and 1/2 HUD, pending Use, rotations and reinforcement feedback. Screenshot existence or automated geometry assertions alone do not establish readable civilians, destination labels and markers.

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

The queue remains in review because focused mission acceptance, the complete candidate and publication gates are not yet complete. Integration retains responsibility for the complete candidate and public release.
