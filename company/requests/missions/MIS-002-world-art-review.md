# MIS-002 independent World Art / UI scope review

## Decision and binding

**Approve a bounded display design, subject to the state and integration requirements below.** Readability, timing comfort and rendered quality remain unapproved. Reviewer: `/root/art_build_v030`, independently of proposal author `/root/missions_build_v030`, 2026-12-19.

Reviewed corrected proposal SHA-256 `08000da906589e6161f5e8785d8ff7575a97695a961d454669771aa410d82822` and both separate reviews, including their focused corrected-proposal acknowledgements. Their current full-file digests are Enemies/Combat `e57d4730f2f896b90e8fdc12440907e00071b4fb392c08bec7f3b40c4257a67b` and Missions/Progression `c598182ee181a5d36679b6f325de3d53ff64f2fd38848fefae675c78de934de7`; the proposal's earlier review hashes identify their preserved historical text.

Inspected actual HUD/context/input functions, assembled device/telegraph rendering and keyed release validation. Source fingerprints:

| Source | SHA-256 |
| --- | --- |
| `game-input.js` | `8a332a9a80a2968661b34b79566374bc9faa2cb6bf85bffbb42000c87577c2b7` |
| `rpg-ui.js` | `4fd5ff38ae46ea50bd63abe258ce079bc69a217de5f79f4c0ea40b29596c81af` |
| `ship-activity-adapter.js` | `89dd9f1157f79e7f1d0fdebf4224cb146f3c99e7df43427e8a205d0b28ed4fcf` |
| Assembled `_site/index.html` | `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842` |

## Allowed display boundary

Limit presentation to the stage-1 device encounter: existing `#objective` text, existing task target-label content through `labelAt()`, existing context-driven `#prompt`/Use text, and **one reusable, noninteractive progress meter within the existing status panel**, adjacent to the objective. Keep it outside the objective text node that `wcDrawStatus()` rewrites. Integration must agree the narrow insertion/update hooks; these are proposed boundaries, not existing APIs.

Reuse that meter: labeled remaining opening during finite OPEN, then labeled accumulated decode progress during an accepted attempt. Hide it in other states and indefinite combat-first availability. Give it an accessible name/value; update semantic status without repeatedly announcing every tick. Preserve panel readability without relocating controls or concealing health, energy, mastery or buffs.

Replace the existing device-label text rather than adding another floating label. Distinguish LOCKED/OPEN with explicit words and a bounded rectangular meter/track, not color alone. Existing device mesh, ground hoop, materials, lighting, minimap, assets, control positions, hit targets and camera remain unchanged. No extra world-space progress ring or fullscreen effect is approved.

## State and warning priority

Presentation must consume the same authoritative generation, opening state/deadline, accepted decode elapsed time and `canStart` decision as gameplay. It cannot infer OPEN from enemy count, wall-clock time, animation, or the two-second fallback alone. Keep LOCKED through the actual intent termination and full required gap. Preserve the real red-orange enemy warning hoops (`#ff6350`) and their full tells; device information must not cover, recolor or mimic those attack areas.

**OPEN does not mean a fresh tap remains valid throughout its three seconds.** Below 1.6 seconds remaining, with no accepted decode, stop advertising “tap USE”; explain the closing/non-startable interval through concise Missions-approved copy, while accurately retaining the attack-admission state. Do not round a timer into apparent eligibility or buffer a late tap. Retain Throw priority and the approved vehicle fallback; during decoding no new Grab is offered.

An accepted decode owns the meter until completion or valid cancellation. The final kill must not replace/reset that progress with indefinite OPEN, and range/sight invalidation or death must win before completion appears. Freeze display progress with simulation pause. Clear encounter-owned presentation on invalidation; emit interruption/disarm messages once, without overwriting newer global feedback or claiming saving succeeded.

## Source-specific integration blockers

1. **Legacy availability remains unconditional near a task.** `WC.contextInteraction()` currently offers Use at `<85`, and the legacy device branch starts `siteHold` directly. The reviewed state resolver must own the entire pilot branch in both context and execution. Styling alone cannot implement locked or late availability. Preserve the existing pointer owner and `intentKey` release guard.
2. **HUD caching can lag a signal boundary.** `wcDrawStatus()` waits up to 0.08 simulation seconds with no signal state in its cache key; `WC.updateHUD()` throttles controls for 100 milliseconds. Require immediate state/eligibility invalidation at OPEN, the fresh-start threshold, decode and reset transitions. Retain bounded updates; do not add an independent timer or globally remove throttling.
3. **World labels are optional.** `labelAt()` clips, avoids the hero/other labels and caps visible labels at two. It does not reserve space around enemy telegraphs. Keep these limits and retain essential state in the objective/meter when the device label is absent. Any proposed warning-overlap remedy outside this display boundary needs a separate Integration decision.

## Required rendered evidence and limits

At **844×390, 667×375 and 1100×650**, independently inspect full-frame real stage-1 sequences from ordinary route arrivals and a player-controlled alternate camera: warning, resolution/gap, OPEN, threshold crossing, accepted decode, interruption/retry and remaining combat. Show all six heroes with active enemies and normal defenses; retain combat-first, final-kill-during-decode, pause/resume, stale release and simultaneous movement/camera input cases.

Record matched source, simulation times, camera/player state and authoritative eligibility beside captures. Inspect text wrapping, meter direction/meaning, hidden labels, warning visibility, hero and unchanged thumb controls together at native size. Stills and crops cannot replace motion or full views. Preserve existing release regressions; emulated touch is not physical iPhone/Safari evidence.

Only this review was written. No runtime/test/backlog/release changes, browser captures or visual pass are claimed. MIS-002 remains future queued work; this review adds no gate to v0.30 deployment.
