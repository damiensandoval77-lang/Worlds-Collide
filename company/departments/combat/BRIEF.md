# Combat & Animation department

## Status and mandate

Branch: `company/combat`. Baseline: `1cad1b651adb1bdbdae782dbddad8e006aa5b023` (v0.28). This setup pass adds department documents only. The proposed increments below are not implemented or published. Agent assignments are work-session assignments, not persistent background services.

Improve how the existing six heroes communicate anticipation, contact, recovery and defensive reactions while preserving v0.28 movement and independent touch controls. Combat owns player attack presentation and its focused verification. Enemies owns enemy decision making; World Art owns character mesh/material direction; the integration lead owns shared engine changes.

## Inspected baseline: avoid duplicate systems

These are inspected dependencies, not permission to edit shared files.

| Existing system | Source and functions | Department constraint |
| --- | --- | --- |
| Six kits, each with three-hit basics, three skills and an ultimate | `rpg-combat.js`: `kits`, `chainDamage`, `chainRange`, `chainTiming`, `chainWindup`, `basicAttack()`, `cast()`, `ultimate()` | Refine the existing attacks; no second combo engine. Preserve Faultline, Daybreak, Stormwright, Nightglass, Silkshift and Aegis and saved IDs. |
| Distinct windup/contact/recovery | `rpg-combat.js`: `basicAttack()`, `resolveSwing()`, `cancelSwing()`, `tick()` | Light/heavy contact already differs. Faultline's third basic has 0.16 seconds of windup, 0.64 seconds of action duration, 46 base damage and 120-unit range. |
| One-command buffer; queued skills outrank held basic attacks | `rpg-combat.js`: `getPending()`, `queueAction()`, `consumePending()`, `clearInput()`; `combat-feel-verify.cjs` | No second queue. Resource costs/cooldowns remain tied to execution; stale commands clear on pause, death, reset and switching. |
| Directional aiming and visual facing latch | `rpg-combat.js`: `visible()`, `movementIntent()`, `aimed()`, `face()`; `game-performance.js`: `rigDrawHero()` | `visible()` filters living targets by range/line of sight; `aimed()` scores with movement intent. Do not replace camera-relative mapping or add a target lock. |
| Dodge cancellation, guard and barrier reactions | `rpg-combat.js`: `WC.combat.cancelForDodge()`, `guardChanged()`, `damagePlayer` adapter; `identity-combat-verify.cjs` | Pre-contact cancellation already exists. Aegis has a 0.18-second perfect block and one-use counter; absorption already avoids ordinary HP-loss hurt feedback. |
| Hero-specific combat signatures | `rpg-combat.js`: `resolveSwing()`, `cast()`, `damagePlayer`; `identity-combat-verify.cjs` | Preserve grounded Fault Rupture under saved ID `faultstep`, Stormwright links, Nightglass's one-use opener, Silkshift pull with boss resistance, Daybreak aerial/solar interactions and Aegis counter. |
| Retained rig and blended animation | `portrait-mesh.js` retains the nineteen-bone rig; `game-performance.js`: `poseState()`, `sampleMotion()`, `rigAnimation()`, `rigPose()`, `rigDrawHero()` | State blending, displacement-based walking cadence, HP-loss hurt state, attack facing and Aegis shield brace already exist. Extend the retained rig. |
| Independent contacts and configurable controls | `game-input.js`: attack/guard pointer handlers, `wcPerformAction()`, `wcJumpPress()`, `wcJumpRelease()`, `wcClearControls()`, `joystick()`, `wcSteerJoystick()`; `hero-movement.js`: `profiles`, `rawInput()`; `control-settings.js` | Preserve speed profiles, 7% default radial deadzone, held-course camera mapping and separate movement/camera/attack/guard/jump contacts. No button placement changes. |
| Existing meaningful regressions | `combat-feel-verify.cjs`, `identity-combat-verify.cjs`, invoked by `rpg-smoke.cjs` | Preserve assertions for buffering, denials, directional dodge, facing, barrier feedback, stale commands, cadence, cancellation and hero signatures. |

This source audit is not a fresh full-suite run. Existing feedback already includes rings, particles, shake and `attack-start`, `attack-impact`, `attack-cancelled` events. Improve readability without stacking duplicate feedback on every action.

## Ownership

Exclusive department paths: `company/departments/combat/**` and `company/requests/combat/**`. Future runtime modules: `features/combat/**`. Future focused tests: `tests/combat/**`. Future runtime/test paths listed here are proposals, not files delivered in this setup pass.

| Future path | Responsibility |
| --- | --- |
| `features/combat/finisher-presentation.js` | Pure Faultline third-hit presentation sampler. |
| `features/combat/basic-poses.js` | Later per-hero basic pose profiles on the retained rig. |
| `features/combat/ability-cues.js` | Later bounded skill/ultimate presentation and cleanup. |
| `features/combat/defensive-reactions.js` | Later refinement of existing defensive presentation states. |
| `tests/combat/finisher-presentation-verify.cjs` | Deterministic and rendered COM-001 acceptance. |
| `tests/combat/**` | Focused later-ticket verification. |

### Shared-file integration requests and leases

No department member directly edits these shared areas without an explicit integration lease:

- `rpg-combat.js`: damage, timing, targeting, resources, mastery, transient state and adapters. Serialize with Progression and Enemies; preserve damage/stun/root/push/boss-resistance contracts.
- `game-performance.js`, `portrait-mesh.js`: pose, renderer and geometry. Agree the optional pose contribution format and visual direction with World Art.
- `game-input.js`, `hero-movement.js`, `control-settings.js`, `spaceship-hub.js`: controls, movement, camera and ship. COM-001 needs no edits here.
- `rpg-ui.js`, existing stylesheets, `rpg-verify.js`, `rpg-smoke.cjs`, existing tests: shared HUD, verification hooks and suite registration.
- `assemble-game.py`, `apply-*.py`, `_site/**`, `.github/workflows/**`: assembly, generated output and release plumbing. `apply-rpg.py` inserts combat; `apply-feel.py` inserts renderer/input. Integration chooses the future module hook and retains exact-match assembly assertions.

`build-parts/**` is immutable, including embedded animation assets. Preserve `worlds-collide-v1`, `worlds-collide-rpg-v1`, `worlds-collide-controls-v1`, all existing checkpoint/hub-claim keys, and skill/upgrade IDs. No save migration or new save fields are required by COM-001.

Each integration request names the ticket, exact shared files/functions, proposed interface, compatibility constraints and evidence. The integrator applies shared changes; a department patch stays within owned paths unless a lease explicitly transfers temporary responsibility.

## First playable increment: COM-001

Refine **Faultline's third basic** with a phase-aligned anticipation pose and a brief confirmed-contact pose accent. This is one finisher on one hero, readable standing or moving with the existing controls. It adds no hit stop, root motion, camera shake, damage, range, action locks, target selection, buttons or resource costs.

An owned pure sampler returns a small upper-body pose contribution from authoritative attack phase and time. The damage resolver remains authoritative: only a real resolved hit enables the contact accent. A miss keeps normal follow-through. Cancellation, hero change, scene reset, pause or death clears the contribution.

Proposed integration input: hero, combo step, unique swing identity, start/impact/end times, phase, confirmed enemy contact, cancellation/reset state and simulation time. **This interface is requested, not an existing API.** Integration derives it from `basicAttack()`, `resolveSwing()` and reset handling and consumes it in `rigPose()`. Do not call the allocating `WC.combat.snapshot()` event-history copy every rendered frame. The sampler does not mutate gameplay/save state or shared rig arrays outside the agreed contribution.

`resolveSwing()` sets `swing.hit=true` before selecting targets, so that flag means the contact phase was processed, not that an enemy was hit. Derive confirmation from the authoritative resolved target count (`attack-impact.hits > 0`) or an equivalent non-allocating field set in the resolver. For this pilot, prop/site-only contact uses normal follow-through. Key the contribution to the specific Faultline third-basic swing and invalidate it on reset; the generic `power` clip and `p.combo===3` alone are insufficient because skills and the ultimate also use `power`. The sampler must not replay historical contact after pause/resume or a new action.

### Playable acceptance

- Anticipation is visible before the existing 0.16-second contact; the pose settles within the existing 0.64-second duration. Contact accent follows a real hit, not button press.
- Fixed fixtures preserve damage, range, timing, targeting, knockback, buffer, resource behavior and movement trajectory, including 46 base damage for the unmodified third hit.
- Misses and wall-blocked targets produce no confirmed-hit accent. Pre-contact dodge cancellation causes neither later damage nor delayed pose accent. Verify cleanup on pause, reset, death and hero switching.
- Other heroes, Faultline's first two basics, abilities, ultimate, leap and cargo behavior remain unchanged.
- Cover a third-basic hit followed immediately by Fault Rupture and by the ultimate; neither action may inherit the finisher accent. Cover prop/site-only contact and pause/resume after contact without replaying it.
- Measure phase boundaries using simulation time with a documented one-step sampling tolerance; keep the underlying 0.16-second and 0.64-second thresholds exact. The sampler must introduce no additional draw calls or repeated storage allocation after warm-up. Render-time measurements describe the tested browser only.
- Keep existing combat-feel and identity-combat assertions. The integrated candidate must pass required assembled-game gameplay and performance gates.
- Independent editor reviews actual rendered before/after sequences for stationary hit, moving hit, miss and dodge cancellation with windup/contact/recovery frames. Repeat movement with emulated touch. Record commit, viewport, commands and outcomes; use matched actual renders at 844×390 and 667×375 and inspect motion sequences as well as stills. Physical-device testing is recorded separately if performed.

`ready` means the builder may begin the isolated module and focused verification design. Runtime integration and publication still depend on the shared-file lease, independent editor review and required gameplay/visual gates. Department approval alone does not establish production readiness.

## Builder/editor handoff

1. Lead selects COM-001 and sends the exact state/pose-hook integration request; World Art agrees the contribution boundary.
2. Builder prepares owned module/tests, baseline SHA, interface request, fixtures, expected rendered differences and exact validation commands/results.
3. Independent editor checks source boundaries, contact timing, motion readability, identity, performance implications and preserved controls against the integration candidate. Records concrete corrections or approval against the exact reviewed commit.
4. Builder resolves corrections and identifies changed evidence. Editor reviews the revised snapshot; approval does not silently carry to another patch.
5. Integration lead applies leased changes, assembles, runs required regressions and visual review, and records exact integrated commit/deployment outcome. No completion percentages or unverified production-green claims.

## Later work and coordination

- COM-002: extend distinct basic poses to remaining heroes after the one-finisher approach passes review. World Art reviews silhouettes and rig compatibility.
- COM-003: improve existing skill/ultimate cue readability. Agree visibility priorities with Enemies and lighting contrast with World Art; preserve damage geometry.
- COM-004: refine existing guard, absorption, real HP-loss, perfect-block and counter distinctions without a second defensive ruleset.

Open requests: reserve a small optional `game-performance.js` pose hook; agree contribution format with World Art; serialize `rpg-combat.js` leases with Enemies and Progression. Use existing training/ship spaces for demonstrations; no environment rebuild is required. Enemies' proposed ordinary-enemy attack-turn coordination does not conflict with COM-001: player contact presentation consumes authoritative confirmation and changes no enemy reaction windows. Any general intent-event API must be agreed through integration; the existing player event names are not a general enemy API.
