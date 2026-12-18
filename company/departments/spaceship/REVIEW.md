# Independent Living Spaceship package review

- Reviewer: /root/spaceship_editor
- Author: /root/spaceship_lead
- Baseline: 1cad1b651adb1bdbdae782dbddad8e006aa5b023 (v0.28)
- Decision: approved for building the bounded scope, after the corrections below.
- Scope: BRIEF.md and backlog.json only. This is not implementation, visual-quality or live-game approval.

## Independent source checks

Inspected spaceship-hub.js: deckSpecs, commonsFeatures, canonicalStations, stationLayout(), addSolid(), workingCrew(), liftPrompt(), useLift(), the context/interact/update wrappers and the three furnishing functions. The package's three decks, 19 room zones, two working crew per deck, existing service technician/arm coordinates, five station identities and eight gates are consistent with source.

Inspected game-input.js: WC.contextInteraction(), wcPerformAction(), the Use pointer handlers, wcKeyboardClick() and loop(). The existing control accepts pointer Use on release, preserves keyboard/accessibility activation and re-evaluates context. Locked stations/gates and transit return unavailable contexts that still own their feedback. Pause, hidden-page pause and portrait suspension do not advance normal simulation.

Inspected hero-movement.js grounded(), the training/hub/hero-switch wrappers; rpg-combat.js switchHero(); and immutable build-parts/part-013.txt lineClear(), useStation(), update(), hub() and start(). Existing canonical actions may change energy, HP, hero selection or storage independently of an optional activity.

Inspected rpg-verify.js ship snapshots and reachability, spaceship-verify.cjs route/station/lift checks, ship-visual-smoke.cjs viewport coverage and game-performance.js stream/draw counters. These existing checks do not validate the proposed diagnostic's lifecycle or prove the proposed approach is usable.

## Findings and corrections

| Severity | Finding | Correction |
| --- | --- | --- |
| Medium | “No higher-priority action” could be implemented as available=false and replace a locked/transit prompt. | Require kind:none and recheck the current context, grounded state and 72-unit range at accepted activation/release. Include movement/airborne-between-down-and-up cases. |
| Medium | The target technician already has a solid collider. An ordinary lineClear() to its center can hit that same solid, preventing the proposed interaction. | Require an integration-owned sight contract that stops before or ignores only the target collider. Preserve player collision and every other obstruction; test a clear and an actually obstructed approach. |
| Medium | Distance cancellation, “completion for that visit” and “no repeat loop” did not precisely agree. | Add a state/event table: >140 cancels only running; complete remains complete on same-visit walk-away/return; transit/deck/hub/training/rebuild reset; reload starts idle. Define visit as the same uninterrupted engineering hub instance. |
| Low | Pause, completion boundary and cancellation wording left room for wall-clock completion or a false promise to resume cancelled work. | Use simulation elapsed time and a recorded threshold tolerance, one completion event, freeze on simulation suspension, and explicit “cancelled / Tap Use to restart” text. |
| Medium | The invariant test allowed normal regeneration and lift/mission effects, but the feature also promises continued jump/flight/combat and allows canonical hero selection. | Compare identical timed canonical input sequences; exclude all independently requested canonical effects from diagnostic mutations. Preserve strict no activity-originated reward/storage writes. |
| Low | Hero selection in a paused roster could be mistaken for either a new visit or unpaused progression. | Specify pause freezing and same-world hero-switch continuity; training or hub rebuild still resets. Require no duplicate lifecycle event. |

All corrections were made only in the department brief and matching first-ticket scope/acceptance. The other three tickets remain queued. No new canon, reward, state schema, control listener, collider or runtime API was introduced.

## Remaining implementation requirements

The service approach at (-230, -285) is still a proposed placement. A builder must demonstrate ground reachability, sight eligibility and camera/readability for all six heroes before accepting it. The target-aware sight interface is proposed integration work, not an existing API.

Integration must supply the leased assembly/context/update/interact/draw and query-gated observation hooks. World Art must review actual bounded arm motion and state treatment. The feature still needs native-size baseline/candidate renders and motion at 844×390, 667×375 and desktop; measured ship resource checks; negative input/lifecycle/save cases; and all required candidate and publication gates.

No fresh browser, gameplay, physical-device, FPS or rendered-quality result is claimed. The edit did not touch runtime, shared source, workflow, immutable original parts or assets.

## Validation

The machine-readable review records SHA256 hashes of the final exact brief and backlog. The department validation checks source paths, ticket schema/states and independent review identity/hashes. Package whitespace was checked separately. The approval applies only to the reviewed package; later changes require another review.
