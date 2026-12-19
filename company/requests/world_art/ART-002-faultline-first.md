# ART-002 preparation: Faultline first

## Scope and release boundary

Prepare **one Faultline material-only study and candidate proposal**, followed by its own independent review. This handoff implements nothing, grants no shared-file lease and leaves ART-002 queued. Daybreak, Stormwright, Silkshift and Aegis remain later individually reviewed art increments; one Faultline result does not complete the five-hero ticket.

The coordinator selected Stormwright for the next Combat increment, preserving Faultline's accepted COM-001 pose. Combat confirmed the frozen source references below in `company/requests/combat/COM-002-stormwright-first.md`. COM-002 completion is not an ART-002 dependency.

Before captures become the release baseline, Integration must record the **exact published v0.30 commit, successful public-byte comparison and live acceptance run**. That binding remains pending. A preview/candidate commit or the dirty integration checkout cannot be labeled the public baseline.

| Frozen Faultline reference | SHA-256 verified during this preparation |
| --- | --- |
| `features/combat/finisher-presentation.js` | `407eef0d2fe3407a8868b43625b273d4afc153536706e2511d8c0b138a3dee0e` |
| `rpg-combat.js` | `59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04` |
| `game-performance.js` | `ab8c92970c8bc8a8033ffa482739f360ec7d2b334687fe3753516c333d1666b7` |
| `portrait-mesh.js` | `19f3adde67db1c8aa20a1d94dcd492121ca72ebd5777e04998935d9eca6e4883` |

Keep the accepted COM-001 finisher contribution **enabled in both material baseline and candidate**. Retain its pose, authoritative third-hit contact at 0.16 seconds, duration 0.64 seconds, base damage 46 and range 120. A later shared-renderer change requires compatibility review and an updated exact-source binding; it does not authorize changing Faultline's pose.

## Study required before any material edit

The first deliverable is a baseline capture ledger and exact surface whitelist under `company/requests/world_art/`. Head, hands and flexible-joint separation from existing armor are study candidates, not diagnosed defects or an approved recolor list. Choose the smallest useful change from the actual native-size evidence. Preserve the split basalt/amber rear carapace and existing skin-tone/costume identity.

1. Capture the published Faultline in Engineering and the existing Chapter 1 mission scene, with matched front, rear and side views at 844×390 and 667×375 plus desktop 1100×650. Record source, scenario, camera, pose, facing, simulation clock and original image hashes.
2. Capture the required real motion sequences before choosing colors: idle, walk, all existing basics, third-finisher hit/miss/cancel, grounded jump and hurt. Faultline's jump is the relevant traversal case; do not invent a flight capability to satisfy a generic hero checklist.
3. Inventory candidate semantic surface calls in `wcMesh()`: exact vertex/color-component ranges, existing packed colors, associated bones and unchanged geometric bounds. For each proposed range, record the source call, intended palette delta and the native-size finding it addresses.
4. Have Combat confirm the fixed animation reference and the art editor review that inventory/capture proposal. Only then propose the smallest material module and Integration-owned mesh hook. ART-001's Nightglass whitelist is not permission to change Faultline surfaces or shared palette variables.

No material, contour, topology, normal, index, bone, weight, joint, clip, shader or lighting edit is part of this preparation. This first art increment proposes colors only. A later contour proposal must be separately bounded and reviewed within ART-002's existing limits before implementation.

## Candidate contract to preserve

Future approved art data belongs under `features/world_art/`, focused evidence tooling under `tests/world_art/`, and exact shared-change requests under `company/requests/world_art/`. `portrait-mesh.js`, renderer, assembly and suite wiring remain shared; Integration performs those edits or grants the exact lease. `build-parts/**` remains immutable.

For the first candidate, permit only packed-color changes inside the reviewed Faultline surface ranges. Preserve the float32 color encoding/even-blue-bit rule and every other component. Other heroes, including the accepted Nightglass materials, remain byte-identical to the new release baseline. Preserve all nineteen bones, joint positions, clips, weights, geometric bounds, hit/traversal behavior and original asset provenance.

Use equal global simulation time, pose/action identity, player location/facing, actual camera, viewport and warmed renderer state on both sides. Art baseline and candidate must use the same accepted animation contribution, not COM-001's enabled/disabled combat comparison. No new draw calls, textures or increase in Faultline's measured triangle/index/upload counts is proposed. Retain renderer cache and pose-storage contracts; any budget increase needs a separate reviewed request before implementation.

## Required review evidence

The independent editor must inspect original full playable frames and motion samples at native size in ship and mission light. Required coverage includes front/rear/side, idle, walk, attacks, finisher hit/miss/cancel, jump and hurt at both phone layouts, with desktop comparison. Reject washed-out skin, lost identity, face/hand collapse, floating or intersecting plates, unreadable gear, or a change visible only in enlarged crops.

Report exact before/after array differences and all-six-hero resource measurements, with no added draw calls or textures. Preserve the current applicable framing floors, opacity and camera controls. Existing six-hero mission/ship, lift, camera, input, campaign and release regressions remain required; a passing count does not replace the art editor's visual decision. Emulated-browser evidence is not physical-phone performance or Safari acceptance.

The preparation handoff is complete only when it contains the verified public baseline binding, baseline captures, proposed exact surface whitelist, Combat's fixed-pose acknowledgment, the art editor's proposal findings and the narrow integration request. No such new captures, whitelist, material result or approval is claimed by this document.

Prepared by `/root/review_art_ship_v030` for coordinator review. References: the unchanged ART-002 backlog/brief, `ART-001-REVIEW.md`, `COM-001-REVIEW.md` and `COM-002-stormwright-first.md`.
