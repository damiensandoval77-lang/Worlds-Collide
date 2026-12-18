# Living Spaceship department

## Mandate and current status

Make Zenith Station rewarding to inhabit: purposeful rooms, readable crew activity and optional interactions that make the ship feel occupied. This department owns ship activity design in its future modules, with integration coordinating shared code.

This is a source audit and queue against **v0.28, commit `1cad1b651adb1bdbdae782dbddad8e006aa5b023`**. The tickets are proposed increments. This setup package delivers no gameplay change or fresh visual acceptance. An independent editor reviews the package; later implementation requires its own editor and release evidence.

- Branch: `company/spaceship`
- Lead: `/root/spaceship_lead`; editor: `/root/spaceship_editor`
- Exclusive future paths: `features/spaceship/**`, `tests/spaceship/**`, `company/departments/spaceship/**`, `company/requests/spaceship/**`.
- Existing source and release files remain shared. Reading them grants no edit ownership. Request exact integration changes or a narrow coordinator lease. Never edit `build-parts/**`.

## Existing implementation

| Source | Already implemented | Consequence |
| --- | --- | --- |
| `spaceship-hub.js`: `deckSpecs`, `buildPlan()`, `stationLayout()`, `contains()`, `roomAt()` | Three enclosed decks; 19 zones classified as rooms, including lift banks; connected halls, openings and an authoritative floor union. | Do not present another three-deck rebuild as new work. Room purpose is the next concern. |
| `spaceship-hub.js`: `commonsFeatures`, `addFurniture()`, `addSolid()`, the three deck furnishing functions | Beds, medical furniture, consoles, seating, galley, workbench, reactor, shuttles and cargo fill distinct pockets. Substantial furniture shares conservative player/camera bounds. | More furniture alone is not progress. Preserve useful floor area. |
| `spaceship-hub.js`: `crew()`, `workingCrew()`, wrapped `wcDrawHubConsoles()` | Decorative crew plus two working crew per deck with bounded hand gestures; an animated engineering repair arm and floating dispatch marker. | The ship already contains people and animation. The next gap is responsive activity. |
| `spaceship-hub.js`: `canonicalStations`, `stationActive()`, `visibleStations()`; `build-parts/part-013.txt`: `hubSites`, `useStation()` | Five canonical stations: roster, training, medical, briefing and observation. First discovery grants three fragments. Observation retains its first-chapter requirement. | New crew must not enter the station/claim ledger or mint repeat rewards. Read immutable source; integrate through supported layers. |
| `spaceship-hub.js`: `lifts()`, `liftPrompt()`, `useLift()`, `update()` wrapper | Two lift links, explicit Use, 1.3-second transit, held-input clearing and deck persistence under `wcZenithDeckV1`. | Preserve lift priority, arrival and input protections. |
| `game-input.js`: `WC.contextInteraction()`, `wcPerformAction()`, `interactBtn`; ship context/interaction wrappers | Use resolves carry, training cargo, stations, objectives, gates and heavy props; the ship adds lifts. Touch Use acts on owned release with cancellation handling. | Reuse this contract, without a second button or competing pointer listener. |
| `ship-atmosphere.js`: `WC.cameraControl`, `wcMakeInteriorCamera()`; ship `cameraGeometry()` API | Manual orbit/recenter, adaptive framing, collision sweeps and containment. | Room activity must work under the player's chosen camera. Do not turn the camera or freeze movement to stage a scene. |
| `apply-spaceship.py` | Count-checked integration preserves identities and updates labels/radar. | Preserve exact-count assertions and immutable original parts. |

The source establishes a specific gap: `workingCrew()` varies poses with time but has no player response, activity lifecycle or interaction target. The engineering arm already moves but cannot be asked to perform a service task. This is not a claim that every present room or camera view looks good; that needs actual rendered comparison.

## First playable increment: SHIP-001

**Activate one optional crew-led diagnostic in the existing drone service bay.** Walk to the technician, tap Use, see a recognizable three-second diagnostic and receive completion feedback. The room gains a purpose without a quest gate, compulsory interruption or reward loop.

### Proposed activity contract

Use engineering `service-alcove`, the existing technician at `(-286, -285)` and repair arm at `(-270, -155)`. Approach `(-230, -285)` is source-informed, not yet route-tested. Prove ground reachability and camera readability for all six heroes. Keep geometry and collision unchanged for this slice.

An owned module under `features/spaceship/` holds in-memory `idle → running → complete` state. Starting requires active engineering hub, no transit, no carry, `WC.movement.grounded()`, distance at most 72 units from the technician and an unobstructed reachable approach. Offer the activity only when the existing resolver returns `kind:'none'`; `available:false` alone is insufficient because locked stations, locked gates and transit already own their feedback. Existing lift, station, carried-object, gate and mission results remain authoritative. Revalidate this eligibility at the accepted keyboard/accessibility activation or pointer release; a prompt or pointer-down snapshot is not permission to start after the player moves away or becomes airborne.

The technician has the existing `working-crew-0` collider. Do not blindly call the original `lineClear()` to the actor center: its samples can hit that target's own solid. Integration must define a sight test ending just before the target surface or excluding only that target collider; every other bulkhead and piece of furniture still blocks it. The player's collision stays unchanged. Prove both the proposed clear approach and a genuinely obstructed approach before accepting a trigger position.

One accepted Use activation starts it. Holding, repeat events and compatibility clicks cannot restart it. The player keeps movement, jump, attacks and manual camera; no thumb remains on Use. Grounding is a start condition only. It completes once on the first simulation step reaching three elapsed seconds; record the sampling tolerance and do not complete early beyond numerical tolerance. No wall-clock timer drives the activity.

| Current state / event | Required result |
| --- | --- |
| Idle / eligible accepted Use | Running, elapsed zero; exactly one start response. |
| Running / ordinary pause, hidden-page pause or portrait suspension | Freeze elapsed time and pose; resume the same cycle when normal simulation resumes. |
| Running / planar distance from technician becomes greater than 140 | Cancel to idle with elapsed zero; returning requires a fresh eligible Use. Exactly 140 remains in range. |
| Running / three simulation seconds reached | Complete once, with one completion response; no further timing or Use restarts. |
| Complete / walk away and return on the same engineering visit | Remain complete. Do not show another available diagnostic action or loop the animation. |
| Any state / lift transit begins, deck or hub is left, training begins, or hub is rebuilt | Reset to idle and remove activity-owned prompt/pose before further activity output. Returning starts a new visit. |
| Reload | Idle; no activity storage exists. |

A roster modal alone freezes the cycle like any pause. A canonical hero switch in the same hub world does not create a new visit; its normal save/HP effects remain valid. If that action also enters training or rebuilds the hub, the reset rule applies. A visit means the same uninterrupted engineering hub instance, not merely remaining inside the 140-unit running radius. No background completion occurs while paused, suspended or outside that instance.

The diagnostic motion must differ visibly from the existing idle sine wave. Art and integration choose a restrained motion/indicator using existing geometry. Verify animated vertices remain inside the conservative arm volume. If larger bounds are needed, revise the slice through integration. Use existing status/in-world conventions; no blocking modal.

Proposed subtitle-length local service lines, subject to editor tone review:

- Start: “Running the arm diagnostic. Keep this bay clear.”
- Complete: “Travel locks checked. The arm is ready.”
- Cancel: “Diagnostic cancelled. Tap Use to restart.”

These are proposals, not established story canon or new campaign facts.

### State/reward boundary

SHIP-001 writes no storage. Preserve `worlds-collide-v1`, mastery through `WC.storageKey`, `worlds-collide-v10-station-discoveries`, `worlds-collide-v9-checkpoint`, selected deck and control settings. The activity adds no changes to hero, HP, energy, fragments, XP, ranks, loadouts, unlocks or checkpoints. Compare against an equal-time baseline receiving the same canonical input sequence. Normal regeneration and separately requested movement, jump/flight, combat, hero switch, station, lift or mission actions retain their existing effects; they are not effects of the diagnostic. Do not add a sixth `hubSites` entry, append to `hubClaims`, invoke `useStation()` for the technician or award currency/XP.

### Required feature acceptance

1. Each hero reaches a valid approach on foot. Test trusted keyboard, keyboard/accessibility button activation and touch Use, a second thumb holding movement, camera drag ownership, cancelled/outside releases and duplicate compatibility clicks. Exactly one accepted start occurs. Release after moving outside 72 units or becoming airborne must not start it. Locked and active canonical contexts keep their own prompt/action. Test the target's own collider separately from a real obstruction.
2. Observe start, pre-completion and three-second completion, with recorded simulation-step tolerance and exactly one completion event. Pause/portrait/hidden-page suspension freezes state. Running departure beyond 140 cancels, complete departure/re-entry on the same visit stays complete, and deck/hub/training/mission/reload/rebuild follow the table. A roster pause/same-world hero switch cannot duplicate a start or completion. No orphan prompts or animations remain.
3. Compare campaign, mastery, discoveries, checkpoint and settings before/after every path and against the same baseline transition/input sequence. Check fragments/XP, HP/energy, hero, ranks and loadout with an equal-time control; allow only normal regeneration and the existing effects of separately requested canonical actions. Existing station actions work; five stations and eight gates remain canonical.
4. Capture matched baseline/candidate views and motion at **844×390 and 667×375**, plus desktop: approach, idle, start, mid-cycle, complete, cancel and manual orbit. Independent editor examines native-size images for legible action, hero silhouette, occlusion and uncluttered Use placement.
5. Prove animated geometry stays inside existing bounds and off walking routes. Measure actual room `streamBytes` and draw calls; this slice should add no mesh, texture or draw-call growth. Do not assume mission static-cache coverage applies to the ship.
6. Retain complete ship, camera/input, six-hero and campaign candidate gates. Counts alone cannot replace the new rendered review. Existing release/public-build verification precedes `live` status.

These are future requirements, not results from this package. Chromium touch emulation is not physical iPhone/Safari acceptance; SwiftShader timing is not phone FPS.

## Later queue

| Ticket | Purpose | Boundary |
| --- | --- | --- |
| SHIP-002 | Two existing crew roles react to one verified campaign milestone through optional responses and bounded work/idle changes. | Missions owns canon; Progression approves authoritative read-only state. No second mission/save model. |
| SHIP-003 | One additional room receives a coherent optional use-and-observe loop after SHIP-001 playtest evidence. Operations galley is the proposed candidate. | Independently approve its exact activity brief; World Art reviews dressing. Geometry changes require route/camera revalidation. |
| SHIP-004 | Audit all accepted activity together for interruption, persistence, density and access. | Depends on accepted slices and integration's shared interaction contract. No indiscriminate NPC expansion. |

## Collaboration and integration

**Integration:** provide a count-checked assembly insertion for the owned module; narrow context/interact/update/draw consumers in `spaceship-hub.js`; and query-gated observations in `rpg-verify.js`. Existing files are shared even when named for the ship. SHIP-001 does not require changes to `game-input.js` pointer handling or `ship-atmosphere.js`. Record exact hooks/lifecycle before construction.

**World Art:** jointly review motion and state indicators in actual renders. Art owns material choices; Spaceship owns activity state/spatial intent. Do not patch the same mesh functions concurrently. Later dressing must keep player/camera collision bounds consistent.

**Missions and Progression:** both leads confirmed no overlap with the no-reward diagnostic. Missions owns campaign objectives/checkpoints and supplies future milestone text. Progression confirms canonical first station claims remain unchanged; future reactions read `save.completed`/`save.unlocked` and never invoke `finish()`, `gainXP()`, `useStation()` or `persist()` as presentation effects. Transient diagnostic state resets on hub rebuild/load and must not be represented as durable progress.

**Combat and Enemies:** the hub remains safe. No enemies, damage or balance change belongs here. Preserve mobility, collision, cargo and abilities.

## Builder/editor handoff

Select only the highest ready ticket. The lead supplies baseline, exact owned files, shared-change request, contract, risks and evidence plan. The builder hands over a bounded commit, before/after account, meaningful test results, actual screenshot/motion artifacts, resource measurements and unresolved issues. A separate editor reproduces the sequence and records findings against that commit or exact hashes. Authors do not approve themselves.

Reject work that only renames the idle animation, blocks walking/camera, collides, intercepts other actions, weakens assertions or creates a reward farm. Integration serializes shared edits, reconciles the reviewed module, runs candidate acceptance and controls publication. `ready` describes a prepared bounded proposal; `live` requires deployed commit and public evidence.

## Source evidence and limits

The audit inspected the sources above, `rpg-verify.js` (`wcShipSnapshot`, `wcShipReachability`), `spaceship-verify.cjs` (18 hero/deck route graphs, real input routes, station actions, lifts/save checks) and `ship-visual-smoke.cjs` (actual views and camera motion). Existing touch preview uses 844×390; 667×375 is an additional requirement for this activity. Related regression entry points include `ship-input-verify.cjs`, `cargo-prompt-verify.cjs`, `manual-camera-verify.cjs` and `.github/workflows/pages.yml`. No new gameplay candidate, screenshots or performance result was created in this setup audit.
