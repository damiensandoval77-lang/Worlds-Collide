# Mission Design

## Mandate and status

Build more varied, readable objectives within the existing eight-chapter campaign. Start with one bounded Chapter 1 rescue revision. This is a source-grounded implementation brief, not implemented gameplay or new acceptance evidence.

Baseline: `1cad1b651adb1bdbdae782dbddad8e006aa5b023`, v0.28. Lead: `/root/missions_lead`. Independent editor: `/root/missions_editor`. Worktree: `../worlds-collide-teams/missions`; branch: `company/missions`.

## Existing implementation and actual gaps

| Source/functions | What exists | Design implication |
| --- | --- | --- |
| `build-parts/part-013.txt`: `missions`, `chapterRoutes` | Eight named chapters, intros/outros, bosses, four task kinds and distinct sites. | Preserve order and canon. The campaign is implemented. |
| Same file: `start`, `update`, `beginSite`, `completeSite`, `interact`, `finish` | All chapters use `fight → task → fight2 → relay → boss → complete`. Rescue and recover complete on one Use; device takes a 1.5-second stay-near decode; destroy takes three valid hits. | Task labels vary, but rescue/recover share the same action and every chapter shares the encounter sequence. |
| Same file: `makeMap`, `freePoint`, `lineClear`, `spawnGroup` | Seeded streets, collision-aware placement and existing objective/relay/boss approaches. | Proposed sites need actual route and camera evidence before acceptance. |
| Same file: `saveCheckpoint`, `restoreCheckpoint`, `lose`, `clearCheckpoint` | Checkpoint `{stage,phase,x,y}` for task/fight2/relay/boss; restore resets task counters and rebuilds the appropriate encounter. Death offers retry. | Multi-step objectives need explicit partial-progress handling. It does not already exist. |
| Same file: `persist`, `finish`, checkpoint loader | Campaign key `worlds-collide-v1`; checkpoint key `worlds-collide-v9-checkpoint`; completed chapters replay and unlock sequentially. | Keep existing keys/history and completion behavior compatible. |
| `game-input.js`: `WC.contextInteraction`, `wcDrawStatus`, `labelAt` | Contextual Use/Attack, current objective, decode feedback, enemy counts, labels and owned contacts. | Extend these paths, without competing touch handlers or an extra objective screen. |
| `rpg-ui.js`: `missionMenu`, `menu`, `pauseMenu` | Chapter locks, replay, checkpoint resume, pause and hub return. | World, HUD and menus must agree on objective state. |
| `rpg-combat.js`: `finish` adapter, `hurt`, `WC.switchHero` | Existing clear/kill XP, mastery/loadouts and hero switching. | Missions must not duplicate rewards, retune combat or reset a task on hero switch. |
| `rpg-verify.js`: `campaignReachability`; `hero-route-verify.cjs` | Ground checks for three original targets across 48 hero/chapter combinations; real keyboard/touch routes distinguish heroes. | Add new mandatory sites to the matrix. Grid reachability is not a full played mission sequence. |
| `gameplay-smoke.cjs`, `rpg-smoke.cjs` | Six rendered heroes, first-mission input smoke, mastery/save checks and combined focused verifiers. | Useful baseline coverage; no claim that these play every chapter's complete objective/checkpoint sequence. |

Intros use timed `say()` messages, not blocking cutscenes. Completion uses a modal with the existing outro. The first pilot adds no cutscene, and message timing must not gate progress.

## Ownership and contracts

Exclusive future paths: `features/missions/**`, `tests/missions/**`, `company/departments/missions/**`, `company/requests/missions/**`. All existing runtime, root tests, assembly and workflow files remain shared. `build-parts/**` is immutable evidence. Request a counted assembly hook or exact-file lease through Integration; source focus is not edit ownership.

| Partner | Agreement |
| --- | --- |
| Integration | Owns shared hooks, assembly order, saved-state schema, leases, version and release. Approves the module interface before consumers are written. |
| Enemies | Owns AI scheduling and warning rules. Missions specifies spawn budgets/boundaries. First pilot retains Chapter 1's existing counts and spawns the second wave only after rescue completion. |
| Progression | Owns reward meaning, receipt and replay incentives. Its lead confirmed a proposed existing-XP receipt/replay action; canonical `finish()` remains the sole completion route, compatible with this pilot. |
| World Art | Reviews distinct survivor groups, landmarks and actual phone-size renders. Preserve original assets/provenance and collision footprints. |
| Spaceship | Its lead proposes optional service-bay diagnostics with no mission/checkpoint/reward writes. No overlap. Later ship reactions may read `save.completed`; Missions supplies canon text. |
| Combat | Preserves current hero identity, damage, control timing and mobility. Later optional shortcuts cannot become required power unlocks. |

Future module location: `features/missions/meridian-rescue.js`, focused checks under `tests/missions/`. Names and state fields proposed below are not existing engine APIs.

## MIS-001: two Meridian rescue groups

### Player purpose and limits

Make the opening rescue a small spatial decision: find two distinct groups and choose which street to visit first. This pilot proves multi-site objectives, persistent partial progress and readable feedback. It does not claim to solve the whole campaign's repetition.

Keep the existing first wave, two-enemy reinforcement wave, Null Regent encounter, dialogue, rewards and unlocks. Add no escort AI, civilian damage, countdown, new enemy, extra reward or required power.

Use stable IDs `east-crossing` and `east-transfer`. Retain the existing `(440,0)` site; propose `(440,285)` for the second street group. The second placement is a hypothesis awaiting collision, actual ground-route and rendered camera checks. If unsuitable, document the nearest clear street alternative for editor review.

Offer existing Use only for the nearest unrescued group within the existing 85-unit radius and with a clear line of sight. Stable ID breaks equal-distance ties. Each rescued group stops offering interaction and leaves no invisible blocker. Keep input ownership and camera-relative movement unchanged.

Preserve carried-object Throw as the first interaction priority. During Chapter 1's task, the pilot owns the whole rescue decision: it must not fall through to the original single-site `interact()` task branch, which could still call `completeSite()` at the already-rescued original location. With no eligible group, offer no rescue action; a nearby Faultline vehicle may still use the explicitly preserved vehicle branch after rescue eligibility is considered. Other chapters and phases delegate normally.

Context prompts and the accepted action use the same authoritative nearest-pending-group resolver. Revalidate stage, phase, carried-object priority, range, line of sight and unrescued ID when Use executes, including touch release. Do not retain an eligible press-time target after leaving range or switching context, and do not add a second pointer handler. The proposed line-of-sight requirement is new for this pilot; the original rescue/recover interaction checks distance only.

### State and visible objectives

| Trigger/state | Player-facing text | Result |
| --- | --- | --- |
| Opening enemies remain | Existing `Secure the opening area · N enemies left` | Existing final kill calls `beginSite()`. |
| Enter Chapter 1 task | `Rescue the civilian groups · 0/2` | Both groups pending and discoverable. |
| Near pending group | `USE · FREE CIVILIANS` | One accepted Use rescues only that ID. |
| First distinct group rescued | `Rescue the civilian groups · 1/2`; `Group safe. Reach the other marked street.` | Persist partial task; show remaining destination. Either order works. |
| Second distinct group rescued | Existing reinforcement announcement | Call canonical `completeSite()` once; existing second wave and `fight2`. |
| Clear second wave / activate relay | Existing relay and boss objectives | Existing transitions unchanged. |
| Boss defeated | Existing completion modal | Canonical `finish()` records/grants completion. |

New text in this table is proposed copy; existing intro/outro stays verbatim. HUD, Use, world labels and minimap consume one authoritative state. Stale markers must never offer a duplicate rescue.

### Checkpoint, retry and replay

Keep the checkpoint key/base fields. Propose one optional Chapter 1 task extension: `missionObjective: {id: "meridian-rescue", version: 1, rescued: [stableGroupIds]}`. Integration approves validation before implementation. Preserve the existing base-checkpoint checks for unlocked integer stage, allowed phase and finite coordinates. Interpret this extension only for stage 0 / task, with exact objective ID, numeric version 1 and an array of string IDs; retain only the two known IDs and remove duplicates. Invalid shape, mismatched ID or unknown version restores a safe 0/2 task. The in-memory normalized payload contains at most two IDs. Do not write campaign, mastery or control settings.

Old valid task checkpoints lack the extension and resume at 0/2. Old fight2/relay/boss checkpoints keep their phases and never repeat rescue. Other chapters ignore this extension. A valid task checkpoint with both groups rescued must normalize through exactly one completion transition, avoiding a 2/2 softlock or duplicate wave.

After the first rescue, build one complete checkpoint snapshot containing base fields and normalized partial progress, assign it in memory, then attempt one write of that snapshot to the existing key. Do not first persist the base-only checkpoint and then append the objective in a second write. Capture objective state before base `restoreCheckpoint()` resets transients, then restore after map/player recovery and before interaction/render initialization. The second rescue uses canonical `completeSite()` once to save fight2, which no longer needs rescue payload. Do not introduce a second storage key or transaction.

Death/reload after one successfully persisted rescue restores 1/2. Death during reinforcement/boss uses existing phase retry. Hub return keeps the checkpoint as today; explicitly starting/replaying a chapter clears it through `start()`. Hero switching preserves rescued IDs. Pause stops progress and clears contacts. Canceled Use does not rescue. Storage failure retains valid in-session progress, sets the existing `storageOK` failure state and preserves the existing completion dialog's failure copy. A failed write must not be described as saved or promised to survive reload; loading can only recover the last successfully persisted snapshot.

No cutscene skip is added. Intro/outro timing cannot duplicate objectives, enemies or XP. Replay starts fresh at 0/2 while completed/unlocked history stays intact.

### Integration requests

1. A counted assembly insertion for the owned module, preserving immutable base checksums; Integration chooses applicable `apply-*.py`/assembly order.
2. Narrow adapters around `beginSite`, `interact`, checkpoint save/restore/clear/start and `completeSite`, delegating original behavior for other phases/chapters. Do not replace the entire engine loop.
3. Shared context/HUD/objective-render/minimap changes using one mission snapshot; retain label collision handling and coordinate renderer work with World Art.
4. Query-gated mission-state fixture in `rpg-verify.js` plus new-target reachability. Keep existing fixtures/assertions mandatory.

These are internal coordination requests, not new user permission requirements. This brief grants no lease.

## Acceptance and handoff

- Check both rescue orders; distinct-group idempotency; duplicate/canceled Use; phase guards; hero switch; leave/re-enter radius; exactly one second wave. Retry Use at the rescued original site and behind blocked sight lines to prove the old single-site path cannot bypass group two. Carry/Throw and vehicle priority, press-then-leave-range and changed-context releases need explicit checks. Rescue grants no XP/shards/mastery.
- Exercise fresh/old/new/malformed checkpoints, wrong IDs/versions, duplicate IDs, a valid task snapshot with both IDs, successful 1/2 death/reload, hub/resume, pause and explicit replay. Inject a checkpoint write failure and distinguish retained in-memory progress from the last durable snapshot. Compare campaign/mastery/control values with expected unchanged behavior, accounting for separately requested hero switches and canonical rewards/pickups.
- State fixtures must use the actual Chapter 1 campaign map and canonical task/completion path, with practice AI inactive. The generic `verification` phase or `WC.movement.trainingRoute()` may support isolated probes but cannot establish that the real mission sequence works. Observe one canonical transition and exactly two reinforcement enemies after the second group, including restore-from-2/2 and repeated callback cases.
- Play keyboard and touch ground routes for all six heroes to both groups, relay and boss. Test both orders in state fixtures and at least once per real-input mode. No required flight, lift, zip or purchased skill.
- Render 844×390 and 667×375 views: 0/2, 1/2, nearby prompt, rotation at each site and reinforcement transition. Independent editor judges native-size readability and distinct groups; screenshot existence/pixel counts alone are insufficient.
- Preserve current camera/joystick, combined move/jump/attack, six-hero, campaign-route, save and rendered-ship gates. Browser emulation is not physical iPhone/Safari acceptance; software-renderer timings are not phone FPS.
- Builder hands over one bounded ticket, base/changed commit hashes, leases, state contract, actual test results and captures, deviations and unresolved issues. Editor checks source/state/input/route/visual evidence, requests corrections, and signs the exact revised candidate. Integration alone records candidate/live status.

The queued work is one device encounter, one recovery route and a later reviewed campaign rollout. Queued designs are not implemented or live. No gameplay candidate was run during this setup pass.
