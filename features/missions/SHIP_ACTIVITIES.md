# Ship activities implementation handoff

Owner: /root/ship_activities_v029, Missions worktree. Program: company/programs/ship-expansion.md.

## Implemented behavior

- Conservatory: three distinct controls must be set in order: flow, light, nutrients. A wrong or repeated control cannot advance the sequence. Correct steps update the plant/console visual state; completion occurs once per ship visit.
- Cargo foundry: start a moving alignment marker, then tap LOCK while it is in the green band. An early duplicate cannot instantly stop the challenge. A miss allows an explicit retry; success locks once and exposes a complete state for crane animation.
- Stellar lounge: each Use cycles the original display among binary stars, a ringed world and an ion nebula. The selected variant is passed to the orrery renderer.
- Ready-room crew: three short optional responses explain the new room activities. No modal interface, camera capture or movement lock is introduced.

All state is transient and local to this module. There are no storage calls, reward grants, player writes, campaign changes or mastery changes.

## Files

- features/missions/ship-activities.js
- tests/missions/ship-activities.test.cjs
- features/missions/SHIP_ACTIVITIES.md

The browser injection assigns WC.shipActivities. Node exposes createShipActivities for focused tests.

## Authoritative anchors

Art owns controls() and the matching collider descriptors. Configure the activity module from that registry after Art is configured. Do not duplicate the coordinates in the adapter.

| ID | Activity | Deck / room | Control | Target | Clear approach |
| --- | --- | --- | --- | --- | --- |
| greenhouse-flow | greenhouse | command / conservatory | flow | -930, 660 | -930, 600 |
| greenhouse-light | greenhouse | command / conservatory | light | -760, 660 | -760, 600 |
| greenhouse-nutrients | greenhouse | command / conservatory | nutrients | -590, 660 | -590, 600 |
| cargo-align | cargo | engineering / cargo-foundry | — | -890, 670 | -890, 610 |
| stellar-select | stellar | command / stellar-lounge | — | 680, 400 | 680, 340 |
| crew-ready | crew | operations / crew-ready-room | — | -850, -530 | -810, -490 |

Architecture and Art confirmed these anchors and approaches fit the intended layout. Their physical and rendered acceptance remains an integrated check.

Each anchor supplies id, activity, deck, room, x, y and optional radius. Greenhouse anchors also supply control. The module accepts colliderId or Art's solidId alias. Duplicate IDs, unknown activities/decks and invalid control names are rejected. configure() returns normalized anchors and is idempotent for an identical registry.

## Adapter state contract

Each call receives:

    {
      active,
      deck,
      worldId,
      player: { x, y, jumpHeight, flight, carry, grounded? },
      canonical: { kind, ... },
      paused,
      hidden,
      portrait,
      suspended?,
      transit,
      training?,
      canSee(anchor)
    }

Use the active ship camera geometry revision as worldId; a full ship snapshot is unnecessary. canSee must check the shared solids and exclude only the exact target collider. A missing sight function fails closed. Flight, height greater than 3, carrying, suspension, out-of-range positions and canonical contexts other than kind:none cannot activate an activity.

### Calls

- context(state): returns null or a normal available context with kind:ship-activity, activityId, anchorId, activityAnchorId and activityVisit. The context has short label/prompt/targetName strings.
- activate(state, expectedContext?): rechecks current eligibility. The optional expected context additionally rejects a stale anchor or visit. Returns handled, accepted, message, event, anchorId, activityId, visitId and revision. Forward a nonempty message through the existing say() function.
- update(dt, state): pass normal simulation ticks. Each call clamps elapsed time to 0–0.1 seconds, preventing a large resume delta from skipping the timing challenge. Paused/hidden/portrait/suspended time does not count. The return is null or a cargo-cancelled event/message.
- reset(reason): clears transient state. Active state also resets when deck, world revision, ship/training/transit status changes.
- labels(state): at most three nearby unobstructed labels, with text, x, y, height:110 and color. Here y is the 2D ship-plan Z coordinate.
- snapshot(): isolated state/anchor copies and event counters for query-gated QA.
- visualState(): isolated greenhouse, cargo, stellar and crew state for Art.

Root owns assembly, existing context/interact/update adapters and verification hooks. Architecture owns ship geometry integration; Art consumes visualState(). Neither this module nor the activities editor should add a second global interaction wrapper.

## Visual state

Greenhouse exposes phase, progress, activeControl, completed, feedback and pulse. Feedback strings retain the last action; pulse is the transient intensity and returns to zero. Cargo exposes phase, cursor, targetMin:0.34, targetMax:0.66, elapsed, attempts, completed, feedback and pulse. Its marker uses a deterministic triangular sweep at 0.55 units per simulation second. Stellar exposes variant 0–2, target and selection count.

Completed greenhouse and cargo states survive walking away and returning during the same deck/world visit. A running cargo attempt cancels beyond 150 units from its console. Changing decks or rebuilding/leaving the ship clears these optional activities; they are not a second persistent progression system.

## Verification completed

Command:

    node tests/missions/ship-activities.test.cjs

Twelve focused groups passed: anchor validation/collider normalization; greenhouse order and duplicate protection; cargo miss/retry/exactly-once success; suspension; canonical/air/carry/range/sight priority; release-time and stale-context revalidation; cargo cancellation; visit transitions; three stellar variants; crew responses; idempotent configuration/isolated snapshots; and immutable supplied player/progression state.

Syntax check and Missions ownership check also passed. No shared file, original build part or save format was changed. Nothing was committed by this agent.

## Remaining integrated acceptance

The checks above are pure state and adapter tests. They do not establish touch event delivery, physical routes, room-camera framing, visible machinery/plant response or native-size legibility. Root and independent editors must use the actual assembled candidate for those checks, then retain existing candidate and live release gates.
