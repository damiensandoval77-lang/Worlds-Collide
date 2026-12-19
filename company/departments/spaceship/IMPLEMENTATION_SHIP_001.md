# SHIP-001 implementation handoff

Builder: `/root/ship_build_v030`. Base: `51e7d91a432f5b7194c267fa528401491193b3a2` (the verified v0.29 game plus release documentation).

## Delivered owned files

- `features/spaceship/service-diagnostic.js`: one transient crew-led diagnostic, fixed existing technician anchor, one start, a three-second simulation cycle, cancellation/retry, same-visit completion, transition resets and stable arm-pose data.
- `tests/spaceship/service-diagnostic.test.cjs`: 18 focused pure groups.
- `tests/spaceship/service-diagnostic-acceptance.cjs`: native desktop/touch input and actual-render acceptance for the coordinator's integrated build. It also has a baseline-only capture mode for the unchanged v0.29 arm.
- `company/requests/spaceship/service-diagnostic-v030.md`: exact shared-hook request and provider/visual/lifecycle contract.

No existing runtime/shared file, original build part, department brief/backlog review hash, save schema, reward, collider or asset changed in this department branch. Root is implementing the shared adapters separately.

## Player behavior

In the existing Engineering drone service bay, approach the technician and use DIAGNOSE. The arm performs one deliberate bounded check, with nearby progress and a brief completion response. Movement, jump, attacks and manual camera remain available. A normal pause or portrait suspension freezes the diagnostic; leaving the technician's 140-unit running radius cancels it and requires a fresh eligible Use. Completed service stays ready for the current uninterrupted engineering visit. Deck/scene/training/transit/rebuild/reload reset it.

The existing technician is at (-286,-285); interaction radius is 72. Grounding and unobstructed sight are start requirements. `working-crew-0` alone is excluded from the sight ray, so the target cannot block its own interaction while other solids remain authoritative. The approach (-230,-285) has passed native walking for all six heroes on desktop in the coordinator's first preview. Complete desktop/touch acceptance is still pending.

The activity creates no campaign objective or reward. It writes no storage and does not change canonical station, gate, elevator or existing expansion-activity identities. Its in-world service lines describe only the local diagnostic and make no campaign-canon claim.

## Results actually observed

- `node tests/spaceship/service-diagnostic.test.cjs`: **18/18 passed**. Cases cover exact 3-second completion at 30/60/120 Hz, numerical tolerance, oversized/invalid ticks, all suspension flags, canonical priority, 72/140-unit boundaries, target-aware sight contract, press/release identity changes, all visit resets, roster/hero continuity, once-only lifecycle events, immutable caller state and bounded arm coordinates.
- `node --check features/spaceship/service-diagnostic.js`: passed.
- `node --check tests/spaceship/service-diagnostic-acceptance.cjs`: passed.
- `python assemble-game.py`: assembled the unchanged v0.29 baseline successfully in this worktree. The new module is not active in that baseline because shared integration belongs to root.
- A single attempt to launch baseline capture through `/usr/bin/chromium` failed before creating a browser. That path is a wrapper whose `/usr/lib/chromium/chromium` binary is absent. No further local launch was attempted. Integrated browser runs belong to the coordinator's Actions workflow; this worktree has no local browser pass.

The pure endpoint test samples the three-second arm cycle and includes existing limb/joint/claw radii against the unchanged service-arm solid, X -303..-237 / Y 0..110 / Z -182..-128. It confirms stable pose object/array identity and a deliberate 12-unit elbow-height excursion. Actual integrated geometry/resource and visual checks remain mandatory.

## Acceptance correction after the first previews

The coordinator reported preview `50450896815` passing six desktop approaches and one exactly three-second cycle, including unchanged render-resource and save comparisons. Its touch baseline setup failed on an unconditional cancel with no active touch, and the candidate failed a portrait assertion before the canvas resize had completed. The coordinator's pending harness corrections are retained here: CDP changed-contact lists, cancellation only for tracked contacts, and waits for the actual canvas orientation.

The coordinator reported preview `50451578533` passing baseline captures on all three layouts. Its candidate used an earlier copied walk-away route to X -140, which collided with `spare-components`. This branch retains the previously corrected real walking route (-230,-285) → (-170,-285) → (-170,-190), returning in reverse. The strengthened check records the actual cancellation tick, distance and event counts, and requires cancellation before three simulation seconds with zero completions. The duration and collision requirements are unchanged.

I independently inspected the first preview's `service-desktop-idle.png` and `service-desktop-manual-orbit.png`: both show the technician and northern wall while the service arm is behind the camera. Those images do **not** establish visible arm motion. This correction therefore:

- Preserves an ordinary `approach` screenshot, then frames the existing arm through trusted mouse/touch drag input before both baseline and candidate timed captures. The player stays at the same approach and no simulation time passes while framing. No runtime camera override, geometry movement or scene substitute is used.
- Uses a side view selected from the unchanged collision-camera solver and source geometry: target the actual service-arm center with a -0.7-radian yaw offset and pitch 0.6. This is only a requested native-input view, not a claimed browser result. The second manual view uses -0.8 and 0.5.
- Independently projects the full unchanged arm bounds, checks finite sight rays to its joint and limb centers against other solids, and rejects hero or UI coverage of those points. The real framebuffer is sampled in the projected arm region. Candidate running poses must produce visible pixel differences inside the projected limb/joint mask; baseline idle changes are recorded separately.
- Saves full images and raw arm-region crops for independent editorial inspection at idle, start, 0.75, 1.5, 2.25, complete, and a second manual view. Matched timed frames must keep the same projected crop.
- Adds the coordinator-approved idle prompt `DRAG TO VIEW ARM · DIAGNOSE` with a source-level expectation, because the observed default approach faces away from the arm. The player retains complete camera control.

After these corrections, the pure suite again passed 18/18 and the focused verifier passed syntax and whitespace checks. **The corrected arm framing, pixel thresholds, native cancellation tick, and remaining candidate lifecycle/input checks still require an actual Actions run and independent visual review.** No production approval or publication is implied by this correction.

## Integrated verifier coverage and invocation

Run from the combined candidate, using its normal assembled-game server:

```sh
node tests/spaceship/service-diagnostic-acceptance.cjs
```

Or register the exported verifier from `rpg-smoke.cjs` with `{browser, url, prefix, report, pass}`. `GAME_URL` selects an external served build; `QA_PREFIX` names evidence. Output is under `_qa/service-diagnostic/`, which must be included in candidate and live artifacts.

For matched v0.29 reference frames, run the same script against the unchanged baseline:

```sh
SERVICE_BASELINE_ONLY=1 QA_PREFIX=v029-baseline node tests/spaceship/service-diagnostic-acceptance.cjs
```

The complete verifier covers all six heroes' final ground approaches on desktop, 844×390 and 667×375 touch layouts, ordinary and manual-camera views, idle/start/mid/complete/cancel captures, unchanged stream bytes/draw calls, activity-only save comparisons, actual pause and portrait suspension, cancellation/restart, native cancelled/outside/airborne releases, simultaneous movement and look, old-provider presses, scene/visit resets and reload. It observes native events; it does not call the activity's activate function to manufacture a successful input result.

## Required independent acceptance

An independent editor must inspect the actual matched baseline/candidate screenshots and motion frames, including readable progress and complete state, arm travel, hero visibility and unobstructed approaches. Root retains the existing whole-game candidate, ship/camera, six-hero, campaign/save/input and public-byte/live checks. Emulated touch and software-renderer timings cannot certify physical iPhone/Safari behavior or phone FPS.

Authoring and pure tests are complete. Integrated native-input/rendered acceptance and release status must be filled from observed candidate results by the coordinator and independent editor.
