# ART-001 color candidate handoff

## Status and scope

The candidate palette is implemented and the complete six-model array contract passes. It is ready for the coordinator's matched baseline/candidate render and a separate editor's accept/revise/reject decision. This is not a visual approval or a release claim.

The owned branch is `company/world_art`. This increment follows tooling commit `0b8294f402a0aa1e59a23952e3f84154a212210e`, integration baseline `51e7d91a432f5b7194c267fa528401491193b3a2` and live runtime `e00df9cacd68fd302c9e5e99a06d8c5fa78e6578`. The coordinator retains all shared hooks, assembly, release and publication ownership. Department brief/backlog/review files are unchanged.

## Actual before evidence inspected

All 18 full game PNGs were inspected at native size: `baseline-{1100,844,667}-{engineering,mission}-{front,side,rear}.png` in the coordinator's `_qa/departments-v030/run-50450896815/department-art-50450896815/art-001/`.

- Actions run: `50450896815`; artifact: `17294224276`.
- Baseline artifact ZIP SHA-256 supplied with the downloaded evidence: `8e057b6f91316e0289a2c71c6b164dac6081d0cf1ed29da3984992cd67614d68`.
- Inspected `baseline-captures.json` SHA-256: `e3678f6bbe26f6cac6c0eeed93d906cf1f12233e582e659aa9f648446ad3936f`.
- The capture report passes its mechanical checks, contains 18 screens and six resource rows, and records no page errors. The hero uses the actual retained geometry, idle pose at game time 2.25, full opacity and the existing renderer.

At 667 and 844 pixels wide, the warm face is a small dark strip between the hair/mask and collar. Engineering shows the head more clearly than the mission view, but the face/collar boundary still has weak separation. The side views retain the original ear/nose profile. The rear scarf is readable, including its diagonal silhouette, but its violet surfaces have similar value and hue to adjacent armor trim. The 1100-pixel views confirm that these are color-separation opportunities on existing geometry. These observations motivate the candidate; they do not establish its improvement before it is rendered.

| Viewport | Engineering hero pixels, front / side / rear | Mission hero pixels, front / side / rear |
| --- | --- | --- |
| 1100 × 650 | 9,276 / 5,021 / 9,080 | 5,860 / 3,201 / 5,689 |
| 844 × 390 | 3,412 / 1,854 / 3,357 | 2,180 / 1,191 / 2,113 |
| 667 × 375 | 3,160 / 1,712 / 3,095 | 2,002 / 1,106 / 1,938 |

Baseline Nightglass has 5,728 triangles in every view. The frame counter records four draw calls in the Engineering fixture and five in the mission fixture. Candidate draw calls and upload counters still require the new matched renders.

## Palette and design intent

The face remains in its existing warm skin-tone family. Slight value differences between the head, jaw, ears and nose are intended to preserve small facial planes in the actual lighting. A darker blue-violet collar is intended to separate the head from the suit. The scarf remains violet, with a lighter root, intermediate middle and pale lavender tip so its existing sections are easier to distinguish from armor trim.

| Existing semantic surface | Original source color | Candidate color | Approved vertex range, end exclusive | Changed color components |
| --- | --- | --- | --- | ---: |
| Neck collar, bone 2 | `#25243C` | `#171B2C` | 2469–2613 | 144 |
| Scarf root, bone 16 | `#8C67BD` | `#B08EDA` | 9991–10183 | 192 |
| Scarf middle, bone 17 | `#76549F` | `#9B79C4` | 10183–10375 | 192 |
| Scarf tip, bone 18 | `#B18AF2` | `#D2B4F0` | 10375–10567 | 192 |
| Head skin, bone 3 | `#C59B83` | `#D6B092` | 10783–10970 | 187 |
| Jaw, bone 3 | `#C59B83` | `#CBA184` | 10970–11114 | 144 |
| First ear, bone 3 | `#C59B83` | `#CFA58A` | 11114–11177 | 63 |
| Second ear, bone 3 | `#C59B83` | `#CFA58A` | 11495–11558 | 63 |
| Nose, bone 3 | `#C59B83` | `#DFBA9E` | 11876–11939 | 63 |

The table lists source RGB values. The retained `vertex()` encoding clears the blue channel's low bit, as before. Every candidate value already has an even blue channel. No palette lookup changes shared `pal`, `dark`, `suit`, `trim` or `edge` values. Skin-colored neck, face/mask plate, eyes, hair, brows, lip, mask trim, badge/seam and all other suit/gear colors remain exact.

The module is original palette data applied to the existing procedural art. No external models, textures, paid assets or generated replacement art were introduced. All six hero rigs, skill atlases, vista and provenance remain intact.

## Fixture correction

The first baseline's mission frames retained the Engineering toast. Source inspection showed that `say()` writes `#message` and `msgUntil`, while frozen `cameraScene()` staging does not advance the update loop that expires the message. The owned study fixture now clears `msgUntil` and the message text after placing the controlled scene. It returns the empty text and the capture driver asserts it remains empty before each screenshot.

This runs only in `__wcNightglassStudy.setup()` behind `verify`; it does not change shared notification code or normal gameplay. Both profiles must be captured again from the same integrated source so this correction is identical in the comparison.

## Focused verification actually run

The coordinator's hooked `portrait-mesh.js` and assembled `_site/index.html` were copied into the department's ignored `_qa/art-001/array-stage/`, alongside the candidate module and owned tests. No tracked shared file in the department branch was edited. The staging source inventory is `_qa/art-001/array-stage-provenance.json`.

`node tests/world_art/nightglass-materials.test.cjs` passed from that staging directory. The tracked result is `company/requests/world_art/ART-001-material-array-report.json`. The test executes the actual mesh builder twice, confirms the original full arrays against pre-authored hashes, and compares float32 bit patterns rather than numeric equality alone. Exactly 1,240 packed-color components changed across the nine pre-recorded Nightglass ranges. Every other component, all indices, rig inputs and clips remain exact; the other five complete model arrays are byte-identical. Existing even-blue-bit encoding, semantic fallbacks and the two-query baseline gate passed.

| Hero | Vertices | Triangles | Hero stream bytes | Changed color components |
| --- | ---: | ---: | ---: | ---: |
| Faultline | 13,781 | 5,718 | 551,240 | 0 |
| Daybreak | 12,215 | 5,196 | 488,600 | 0 |
| Stormwright | 13,502 | 5,625 | 540,080 | 0 |
| Nightglass | 13,811 | 5,728 | 552,440 | 1,240 |
| Silkshift | 13,485 | 6,414 | 539,400 | 0 |
| Aegis | 13,724 | 5,699 | 548,960 | 0 |

- Integrated mesh source SHA-256: `19f3adde67db1c8aa20a1d94dcd492121ca72ebd5777e04998935d9eca6e4883`.
- Candidate material module SHA-256: `977847f1e4fa3e3626bd2dec9193107433cdbb43c0fca1cb32b9b506b85ddfca`.
- Candidate Nightglass vertex-array SHA-256: `14c60da0a02d8965cca30303526e766c0451af726d7984cc14f53e18fdee9a02`.
- Unchanged Nightglass index-array SHA-256: `abdbca3f4221d4b4236eb89c6437c25bbac5a209d77a58b9aab3fdc327349421`.

Syntax checks passed for the material module, fixture and capture driver; the array test executed successfully. `git diff --check` passed. A local browser was not attempted during candidate finalization because the known Chromium wrapper has no installed browser executable.

## Coordinator handoff and remaining acceptance

Refresh the owned palette, fixture, capture driver and array test from this branch; preserve the existing eight semantic call sites/nine ranges. Assemble once, then capture both profiles using that source:

```sh
ART_PROFILE=baseline ART_LABEL=baseline node tests/world_art/nightglass-capture.cjs
ART_PROFILE=candidate ART_LABEL=candidate ART_REFERENCE=_qa/art-001/baseline-captures.json node tests/world_art/nightglass-capture.cjs
node tests/world_art/nightglass-materials.test.cjs
```

The normal CLI supports `GAME_URL`, `CHROMIUM_EXECUTABLE`, `ART_SITE_ROOT` and `ART_OUTPUT`. When changing the output directory, use its baseline JSON path for `ART_REFERENCE`.

The independent editor must inspect all 18 matched full views, particularly the 667 × 375 and 844 × 390 front/side/rear pairs, and record whether the existing face/collar/scarf separation improves without weakening Nightglass's identity. Revise or reject if it does not. Candidate rendering, matched draw/upload measurements, that independent decision, and the existing six-hero/camera/gameplay/release/live gates remain pending. The headless fixture is Chromium/SwiftShader evidence, not a physical iPhone/Safari performance claim.
