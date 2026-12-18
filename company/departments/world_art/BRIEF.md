# World Art & Rendering department

## Mandate and baseline

Make the six original heroes and their playable environments more readable, distinctive and finished at normal playing distance. Judge changes in the running game, including landscape phone layouts, animation, camera motion and combat. Preserve the controls, manual camera and original asset provenance.

This package is a setup deliverable on `company/world_art`, based on `1cad1b651adb1bdbdae782dbddad8e006aa5b023` (`0.28-responsive-controls`). Source and existing acceptance contracts were inspected for this brief. This setup did not change the game, generate artwork, run a new rendered candidate, or establish a new visual-quality pass. Backlog states describe future work; they are not completion claims.

## What already exists

These are implemented source features to preserve, not tasks to repeat:

| Implemented feature | Source evidence and relevant entry points |
| --- | --- |
| Six original procedural hero meshes with separate armor, flexible suit sections, faces and gear | `portrait-mesh.js`: `wcMesh()`, `WC_PALETTES`, `armor()`, `segment()`, `plate()`, `ell()`, `inlay()`, `seam()` and `rearBadge()`; nineteen existing bones, joint positions and animation clips are retained. |
| Distinct rear costume identities | Hero branches in `wcMesh()`: Faultline's split basalt/amber carapace; Daybreak's solar mantle; Stormwright's blue/silver mantle and cyan staff; Nightglass's diagonal violet scarf; Silkshift's twin filament cartridges; Aegis's crest and shield rear. Flexible side normals are already blended while hard plates remain crisp. |
| Hero lighting and material separation | `ship-atmosphere.frag`, `main()`'s `uHeroArt` branch: soft fill, restrained highlights, rim and fog; `ship-atmosphere.js`, `wcArtDirection` wraps `rigDrawHero()` and supplies opacity. This is a shared world/hero shader, not an isolated character material system. |
| Enclosed, furnished three-deck ship | `spaceship-hub.js`: `buildPlan()`, `drawWall()`, `deckFloorAndCeiling()`, `commandFurnishings()`, `operationsFurnishings()`, `engineeringFurnishings()`, `commonsFurniture()`, `workingCrew()` and `shipMesh()`. Deck palettes, recessed bays, vents, furnishings and original crew are already present. |
| Interior light pools, contact shadows and original exterior vista | `ship-atmosphere.frag`'s `uShipArt` branch; `ship-atmosphere.js`, `wcDrawShipSky()` and `wcArtDirection`'s `shadowPass()` wrapper. `assets/environment/zenith-vista.webp` is embedded by `apply-art-direction.py`. |
| Original skill artwork and failure fallback | `assets/skills/` contains six unchanged PNG atlases with sixteen cells each; provenance and prompts are recorded in `README.md`, `catalog.json` and `prompts/`. `rpg-art.js`'s `assign()`/`load()` and `rpg-art.css` present them; `apply-rpg.py` copies and hashes them. |
| Renderer cost controls and visual evidence | `game-performance.js`, `wcPerformance`: static geometry caching, reusable pose storage and verification metrics. `performance-verify.cjs`, `ship-visual-smoke.cjs`, `camera-verify.cjs` and `skill-art-verify.cjs` provide the existing contracts described below. |

The mission renderer's `theme()`, `landmarkMesh()`, `buildingMesh()` and `propMesh()` originate in `build-parts/part-013.txt`. Those base fragments are immutable assembly inputs, not department edit surfaces. An integration hook must be designed for any mission art module.

## Ownership and integration boundaries

The department exclusively owns its package under `company/departments/world_art/**`, future new modules/assets under `features/world_art/**`, focused tests under `tests/world_art/**`, and integration requests under `company/requests/world_art/**`. These future directories are ownership reservations; this setup creates no runtime modules or assets. Keep reference prompts, licenses, authorship, source hashes and export notes alongside each future original asset.

Existing paths listed above are source focus, not exclusive editing permission. In particular, `portrait-mesh.js`, `ship-atmosphere.frag`, `ship-atmosphere.js`, `game-performance.js`, `game-visibility.js`, `spaceship-hub.js`, `rpg-art.js`, `rpg-art.css`, existing `assets/**`, all `apply-*.py` files, `assemble-game.py`, root verification files and `.github/workflows/pages.yml` remain shared. The integration lead grants a narrow file/function lease or makes the shared change. Do not fork a second renderer, directly edit `_site`, rewrite immutable fragments, or bypass assembly assertions.

Each request identifies the baseline commit, owning ticket, exact shared symbols, proposed hook/data shape, visual intent, resource delta, dependencies and rollback. One editor integrates each shared file at a time. A lease must be recorded before touching it; approvals for one function do not authorize changing adjacent camera or input code.

| Shared concern | Required collaboration |
| --- | --- |
| Hero meshes and poses | Combat owns animation timing/behavior. Art proposes cosmetic colors/forms; combat reviews animated intersections and gear visibility. Keep nineteen bones, joint positions, weights, clip contracts and hit/collision behavior unless a separate coordinated change is approved. |
| Ship geometry, occupants and dressing | Spaceship owns room purpose, routes and interactions. New visible solids must agree with `addSolid()`, `cameraGeometry()` and navigation. Integration owns changes in `spaceship-hub.js`; art cannot relocate blockers or expand hulls independently. |
| Camera and visibility | `wcMakeInteriorCamera()`, `wcCameraControl`, `wcStationCamera()`, `wcWorldCamera()` and `wcVisibility` stay under integration. Manual orbit, pitch, recenter, held joystick direction, wall/roof containment and hero opacity are preserved. Do not improve a screenshot by weakening these contracts. |
| Mission environments | Missions chooses the playable slice/objectives; Enemies approves telegraph contrast and sight lines; Progression reviews reward/interaction signals. Art supplies original dressing/material content within that slice. |
| Build, asset manifests and release | Integration wires owned modules into the current assembly, updates hashes/manifests and runs release gates. Art supplies review evidence; it does not independently publish. |

## First increment: one Nightglass material study

`ART-001` is ready for a bounded before/after study of Nightglass's existing face, high collar and diagonal scarf colors. The question is whether these three surfaces can separate more clearly at normal phone size in Engineering and mission light. This is a design hypothesis, not a newly observed defect or a claim that the current artwork fails.

Use color changes on the existing surfaces only. Preserve the violet identity, scarf silhouette, existing skin-tone family, original geometry, normals, bone assignments and all other heroes. Reserve `features/world_art/nightglass-materials.js` for the approved palette data and request a minimal integration hook in `wcMesh()`; agree that hook before writing runtime code. No new shader path, textures, body redesign or global lighting adjustment belongs in this increment.

The integration request must identify the exact existing surface calls, not change the whole `WC_PALETTES[3]`, `dark`, `suit`, `trim` or `edge` values. Those values feed other body parts. The permitted study surfaces are Nightglass head skin (the head ellipsoid, jaw, ears and nose on bone 3), the neck collar armor centered at `y=49` on bone 2, and the three scarf plates centered at `y=46.1`, `37.4` and `27.0` on bones 16–18. Preserve the skin-colored neck, eyes, hair, brows, lip, face/mask plate at `y=58.1`, mask trim, rear torso badge/seam and all other suit/gear colors. The source comment beside the `y=58.1` plate mentions a collar, but its head-mounted face plate is a separate surface from the neck collar; identify by geometry and bone rather than comment alone.

Before editing, record vertex ranges generated by these exact calls. Compare the complete six-model arrays afterward: only packed-color components within the approved Nightglass ranges may differ; every other component and color must match. Keep the existing float32 color encoding and even-blue-bit rule in `vertex()` unchanged. This is a semantic surface hook, not a position-based recoloring pass across unrelated geometry.

Capture the baseline before authoring. Compare actual renders at the same hero pose, game time, camera, environment and viewport. If the editor cannot see an improvement at native phone size, revise or reject the candidate; a recolor is not automatically an improvement. The successful candidate must retain the complete six-hero and camera regression contract.

Later queued work covers the remaining five heroes, one mission environment material slice, and one coordinated occupied ship-room art slice. These are separate tickets, not permission for a simultaneous world rebuild.

## Lead, editor and review responsibilities

The art lead authors original content and records its purpose, provenance, exact resource costs and dependencies. A separate art/design editor reviews native-size before/after renders and motion evidence for shape separation, visual hierarchy, costume identity, surface quality and distraction from gameplay. The editor records accept/revise/reject decisions and concrete image references. The author cannot self-approve the visual result.

The integration editor checks shared-file leases, assembly compatibility, collision/camera and gameplay evidence, then integrates approved changes. Combat, Enemies, Spaceship, Missions and Progression review only their relevant contracts. Agent assignments are session work units; this brief does not promise unattended workers or publication.

## Evidence and completion contract

Every art ticket carries baseline/candidate commits, source diff, exact capture setup, actual game screenshots or motion captures, native-size editor decisions, resource measurements and affected regression results. Store focused evidence in a ticket-named QA directory and attach it to the integration request. Crops may supplement, never replace, full playable views. Concept images alone cannot close a ticket.

Use desktop views plus both `667×375` and `844×390` phone layouts for focused comparisons. The current `ship-visual-smoke.cjs` captures `1100×650` and `844×390`; the additional `667×375` focused views must actually be captured when claimed. Keep the existing ship catalog and real-input motion checks. `ship-visual-smoke.cjs` requires ordinary views to keep full hero opacity, more than 1,500 visible hero pixels and no edge clipping; opaque boundary views require more than 1,000 pixels. These are regression floors, not proof that the art looks good. `camera-verify.cjs` independently checks hull/solid clearance, floor/roof limits and the separate mission cutaway.

`performance-verify.cjs` currently checks a moving four-enemy, twenty-four-prop mission fixture, zero recurring static rebuilds/uploads and pose-storage allocations, and cached stream bytes below 75% of uncached bytes. Its hero triangle assertion is 4,000–12,000 for the fixture hero; do not present that as a measured all-hero limit. Record each affected hero's actual counts, upload bytes and draw calls. Color-only work must not increase these. Proposed geometry changes need an explicit measured budget before implementation, not an assumed unlimited allowance.

The cache currently wraps mission `propMesh()`/`gateMesh()` and older hub console geometry. The enclosed ship supplies its own `shipMesh()` and console/crew drawing path. Do not assume that new ship dressing is covered by the mission static cache: measure the actual room's streamed bytes and draw calls as well as any cache activity.

Preserve the original vista, unchanged skill atlas bytes, documented prompts, atlas layout, lazy loading and fallback symbols unless a separate asset replacement is requested and reviewed. Reference-game imagery must remain reference material and never be shipped as new art.

The headless preview uses Chromium/SwiftShader. CPU timing from this environment is comparative diagnostic evidence, not physical-phone FPS. A claim about device performance needs the named real device/browser, workload and measured result. Existing automated counts cannot substitute for visual review. Integration must retain mandatory candidate visual and gameplay gates before publication and perform the existing live checks afterward; this setup performs neither step.
