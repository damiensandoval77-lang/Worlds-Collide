# PROG-002 proposed mastery measurement plan

## Status and release boundary

**Proposal only: no new PROG-002 measurements have been collected.** This document changes no runtime, tests, encounters, rewards, saves, or ticket states. PROG-002 remains queued. Integration approves a preserved baseline only after v0.30 publication and acceptance of public checks.

Author: `/root/review_missions_progression_v030`. Independent encounter/budget review: `/root/review_combat_enemies_v030`, pending at creation.

Inspected candidate: `609ed3179e3e8b80106facde16a5577a9b3e134b`; tree `7797b8e33de5eb432cd8d86aaa5e55c72d79376c`; assembled HTML SHA-256 `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842`. These identify proposal source, not a publicly accepted baseline. Record the accepted commit, runtime hash, and isolated save snapshots before measurement; review these definitions again if relevant source changes.

## Actual existing observations

| Independently reviewed evidence | Supported conclusion | Limit |
| --- | --- | --- |
| MIS-001 run `50455975246`: five Chromium groups, twelve actual keyboard/touch routes, thirteen checkpoint/input states, twelve original native-size views | The bounded Meridian rescue increment passed component review. | No whole-run mastery pacing or later-chapter comparison measurements. |
| PROG-001 run `50452430078`: ten browser groups, thirteen original images | Clear receipt boundaries, actual capped deltas, separate saving failures, and native receipt/replay controls passed. Unchanged runtime fingerprints carry this review to `609ed317`. | Clear-only fixtures do not establish full encounter duration or representative human completion time. |

See [MIS-001-REVIEW.md](../../departments/missions/MIS-001-REVIEW.md) and [PROG-001-REVIEW.md](../../departments/progression/PROG-001-REVIEW.md) for exact artifacts and limitations. Preparing this proposal produced no new encounter-duration, cap-arrival, physical-phone, human-playtime, or balance results.

## Proposed frozen encounter selection

Use Chapter 1 as the primary six-hero cohort. Unchanged Chapters 2, 3, and 8 are bounded comparators. Chapter numbers are player-facing; stage values are zero-based.

**Every numeric value below is a source-derived expectation, not a new observation.** Nominal XP assumes one uncapped hero receives every ordinary kill, boss kill, and one successful clear, without retries.

| Chapter / stage | Existing encounter | Task | Ordinary opening + reinforcements | Ordinary HP | Boss / HP | Nominal full-run XP |
| --- | --- | --- | --- | --- | --- | --- |
| 1 / 0 | The First Fracture — Meridian City | Rescue two distinct civilian groups | 3 + 2 | 55 | Null Regent / 210 | 5 × 18 + 70 + 90 = **250** |
| 2 / 1 | Signals in the Dark — Nocturne Ward | Use device; remain within 85 world units for 1.5 seconds | 3 + 3 | 60 | Static Crown / 190 | 6 × 18 + 70 + 90 = **268** |
| 3 / 2 | The Broken Sky — Tempest Reach | Recover fragment with one valid Use | 3 + 3 | 65 | Vesper Coil / 240 | 6 × 18 + 70 + 90 = **268** |
| 8 / 7 | Dawn Beyond the Rift — Black Horizon | Destroy core with three valid hits | 5 + 4 | 90 | The Hollow Sovereign / 430 | 9 × 18 + 70 + 90 = **322** |

Preserve opening fight → task → reinforcement fight → relay → boss → clear, including counts, HP, role selection, collision/interaction requirements, pressure, reward hooks, and checkpoint boundaries. Do not author substitute rosters or alter budgets for measurement.

AI-001's one-slot ordinary commitment budget and 0.25-second separation apply only to stage 0 `fight`/`fight2`, excluding bosses and training. Comparator stages retain independent ordinary commitments. Future MIS-002 active-task behavior is excluded from this preserved baseline.

Record actual roster and order per attempt. Kind uses `enemies.length % 3`; checkpoint restoration clears that array before rebuilding the wave. Source predicts stage 7 natural reinforcements begin at index 5: brute, melee, ranged, brute; restoration begins at index 0: melee, ranged, brute, melee. Do not normalize these as identical. This is an expectation to verify, not a new observation.

A fresh hero in Chapters 2, 3, or 8 means an unused hero in an already-unlocked campaign, not fresh-player onboarding or changed unlock rules.

## Primary lifecycle cases

Run Meridian separately for each of the six heroes, retaining normal gameplay and current save behavior.

| Proposed case | Setup | Source-derived accounting expectation |
| --- | --- | --- |
| First clear | Complete the normal Chapter 1 route. | Five ordinary grants, one boss grant, one clear grant; nominal 250 only under the single-hero, uncapped, no-retry assumptions above. |
| Legitimate replay | Select Replay, then complete a new full attempt. | Selection grants zero XP; later legitimate kills and successful clear retain normal rewards. |
| Partial rescue recovery | At one of two groups rescued, exercise death/retry and hub/reload/resume separately. | Restoration grants zero XP, retains saved rescue progress, and does not respawn the completed opening wave. Record phase/counters. |
| Reinforcement retry | Kill one reinforcement, die, then retry that checkpoint. | Whole wave reconstructs; earned mastery persists. A legitimate re-kill can earn another 18 XP. Record attempts separately. |
| Abandon before finish | Earn kill XP, return to hub before clearing. | Earned mastery remains; no 90-XP successful-clear grant. |
| Successful reload | Reload after a successfully persisted clear. | Loading grants zero XP and does not automatically issue another clear receipt. |

Whole-wave restoration and legitimate re-kill XP are existing behavior, distinct from duplicate `finish()` grants. Do not suppress re-kill rewards, roll back mastery, or redesign retry. Compare phase, attempt, actual roster, and grant source.

## Save profiles and focused controls

Use these profiles for the primary cohort and selected comparators:

- **Fresh hero:** 0 XP, the existing two starting points, canonical default loadout, zero spending. Record normalized state.
- **Established hero:** 600 XP with valid, documented spent ranks and a custom loadout. Freeze the exact normalized six-hero profile manifest and obtain owner review before measurement. Until those snapshots exist, this comparison is not ready to execute. Do not label this selected build typical of players.

Record campaign unlock/completion history separately from mastery. Use isolated copies of accepted valid saves; do not change save keys, schemas, normalization, or the player's existing durable save.

Focused controls:

- **Full-run cap approach:** Meridian at 1,030 XP, same hero for every grant, no retry. Source predicts ordinary kills add 90 and the boss adds 70, reaching 1,190 before clear; nominal clear reward 90 then produces actual +10. This differs from PROG-001's clear-only fixtures.
- **Already capped:** Meridian at 1,200 XP; source predicts zero effective XP throughout. Nominal grants are not earned deltas.
- **Hero ownership:** Switch heroes during a recorded run; attribute every grant to its actual active recipient. Do not assign a split run's total to its initial hero.
- **Training exclusion:** Use the existing Heroes → Try kit flow. Its three `training: true` dummies must not award ordinary kill XP. Record actual zero grants separately from campaign observations.

Current source uses 120 XP per mastery step, maximum level 11, and a 1,200-XP cap. Separate newly earned level-up points from the two starting points, spent ranks, and available points. Available points alone do not establish progression gains.

## Recording and interpretation

Retain accepted source/runtime identifiers, campaign stage/completion history, hero, input/control settings, normalized starting save, ranks/loadout, route, phase transitions, attempt, actual enemy roster/order, and each grant's source/recipient. Record XP, mastery level, available/spent points before and after each grant, and the event where the cap is reached.

Separate deterministic accounting fixtures from native-input timing. Instant-kill fixtures verify arithmetic, not duration. Automated native-input timings are software measurements, not representative human playtime; emulated touch is not physical-phone performance or FPS evidence. Record pauses, retries, camera adjustments, and fixture assistance.

Report observations and discrepancies before proposing tuning. Later tuning needs a separately reviewed change and evidence. This document authorizes no XP-rate or reward changes, currency, pressure rebalance, save migration, new encounter, or runtime/test implementation.

## Source map and readiness

| Local primary source | Relevant contract |
| --- | --- |
| [build-parts/part-013.txt](../../../build-parts/part-013.txt) | Immutable mission definitions, counts/HP/tasks, `start`, `completeSite`, checkpoint reconstruction, relay/boss flow, finish, and spawn roles. |
| [rpg-combat.js](../../../rpg-combat.js) | Mastery normalization, 120-XP steps/cap, 18/70 kill grants, guarded 90 clear grant, active-hero ownership, training exclusion. |
| [meridian-rescue.js](../../../features/missions/meridian-rescue.js) and [meridian-rescue-adapter.js](../../../features/missions/meridian-rescue-adapter.js) | Two-group objective and rescue checkpoint extension. |
| [attack-director-adapter.js](../../../features/enemies/attack-director-adapter.js) | Chapter 1 ordinary `fight`/`fight2` budget and boss/training exclusions. |
| [clear-receipt.js](../../../features/progression/clear-receipt.js) and [completion-adapter.js](../../../features/progression/completion-adapter.js) | Actual clear deltas, saving warnings, completion presentation, replay. |

Readiness requires Integration's accepted public v0.30 baseline, confirmation of unchanged mission contracts, independent Enemies/Combat acknowledgement of encounter/budget definitions, and the valid frozen profile manifest before measurement. The Missions/Progression editor checked the mission contract for this proposal; Enemies/Combat acknowledgement is pending at creation. This is not publication certification, a shared-file lease, or a ticket-state transition.

## Independent Enemies/Combat encounter acknowledgement — 2026-12-19

Reviewer `/root/review_combat_enemies_v030` independently inspected this proposal at SHA-256 `a801d3e194904088ba6f959914491dfd4086450f55053b004307d628f736219a`, immutable mission/spawn/update/checkpoint definitions, and the accepted attack-director adapter and Combat reward/reset boundaries. **Accepted for the bounded frozen encounter and attack-budget definitions; no source blocker found in that scope.** The digest identifies the proposal before this acknowledgement was appended.

Stage 0 is the primary cohort; zero-based stages 1, 2 and 7 are unchanged comparators. Source expectations match opening/reinforcement counts 3+2, 3+3, 3+3 and 5+4; ordinary HP 55, 60, 65 and 90; and boss HP 210, 190, 240 and 430. Only stage 0 ordinary `fight`/`fight2` uses AI-001's shared slot and 0.25-second gap. All comparator ordinary waves and every boss remain outside that pilot; no new mixed encounter or pressure budget is authorized.

The explicit stage-7 natural versus restored reinforcement-role distinction is necessary and correctly preserves the source. Measure and identify those separate paths without replacing or normalizing their actual rosters. Counts, roles, spawn placement, cooldowns, telegraphs, target/contact rules, root/stun handling and damage must remain the accepted release's behavior. Future AI-002 or MIS-002 behavior is excluded from this baseline.

This acknowledgement approves encounter selection and budget scope for planning, not observed pacing, measured durations, a balance change or a complete measurement run. Integration's verified public-source binding and the separately reviewed normalized save/profile manifest remain required before execution. Relevant source changes require renewed comparison and binding. No runtime, tests, reward values, saves or ticket states were changed by this review.
