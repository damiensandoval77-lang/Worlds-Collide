# MIS-002 independent Missions and Progression proposal review

Reviewer: `/root/review_missions_progression_v030`\
Date: 2026-12-19\
Reviewed proposal: [MIS-002-nocturne-beats.md](MIS-002-nocturne-beats.md), SHA-256 `5507b2361bd71ee1dba224ac4af0b78babdd4f426e398c48abd70bd2e2fc389b`, authored separately by `/root/missions_build_v030`.

## Decision

**The single-cohort mission design, existing-checkpoint compatibility policy, and earlier-kill/full-wave-retry XP policy are acceptable as bounded proposals. Request two small text/state clarifications below before freezing final Missions/Progression design acceptance.** No source-compatibility blocker was found in the proposed count, reward, or no-new-field contracts. The new Enemies admission contract and exact shared update/spawn hooks still require their separate owner decisions.

This review approves no implementation, difficulty result, rendered quality, publication, shared-file lease, or ticket-state change. MIS-002 remains queued and is not a gate on the current v0.30 release. The inspected source is the proposal's candidate context, not a claimed verified public baseline. No runtime, test, reward, save, or backlog file was changed, and no new gameplay or measurement run was performed.

## Two bounded clarifications requested

### MP-1 — Interruption copy must permit the documented same-window retry

Proposal section 5 says `Decode interrupted · return for the next opening`, then explicitly permits a fresh retry in the same opening when its unchanged deadline leaves at least 1.6 seconds. The message therefore directs the player to wait even when the intended action is available.

Replace that line with neutral, accurate copy such as **`Decode interrupted · return to the device`**, while retaining the existing state-driven Use availability and the exact 1.6-second threshold. Alternatively, conditional copy may distinguish a still-valid opening from an expired/late one. No new timer, buffered action, progress retention after interruption, or extended window is requested.

### MP-2 — Preserve an accepted decode when the last ambusher dies

Proposal sections 3 and 5 allow attacks during decoding and provide indefinite availability after the cohort is dead. Make their precedence explicit: **if the final ambusher dies during an already accepted, still-valid decode, preserve that attempt's elapsed time and finish only after its original full 1.5 seconds.** Converting future availability to the combat-first opening must not reset it, restart it, require a second tap, complete it early, or issue a duplicate transition.

Range/sight invalidation and player death still take priority. If the accepted attempt becomes invalid on that update, cancel it normally; an alive player must use a fresh valid activation to begin another attempt. Killing the cohort alone never disarms the device. This clarifies the existing action-freedom/no-reset intent without changing enemy counts, rewards, or the proposed combat-first alternative.

## Source-grounded mission and input findings

| Area | Independent assessment |
| --- | --- |
| Chapter and task identity | Stage 1 is Signals in the Dark, Nocturne Ward; the device is the West transit station at `(-440,0)`. Static Crown's established goal and relay/boss chain support the proposed disarm objective without new story facts. |
| Clean-run count | The source count of six produces three opening enemies and three reinforcements, then one boss. Moving the existing trio earlier can preserve this budget. `spawnGroup(-440,0,3,112)` must execute once for the live task cohort, and the successful site transition must adopt those exact actors rather than call it again. |
| Actor identity and survivors | Preserve all three registered references, including dead entries, and their actual HP, cooldown and control state. Every living survivor remains necessary before relay. The ordinary empty-wave rule does not advance `task`, so killing the trio must still leave the explicit decode requirement. |
| Task transition | The original `completeSite()` sets `fight2`, clears site counters, spawns, saves and announces. A count-checked stage-1 exception must replace only the spawn/announcement behavior while preserving the phase/save boundary. Invalid cohort identity blocks that exception; it must not silently allocate a replacement trio. |
| Start and continuation radii | Start at `<85` and continuation at `<=85` preserve the source's existing asymmetry. Added sight checks and window eligibility are proposed behavior, not baseline claims. A resolver shared by context and execution must decide them consistently. |
| Tap and stale input | Tap-to-start matches the existing one-shot Use path; repeated activation must not reset progress. Device generation plus opening serial can use the existing `intentKey` release guard. An old press must not become a new-window Use, a vehicle action, or a call to the legacy unconditional device branch. |
| Action priority | Throw remains first; valid device interaction precedes an uncarried vehicle. No new Grab is available during decoding. Attack, guard, Jump, camera and movement remain usable, with range/sight determining cancellation. The pilot must not install a second pointer owner. |
| Simulation and ordering | The normal loop advances in steps no larger than 1/60 second and stops during pause/portrait suspension. Decode uses that simulation clock. The original `siteHold` decrement runs before movement and the enemy loop; the stage-1 replacement must bypass it and decide progress/completion after current movement and lethal-contact checks. A lethal player frame cannot commit success. |
| Hero and visit lifecycle | Existing hero switching clears inputs/transient combat effects without replacing the encounter; it must not become a new device generation or extra wave. Revalidate the resulting position/health. Death, hub return, restore and explicit `start(1)` invalidate old device/cohort references. Pauses freeze valid in-session progress while clearing contacts through existing handling. |

These are source comparisons and required design invariants. They are not evidence that the future active-task interaction is already usable for six heroes or at phone size.

## Checkpoint compatibility and saving failures

The no-new-field policy is coherent with the existing `{stage,phase,x,y}` checkpoint. Fine-grained ambush/window/decode state cannot survive reload under that policy; the proposal explicitly reconstructs a phase-level encounter instead. This changes how the restored Chapter 2 task plays, while retaining the saved format and validation contract.

| Saved stage-1 phase | Accepted proposed reconstruction | Required distinction |
| --- | --- | --- |
| `task` | Zero decode progress and no registered trio; first eligible approach creates exactly one new trio and a full alarm. | An old or new task save cannot distinguish a previous partial kill/window. A restored position already near the console still needs the first-update alarm; no immediate unsignaled attack. |
| `fight2` | Canonical restoration already creates the full trio; register those existing actors with the approved coordination. | Do not spawn another trio, rerun the proximity alarm, or require disarm again. Individual pre-checkpoint kills/HP are not stored. |
| `relay` / `boss` | Existing restoration and boss ownership. | No task replay or ordinary reinforcements. |
| Invalid base data | Preserve integer/unlocked-stage, allowed-phase and finite-coordinate validation. | Do not reinterpret invalid saves as completed devices, write repairs, or change MIS-001's stage-0 extension. |

`saveCheckpoint()` assigns its in-memory checkpoint before writing storage; `persistMastery()` likewise retains in-memory XP if its write fails. Both catches set the shared sticky `storageOK=false`. Same-session retry may therefore use a newer checkpoint than reload. Reload uses only recovered, currently valid durable data and may reconstruct an older task or complete wave. Failed mastery/campaign writes must be distinguished from checkpoint failures: durable XP or unlock/completion history can lag separately, and a checkpoint that fails the recovered campaign's unlocked-stage validation remains invalid.

Keep only the declared task-entry, successful-disarm, relay and boss checkpoint boundaries. If all ambushers died first, disarm and the empty-wave rule may write `fight2` then `relay` in one update. A failed second write can leave memory at `relay` while storage remains at `fight2`; failed earlier writes can leave an older task. These cases authorize neither kill-XP rollback nor a new ledger or atomic-recovery claim. `Signal disabled` reports the interaction; it must not become `Checkpoint saved`. Existing completion saving warnings remain authoritative.

## Progression decision and measurement limits

**Approve the proposed earlier timing of the existing trio's kill XP and the explicit full-wave retry policy as bounded design choices.** Preserve living-to-dead grants through `hurt()`: 18 XP per ordinary actor, 70 for Static Crown, and guarded canonical clear XP of 90. Activation, alarm, opening, decode, interruption, cohort adoption and checkpoint restoration grant zero XP and add no reward-storage writes.

The clean-run expectation is **6 × 18 + 70 + 90 = 268 nominal XP** for one uncapped credited hero, without retries. The trio's 54 XP becomes available before disarm if the player kills it then, potentially moving a mastery threshold or spendable point earlier. Equal final counts do not establish equal pacing. Record each actual credited hero and effective XP delta, including the 1,200-XP cap and point budget; split-hero or capped runs cannot be reported as one hero earning 268.

Full-wave retry retains earlier kill XP and can credit legitimate kills of reconstructed actors again. A retry run may exceed the clean-run budget. Distinguish attempts and actual kill events from duplicate callbacks or repeated `finish()` calls, which cannot create extra grants. Do not compensate, deduplicate or roll back legitimate retry XP through this feature.

No new XP, cap-arrival, mastery-pacing, retry-duration or usability measurements were collected. PROG-002's preserved baseline excludes future MIS-002 behavior; identify the proposed pilot separately when eventually measuring it. The current receipt adapter presents only stage 0, so this proposal does not authorize a Chapter 2 receipt expansion.

## Separate Enemies and Integration decisions

The current director adapter manages only stage 0 `fight`/`fight2`; other stages pass the original attack allowance. Early Chapter 2 actors cannot be introduced assuming current AI-001 or proposed AI-002 already closes their attack admission.

I read the separate [MIS-002-enemies-review.md](MIS-002-enemies-review.md), SHA-256 `9b4802d57d3a320f3fd849d543537e948fb1a252f15a5ea0694c55452215083f`. Its bounded approval requires a consumed latch at commitment: the 2.0-second idle fallback applies only when no attack committed in that opportunity. Once consumed, actual termination plus the full 0.25-second gap governs opening even if it ends after the idle deadline; no second commitment follows resolution/cancellation. No active full warning is shortened to manufacture availability.

That independent review also requires preserving an already valid decode when the last actor dies. Explicitly adopting its exact all-dead/decode rule in the frozen proposal satisfies MP-2; no additional mechanic is requested here.

The existing director resets on phase change. Task-to-fight2 requires the reviewed same-cohort transition retaining generation, service history and the remaining advertised opening. Merely broadening `phaseActive()` is insufficient. Integration still owns exact hooks/order preserving target/contact checks, defenses, stage-0 rescue, native input ownership and normal boss behavior. These are reviewed design requirements, not existing APIs or shared-edit permissions.

## Evidence required after proposal resolution

Retain real stage-1 six-hero keyboard/native-touch routes and the combat-first alternative, with active enemy warnings and no purchased-skill or invulnerability prerequisite. Include both clarification boundaries, late/stale release, lethal completion frames, old/new phase checkpoints, separate saving failures, same-session retry versus reload, and capped/split-hero ledgers. Count one early trio and one adopted transition, not merely six final dead actors.

Actual desktop, 844×390 and 667×375 sequences must show device state/window, decode progress, hero, enemy warning and Use together, from real arrivals and ordinary manual-camera views. Source review or a passing timer assertion cannot establish readable/fair play. All existing release gates remain. No new test or render was run or waived here.

## Inspected primary sources

| Source | Relevant inspection |
| --- | --- |
| [build-parts/part-013.txt](../../../build-parts/part-013.txt) | Chapter/route definitions, checkpoint validation/writes, start, site transition, restoration, interaction, spawn/update, finish and failure. Immutable; read only. |
| [rpg-combat.js](../../../rpg-combat.js) | XP/mastery persistence, kill grants, root/stun/defenses, hero switch, update order, guarded finish, stage-0 receipt boundary. |
| [game-input.js](../../../game-input.js) and [ship-activity-adapter.js](../../../ship-activity-adapter.js) | Context/HUD, one Use pointer owner, compatibility-click suppression, simulation/pause, keyed release validation. |
| [attack-director.js](../../../features/enemies/attack-director.js) and [attack-director-adapter.js](../../../features/enemies/attack-director-adapter.js) | Existing scope, eligibility, arbitration, contact termination, gap and phase reset. |
| [meridian-rescue-adapter.js](../../../features/missions/meridian-rescue-adapter.js), [completion-adapter.js](../../../features/progression/completion-adapter.js), and [apply-departments.py](../../../apply-departments.py) | Accepted neighboring mission/receipt contracts and counted integration boundaries. |

Runtime source fingerprints at review:

```text
build-parts/part-013.txt
78a38935b95db3779b3a6ce11348008e5d55e9eb2bb957befe2b42275e384007
rpg-combat.js
59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04
game-input.js
8a332a9a80a2968661b34b79566374bc9faa2cb6bf85bffbb42000c87577c2b7
ship-activity-adapter.js
89dd9f1157f79e7f1d0fdebf4224cb146f3c99e7df43427e8a205d0b28ed4fcf
features/enemies/attack-director.js
2a43dffd9f154c4bb22b342688bc647cdbe2857d20298cfb94f4342b025f2752
features/enemies/attack-director-adapter.js
d32148bd3f9395880ca1475cd99d57e80168a5991b733b9298cd74f780d14326
features/missions/meridian-rescue-adapter.js
1bfcae14154d2ad2df9cfd2f17ec60f51548a33c3300c49ac713101fb105a1ed
```

The original proposal digest binds this review. A corrected or explicitly supplemented proposal should record its new binding and receive a focused decision on MP-1/MP-2, retaining the independent Enemies contract and public-baseline/Integration requirements. This reviewer wrote only this separate review file.

## Focused corrected-proposal decision — 2026-12-19

Reviewer: `/root/review_missions_progression_v030`. Independently read the corrected proposal at SHA-256 **`08000da906589e6161f5e8785d8ff7575a97695a961d454669771aa410d82822`**. The historical review above remains bound to original proposal `5507b2361bd71ee1dba224ac4af0b78babdd4f426e398c48abd70bd2e2fc389b`; its complete pre-append bytes had SHA-256 `4aada44fd08a4992e2dd94d2c98b5738bd12d1cbf20ce1ade36ee12d0e78ce18` and are preserved. This is a new focused decision, not retrospective approval of revised text through the original digest.

**Final bounded Missions/Progression design acceptance: APPROVED for the corrected proposal identified above. MP-1 and MP-2 are resolved; no remaining clarification is required within this review's scope.**

| Reviewed correction or adopted contract | Decision |
| --- | --- |
| MP-1 interruption message | Resolved. The interaction table now says `Decode interrupted · return to the device`, while retaining same-window retry only when the original deadline has at least 1.6 seconds left. The copy no longer instructs an unnecessary wait, and it introduces no buffered tap, extended window or retained interrupted progress. |
| MP-2 final kill during accepted decode | Resolved in both the combat-first paragraph and interaction table. A still-valid accepted attempt preserves its elapsed time and original full 1.5-second requirement, without restart, early completion, another tap or duplicate transition. Range/sight invalidation and player death retain priority; an invalid attempt requires a fresh valid activation by an alive player. Killing the cohort alone does not disarm the device. |
| Consumed threat opportunity | Explicitly adopted. Authoritative commitment consumes the opportunity; cancellation does not clear it. The idle fallback applies only when no intent ever committed and none is active. Selection, damage and cosmetic effects do not substitute for commitment/termination. |
| Deadline and full-gap precedence | Explicitly adopted. Actual termination plus the full 0.25 seconds wins after commitment, including beyond the 2.0-second idle deadline. Termination at 1.90 cannot OPEN before 2.15. No second actor is admitted, and active warnings are not shortened. Fresh combat-first availability also honors a consumed opportunity's gap. |
| Transition and evidence obligations | Retained. The same cohort, service history and remaining advertised opening survive task-to-fight2; the exact adapter decision remains Integration work. Acceptance now explicitly includes the corrected copy, retained decode duration, simultaneous invalidation/death, consumed latch and deadline/gap boundaries. |

The corrected proposal accurately binds the separate Enemies/Combat decision at review digest `9b4802d57d3a320f3fd849d543537e948fb1a252f15a5ea0694c55452215083f`. This focused review confirms adoption of its required scheduling contract; it does not replace that review or approve a runtime implementation.

The previously accepted single-trio adoption, no-new-field checkpoint reconstruction, earlier kill-XP timing, full-wave retry and saving-failure policies remain unchanged. The 268-XP total remains a source-derived clean-run expectation under its stated assumptions; no new pacing, cap, difficulty, usability or render observation is claimed.

All remaining requirements are preserved: bind the eventual verified public baseline, agree exact scoped shared hooks/lease and update ordering, obtain UI/World Art decisions, and independently inspect actual six-hero native-input, timing, save and rendered evidence. MIS-002 remains queued and unimplemented. This decision affects no current v0.30 release gate and grants no implementation/publication approval. Only this separate review file was appended; no proposal, runtime, tests, rewards, saves or backlog states were changed by this reviewer.

## Metadata formatting note — 2026-12-19

A later company CI formatting check required replacing the two-space Markdown hard breaks in metadata lines 3–4 with explicit backslash hard breaks. This cleanup preserves the rendered metadata and every decision, proposal binding and remaining requirement. Earlier hashes identify the exact then-current snapshots: `4aada44fd08a4992e2dd94d2c98b5738bd12d1cbf20ce1ade36ee12d0e78ce18` before the focused-decision append and `c598182ee181a5d36679b6f325de3d53ff64f2fd38848fefae675c78de934de7` after that append and before this cleanup. The historical prefix-preservation verification describes that earlier operation; it does not assert that the current reformatted metadata retains the old byte prefix.
