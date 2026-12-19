# SHIP-001 shared integration request

Department: Living Spaceship. Builder: `/root/ship_build_v030`.
Inspected integration base: `51e7d91a432f5b7194c267fa528401491193b3a2`; shipped game: v0.29, `e00df9cacd68fd302c9e5e99a06d8c5fa78e6578`.

Root approved these boundaries in the active work session. The coordinator performs the shared edits; this request does not grant the department a shared-file lease.

## Owned implementation

`features/spaceship/service-diagnostic.js` exposes `WC.shipServiceDiagnostic` in the assembled game and `createServiceDiagnostic` for pure tests. It owns one transient engineering-visit state machine and returns presentation data for the existing arm. It adds no input listener, gameplay/storage wrapper, collider, mesh, texture, reward or new station identity.

The fixed anchor is `drone-service-technician`, activity `service-diagnostic`, engineering room `service-alcove`, world position `(-286,-285)`, use radius 72, sight height 60, target collider `working-crew-0`. The proposed clear approach is `(-230,-285)` and still requires actual integrated route acceptance.

## Exact shared paths and smallest changes

1. `apply-spaceship.py`: insert the owned module before `spaceship-hub.js` and `ship-activity-adapter.js`. Keep the existing counted insertion and immutable original checksums.
2. `ship-activity-adapter.js`: extend its existing provider dispatch to include the diagnostic. Observe both providers before returning canonical contexts, so a transit/deck/training/rebuild reset cannot retain stale pose. Evaluate canonical priority once and require `kind === 'none'` before either provider offers an action. Pass the existing target-aware `canSee`, plus `player.grounded = WC.movement.grounded()` and explicit training state.
3. Reuse the existing pointer-intent wrapper. Diagnostic contexts deliberately use the existing `kind:'ship-activity'`, globally distinct `activityAnchorId:'drone-service-technician'`, `activityId:'service-diagnostic'` and per-provider `activityVisit`. Dispatch activation only to the provider owning the current anchor. Recheck the press/release anchor and visit; an old cargo/garden press cannot start this technician, and a technician press cannot act at a cargo/garden console or canonical station. The pure module rejects a stale or different anchor even if the caller supplies one directly.
4. `spaceship-hub.js`, `workingCrew()`: consume `visualState()` only while its `override` is true. Keep every existing primitive call and geometry bound. Use `elbow`, `end`, `clawSpan`, `gesture` and color fields instead of the idle sine values. The first claw endpoint is `end.x ± clawSpan`; its tip is `end.x ± clawSpan * .75`, at `end.y - 9`. Idle continues the original animation. No extra triangle or drawing primitive is needed.
5. `rpg-verify.js`: query-only `shipServiceDiagnostic()` snapshot and `shipServiceAnchor()` anchor are sufficient alongside current ship scene/placement/input helpers. A visibility query may reuse the shared adapter's target-aware `canSee`. These helpers stay behind the existing `verify` query. Register the focused browser verifier through `rpg-smoke.cjs`; root owns registration and release artifacts.

No `game-input.js`, camera, movement-profile, save schema or immutable `build-parts` edits are needed for this ticket.

## Module contract

Input state is the existing ship activity view: active, deck, worldId, player `{x,y,grounded,jumpHeight,flight,carry}`, canonical, paused, hidden, portrait, suspended, training, transit and `canSee(anchor)`. `worldId` is required; missing identity fails closed.

- `anchor()` returns a frozen descriptor, including the frozen proposed approach.
- `observe(view)` synchronously invalidates any old visit when engineering/world/transit/training membership changes. Call it even when a canonical action owns the context and before activity visual output.
- `context(view)` returns null or an ordinary ship-activity context. Only idle is available. Running/complete can show nearby progress/ready text without an enabled Use button.
- `activate(view, expectedContext)` rechecks all start eligibility. One accepted call enters running and returns `{handled,accepted,message,event}`. Duplicates cannot restart it.
- `update(dt,view)` freezes during suspension, cancels only a running cycle beyond 140 units and completes once at three simulation seconds. Incoming ticks are clamped to 0–0.1 seconds; numerical completion tolerance is at most 1e-9 seconds. It returns a message/event only on cancellation/completion.
- `labels(view)` returns one optional nearby label, routed through the existing label collision/placement system.
- `visualState()` returns the same object and endpoint arrays every call. Treat them as read-only. Running motion uses only the service simulation elapsed time; pause retains the same pose. Complete parks the arm instead of looping.
- `snapshot()` returns isolated copies for verification. `reset(reason)` invalidates press identity and clears transient state. Reload creates a fresh idle instance.

The module's endpoint envelope, including the largest existing joint radius, remains inside the authored repair-arm solid: X -303..-237, Y 0..110, Z -182..-128. Actual integrated stream-byte/draw-call and rendered checks remain required; numeric bounds do not replace those checks.

## Lifecycle, compatibility and evidence

Grounding is a start condition only. Ordinary jump/flight/attack after starting does not cancel service while the player stays in range. A completed diagnostic survives walking away and returning in the same uninterrupted engineering visit. Paused roster/hero changes preserve that visit unless a canonical transition rebuilds or leaves it.

No campaign, mastery, discovery, checkpoint, selected-deck or settings key is written by the module. All five canonical stations, eight gates, two lift links, twenty-five rooms and six existing v0.29 activity anchors remain authoritative.

Pure acceptance: `node tests/spaceship/service-diagnostic.test.cjs` checks 18 groups covering lifecycle, boundaries, grounded/range/sight/priority, stale identities, duplicate events, stable pose storage and conservative geometry. This is not an integrated input, actual render or production pass. The focused browser verifier and independent editor must supply those results against the combined candidate.
