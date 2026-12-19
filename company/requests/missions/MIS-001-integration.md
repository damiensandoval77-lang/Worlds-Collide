# MIS-001 integration request

Base: `51e7d91a432f5b7194c267fa528401491193b3a2` on `company/missions` (the verified v0.29 baseline). The coordinator approved the optional validated `missionObjective` checkpoint extension and the narrow hooks in this session. No shared-file lease is requested; the coordinator owns their integration.

## Files and order

1. Include `features/missions/meridian-rescue.js`, then `features/missions/meridian-rescue-adapter.js`, after the core `WC` and movement modules exist and before startup calls run.
2. Apply the eight `source: engine` replacements from `MIS-001-hooks.json` to the assembled runtime, with an exact count of one for each. The immutable `build-parts` files are evidence and must remain unchanged.
3. Apply the two `source: input` replacements to shared `game-input.js` or its assembled contents. These intercept only stage 0/task after carried-object and training priority and supply the task HUD text.
4. In the existing single Use intent adapter, compare optional `context.intentKey` at release. If either press or release has a key, both must have the same key. This includes mission-to-vehicle, mission-to-none, changed-group and changed-generation releases. Keep existing owner checks, capture loss, cancel and compatibility-click behavior. The mission files install no pointer handlers.
5. Append `tests/missions/meridian-rescue-fixture.js` after `rpg-verify.js` in the existing query-only verification insertion. Its entire effect is guarded by `?verify`; normal play receives no API or storage/callback instrumentation.
6. Add `require('./tests/missions/meridian-rescue-acceptance.cjs')({browser,url,prefix,report,pass})` to the full acceptance suite. Run the two new `*.test.cjs` files with Node. Retain every current release gate.
7. Add the transfer group to the existing stage 0 `campaignReachability` targets if extending that old matrix. The owned mission fixture already checks both rescue groups, relay and boss and plays them using all six heroes and both native input modes. It does not replace the original 48 hero/chapter matrix.

## Adapter API

`WC.missionRescue` exposes:

| Method | Meaning |
| --- | --- |
| `active()` | True only for real stage 0/task, outside training. |
| `begin()` | Initializes the task before its first checkpoint write; a duplicate notification cannot erase partial progress. |
| `reset()` | Clears transient objective state and changes the intent generation. Call from the existing player reset boundary. Hero switching does not call this boundary. |
| `checkpoint(base)` | Returns one new complete object, with the optional normalized mission payload only for stage 0/task. The existing save function assigns this object and attempts its one existing write. |
| `restore(captured)` | Restores the payload after map/player and original phase-specific encounter reconstruction. A valid 2/2 task consumes one completion claim and calls canonical `completeSite()`. |
| `context()` | Returns the nearest eligible pending group, or the explicit Faultline vehicle fallback, or unavailable. Carry still wins. |
| `interact(intentKey?)` | Owns the entire stage 0/task decision. Rechecks the same group resolver; a provided stale key cannot turn into a car action. The canonical outer interaction must return regardless of the result. |
| `completeIfReady()` | Consumes the once-only task completion claim. Returns false for repeats or other phases. |
| `objectiveText()` | Returns the count-bearing task text, or null outside the pilot. |
| `draw()`, `labels(index)`, `markers()` | Draws two group formations and returns state-consistent labels/radar targets. Safe groups become a small muted floor marker and do not offer Use. |
| `snapshot()` | Read-only copies of IDs, count, total, generation, groups and rescued state. Progression can choose `groups.find(group => !group.rescued)` in its actual campaign fixture. |

The canonical `routeSite()` stays unchanged. It retains the original second-wave anchor, reinforcement copy and all later chapter routes. The canonical `completeSite()` stays unchanged. No objective callback calls `finish()`, grants XP, changes shards/mastery, or changes the save format beyond the approved optional field.

## Ordering that must be preserved

The restore hook belongs **after** the original `fight2` and `boss` reconstruction branches and **before** `close()`. Calling it before the `fight2` branch can turn a restored 2/2 task into fight2, spawn two enemies through `completeSite()`, and then spawn two more through the old restoration branch. The exact replacement in the JSON avoids that error.

On the first rescue the adapter invokes `saveCheckpoint()` once. On the second rescue it invokes only canonical `completeSite()`, which performs its own existing fight2 checkpoint write. The base loader's stage/phase/finite-coordinate validation remains unchanged. The mission payload is accepted only for the exact objective ID, numeric version 1 and an array containing only strings; known IDs are deduplicated in canonical order. Unknown string IDs are ignored, and malformed shapes restore 0/2.

Failed writes preserve the assigned in-memory checkpoint and objective count while setting the existing sticky `storageOK=false`. A new page can recover only the last durable snapshot. No new save-success promise is introduced.

## Test boundaries

The VM suite executes extracted actual canonical engine functions with the exact requested hooks and actual seeded collision map. It is useful state/transition evidence, not rendered acceptance and not the complete combined v0.30 runtime. The query fixture and browser driver exercise the assembled combined runtime. Navigation uses native keyboard or CDP touch; query-only `hurt()` resolves the existing fixture waves without changing their budgets, and real Use activates both rescue groups and the relay. These routes test objective/input/navigation rather than claiming six full manually played combat clears.

The browser driver captures twelve actual world/HUD/prompt/camera/reinforcement images at 844×390 and 667×375. Independent review of those native-size images is required. Emulated touch is not physical-phone or Safari acceptance, and no phone FPS claim follows from this suite.
