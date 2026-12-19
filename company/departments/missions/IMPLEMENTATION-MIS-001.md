# MIS-001 implementation handoff

Builder: `/root/missions_build_v030`. Branch: `company/missions`. Base: `51e7d91a432f5b7194c267fa528401491193b3a2` (live v0.29 baseline). This handoff records one implemented increment; it does not change the reviewed brief, queue states or prior design-review hashes.

## Implemented

The Meridian task now has two persistent survivor groups, at the reviewed proposed coordinates `(440, 0)` and `(440, 285)`. Either order is supported. A shared resolver serves the prompt and execution and checks stage, phase, training, carry, unrescued ID, distance and line of sight. Optional intent keys include an objective generation and group ID, allowing the existing shared pointer pipeline to reject changed-target releases.

The pilot owns the whole stage 0/task branch, including an explicit Faultline car fallback. It cannot fall through into the old single-site rescue path. Carry/Throw remains first. The first rescue writes one complete checkpoint with the optional validated payload; the second invokes the existing `completeSite()` once. Old and malformed payloads recover safely, and valid 2/2 task checkpoints complete after the original restoration branches so the two-enemy wave is not duplicated.

The original opening budget of three enemies, two reinforcements, relay, Null Regent, final completion, rewards and unlocks remain on their canonical code paths. The mission modules never call reward or mastery APIs or write storage directly. In-session progress survives a failed checkpoint write through the existing in-memory checkpoint; the existing sticky failure flag remains authoritative for durable-save messaging.

Two original procedural civilian formations, distinct beacon colors, a transfer medical case, SAFE labels and smaller completed minimap markers use existing renderer primitives. They add no collision solids or external assets. The `box()` primitive uses a bottom height; authored body, pole and medical-case heights were checked against that actual renderer signature.

## Owned changes

| Area | Files |
| --- | --- |
| Runtime state and engine hooks | `features/missions/meridian-rescue.js`, `features/missions/meridian-rescue-adapter.js` |
| Documentation | `features/missions/MERIDIAN_RESCUE.md`, this handoff |
| Exact integration requests | `company/requests/missions/MIS-001-hooks.json`, `MIS-001-integration.md` |
| Pure and canonical-engine tests | `tests/missions/meridian-rescue.test.cjs`, `campaign-harness.cjs`, `meridian-rescue-campaign.test.cjs` |
| Actual assembled-runtime fixtures and acceptance | `tests/missions/meridian-rescue-fixture.js`, `meridian-rescue-acceptance.cjs` |

All files are under manifest-owned prefixes. No immutable source, shared runtime, assembly, release workflow or reviewed brief/backlog file was edited. The coordinator approved the contract and owns the counted shared integration and existing pointer-guard extension.

## Observed local evidence

`node --test tests/missions/meridian-rescue.test.cjs tests/missions/meridian-rescue-campaign.test.cjs` passed **21 test groups**: nine pure-state groups and twelve source-derived canonical-engine VM groups. The latter execute the actual checkpoint loader, phase functions, original update path, actual seeded map, collision, sight, spawns, interactions and completion with the requested exact hooks. They cover both orders, idempotency, one-write partial saves, death/hub/reload, old/malformed/duplicate/2/2 resumes, failed writes, carry/car priority, stale/range/sight checks, no extra campaign award, and all six heroes' ground-grid connectivity to both groups, relay and boss.

Node syntax checks passed for the state module, engine adapter, query fixture and browser driver. `python company/studio.py validate --department missions` passed the existing reviewed package and queue metadata. This coordination result is not gameplay or production acceptance.

The local environment does not have a working Chromium executable. No browser route, fresh render, phone-performance or live-release success is claimed by this handoff.

## Candidate work supplied to Integration

The browser acceptance driver contains twelve actual ground-route runs: all six heroes with native keyboard and CDP touch, alternating the two rescue orders. It starts and advances the real Chapter 1 campaign. Existing `hurt()` resolves fixture enemies so navigation can continue; native Use frees each group and activates the relay. It verifies one transition and two reinforcements, reaches the boss on foot and completes through the canonical path. This is objective/input/navigation coverage, not a claim of twelve fully played combat clears.

The same driver checks native canceled/stale/changed-context/range/pause releases; real partial death/hub/reload behavior; explicit replay; Carry/Throw; blocked sight; checkpoint write failure; malformed and 2/2 reloads; and unchanged reward/control/discovery storage during rescue actions. It captures twelve 844×390 and 667×375 views of 0/2, 1/2, nearby prompts, both site rotations and reinforcements.

Integration must execute this combined candidate, resolve any browser findings, and obtain independent native-size visual review. Existing six-hero, 48-route, input, manual-camera, ship-render, save and publication gates remain mandatory. Emulation is not physical iPhone/Safari acceptance. Deployment and live status remain solely with Integration.

## Integrated preview corrections

Preview 3 (`83d5e09d55dcdb9d0b21d43822d39020e6292ddc`, run 50452430078) passed all twelve actual keyboard/touch ground routes, then rejected the query fixture's transfer pose: the common south-side offset `(440,340)` lies inside an existing campaign building. The fixture now keeps that preferred offset only where player clearance and line of sight pass; otherwise it uses the final point from the same ground route planner already exercised by native input. This preserves the first crossing's south-side obstruction test and leaves the campaign geometry and acceptance assertions unchanged.

The independent editor also identified that the native Use-release helper resumed simulation before releasing a paused contact. That helper no longer changes pause state. Explicit assertions require the game to stay paused before and after release, with only the native Resume button clearing the pause. These corrections need the full browser state/render rerun; the 21 pure/canonical-engine groups remain passing.
