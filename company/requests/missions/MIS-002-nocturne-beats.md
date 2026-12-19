# MIS-002 — Nocturne signal-disarm beats

**Status: design proposal revised after separate independent reviews; queued and unimplemented.** Author: `/root/missions_build_v030`, 2026-12-19. The bounded design approvals and remaining decisions are recorded below. This is separate future work and is not a gate on the current v0.30 release.

Source context: the coordinator's accepted candidate `609ed3179e3e8b80106facde16a5577a9b3e134b`; main deployment #73 was still verifying when this revision was requested. Public v0.30 is not claimed here. Bind future implementation to the eventual verified baseline and recheck these boundaries before coding. This document changes no runtime, tests, backlog, reviews or immutable source.

### Independent review bindings

Both reviews examined the original proposal SHA-256 `5507b2361bd71ee1dba224ac4af0b78babdd4f426e398c48abd70bd2e2fc389b`. This revision incorporates their specified scheduling and MP-1/MP-2 clarifications. Their decisions remain bounded design decisions; the original proposal digest does not retrospectively sign revised text. The Missions/Progression reviewer requested focused confirmation of the corrected proposal before freezing final design acceptance.

| Separate review | Exact review SHA-256 | Design decision carried into this revision |
| --- | --- | --- |
| [Enemies/Combat review](MIS-002-enemies-review.md) | `9b4802d57d3a320f3fd849d543537e948fb1a252f15a5ea0694c55452215083f` | Approves the bounded new admission/cohort and preserved-contact contract, subject to its consumed-opportunity latch, termination/gap precedence and integration invariants, now explicit below. |
| [Missions/Progression review](MIS-002-missions-progression-review.md) | `4aada44fd08a4992e2dd94d2c98b5738bd12d1cbf20ce1ade36ee12d0e78ce18` | Accepts the bounded cohort/checkpoint proposals and approves earlier-kill/full-wave-retry XP policy. Requests accurate interruption copy (MP-1) and retained accepted-decode timing on the final kill (MP-2), now explicit below; focused confirmation remains pending. |

Neither review grants a shared-file lease, implements stage-1 behavior, establishes difficulty or rendered quality, or waives Integration/UI/QA and publication requirements.

## 1. Player purpose and current behavior

Make Chapter 2's device an opportunity the player can recognize: evade a signaled attack, tap Use during the opening, and stay near the console for the existing 1.5-second decode. Defeating the ambushers first remains a valid alternative for every hero.

In the [current campaign source](../../../build-parts/part-013.txt), Chapter 2 is stage **1**, **Signals in the Dark**, at Nocturne Ward. The West transit device is at **`(-440, 0)`**. Current `start()`, `beginSite()`, `interact()`, `completeSite()` and `update()` produce three opening enemies, an uncontested device decode, three ambushers, the relay at `(0, -180)`, then Static Crown. Use starts the decode within 85 units; holding Use is unnecessary; leaving beyond 85 units interrupts it.

**Proposed change:** bring that same ambush trio into `task` when the player approaches the device. Offer a visible pause between attacks for the decode, then retain every surviving ambusher in `fight2`. There are no extra enemies, damaging environmental pulses, escort, failure countdown, forced camera, purchased-skill requirement or objective reward.

**The current AI does not already support this.** [AI-001's adapter](../../../features/enemies/attack-director-adapter.js) applies only to **stage 0, `fight`/`fight2`, outside training**. It does not coordinate Chapter 2's task or waves. The separate [AI-002 spacing proposal](../enemies/AI-002-spacing-contract.md) also stays in stage 0. The new Nocturne admission design has the separate Enemies/Combat approval linked above; its scoped implementation and shared-hook agreement remain pending.

## 2. Exact budget

| Segment | Preserved budget | Proposed timing |
| --- | --- | --- |
| Opening | `ceil(6/2) = 3` ordinary actors | Same spawn and behavior; all must die before `beginSite()`. |
| Ambush | `max(2,floor(6/2)) = 3` ordinary actors | Invoke the existing `spawnGroup(-440,0,3,112)` once during `task`, preserving `freePoint()`, role assignment, health and initial cooldown creation. Register those three references. Disarm adopts them rather than spawning again. |
| Boss | One Static Crown | Existing relay activation, boss parameters, outro, finish and unlocks. No ordinary/boss overlap. |
| Kill/clear rewards | Ordinary kill 18 XP; boss kill 70 XP; canonical clear 90 XP | The trio's possible 54 XP becomes available earlier. Grants still occur only through actual `hurt()` kills and `finish()`. Device/alarm/opening/cancellation grant zero. |
| Pickups/state | Existing pickups and campaign/mastery/control/discovery state | No added pickups, keys or reward ledger. |

For one uncapped hero, the clean-run nominal XP remains **`6 × 18 + 70 + 90 = 268`**. Actual grants still obey caps and credited-hero ownership in [`gainXP()`, `hurt()` and `finish()`](../../../rpg-combat.js). This is not a promise of +268 for capped or hero-switching runs. The current clear receipt is stage-0 presentation; extending it is not part of MIS-002.

## 3. Proposed beat table

All timers use simulation time. Numbers below are prototype starting values accepted within the Enemies/Combat design review, not measured comfort or difficulty results. The named device states are transient; retain the existing campaign phase names.

| Beat / entry | Objective and cue | Action and exit |
| --- | --- | --- |
| **Opening — `fight`** | Existing opening count and intro. | Defeat all three. Canonical `beginSite()` enters `task` and saves the existing task checkpoint. No device/AI change in this opening. |
| **Approach — `task`** | `Reach the West transit device`; existing world/minimap target. | First unpaused update **within 220 units with clear sight** spawns/registers the one ambush trio. Use is not needed to trigger approach. No additional checkpoint write. |
| **Alarm — 1.0 second** | Existing `Static Crown’s ambush incoming!`, once; device reads `SIGNAL LOCKED`. | For **1.0 second after activation**, close attack admission. Enemies may move and take damage/stun; no immunity. Do not rewrite their cooldowns. Re-entry cannot restart the alarm or spawn again. Then enter a threat opportunity. |
| **Threat opportunity** | `Avoid the attack · then disarm`; keep the real enemy's ordinary warning visible. | Admit **at most one** ordinary attack through the reviewed Enemies/Combat design contract. Latch the opportunity as consumed at the actual commitment; cancellation consumes it too. Preserve full **0.42-second melee/blast** or **0.72-second beam** tells and target rules. Once consumed, open only after actual resolution/cancellation plus the full **0.25-second gap**, even beyond the idle deadline; never admit a second attack. The **2.0-second fallback** applies only if **no intent ever committed in this opportunity** and none is active. |
| **Signal open — 3.0 seconds** | `Signal open · tap USE near the device`; device `OPEN` text and a draining window indicator. Nearby prompt: `USE · DISARM SIGNAL`. | Suppress new ambush commitments for **3.0 seconds**. A fresh tap may start only with **at least 1.6 seconds remaining**, distance **`<85`**, clear sight and no carry. A late tap is unavailable, never buffered into the next opening. Without success, expiry starts another threat opportunity. |
| **Decoding — 1.5 seconds** | `Disarming signal · stay nearby`; one progress indicator. | **Tap once; no held Use.** Keep movement, camera, Jump, Attack and defenses available. Remain at distance **`<=85`** with clear sight for the existing **1.5 seconds**. Repeated Use cannot extend/reset timers. Interruption discards this attempt's progress, not the cohort or fixed window deadline. |
| **Disarmed — `fight2`** | `Signal disabled`; existing ambush remaining-enemy objective. No second incoming announcement. | Latch success and invoke the canonical site transition once through a pending spawn-adoption exception. Keep all three registered identities and their actual living/dead, HP, cooldown and crowd-control state. Save the canonical fight2 checkpoint once. Honor any remainder of the advertised opening before another attack. Every survivor remains mandatory. |
| **Relay / boss / complete** | Existing relay, Static Crown and completion objectives. | Once the trio is dead, the existing empty-wave rule reaches `relay`; existing relay/boss checkpoints and canonical finish follow. If the trio died before disarm, this transition can occur immediately after disarm. |

**Combat-first case:** after all three ambushers die and no intent remains, offer indefinite availability for a fresh decode, with `Ambush cleared · tap USE to disarm` when no accepted decode is active. If this threat opportunity was consumed, fresh availability still waits for actual intent termination plus the full 0.25-second gap; killing the cohort cannot bypass it. Killing the cohort alone never disarms the device. If the final ambusher dies during an already accepted, still-valid decode, preserve that attempt's accumulated elapsed time and finish only after its original full **1.5 seconds**. Changing future availability to indefinite must not restart/reset the attempt, require another tap, finish early or issue a second transition. Range/sight invalidation and player death take priority; cancel an invalid attempt normally, and an alive player needs a fresh valid tap to retry. This MP-2 precedence preserves the combat-first alternative without changing accepted work in progress.

The 0.1 second between the 1.6-second admission threshold and 1.5-second decode is a scheduling margin. The full opening is fixed; canceling and retapping cannot extend it. These values need actual keyboard/touch review. Moving combat earlier changes pressure even with equal counts; the proposed openings deliberately limit offense while the player performs the new interaction.

## 4. Attack admission — reviewed Enemies/Combat design

Scope only the registered trio in **stage 1 `task` and its subsequent `fight2`**. Leave stage 1 opening combat, bosses, other chapters, practice and AI-002 spacing outside it.

- Use the same authoritative signal state for the visible opening and attack eligibility. Enemies owns arbitration/contact; Missions owns the objective state. Latch each threat opportunity as **consumed on its authoritative commitment**, not selection, damage or termination. A later cancellation does not clear that latch. Reset it only for a genuinely new threat opportunity or a new encounter generation, never to admit another actor after the first intent ends. Keep the director enabled while admission is closed so ownership, termination observation and service history remain intact. Waiting cannot consume an attack or reset a ready cooldown.
- Select from the complete eligible set by the accepted least-recently-served rule; revalidate health, stun, cooldown, range and sight at commitment. Preserve original actor order, HP, damage, speed, ranges, cooldowns, collision and target locking. Do not add repositioning.
- Start the full gap from actual intent termination, including miss, obstruction, invulnerability, perfect block and absorption. Neither HP loss nor the cosmetic 0.34-second beam tail defines completion. Never erase an active warning to manufacture an opening. The Enemies/Combat design approval covers scoped stun/death/removal cancellation and a full new tell later, retaining applicable cooldown/stun; root remains movement-only. Only the current generation/opportunity's intent may terminate that opportunity; stale callbacks cannot open another window.
- The 2.0-second deadline starts at each threat opportunity. **It is a no-commitment fallback, not an alternative end time once the opportunity was consumed.** If no intent ever committed and none is active at the deadline, close admission and open the signal. Otherwise actual termination plus the full 0.25-second gap takes precedence, even if the intent has already ended when the deadline arrives: termination at 1.90 seconds means OPEN no earlier than 2.15 seconds. An intent spanning the deadline retains its full warning and subsequent gap. Resolve Mission admission state before the director selects/rechecks that update's commitment, and never admit a second actor in the consumed opportunity. With all actors dead, fresh combat-first availability still honors any consumed opportunity's gap; a still-valid accepted decode instead retains its existing elapsed time and full duration as specified above.
- Task-to-fight2 retains the same trio and remaining opening deadline. After it expires, fight2 uses ordinary one-slot coordination with the 0.25-second gap and no more device windows. The current director resets on a phase change, so a stable cohort identity across this transition needs a reviewed adapter decision. Do not assume that behavior already exists or allow an immediate all-ready salvo on disarm.

No taking-damage, flight, block, stun or purchased-ability condition unlocks an opening. The bounded design approval does not enable stage-1 coordination in the current runtime. Scoped shared wiring and implementation evidence remain required; the pilot cannot rely on the existing out-of-scope attack allowance.

## 5. Interaction and interruptions

Use the [existing context/HUD path](../../../game-input.js) and [single intent owner](../../../ship-activity-adapter.js). Proposed intent identity includes device generation and opening serial. Context and execution share one resolver; the entire pilot task branch must prevent the legacy unconditional device decode from running underneath it.

| Event | Required behavior |
| --- | --- |
| Canceled/lost contact or changed context | No decode. Recheck stage, phase, opening/deadline, life, carry, range and sight on execution. A press in one opening cannot activate a later opening or a car. Proximity may already have started the independently triggered ambush; cancellation cannot duplicate it. |
| Carry / car | Throw stays first. Eligible device precedes an uncarried car; otherwise retain explicit Faultline vehicle fallback. While decoding, offer no new Grab action. No additional pointer listener. |
| Leave `>85` or lose sight | After current player movement, reset decode progress to zero. Show `Decode interrupted · return to the device` (MP-1). A fresh tap may retry the same window only if its original deadline still leaves 1.6 seconds. Sight cancellation is a proposed new device rule. |
| Attack, guard, jump or nonfatal damage | No new action lock or damage-based reset. Preserve current defenses and baseline nonfatal-damage behavior; position/sight still apply. A dead player cannot complete on the same update. No new damage path. |
| Final ambusher dies during an accepted decode | Preserve the still-valid attempt's original elapsed time and full 1.5-second requirement (MP-2). Do not restart, reset, finish early, require a second tap or duplicate completion when future availability becomes indefinite. Range/sight invalidation and player death still win; cancel an invalid attempt and require a fresh valid activation from an alive player. |
| Pause / hidden page / portrait | Freeze enemy, signal and accepted decode simulation time; clear contacts through existing lifecycle handling. On resume, revalidate before advancing retained in-session progress. No wall-clock timer. |
| Hero switch | Retain trio, deadline and valid decode progress; use existing switch/input clearing and revalidate position. No extra hero/stat/save change. |
| Death / restore / hub return | Discard transient generations, progress and actor references. Hub retains the existing checkpoint; resume uses the rules below. Old callbacks cannot affect a new attempt. |
| Explicit replay | Canonical `start(1)` clears the checkpoint and restarts the original three-enemy opening, preserving completed/unlocked history. |

## 6. Checkpoints and XP timing

**Propose no new checkpoint field or storage key.** Finer device/cohort state stays transient; the existing validated `{stage,phase,x,y}` determines reconstruction. MIS-001's stage-0 `missionObjective` extension remains separate.

| Stage 1 checkpoint | Old and new save behavior |
| --- | --- |
| `task` | Restore map/player with zero decode progress and no registered ambush. First eligible approach starts one fresh trio and the full alarm, even if the saved position is already near the console. No instant attack during restore. |
| `fight2` | Device is already disarmed. Original restoration spawns the normal full trio once. Register those existing actors for approved coordination; no proximity alarm, decode replay or second spawn. |
| `relay` / `boss` | Original phase/encounter restoration; no device replay or ordinary reinforcements. |
| Invalid base checkpoint | Preserve current unlocked-stage, allowed-phase and finite-coordinate validation; no new base-save migration policy. |

Keep the `beginSite()` task write, the successful-disarm fight2 write and existing relay/boss writes. Approach, partial decode, interruption, signal cycles and kills add no checkpoint writes. When all ambushers died before disarm, the established fight2 and relay boundaries may save in one update; those writes are not atomic.

**Earlier-kill/full-wave-retry policy has bounded Progression design approval** in the linked Missions/Progression review. The current checkpoint system restores a complete reinforcement wave rather than an individual kill ledger. Keep that explicit rule even if some ambushers died before disarm. Previously credited kill XP is not rolled back; revived actors may earn normal kill XP on retry. Thus equal clean-completion budgets do not imply at-most-once lifetime XP across deaths. The earlier availability of the trio's 54 XP is an approved design choice; actual capped/credited-hero, mastery and retry behavior still needs implementation evidence. Add no compensation XP, reward ledger or rollback mechanism.

The mission never calls `gainXP()`, `persistMastery()` or `finish()`. Kill XP remains on actual living-to-dead `hurt()` transitions; boss and clear XP remain after relay/boss. Compare equal kills, pickups, switches and clears when checking save compatibility.

Failed writes retain the existing assigned in-memory checkpoint and sticky `storageOK=false`. Same-session retry can use that snapshot; reload can only use what persisted, potentially repeating an older task or wave. Say `Signal disabled`, not `Checkpoint saved`; retain completion's saving warning. Do not promise atomic campaign/mastery/checkpoint persistence.

## 7. Design approvals and pending shared decisions

**Design approvals are limited to their linked review scopes.** The corrected proposal still needs the requested focused Missions/Progression confirmation; exact Integration hooks, UI decisions and implementation evidence remain pending. No review or this revision grants a shared-file lease. Future implementation belongs under owned `features/missions/` and `tests/missions/`; shared wiring remains Integration's responsibility.

| Owner | Design decision or remaining requirement |
| --- | --- |
| Enemies + its editor | **Bounded design approved** by the linked Enemies/Combat review: new stage-1 task/fight2 cohort, consumed opportunity, deadline precedence, gaps/openings, cancellation and stable same-cohort transition. Exact scoped implementation remains pending; AI-001 and AI-002 do not already provide it. |
| Combat | **Bounded design approved in that same review:** termination/defense boundary, root versus stun, action freedom and death-before-completion. Preserve its integration invariants; hero tuning and damage logic stay unchanged. |
| Missions | **Bounded cohort/checkpoint proposal acceptable; focused clarification confirmation pending.** MP-1 and MP-2 are incorporated above for the corrected-proposal decision requested by the linked Missions/Progression review. No scope or ticket-state expansion. |
| Progression | **Earlier ordinary-kill XP and full-wave retry policy approved at design level** by the linked Missions/Progression review. Actual capped/credited-hero and retry evidence remains required. No receipt expansion or new grant. |
| Integration: completion/spawn | **Pending.** Add a counted exception inside `completeSite()` that preserves its phase/reset/save but adopts the validated already-spawned trio and avoids a second incoming announcement. Move that announcement to the real early spawn. Invalid cohort state blocks pilot completion; it must not silently create more enemies. Other chapters keep original behavior. |
| Integration: update/lifecycle | **Pending.** Own narrow hooks after actual player movement and around the enemy/phase boundary. Bypass only the old stage-1 `siteHold` block, preventing double decrement or completion before range/death checks. Preserve stage-0 rescue, checkpoint validation/restore order, input ownership and wrapper order. No full-loop replacement or `build-parts` edits. |
| UI / World Art | **Pending.** Approve one state-driven progress display and device `LOCKED`/`OPEN` cues. Keep red enemy warnings readable and distinguish device cues with shape/text as well as color. No forced camera, ship layout, material study, combat animation or control-placement expansion. |
| Integration / QA | **Pending.** Approve actual stage-1 active-AI fixtures and all-six-hero native ground/input evidence. Generic `verification` phase and practice AI are insufficient. Preserve every existing release gate. |

Source references also include [the current director](../../../features/enemies/attack-director.js), [counted campaign integration](../../../apply-departments.py), [MIS-001's narrow adapter](../../../features/missions/meridian-rescue-adapter.js) and the unchanged [MIS-002 queue scope](../../departments/missions/backlog.json). Proposed hooks above describe required behavior, not APIs already available.

## 8. Acceptance evidence required

- Observe exactly **3 + 3 + 1** actors in a clean run, one early spawn, one site transition, mandatory surviving ambushers, combat-first disarm and the unchanged relay/boss/unlock path. Duplicate approach/Use/callbacks cannot allocate more actors.
- Trace mixed real melee/beam/blast commitments, deadline crossing, no eligible actor, sight loss, death/stun/root and existing defenses. Assert the consumed-opportunity latch at commitment, no second commitment after resolution/cancellation, the no-commitment-only fallback, and termination at 1.90 seconds opening no earlier than 2.15 seconds. Prove full tells, complete advertised opening, late-tap rejection and no surprise phase-transition attack. Use one-tick scheduling tolerances without shortening warnings or gaps.
- Drive all six heroes by keyboard and native emulated touch on the real Chapter 2 ground route. Evade an actual committed threat, tap once, move within the radius while decoding, and complete remaining combat/relay/boss. Test combat-first too, without purchased skills or fixture invulnerability. Review actual difficulty and usability; nominal speeds alone are not proof.
- Exercise old/new task/fight2/relay/boss checkpoints, partial kills before disarm, the final ambusher dying during a valid accepted decode, death on each boundary, hub/replay/hero switch, pause/hidden/orientation, canceled/stale releases and separate checkpoint write failures. For MP-2, assert preserved elapsed time, the original full 1.5 seconds and one completion; also test simultaneous range/sight invalidation or player death taking priority. For MP-1, a valid same-window retry uses accurate interruption copy and the unchanged threshold. Distinguish in-memory from durable state. Check actual grant amounts/caps/credited heroes for equal actions; decode/cancel/window actions add no reward writes.
- Independently inspect timed warning → resolution → opening → decode → remaining-combat sequences at desktop, **844×390** and **667×375**, including ordinary manual-camera views from real route arrivals. Judge device state, timers, progress, Use, enemy warning and hero together. Retain current control/camera, six-hero, 48-route, ship, save, candidate and live gates. Emulation is not physical iPhone/Safari or phone-FPS evidence.

No new gameplay test or render was run for this design revision. Separate bounded design approvals are recorded above; the requested focused clarification confirmation and listed Integration/UI/evidence requirements remain. None grants a shared-edit lease, changes the queued/unimplemented state, establishes a candidate or live pass, or affects the current release.
