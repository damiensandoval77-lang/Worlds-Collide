# PROG-001 implementation handoff

**Status:** Implemented in owned source; shared integration, browser evidence and independent implementation review pending.

**Builder:** `/root/progression_build_v030` on `company/progression`.

**Base:** `51e7d91a432f5b7194c267fa528401491193b3a2` (live runtime v0.29).

## Player outcome

After the real Chapter 1 clear, the completion screen names the hero who earned the reward and shows its actual XP delta, mastery level, upgrade points earned and progress toward the next mastery level. Capped heroes see `Max mastery`, including the truthful distinction between gaining the last 10 XP and already earning 0 at the cap.

The existing Next chapter and Zenith Station actions remain. Replay chapter starts the same completed chapter through canonical `start()`. Selecting a destination grants nothing. One completion token covers all three destinations; duplicate or old callbacks cannot start another run after navigation, dismissal or a new completion.

## Owned changes

| File | Responsibility |
| --- | --- |
| `features/progression/clear-receipt.js` | Pure frozen receipt and markup data; one-shot completion-navigation tokens. |
| `features/progression/completion-adapter.js` | Adds receipt/native Replay to original completion markup, wraps original destinations, preserves the sticky saving warning. |
| `features/progression/completion.css` | Compact completion styling with three native 44-pixel-or-larger actions and readable clear/save feedback. |
| `features/progression/verification-fixture.js` | Query-gated actual campaign progression, actual grant/write observation and separate storage fault injection. |
| `tests/progression/clear-receipt.test.cjs` | Nine pure/VM tests executing the real mastery loader, cap, points and persistence functions. |
| `tests/progression/clear-receipt-acceptance.cjs` | Actual browser campaign/receipt/navigation/storage/readability acceptance. |
| `company/requests/progression/PROG-001-shared-hooks.md` | Exact coordinator-owned assembly/runtime/UI/release hooks. |

The reviewed `BRIEF.md`, `backlog.json`, `REVIEW.md` and `review.json` are unchanged. Their design approval is not repurposed as an implementation approval.

## Receipt and navigation decisions

The caller captures the same active hero immediately before and after the single existing `WC.gainXP(90)` call. The pure module copies/freezes ranks, loadout and numeric progress. The XP label is `after.xp - before.xp`. Earned upgrade points are the difference in total point budget (`available + spent`) between those snapshots, so spending existing points cannot be mistaken for newly earned points. There is no grant logic in the presentation module.

| XP before | Actual XP after | Clear XP shown | Points gained | Progress shown |
| --- | --- | --- | --- | --- |
| 0 | 90 | +90 | +0 | 90 / 120 XP |
| 100 | 190 | +90 | +1 | 70 / 120 XP |
| 1190 | 1200 | +10 | +1 | Max mastery |
| 1200 | 1200 | +0 | +0 | Max mastery |

The first accepted navigation consumes its token before entering the original callback. A thrown callback also leaves it consumed. A new modal or successful close invalidates it. A fresh completion creates a new identity; `refresh()` retains the existing identity and cannot rearm it. No second pointer/keyboard listener is added.

Saving remains intentionally nontransactional. The receipt describes the in-memory earned reward. Original mastery writes, checkpoint removal and campaign writes may fail separately; the canonical sticky `storageOK` warning remains. There is no rollback, grant retry or synthesized durability promise. Reload reads whatever keys actually persisted and creates no completion receipt.

## Observed local verification

- `node --test tests/progression/clear-receipt.test.cjs`: **9 passed, 0 failed**.
- Syntax checks: receipt, adapter, query fixture and browser verifier parse successfully.
- The VM tests execute the actual `rpg-combat.js` loader and grant implementation, including spent point records and custom loadouts. They are not copies of the XP clamp logic.
- They verify immutable credited-hero data after later hero changes, spending and equipment updates; escaped presentation; shared navigation consumption before reentrant callbacks; stale tokens after invalidation/replacement; callback failure; and rejecting invalid/reversed capture.

## Browser evidence to run and review

The actual-browser verifier is written but has **not run locally** because the configured Chromium executable is missing. The coordinator is running focused Actions acceptance and then the full candidate/live gates. Its source requires:

- Real Chapter 1 opening encounter, survivor objective, reinforcements, relay and boss before the canonical clear. With MIS-001 integrated, two distinct survivor groups are exercised; enemy counts remain 3 + 2 + 1 boss.
- All four boundary rows above, actual persisted values, one clear grant and no extra reward for repeat finish/refresh/navigation. Earlier kill XP is credited to a different hero so the clear capture is unambiguous. The other five records/ranks/loadouts are compared around the clear.
- A later legitimate clear of the replayed run, native mouse double click, native phone taps, native Enter repeat, Next/Station, and old callbacks after navigation, dismissal, replacement and a later completion.
- Independent mastery-write, campaign-write and checkpoint-removal failures, sticky warning after failure injection is removed, and exact surviving keys after reload. The test's session-only seed marker prevents reload from reseeding and hiding persistence failures.
- Legacy campaign without mastery; actual normalizer behavior for invalid/duplicate loadouts and out-of-range XP; failure, checkpoint retry, abandon, reload and checkpoint continue without a clear grant.
- Native 1100×650, 844×390 and 667×375 screenshots. Receipt/save values must fit the viewport without horizontal clipping; buttons must be at least 44 pixels tall, uncovered and reachable. Phone cases also capture the warning and orientation recovery.

Artifacts go to `_qa/progression/`. Browser passing assertions will still require an independent editor to inspect the real images. Emulated Chromium touch does not certify physical iPhone/Safari behavior, and deterministic combat staging does not measure ordinary playtime.

## Review and remaining work

The coordinator owns all shared hooks and publishing. The independent editor must inspect the combined candidate, exact persisted outcomes and rendered completion screens, including cap and save-failure cases. Any observed failures must be corrected before promotion. No deployment was requested or performed by this builder, and no unobserved browser, candidate or live result is claimed.
