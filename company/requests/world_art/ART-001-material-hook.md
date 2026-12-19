# ART-001 semantic material hook

- Department/ticket: World Art / ART-001.
- Baseline: integration `51e7d91a432f5b7194c267fa528401491193b3a2`; runtime `e00df9cacd68fd302c9e5e99a06d8c5fa78e6578`.
- Exact shared paths: `portrait-mesh.js`, `apply-portrait-mesh.py`, `apply-rpg.py` (or the coordinator's equivalent existing assembly insertion), and release test registration where the coordinator chooses.
- Decision: the coordinator applies shared hooks; this request grants no department lease.

## Runtime interface

Insert `features/world_art/nightglass-materials.js` immediately before `portrait-mesh.js`. The lexical API is `wcNightglassMaterials.color(hero, surface, fallback)`. It selects a color for Nightglass only. Unknown surfaces and every other hero return the exact existing fallback. `profile()` reports the selected study profile.

`tests/world_art/nightglass-surfaces.cjs` exports exact original/candidate source-call pairs. Each must match exactly once in source. There are eight call sites and nine generated ranges because the ear call executes twice. Apply these pairs without changing shared `WC_PALETTES`, `pal`, `dark`, `suit`, `trim`, `edge`, `vertex()` or any other mesh source.

The query combination `verify` plus `artStudy=baseline` retains original colors for matched captures. `artStudy=baseline` alone must not alter normal play. The candidate palette was selected after inspecting all 18 actual baseline views from Actions run `50450896815`. `ART-001-candidate-handoff.md` records its exact values and rationale. Rendered candidate acceptance remains pending; a recolor alone is not proof of improvement.

## Verification interface

Append `tests/world_art/nightglass-study-fixture.js` once after `rpg-verify.js`. The fixture is gated by `verify`; normal play has no study API. It exposes `window.__wcNightglassStudy.setup({scene,view,hero})`, with Engineering or the real Chapter 1 map, front/side/rear views, and the actual six retained hero meshes.

The fixture freezes simulation, uses the existing placement/map/camera functions, chooses a real unobstructed view, warms the current renderer, and records the exact 2.25-second idle pose, camera, position, model bounds and current upload/draw counters. It does not replace geometry, remove occluders, alter shader settings or redefine a hero. It clears disposable enemies/effects and the transient scene notification for a consistent material comparison. The capture driver requires an empty notification. These are controlled art fixtures, not proof of campaign play.

## Capture commands

From a checkout with the assembled root integration:

```sh
ART_PROFILE=baseline ART_LABEL=baseline node tests/world_art/nightglass-capture.cjs
ART_PROFILE=candidate ART_LABEL=candidate ART_REFERENCE=_qa/art-001/baseline-captures.json node tests/world_art/nightglass-capture.cjs
node tests/world_art/nightglass-materials.test.cjs
```

The capture script accepts `GAME_URL`, `CHROMIUM_EXECUTABLE`, `ART_SITE_ROOT` and `ART_OUTPUT`. Each profile captures 18 full game views: three sizes (1100×650, 844×390, 667×375), two scenes, three angles. It also measures all six heroes after matching renderer warm-up. Candidate comparison requires identical camera, location, pose, clock, bounds, upload bytes, draw calls and relevant allocation/upload counters.

`nightglass-baseline.json` was recorded from the unmodified current mesh before palette authoring. It binds all six complete float32/index arrays, rig inputs/clips, bounds and exact whitelisted vertex ranges. The array test permits changes only at packed-color component 6 within Nightglass's nine ranges; all other components/colors remain exact. Existing even-blue-bit packing remains mandatory.

## Current evidence and remaining acceptance

- Original assembled HTML SHA-256: `0e394db57d98a64127d6f3fd63b93def6cafb9fe5d582702a345fbd1d0d9a65c`.
- Baseline Nightglass: 13,811 vertices, 5,728 triangles and 552,440 hero stream bytes.
- Nine permitted color ranges contain 1,240 vertices; none changes topology or resource sizes.
- Source syntax checks passed for palette, fixture, capture driver and array test.
- Local Chromium launch failed before opening a page: `/usr/bin/chromium` is a wrapper whose `/usr/lib/chromium/chromium` executable is missing. No local rendered pass is claimed.
- The actual baseline has 18 full game captures and six resource rows with no page errors. All 18 before views were inspected at their native sizes before candidate colors were authored.
- The full-array check passes using the coordinator's hooked mesh and assembled rigdata in ignored staging. Exactly 1,240 approved packed-color components change; all remaining float32 bits, indices, rig inputs and clips match. The other five complete model arrays are byte-identical. See `ART-001-material-array-report.json`.
- Rerun baseline and candidate from the same integrated source with the corrected fixture. Those matched renders, the independent art decision and the existing combined release/live gates remain required.

All original atlas/vista bytes and provenance are unchanged. No storage, controls, camera behavior, collision, runtime geometry, rig or animation changes belong to this request. Combat's separately owned Faultline pose contribution does not overlap the Nightglass material surfaces.
