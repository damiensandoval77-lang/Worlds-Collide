# Independent Combat package review

Reviewer: `/root/combat_editor`. Lead: `/root/combat_lead`.
Baseline: `1cad1b651adb1bdbdae782dbddad8e006aa5b023` (v0.28).
Decision: **Approved for build scope**, after the corrections below. This is a source and design-package review; COM-001 remains ready, and COM-002 through COM-004 remain queued.

## Source inspection

Independently inspected `rpg-combat.js` (`chainDamage`, `chainRange`, `chainTiming`, `chainWindup`, `basicAttack()`, `resolveSwing()`, `clearInput()`, `clearTransient()`, `cancelForDodge()`, `cast()` and `ultimate()`), `game-performance.js` (`poseState()`, `rigAnimation()`, `rigPose()` and `rigDrawHero()`), `game-input.js` (`wcClearControls()`), and the existing RPG, combat-feel and identity-combat verification code. The original hit adapter and action naming were checked against the immutable source without editing it.

Faultline's third basic currently uses 46 base damage, 120-unit range, a 0.16-second contact threshold and 0.64-second action duration. It uses the existing `power` clip, as do several other actions. The proposed narrow presentation slice preserves those mechanics and the retained rig.

## Findings resolved in the package

| Finding | Severity | Correction |
| --- | --- | --- |
| Future modules and tests appeared in `source_paths` as if they existed. | Medium | Removed nonexistent paths from the source map. Planned output paths remain clearly named in ticket scope and the brief. |
| A naive implementation could mistake `swing.hit` for a successful hit. `resolveSwing()` sets it before selecting enemy targets. | High for future implementation | Required confirmation from the authoritative resolved enemy-target count, not the phase-completed flag. Misses and prop/site-only contact retain normal follow-through. |
| The generic `power` animation and a retained combo value could apply the accent to Fault Rupture or the ultimate. | Medium | Required an authoritative per-swing identity, reset invalidation and explicit subsequent-action/pause-resume checks. |
| Visual acceptance lacked fixed phone-sized comparisons and an explicit sampler resource constraint. | Medium | Required matched actual 844×390 and 667×375 motion sequences, no extra draw calls or repeated allocation after warm-up, and documented simulation sampling tolerance without changing thresholds. |
| Request ownership was absent from the brief's exclusive-path sentence. | Low | Added `company/requests/combat/**` to match the central manifest. |

## Integration conditions

The department can build the isolated sampler and focused test design. Shared resolver data, renderer consumption, assembly inclusion and suite registration still require integration-owned edits or a narrow coordinator lease. World Art must agree the retained-rig contribution and silhouette boundary. The change must remain presentation-only: no root movement, timing, hit geometry, damage, save migration, camera or control changes.

The independent implementation review must inspect the actual integrated candidate, including moving attacks and simultaneous emulated touch input. Existing gameplay, performance, visual and publication gates remain required. This package approval cannot substitute for those results or physical-device acceptance.

## Review verification and limits

The final brief and backlog were hashed after corrections. Their queue schema, source-path existence and hash-bound independent review were checked with `python company/studio.py validate --department combat`. The four package files were checked for trailing whitespace. No runtime/shared source, workflow or immutable build part was modified by this editor. No new gameplay candidate was assembled, no fresh combat/browser suite was run, and no visual improvement is claimed yet.
