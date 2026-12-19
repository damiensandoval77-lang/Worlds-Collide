# SHIP-002 proposal: two crew responses to Chapter 1 completion

## Status and ownership

**Draft proposal for Missions, Progression, an independent ship editor and Integration to review.** No dialogue, implementation, next-ticket state change, source lease, rendered result or publication is approved by this document. SHIP-002 remains queued. This is preparation while the v0.30 release gates run.

- Department and ticket: Living Spaceship, SHIP-002.
- Proposal author: `/root/review_art_ship_v030`, acting on the coordinator's drafting assignment. The proposal author does not approve this proposal.
- Intended baseline: the exact verified live v0.30 commit, to be recorded before construction. SHIP-001 must be accepted and integrated.
- Source inspected: the current integration checkout, whose Git HEAD is `51e7d91a432f5b7194c267fa528401491193b3a2` with intentional integration changes. HEAD alone does not identify those working files; the hashes below bind this source study.
- Proposed result: two existing crew members give a short, optional response reflecting established Chapter 1 completion, accompanied by a restrained hand acknowledgment using their existing mesh. One tap starts the response; the player keeps movement, combat and manual camera control.

| Inspected source | SHA-256 |
| --- | --- |
| `spaceship-hub.js` | `8067f7286e13fbedae40424416f8f5494e8d93962c43d06aaee4d671595cf388` |
| `ship-activity-adapter.js` | `89dd9f1157f79e7f1d0fdebf4224cb146f3c99e7df43427e8a205d0b28ed4fcf` |
| `build-parts/part-013.txt` | `78a38935b95db3779b3a6ce11348008e5d55e9eb2bb957befe2b42275e384007` |
| `company/departments/spaceship/backlog.json` | `58842c878d2817140617cc20c66911a59c83070561e7c52bcaee96b3dd1e1176` |

Source grounds are `workingCrew()`, `crew()`, `commonsFeatures`, `stationLayout()` and the existing optional-provider adapter. Campaign grounds are `missions[0]`, the canonical campaign loader, `start()` and `finish()`. The immutable build-parts file is a reading reference only and must not be edited.

## Bounded crew selection

The role labels and provider IDs below are proposals. They identify existing models and furnishings; they do not create named characters or establish new story canon.

| Proposed role / provider ID | Existing deck and anchor | Existing collider and work loop | Source-informed approach to prove |
| --- | --- | --- | --- |
| Navigation / `command-navigation-crew` | Command; navigation-desk crew at `(225, -73)` | `working-crew-1`; `soft = sin(time * 0.8) * 0.4`; existing navigation desk at `(225, -140)` | `(225, -15)` |
| Dispatch / `operations-dispatch-crew` | Operations; dispatch-map crew at `(-216, -52)` | `working-crew-0`; `gesture = sin(time * 1.9) * 0.6`; existing dispatch map at `(-216, -130)` | `(-216, 6)` |

The approach points are proposed starting positions, not route or camera acceptance. Prove trusted ground routes and readable player-chosen views for all six heroes. Preserve model positions, facing, coat/skin colors, furnishings, all colliders, crew counts, room dimensions, doors, deck routes and lift paths. No new geometry, prop, texture, lighting change or always-on destination label belongs to this increment.

Crew collider IDs are reused on different decks. Resolve a response by its globally distinct provider ID plus deck and current world/visit identity; a bare `working-crew-0` or `working-crew-1` is not a globally unique interaction target. The existing engineering technician and SHIP-001 diagnostic remain unchanged.

## Authoritative milestone and proposed lines

The milestone is **completed Chapter 1, The First Fracture, in Meridian City**, represented by membership of numeric `0` in the canonical in-memory `save.completed` array. Canonical `finish()` establishes that history. The response adapter reads the existing normalized campaign state; it does not load or normalize raw storage, persist a copy, or infer completion from another signal.

Proposed integration mapping, shown only to make the review precise:

```js
// Proposed adapter contract; no new runtime API exists yet.
const chapterOne = !Array.isArray(save.completed)
  ? 'unknown'
  : save.completed.includes(0) ? 'complete' : 'not-complete';
```

Pass only that read-only scalar to the owned response module. The module accepts the three exact tokens and treats a missing or invalid token as `unknown`. It receives no mutable campaign, mastery, checkpoint or settings object. Read the scalar afresh at accepted activation, including pointer release; a prompt or pointer-down snapshot does not choose the response permanently.

`save.unlocked`, current stage/phase, a partial rescue checkpoint, a transient clear receipt, XP and station discoveries cannot substitute for `save.completed.includes(0)`. An inconsistent or malformed fixture does not authorize repairing the save.

**Every line in this table is proposed copy, awaiting Missions approval against the shipped outcome.** Navigation and Dispatch are proposed functional speaker labels. No voice asset, new quest, reward promise or additional campaign fact is implied.

| Role | Known not-complete: proposed line | Known complete: proposed line | Unknown presentation data: proposed neutral line |
| --- | --- | --- | --- |
| Navigation | `NAVIGATION · Meridian deployment is on the board.` | `NAVIGATION · Meridian's rogue relay is disabled.` | `NAVIGATION · Standing by.` |
| Dispatch | `DISPATCH · Standing by for the Meridian rescue.` | `DISPATCH · The Meridian rescue is complete.` | `DISPATCH · Standing by.` |

Missions must approve the exact four milestone lines and both neutral fallbacks. Progression must approve the membership predicate, read-only mapping and replay interpretation. The approved copy may be shortened after native-size review; any meaning change returns to Missions.

## Interaction, response state and priority

Proposed eligibility mirrors the established optional activity boundary: active matching ship deck and world, finite player position, no training or lift transit, canonical context exactly `kind:'none'`, no carried object, grounded, jump height no greater than three units, no active flight, planar distance at most **72 units**, and clear sight to the crew at height 60. Existing pause, hidden-page and portrait suspension prevent activation.

Use the adapter's target-aware sight test. Ignore only the selected crew collider on the matching deck; every other solid still obstructs sight. Player collision remains unchanged. Prove an unobstructed approach and a truly obstructed approach for each anchor.

Use the existing keyboard/accessibility and pointer owner. Proposed button label: `TALK`. Proposed eligible prompts: `NAVIGATION · TALK` and `DISPATCH · TALK`. Emit the chosen role-prefixed line once through the existing status response convention. Do not create a modal, held interaction, extra pointer listener, new thumb zone or camera movement. During a response, the same crew's Talk action is unavailable and its prompt may say `NAVIGATION · RESPONDING` or `DISPATCH · RESPONDING`. No additional floating label is required.

The module has transient `idle → responding → idle` state for the currently active crew. Proposed response duration is **2.8 simulation seconds**. Repeated activation is ignored while responding. After it ends, a fresh eligible activation may repeat the line; repeat listening grants nothing and writes nothing. Completion of this short presentation is not a campaign or task-completion event.

Existing canonical interactions retain first priority, including unavailable/locked station, gate and transit contexts. Within the optional adapter, preserve existing room-activity and SHIP-001 priority before the new responses. A lower-priority response never makes an unavailable higher-priority action disappear.

| Input or lifecycle event | Proposed required behavior |
| --- | --- |
| Eligible keyboard/accessibility activation or accepted touch release | Re-read current context, selected provider, deck/visit, grounding, range, sight and milestone. Begin one response at elapsed zero and emit one selected line. |
| Pointer down followed by movement outside 72 units, loss of sight, becoming airborne, taking cargo, or a deck/provider change | Reject the old response. Do not replace it with a different crew response on release. Preserve the existing shared release-validation contract. |
| Pointer cancellation, lost capture, outside release or duplicate compatibility click | No new response and no retained pressed state from that rejected gesture. Do not cancel a separately accepted response already running. Existing canonical input ownership remains authoritative. |
| Holding Talk, keyboard repeat or another activation while responding | No restart, timer extension or duplicate line. A later fresh activation after idle may respond again. |
| Movement, jump, attack or manual camera input after an accepted start | Remain usable with their existing behavior. Grounding is a start condition only. No camera turn, movement freeze or held thumb is required. |
| Ordinary simulation progression | Advance once using finite engine ticks clamped to `[0, 0.1]` seconds; a non-finite or negative tick contributes zero. Finish on the first step reaching 2.8 seconds within the recorded sampling tolerance. No wall-clock callback or catch-up completion. |
| Ordinary pause, roster pause, hidden-page pause or portrait suspension | Freeze response elapsed time and pose. Resume the same response without re-emitting its line. Input contacts follow the existing pause rules. |
| Accepted canonical station/cargo/other action while responding | Preserve that action and its feedback. A response never refreshes or re-emits its line to replace newer canonical feedback. Its bounded hand gesture may finish unless the action invalidates the visit. |
| Planar distance exceeds 140 units while responding | Stop the hand acknowledgment and return to idle, without an extra cancellation/completion message. Exactly 140 remains within the response radius. |
| Same-world hero switch | Preserve the response if the same deck/world visit remains active. Retain the normal hero-switch effects and pause rules; do not restart or duplicate the line. |
| Transit begins; deck/hub/mission is left; training starts; or the hub is rebuilt | Immediately reset transient response state and any activity-owned prompt/pose before further output. Returning starts idle. Never retain a crew ID across a new visit. |
| Reload | Idle. Derive the next line from whatever canonical completion history actually loaded. No stored response history, replay of a line, or progress grant. |

The emitted status line is a short acknowledgment, not an ongoing objective. It follows the existing status lifetime and may be replaced by canonical feedback. Do not clear a newer global status message merely to remove a previous response. Reset activity-owned prompt/pose state on invalidation; any extra message-ownership hook would require a separately identified integration decision.

## Replay and malformed-data decisions

| Scenario | Required selection and state effect |
| --- | --- |
| Fresh canonical `completed: []` | Known not-complete lines. No campaign or checkpoint mutation. |
| Existing canonical history containing numeric `0` | Known complete lines, including when later chapters are also complete. |
| A replay of Chapter 1 starts after a previous clear | Existing completed history remains authoritative. The crew is available only aboard its own active deck; on return, it still uses the complete line. |
| A replay is abandoned or failed after an earlier clear | Keep the complete line on return. Failure does not erase previous completion. |
| First attempt is partial, checkpointed, abandoned or failed, with no completed `0` | Known not-complete lines. Partial rescue/relay/boss progress does not imply chapter completion. |
| `unlocked` is high but the canonical completed array lacks `0` | Known not-complete. Do not infer, add, remove or repair completed history. |
| Completion history includes duplicate numeric `0` values | Complete once per accepted Talk activation. Do not deduplicate or write the array. |
| Available completed array contains string `'0'` but no numeric `0` | Not-complete; no coercion. The normal campaign loader remains the authority for persisted-state normalization. |
| Canonical completion array is unavailable/non-array, or the optional scalar is absent, malformed or an unknown token | Neutral fallback line; no completion claim, exception, save repair or default progress grant. |
| Canonical completion changes between pointer down and accepted release | Resolve the current canonical milestone at release after target/context revalidation. Never act on a stale press-time milestone. |
| Storage was unavailable during a canonical clear | Reflect the current in-memory completion history without claiming durable saving. On reload, reflect the history the existing loader actually recovered; do not retry a grant or persist on behalf of the crew. |

This preserves the difference between canonical in-session completion and durable storage. The lines claim neither that all save keys succeeded nor that rewards were newly earned by speaking.

## Proposed bounded hand acknowledgment

Keep the existing `crew()` primitives, topology, colors, world position, facing and body dimensions. Only the `work` scalar supplied to the two selected `crew()` calls may receive a transient override. Navigation stays inside its original `[-0.4, 0.4]` range; Dispatch stays inside `[-0.6, 0.6]`. These bounds already occur in their ordinary work loops.

Proposed 2.8-second envelope, subject to rendered editor review:

| Response elapsed time | Proposed work value |
| --- | --- |
| 0 to 0.35 seconds | Smoothly blend the actual starting work value to the role's positive limit. |
| 0.35 to 1.05 seconds | Hold that positive limit. |
| 1.05 to 1.40 seconds | Smoothly blend to the role's negative limit. |
| 1.40 to 2.10 seconds | Hold that negative limit. |
| 2.10 to 2.80 seconds | Smoothly blend back to the original loop's value at the current simulation clock. |
| Idle, invalid visit or finished response | Use the unchanged original loop. |

Use a clamped, non-overshooting easing function. Retain any small output/scratch objects rather than creating new per-frame arrays. The same bounded acknowledgment can accompany pre-complete, complete and neutral copy; the milestone changes the response content, not NPC location, access or geometry. No celebratory effect, reward sound, head/body animation, new material or persistent post-milestone pose is requested.

The editor must confirm the gesture reads as an optional response at native playing distance. If it is not visible enough, revise this bounded proposal and its evidence plan; do not silently enlarge the mesh bounds or take over the camera.

## Smallest proposed integration

These are requests for coordinator decisions, not leases or existing APIs.

| Proposed owned or shared path | Bounded purpose |
| --- | --- |
| New `features/spaceship/campaign-responses.js` | Owned pure response selection, transient state and retained bounded gesture sample; no storage, reward, input listener or direct camera access. |
| New focused files under `tests/spaceship/` | Owned selector/lifecycle/input/render/resource evidence for the two anchors and all milestone cases. |
| Shared `ship-activity-adapter.js` | Read the canonical milestone into the approved scalar; register the two globally unique anchors/provider; preserve canonical and existing optional priority, release validation, target-aware sight and input ownership. |
| Shared `spaceship-hub.js`, `workingCrew()` only | Consume the approved work override in the two existing selected crew calls. All other crew and SHIP-001 rendering stay unchanged. No change to `crew()`, geometry or collision registration is requested. |
| Shared `apply-spaceship.py` | Add one count-checked module insertion before its adapter/consumer. Preserve assembly assertions and immutable source checksums. |
| Shared query-gated `rpg-verify.js` and `department-acceptance.cjs` | Expose only the necessary observations and register focused evidence, retaining the current SHIP-001 checks and full department/release suites. Coordinator chooses the exact hooks before building. |

No `game-input.js`, camera, shader, campaign loader, reward, save-schema or immutable build-parts edit is requested. If integration discovers another shared edit is necessary, identify it and review its contract before implementation.

Rollback is removal of this new provider registration, the two gesture consumers, module insertion and focused verification wiring. It requires no data migration because the feature adds no durable state.

## Acceptance required before implementation approval

### Behavior and unchanged state

Prove both selected providers, all six heroes, both milestone outcomes and neutral fallbacks. Exercise the full input/lifecycle/replay/malformed-data tables, including real obstruction versus the target's own collider, stale target/deck release, cancelled/outside release, held movement plus Talk, camera drag ownership, pause/resume and same-world hero changes. Count one line/start per accepted activation and no background or duplicate responses.

Compare equal-time runs receiving the same canonical inputs, with and without the optional response. Campaign, mastery, station discoveries, checkpoints, selected deck and control settings must show no activity-originated writes or mutations. Preserve normal regeneration and separately requested hero, station, cargo, lift, mission and combat effects. Talking must not invoke `finish()`, `gainXP()`, `useStation()` or `persist()`; no new currency, XP, unlock, checkpoint or reward event exists.

### Actual rendered comparison

At **844×390, 667×375 and desktop 1100×650**, capture each crew's actual approach, original idle control, accepted pre-complete response, accepted complete response, bounded gesture peaks, settled return to work and a second manual view. Include actual movement/camera input and one native-size neutral-fallback response per role. Capture canonical-action priority and leave/reset cases in their playable context.

The idle control and candidate must use the same exact build, campaign scenario, global simulation clock, common setup/approach prelude, hero pose/location/facing, actual camera and visible objects. Freeze simulation before Play in both fixture contexts to avoid initial RAF skew; manual framing uses trusted mouse/touch input without advancing simulation time. The baseline never activates this provider. Record source commits, sample times, camera fields and artifact hashes, and assert matched player/camera/hero bounds. Do not reuse an off-camera or differently timed baseline from SHIP-001.

An independent editor opens the original full frames and motion samples at native size and confirms readable, truthful response text, recognizable crew acknowledgment, visible hero/crew/controls, clear destination labels and no new occlusion, clipping or gesture snap. Crops may supplement those views. No automatic runtime camera turn, debug-only framing relaxation, opacity reduction or weakened existing framing floor is allowed to obtain the screenshots. Retain ordinary full hero opacity, current applicable visible-pixel and screen-edge rules, and mandatory actual image review.

### Resource and spatial budget

Measure each selected room through the actual enclosed-ship render path at identical warmed-up clock, pose, camera and visible-object conditions. Require finite before/after counters and **no increase in draw calls, streamed vertex bytes, hero-upload bytes/count, texture bytes or crew primitive/vertex counts**. No additional recurring static upload, cache rebuild or pose-storage allocation is permitted. Record the actual local baseline for Command and Operations; do not import Engineering's byte count or mission cached-triangle measurements as their budget.

Verify all sampled hand geometry remains inside the existing role-specific work envelope and that all visible solids, player/camera geometry, floor/roof containment, approach clearances and lift routes are unchanged. The complete ship, manual camera/input, six-hero, campaign and save regressions remain mandatory, alongside SHIP-001's accepted diagnostic contract.

Chromium touch emulation and software rendering must be labeled accurately. This proposal supplies no physical iPhone/Safari, device FPS, rendered-quality or live-release evidence.

## Decisions still required

| Reviewer/owner | Decision requested | Current status |
| --- | --- | --- |
| Missions | Approve the exact Chapter 1 outcome interpretation, role labels and six proposed lines; confirm no new canon. | Pending |
| Progression | Approve authoritative read-only membership, unknown-data handling, replay/storage-failure interpretation and no-grant/no-write evidence. | Pending |
| Independent ship editor | Review anchors, eligibility/lifecycle table, hand envelope and actual native-size evidence plan; later review the implementation and renders separately. | Pending |
| World Art | Review the proposed existing-surface gesture and unchanged visual/resource constraints; later inspect the candidate. No shared mesh edit is delegated. | Pending |
| Integration | Bind the verified live baseline, approve exact shared hooks/lease or perform integration, and retain combined/public gates. | Pending |

Only after the proposal's required decisions are recorded should the coordinator consider SHIP-002 ready for its bounded build. This document changes no backlog state and claims no completed implementation or unattended future work.

## Independent Missions and Progression design decision — 2026-12-19

Reviewer: `/root/review_missions_progression_v030`. Reviewed the exact draft SHA-256 `ce3106dffbbd5ed829e083936ee4d2b8d1ccc81efb4b1d71c2417aaf56fd3a1a`, the campaign loader and `missions[0]`, `start()`, `finish()` and failure handling in immutable `build-parts/part-013.txt`, the accepted two-group rescue adapter, and the current ship provider and crew sources. The three runtime source hashes recorded above match the inspected files.

**Missions decision: approve the two functional role labels and all six exact proposed lines as bounded proposal copy.** Chapter 1's established introduction and goal require rescuing the stranded and disabling the rogue relay; its canonical clear follows the rescue, reinforcements, relay and Null Regent encounter. “Meridian's rogue relay is disabled” and “The Meridian rescue is complete” describe that established outcome. The two pre-complete lines and the two neutral fallbacks introduce no additional character identity, later-chapter revelation, quest, reward, or saving promise. Completion history, rather than partial task progress, selects the completed copy. Any later meaning change returns for Missions review.

**Progression decision: approve the proposed read-only scalar contract and the complete replay/malformed-data/storage table.** Numeric `save.completed.includes(0)` is the correct membership test. The existing loader accepts integer chapter indices and filters other entries; it remains the only persisted-campaign normalization authority. `start()` and failure handling preserve prior completion. Duplicate numeric entries need no repair, string `'0'` is not numeric completion, and absent/non-array presentation data selects the neutral fallback without coercion or writes. `finish()` mutates in-memory history before attempting persistence, so a current-session completed response must not promise durable storage. After reload the actually recovered canonical history governs the response.

The lifecycle proposal preserves that contract: read the scalar afresh only after accepted target/context validation, including pointer release; reject stale provider/deck/visit ownership; emit once per accepted activation; freeze during pause; reset transient state on visit invalidation; and never replay a response merely because data loads. A later repeated Talk is presentation only. Campaign, mastery, checkpoint and discovery objects remain outside the owned module. The paired no-mutation evidence must preserve separately requested canonical effects, with no `finish()`, `gainXP()`, `useStation()` or persistence call caused by Talk.

This resolves only the Missions and Progression proposal decisions requested above. No source correction was required. Crew approach positions, gesture readability, resource counters, pointer behavior and native views remain unobserved for this proposed feature and require the stated independent implementation evidence. The published-baseline binding, other department decisions and Integration hooks/lease remain required. No runtime, tests, rewards, saves or backlog state were changed by this review.

## Independent Living Spaceship design decision — 2026-12-19

Reviewer: `/root/ship_build_v030`, who did not author this proposal. Reviewed proposal SHA-256 `43810e77b680031ef9d5eb609b83fcdb04451eeb94072324aa72e319fd4c14d8`, including the separate Missions and Progression decision, against `stationLayout()`, `crew()`, `workingCrew()`, `commonsFeatures`, the current shared activity adapter, and the actual keyboard/accessibility/pointer routing in `game-input.js`. All four source hashes in the proposal's source-study table match the inspected files.

**Decision: approve the bounded Living Spaceship design and its required evidence plan.** This approval covers the two existing crew targets, optional interaction and lifecycle boundaries, the existing-work-scalar gesture, and the preservation/resource requirements. It is not World Art approval, an implementation lease, a ready-state change, or acceptance of a rendered result. The verified live v0.30 binding and remaining Integration decisions are still pending.

The chosen anchors match the current crew calls and collider registration. Each proposed approach is 58 units from its selected crew, within the 72-unit start radius; this arithmetic establishes neither an unobstructed route nor a usable rendered view. Globally unique role IDs plus matching deck and uninterrupted world/visit identity are necessary because `working-crew-0` and `working-crew-1` repeat across decks. Validate that scope before the target-only collider exclusion. Keep canonical contexts, including unavailable ones, and the existing expansion/service providers ahead of the new response provider.

The 2.8-second envelope is spatially bounded by existing source behavior: `crew()` changes only its lower-arm endpoints with `work`; each ordinary sine loop already traverses its entire proposed scalar range. Clamped, non-overshooting interpolation therefore introduces no new work value or primitive. The right-hand endpoint's full vertical travel is only 2.4 units for Navigation and 3.6 for Dispatch, with depth travel of 1.6 and 2.4 units respectively. Both workers face `Math.PI`, and the proposed approaches lie behind them. These are material readability risks to inspect at native size. Do not treat a valid Talk context, a numeric pose delta or a cropped image alone as proof of a recognizable response; the proposal already requires ordinary approach frames, matched full views and independent motion review. Refine an approach or return for a bounded design revision if the actual acknowledgment remains hidden.

The exact shared-hook decision before construction must retain these implementation obligations:

1. **Clock and pose continuity.** Capture the actual selected role's base-loop value at accepted activation, using the current simulation clock rather than a stale rendered sample or a fixed zero. During the final blend, target the original loop at the current simulation clock so the 2.8-second return is position-continuous. Freeze both elapsed time and the retained output during suspension. Specify the finite numeric clock/base-work inputs and retained numeric output when agreeing the hook; no mutable campaign object or per-frame pose allocation is needed.
2. **Fresh activation after idle.** Rejecting activations only while `responding` is insufficient evidence for a held key across the return to `idle`. The current global `E` path ignores `event.repeat`; focused Talk uses a keyboard/accessibility click path that does not carry a key-repeat flag into `interact()`. The acceptance sequence must hold `E` and focused Enter/Space through the 2.8-second boundary, then release and perform a fresh activation. It must also preserve a genuine accessibility click. If an additional shared guard is necessary, Integration must identify its narrow source boundary before construction; do not add a competing listener in the pure provider or claim a native repeat failure from source inspection alone.
3. **Observation before output.** Extend the existing adapter pattern by observing every provider before choosing priority, and invalidate response-owned state before rendering on a changed deck/world or paused scene transition. A short-circuited lower-priority context must not leave a selected crew pose or stale visit identity alive. Reset only this provider's prompt/pose; never erase or re-emit global feedback over a newer canonical action.

The proposed matched-clock, pre-Play-frozen controls and actual Command/Operations room resource measurements are appropriate. Keep the full-frame hero/crew/UI visibility rules, local draw/stream/hero-upload/texture/primitive baselines, all six heroes' real approaches, the input/lifecycle/malformed-state matrix, unchanged storage comparisons and existing combined release gates. Engineering's prior measurements cannot substitute for either selected room. The implementation editor must inspect the actual hand motion and return to work, including pause and interruption cases, separately from this design decision.

Only this independent decision was appended. No runtime, tests, backlog, save, reward, mesh or publication state was changed, and no native view, browser run or hardware result is claimed for SHIP-002.
