# AI-002 proposed spacing contract

**Status: bounded design approved by Integration and Mission Design; not implemented or measured.** Author: `/root/review_combat_enemies_v030`, acting as proposal author for this document, 2026-12-19. Independent decisions are recorded below. AI-002 remains queued pending the verified public baseline and exact shared-hook agreement; this document changes no runtime, tests or backlog.

## Scope and frozen mechanics

Only ordinary `kind === 'ranged'` actors in stage index 0, `fight`/`fight2`, outside training enter the pilot. Other ordinary roles, bosses and stages 1–7 retain baseline behavior. Use the eventual verified public v0.30 commit as the implementation baseline; that publication binding is pending.

The accepted sources are `attack-director.js` SHA-256 `2a43dffd9f154c4bb22b342688bc647cdbe2857d20298cfb94f4342b025f2752`, `attack-director-adapter.js` SHA-256 `d32148bd3f9395880ca1475cd99d57e80168a5991b733b9298cd74f780d14326`, and `rpg-combat.js` SHA-256 `59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04`.

Retain beam eligibility at distance <=230 with sight, stage-zero ranged speed 97 units/second, a 0.72-second fixed-target warning, the 1.45-second commitment cooldown, and all current hit/defense rules. Preserve AI-001's one shared ordinary slot, least-recently-served selection and 0.25-second post-resolution/cancellation gap. Do not change enemy count, HP, damage, XP, spawn roles or saved data.

## Proposed numerical choices

All distances are player/actor center distances in current world units; all timers use simulation time.

| State/transition | Proposed value |
| --- | --- |
| Enter retreat from ordinary hold | Distance <100 |
| Finish retreat | Distance >=150 |
| Enter approach from ordinary hold | Distance >220 |
| Finish approach with clear sight | Distance <=190 |
| Speed while repositioning | Existing 97; no multiplier |
| Stationary recovery after actual contact resolution | 0.30 seconds, capped by the existing remaining cooldown |
| Retry a collision-blocked retreat | At most once per 0.25 seconds; stationary between retries |

Between thresholds, retain the prior mode rather than deciding from a single target radius every frame. A hold actor at exactly 100 or 220 stays put. A retreat actor continues to 150; an approach actor continues to 190. A stationary player therefore does not repeatedly trigger approach/retreat at one boundary.

These are starting proposals, not measured tuning results. Retreat stops 80 units inside the existing 230-unit beam range. The 100-unit trigger sits near current first-basic melee reaches (80–105), so a closing hero is already near an attack rather than meeting an arbitrarily long exclusion radius. All current full ground speeds exceed 97; this supports pursuit in an open lane but does not prove practical catchability under acceleration, collision or touch input. Actual pursuit/contact evidence remains mandatory.

## Decision order and attack-turn compatibility

1. Preserve out-of-scope behavior. Dead or positively stunned actors do not reposition or create commitments. Root suppresses repositioning only; it never disarms a valid in-range attack.
2. A committed warning remains stationary until its original resolution or accepted cancellation. Do not change target coordinates, warning duration, contact range/sight checks or slot ownership.
3. **A selected, ready and still-eligible ranged actor commits before spacing.** After the loop's original stun/cooldown decrement, Integration may query the existing `WC.enemyTurns.allow(e)` under the pilot scope. If true, skip repositioning and reach the original attack-start branch. The spacing module cannot consume, defer or replace the grant. Keep the original commitment recheck. Do not exclude a ready actor from arbitration merely because it wants to retreat.
4. After actual contact resolution, including a miss, obstruction or defense with zero HP loss, hold the actor for up to 0.30 seconds while its existing cooldown remains positive. This does not extend that cooldown, reserve a turn, grant immunity or delay another actor's turn. A subsequently valid grant takes priority over this movement hold. The nominal beam has about 0.73 seconds of cooldown after its 0.72-second warning, so the proposed hold fits inside the existing budget; retain one-tick accounting rather than replacing authoritative times.
5. Only then apply spacing. Waiting actors may approach/retreat, but never start a hidden warning or reset a ready cooldown. With clear sight, apply the state thresholds above. Without sight, request the existing collision-checked pursuit/detour behavior; approach ends only once sight and the approach-stop threshold are satisfied. Test sight loss/reacquisition at corners for mode oscillation before accepting this fallback.

Preparation still examines the complete eligible set before loop traversal. Preserve actor array order and served history. Test a selected crowded ranged actor together with eligible melee/brute actors: it must commit normally, release once and leave the next turn available after the unchanged gap.

## Collision-blocked retreat: HOLD

Do not call `enemyMove(e, -dx, -dy, ...)` as a complete retreat implementation: the original detour scorer favors positions closer to the player. The proposed retreat uses only a normalized direct-away vector at existing speed through an Integration-owned movement boundary, preserving the root check and actual `collide`/`move` semantics and radius.

Preflight the intended axis-ordered movement using the same collision predicate/radius as the existing `move` function. If either component cannot be applied, take **no retreat movement**, enter blocked-retreat HOLD and schedule the next probe no sooner than 0.25 simulation seconds later. Do not teleport, rotate through alternate escape headings, disable collision, or silently invoke pursuit detours for that retreat. A successful probe resumes the retained retreat intent; reaching distance 150 ends it. Player movement that requires approach, or loss of sight, follows the decision order above. A valid selected attack preempts blocked HOLD. Every attempted and accepted move must leave the actor in walkable geometry.

## Lifecycle, integration and evidence

Use encounter-local transient state, reset on actor replacement/removal, death, scene/phase changes and checkpoint restoration. Pause freezes its timers. Stun retains AI-001's cancellation and full-new-warning rules; a cancelled warning does not create a false contact/recovery event. Root freezes position without extending cooldown, suppressing attack eligibility or consuming a slot. Recovery and blocked-retry timers must not escape their encounter or enter storage.

Proposed owned implementation paths are `features/enemies/enemy-spacing.js` and focused files under `tests/enemies/`; no module or test is created by this proposal. Integration must approve the exact movement decision/contact notification hooks and reset wiring before shared edits. Keep `build-parts/**` immutable. Combat reviews pursuit and punish windows; Missions reviews encounter/route consequences; the independent editor reviews warning readability during movement.

Required acceptance: open-lane hysteresis with a stationary player; crowded selected-grant fairness; wall/corner and blocked-HOLD behavior; native close-range pursuit and actual contact using current hero movement; a visible stationary warning and recovery; root versus stun/death; unchanged contact, cooldown and slot timing; lifecycle/save compatibility. Review actual desktop and 844×390/667×375 pursuit/retreat/contact sequences and retain the current six-hero and AI-001 gates. No result, human reaction-time claim or device performance claim is made here.

## Coordinator design decision — 2026-12-19

Independent coordinator reviewer `/root` read the proposal at SHA-256 `0fd8e21cbddc1618d01a2a6a88afd5c8c467bd1750ad9345b96263a4ad2a8d99`, together with the current attack-director adapter and immutable `enemyMove`, `move` and `update` contracts. The coordinator **approves the numeric and delivery contract for a bounded future prototype**: retreat <100 to 150, approach >220 to 190, existing speed 97, recovery at most 0.30 seconds within the current cooldown, and collision-blocked HOLD with probes at least 0.25 seconds apart. Selected eligible attack-grant priority is required.

This records the coordinator's decision, not the author's self-approval. The reviewed digest identifies the proposal before this decision was appended. No tuning result, implementation, gameplay pass or publication is approved. AI-002 remains queued; runtime work still requires exact shared-hook agreement and published-baseline binding. Runtime, tests and backlog are unchanged.

## Independent Mission Design decision — 2026-12-19

Reviewer `/root/review_missions_progression_v030` approved the bounded future-prototype contract at SHA-256 `043a7044f5d4d73ff7ecd2d0f80906fd91418ab0077d23b8f4ef06f4cc52c4a4`, after reading the director and adapter, counted integration hooks, root-status movement wrapper, canonical spawn/phase/checkpoint/collision loop and MIS-001 adapter. The coordinator records that delivered decision here without changing its scope.

Preserve stage-0 ordinary ranged actors during `fight`/`fight2` only: the opening three and reinforcement two, canonical spawn positions and roles, both rescue groups and their completion, relay, boss, rewards and checkpoint reconstruction. Selected eligible grants preempt spacing. Existing warning/contact behavior, one ordinary slot and the 0.25-second gap remain authoritative. Blocked retreat must use actual radius-17 axis-ordered collision and cannot place an actor beyond reachable ground or bypass walls.

Future acceptance must demonstrate native pursuit and contact in the real opening and reinforcement geometry for all six heroes, both rescue orders and return routes, and checkpoint retry. Keep the entire MIS-001 route/state suite. Stage-1 task behavior and MIS-002 remain outside this contract. This is design approval only; catchability, pacing, rendered quality, implementation and public release remain unmeasured until their required evidence exists.
