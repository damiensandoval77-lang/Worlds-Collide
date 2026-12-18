# Independent World Art package review

## Decision

Approved for building the bounded department backlog against baseline `1cad1b651adb1bdbdae782dbddad8e006aa5b023`. This is a source-grounded scope review. It is not approval of a new visual candidate, an implemented feature, device performance, or publication.

Lead: `/root/world_art_lead`

Independent editor: `/root/world_art_editor`

## Source inspected

- `portrait-mesh.js`: `wcMesh()`, `WC_PALETTES`, `vertex()`, `armor()`, `segment()`, Nightglass-specific scarf/face plate, generic collar, head skin and rear identities.
- `ship-atmosphere.frag`: separate hero, ship and outdoor material branches, shared shader, retained exterior cutaway and opacity.
- `ship-atmosphere.js`: `wcArtDirection`, contact-shadow/hero wrappers, camera-control and interior-camera entry points.
- `game-performance.js`: mission prop/gate/older-console caching, streamed byte/draw counters, hero upload and pose storage.
- `performance-verify.cjs`: actual four-enemy/twenty-four-prop workload, fixture-only triangle floor/ceiling, cache and allocation assertions.
- `ship-visual-smoke.cjs`: actual viewports, opacity/pixel/framing floors, real input movement capture and image output.
- `spaceship-hub.js`: owned ship mesh, working crew and public camera geometry contract.
- Original skill/environment provenance records and their existing atlas/vista roles.

## Findings resolved

| Severity | Finding | Resolution |
| --- | --- | --- |
| Medium | The promised face/collar/scarf-only study could be implemented as a global Nightglass palette change. Shared skin/dark/suit variables feed other surfaces. | Added an exact semantic surface whitelist, preservation of every other Nightglass color, and a complete array comparison allowing only packed-color changes in pre-recorded permitted vertex ranges. |
| Medium | The source comment near the head-mounted plate at y=58.1 mentions a collar; that plate is distinct from the neck collar armor at y=49. | Identified the target collar by geometry/bone, explicitly retained the face/mask plate, and listed scarf centers/bones and head-skin calls. |
| Low | “Pale facial treatment” introduced a visual description not established by this source-only review. | Replaced it with preservation of the existing skin-tone family. |
| Low | Renderer budget comparisons could include different cache/pose warm-up states. | Required identical warmed-up pose/time/visible-object conditions and finite actual enclosed-ship measurements; retained the distinction from mission cached geometry. |
| Low | The brief listed three exclusive directory families while the manifest reserves four. | Added company/requests/world_art to the ownership section. |

## Confirmed boundaries

The nineteen-bone rig, actual mesh normals/indices/weights and existing identity details are present. The hero shader fill and ship contact lighting already exist; the queue does not present those as new work. The ship has its own mesh/crew path, so its added dressing cannot inherit the mission cache's performance claims.

The first ticket remains a color-only Nightglass study. No geometry, pose, normal, texture, shader, camera, control, save or atlas/vista changes are authorized by it. Shared hooks require coordinator integration. The editor must reject a future candidate if native-size actual renders do not establish improvement.

The existing ship preview uses 844×390 and 1100×650. The proposed 667×375 comparisons are additional future captures, not an existing pass. The 4,000–12,000 triangle assertion belongs to the performance fixture hero, not an all-hero measurement. Chromium/SwiftShader diagnostics remain distinct from physical-device FPS.

## Validation and limits

Verified the package schema, actual source paths, independent reviewer identities, final file hashes and whitespace. All four tickets retain ordered IDs/priorities; ART-001 is ready and ART-002 through ART-004 are queued. The review hashes bind the final corrected brief and queue.

No runtime/shared files, assets or release workflows were edited. No new artwork was generated and no rendered game, gameplay or physical-phone test was run for this package review. All visual and release acceptance remains required when the feature is built.
