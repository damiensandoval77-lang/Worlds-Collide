# MIS-002 independent Enemies/Combat design review

## Decision and provenance

**Approved as a bounded new Enemies/Combat design contract, with the scheduling precedence and integration invariants below.** This approves the proposed encounter/admission scope, not implementation, measured difficulty, catchability, visual quality or publication. It is separate from the current v0.30 release gate. MIS-002 remains queued and the other partner decisions/shared-hook agreement remain required.

Reviewer: `/root/review_combat_enemies_v030`, 2026-12-19. Author reviewed: `/root/missions_build_v030`. Exact proposal: `company/requests/missions/MIS-002-nocturne-beats.md`, SHA-256 `5507b2361bd71ee1dba224ac4af0b78babdd4f426e398c48abd70bd2e2fc389b`. The author proposal was not edited by this reviewer.

Independently read the proposal, immutable mission/spawn/contact/movement/checkpoint loop, accepted attack director and adapter, Combat defense/root/reset boundaries, movement profiles and counted integration hooks. No gameplay test or new render was run.

## Preserved budget and explicit new scope

Stage 1 retains three opening actors, the same three ambushers, and one Static Crown. The ambush moves into `task`; it is not an additional wave. Current stage-1 ordinary HP is 60, with movement speed 102 for melee/ranged and 68 for brutes, 1.45-second commitment cooldown, 0.42-second melee/blast and 0.72-second beam warnings. These values, target/contact rules, damage, collision and rewards remain fixed. The clean-run 268-XP arithmetic is a source expectation under the proposal's stated assumptions; earlier kill availability and retries still require Progression review.

The new admission budget applies **only to the registered stage-1 ambush cohort in `task` and its subsequent `fight2`**. Stage-1 opening combat, Static Crown, other chapters, practice, and AI-002 spacing are excluded. The proposal explicitly recognizes this boundary.

The current AI-001 adapter manages only stage 0 `fight`/`fight2`; its `allow()` returns true outside that scope. Calling that existing method from stage 1 alone would therefore provide no coordination. A reviewed scoped adapter/hook change is required. Do not globally enable stage-1 coordination or create simultaneous independent budgets for the same actors.

## Accepted admission and timing contract

1. **One threat means at most one actual commitment per opportunity.** Latch that opportunity as consumed when the authoritative commitment occurs, not on damage, HP loss, a visual effect or contact completion. Cancellation consumes that opportunity too. Closing admission must retain coordinator ownership/service history and continue observing active-intent termination; it cannot toggle the director off and reset its history each window.
2. **Termination plus the full 0.25-second gap takes precedence over the idle deadline.** The 2.0-second fallback can open the signal only when no intent has committed in that opportunity and none is active. If an intent ends at 1.90 seconds, OPEN is no earlier than 2.15 seconds; if it spans the deadline, retain its full warning and subsequent gap. Never truncate a gap, erase a warning, or admit a second actor at the deadline. Resolve Mission admission state before the director selects/rechecks that update's commitment.
3. **Resolution is independent of HP loss.** Miss, sight obstruction, invulnerability, perfect block and full barrier absorption all terminate the original contact once. The 0.34-second beam tail remains cosmetic. A positive stun, actor death/removal or reset cancels the pending ordinary intent, clears only its wind/mode, retains applicable cooldown/stun, and requires a full new warning later. Root remains movement-only and does not prevent a valid in-range commitment.
4. **OPEN is a real three-second attack-admission closure.** Start it only without an active intent; suppress new commitments for the full advertised deadline. Keep the fresh-tap >=1.6-second requirement and existing 1.5-second decode, with no late buffering or cancel/retap extension. These timing values are accepted as prototype starting values, not validated human reaction-time margins.
5. **Disarm must retain the remainder of that same opening.** The task-to-fight2 transition does not reset the deadline, service history or cohort identity. After the deadline, the same surviving cohort uses one-slot coordination with the 0.25-second gap and no further device windows. The current pure director resets when its phase key changes, so the adapter must explicitly preserve a stable encounter/cohort identity across this transition rather than assuming that behavior exists.

## Cohort adoption, interruption and defenses

The early spawn must call the original group creation once and register exactly its three references. Canonical completion must adopt those references without another spawn, replacement, reorder, HP/cooldown refill, immunity or incoming announcement. Every surviving actor stays mandatory; only an empty completed cohort may reach the existing relay transition. No ordinary/boss overlap is admitted.

Task-checkpoint restoration starts a new generation and one fresh approach-triggered cohort with its alarm. Fight2 restoration registers the original restored trio once; it does not replay the device or spawn a second trio. Death, hub, replay, scene replacement and checkpoint reconstruction invalidate old references and callbacks. Old-generation termination or Use events cannot release a new turn, open a later window or complete the new device.

Preserve `damagePlayer()` as the sole incoming-damage gate, including jump-height/invulnerability, barrier, mitigation, guard costs and Aegis's existing perfect-block/counter behavior. Nonfatal contact, attacking, defending and traversal add no decode reset beyond the proposed position/sight requirements. No hero or purchased skill is required to earn an opening.

Decode advancement must use position/sight after current player movement. Final completion must revalidate the current stage/cohort/opening and living player after any lethal contact that update; the legacy top-of-update `siteHold` block cannot complete first. On all-dead transition during an already valid decode, retain that attempt's accumulated progress and single completion: indefinite combat-first availability must not restart it, complete it early or produce another transition. A cancelled/invalid attempt still needs a fresh valid tap.

## What remains to demonstrate

All six heroes retain a ground route and the combat-first option. Source speeds and nominal radii alone do not establish safe approach, escape, catchability or usable phone timing. Require actual keyboard and native emulated-touch runs on Nocturne's opening/device/reinforcement geometry, with ordinary HP, cooldowns and defenses, no purchased-skill requirement and no fixture invulnerability.

The focused trace must cover no-eligible-actor timeout, commitment immediately before the deadline, termination just before/after it, cancellation before contact, zero-HP-loss defenses, last actor killed during decode, early/late taps, pause/portrait, stale release, task-to-fight2 adoption and both checkpoint reconstructions. Assert actor count/identity, full warning, one termination, gap, complete advertised OPEN interval and no phase-transition salvo. Check death versus completion in the same update and preserved root behavior.

Independent native-size rendered review remains necessary for warning → contact → opening → decode → remaining combat at desktop, 844×390 and 667×375 from actual route arrivals. Existing six-hero, route, camera/control, save, candidate and live gates stay intact. No artifact count or old stage-0 AI fixture substitutes for the new active stage-1 evidence.

## Source binding and limits

| Reviewed local source | SHA-256 |
| --- | --- |
| `build-parts/part-013.txt` | `78a38935b95db3779b3a6ce11348008e5d55e9eb2bb957befe2b42275e384007` |
| `features/enemies/attack-director.js` | `2a43dffd9f154c4bb22b342688bc647cdbe2857d20298cfb94f4342b025f2752` |
| `features/enemies/attack-director-adapter.js` | `d32148bd3f9395880ca1475cd99d57e80168a5991b733b9298cd74f780d14326` |
| `rpg-combat.js` | `59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04` |
| `hero-movement.js` | `fb23f93fde64f5511bbfef62b7d7d5736b594cde43bcb7c67be856bd344c175d` |

Bind future implementation to the verified public v0.30 source and review any relevant change before coding. This report writes only this separate review file. It changes no runtime, tests, actor/reward data, backlog or release status.

## Focused acknowledgement of the corrected proposal — 2026-12-19

Independent reviewer `/root/review_combat_enemies_v030` read the revised `MIS-002-nocturne-beats.md` and verified its exact SHA-256 as `08000da906589e6161f5e8785d8ff7575a97695a961d454669771aa410d82822`. **The corrected proposal is accepted within this review's bounded Enemies/Combat design scope; no further scheduling, defense or cohort correction is required.** This acknowledgement binds the revised text directly. It does not retrospectively treat the original proposal digest as approval of a different revision.

The revised text explicitly adopts the required precedence:

- Consumption latches at the actual commitment, survives cancellation, and permits no second commitment in that opportunity. Mission admission resolves before that update's arbitration/recheck.
- The 2.0-second fallback is available only when no intent ever committed and none is active. Once consumed, actual termination plus the full 0.25-second gap wins, including a 1.90-second termination opening no earlier than 2.15 seconds. Fresh all-dead availability also honors any remaining consumed-opportunity gap; stale generations cannot terminate or open a newer opportunity.
- An already accepted, still-valid decode keeps its accumulated elapsed time and original full 1.5-second requirement when the final ambusher dies. Indefinite future availability neither restarts nor finishes that attempt early, requires another tap, or duplicates completion. Current range/sight invalidation and player death take priority. The corrected interruption copy no longer incorrectly rules out a valid same-window retry.
- The same registered three actors, their living/dead and combat state, service history, and advertised opening deadline survive task-to-fight2 adoption. There is no second spawn or immediate phase-transition salvo. Full warnings, HP-independent termination, current defenses, movement-only root and approved scoped stun cancellation remain required.

The 3+3+boss budget and the exact stage-1 task/subsequent-fight2 cohort scope are unchanged. AI-001 and AI-002 still do not implement this scope. Integration must agree the stable cohort/phase adapter and counted lifecycle/completion hooks; UI decisions and actual all-six-hero native-input/rendered evidence remain outstanding. The proposal remains future queued design, not an implementation, measured pacing/catchability result, shared-file lease, or current v0.30 release gate.

Historical review preservation: the original first **8,650 bytes** retain SHA-256 `9b4802d57d3a320f3fd849d543537e948fb1a252f15a5ea0694c55452215083f`. This focused decision is appended only; no original review text, author proposal, runtime, tests, backlog, ticket state or current release status was changed.
