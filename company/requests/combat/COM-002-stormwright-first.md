# COM-002 first increment: Stormwright's existing basic chain

## Decision and release boundary

Coordinator `/root` selected **Stormwright, hero index 2, all three existing basic steps**. Faultline remains on the accepted COM-001 pose for ART-002. This handoff narrows the next increment; it implements nothing and leaves COM-002 queued. Daybreak, Nightglass, Silkshift and Aegis remain later individually reviewed increments.

Before runtime work, Integration must bind the baseline to the exact v0.30 **published commit**, successful public-byte comparison and live acceptance run. That binding is pending; a candidate or preview commit is not a substitute. The current assembled candidate SHA-256 is `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842`.

## Authoritative mechanics to preserve

Source: `rpg-combat.js`, `chainDamage`, `chainRange`, `chainTiming`, `chainWindup`, `basicAttack()` and `resolveSwing()`.

| Existing step | Zero-based swing step | Windup | Total duration | Base damage | Range |
| --- | --- | --- | --- | --- | --- |
| First | 0 | 0.070 s | 0.370 s | 22 | 105 |
| Second | 1 | 0.085 s | 0.400 s | 26 | 110 |
| Third | 2 | 0.120 s | 0.520 s | 30 | 130 |

Preserve current targeting, sight checks, modifiers, stun/push, resources, chain progression and input buffering. The third step retains its existing links to at most two additional enemies within 135 units of the first selected target, for 18 base damage each. Only the resolver creates damage and link events; presentation cannot repeat them or infer extra contacts from an animation.

Consume `WC.combat.presentationState()` and its live basic-action identity, swing ID, hero, step, start/contact/end times and authoritative `confirmedHits`. `hit` means the contact phase ran, not that an enemy was hit. Misses, blocked sight and prop/site-only hits must not receive a confirmed-enemy-contact accent. Cancellation and subsequent skills/ultimates cannot inherit a basic pose contribution.

## Pose proposal required before runtime changes

The builder must propose a per-step table of affected bones, XYZ angular limits in radians, anticipation/contact/recovery intervals and maximum contribution duration. Combat and World Art independently review those exact bounds before runtime authoring; no numerical pose amplitude is approved by this document.

Use the retained nineteen-bone rig and clips. Preserve root translation, hips/legs, movement trajectories, camera and collision. Stormwright's existing staff is attached to hand bone 9: record whether that bone is directly adjusted, and inspect actual grip, staff reach, shoulder motion and mantle intersections. Do not add geometry or a new clip pipeline.

The accepted COM-001 sampler is deliberately Faultline/third-step-only, so do not widen it opportunistically. Propose `features/combat/basic-poses.js` and the smallest Integration-owned dispatch/renderer change. Keep reusable output storage, clear it for every ineligible frame, and compose after saving unmodified base transition quaternions. Add no draw calls or recurring allocation after warm-up. Stormwright's three windups are positive; immediate-contact basics and Aegis's counter are outside this increment and need their own later contract.

## Allowed preparation and ownership

The department may inspect the frozen source, document profile proposals, design deterministic cases and capture commands, and prepare its exact shared-change request under `company/requests/combat/`. Future approved isolated module/test work belongs under `features/combat/` and `tests/combat/` in the assigned combat worktree. This handoff grants no shared-file lease. Integration owns renderer, resolver/verifier hooks, assembly and suite registration. `build-parts/**` remains immutable; runtime and backlog files are unchanged by this handoff.

Acceptance requires matching before/after stationary and moving sequences for all three steps, including hit/miss/cancel, at 844×390 and 667×375 with desktop comparison. Verify unchanged timing/damage/links, lifecycle cleanup, no residual pose in other heroes/actions, and retained resource counters. The independent editor must view actual frames; current six-hero, input, performance and publication gates remain required. No new test or visual result is claimed here.

## Frozen Faultline reference for ART-002

These current files match the accepted COM-001 review. Record the eventual published commit alongside them before using the release as ART-002's baseline.

| Reference file | SHA-256 |
| --- | --- |
| `features/combat/finisher-presentation.js` | `407eef0d2fe3407a8868b43625b273d4afc153536706e2511d8c0b138a3dee0e` |
| `rpg-combat.js` | `59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04` |
| `game-performance.js` | `ab8c92970c8bc8a8033ffa482739f360ec7d2b334687fe3753516c333d1666b7` |
| `portrait-mesh.js` | `19f3adde67db1c8aa20a1d94dcd492121ca72ebd5777e04998935d9eca6e4883` |

Keep Faultline's COM-001 contribution enabled in both ART-002 material baseline and candidate. Preserve its 0.16-second third-hit contact, 0.64-second duration, 46 base damage, range 120 and accepted pose. ART-002 still needs its own material whitelist and full required motion evidence. Later shared-renderer edits require a focused compatibility review and updated source binding; they do not authorize changing Faultline's pose. COM-002 completion is not an ART-002 dependency.

Prepared by independent Combat/Enemies editor `/root/review_combat_enemies_v030`, 2026-12-19. References: `COM-001-REVIEW.md`, `COM-001-integration.md`, and the existing COM-002/ART-002 acceptance criteria.

## Independent World Art preparation review

- Reviewer: `/root/review_art_ship_v030`, separate from the handoff author.
- Reviewed original handoff SHA-256: `799f0f99195ab109d77fc5e1a7e2355a2dde48660fc73e3f04c17081671f5609`.
- Decision: **Accepted as a bounded preparation scope for Stormwright's three existing basic steps.** This approves preparation of the exact pose-envelope and capture proposal; it approves no numerical pose amplitude, new pose, implementation, rendered quality or release result. COM-002's queued state is unchanged.

The editor read this exact handoff and inspected the current Stormwright mesh branch, authoritative basic resolver and retained-pose composition. All four frozen source hashes above still match. The three timing/damage/range rows and the existing third-step link behavior agree with source. The handoff confines the work to hero index 2 and preserves mechanics, locomotion, camera and shared rig/clip contracts. No preparation-scope blocker was found.

The source grounds the important art constraints precisely: Stormwright's staff shaft and crown are attached to hand bone **9**, while the existing blue/silver mantle panels and trim use bones **16, 17 and 18**. Preserve their geometry, colors, assignments and identity. The builder's forthcoming per-step proposal must account for the cumulative parent-arm transforms as well as any direct hand-bone rotation: keeping bone 9 unchanged locally alone does not prove unchanged world-space grip or staff reach. The actual candidate must show staff/hand contact, clear shoulder motion, mantle separation and recovery without detached gear or intersections in stationary and moving hit/miss/cancel sequences.

Before runtime authoring, provide the exact affected-bone list, per-axis angular limits in radians, phase intervals, maximum duration and cancellation/zero-output behavior for each of the three steps. Combat and World Art must review that concrete table. No angle or timing contribution is inferred as approved from COM-001. Retain the nineteen-bone hierarchy, existing clips and unchanged root/hips/legs; add no geometry, draw calls or recurring allocation. Preserve the renderer's unmodified base transition quaternions before composing any contribution.

Faultline remains fixed at the accepted COM-001 pose and the four hashes above while ART-002 prepares its material study. Keep that contribution enabled on both sides of the art comparison. The separate Stormwright profile and any shared dispatch change must leave Faultline and the other heroes unaffected; a later shared-renderer delta requires an exact compatibility review and refreshed binding. This is why the two departments can prepare these different hero increments without waiting for all remaining heroes to finish.

The next concrete deliverable is the builder's **three-row pose-envelope proposal plus matched capture plan and narrow integration request**. Owned preparation can proceed now. Runtime work still requires that reviewed envelope, Integration's shared-hook decision and the verified published-v0.30/public-byte/live-run baseline binding specified above. Actual 844×390 and 667×375 sequences, desktop comparisons, independent image inspection and existing regressions remain future acceptance. No browser test, physical-device result or new visual-quality pass was performed or claimed in this preparation review.
