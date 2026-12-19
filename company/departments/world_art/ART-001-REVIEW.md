# ART-001 independent implementation and visual review

## Decision

**Accepted as a bounded component for integration.** The matched renders show a modest, visible improvement in Nightglass's face/collar and scarf/torso separation at normal phone size. The complete model-array comparison confines the edit to the permitted material colors. This decision does not approve the complete v0.30 release or establish public/live acceptance; the coordinator must retain and pass the combined six-hero, ship, camera, input, campaign and publication gates.

- Independent editor: `/root/review_art_ship_v030`.
- Builder: `/root/art_build_v030`; owned source handoff `fdc1751bbb21a182ad920770a1054b55a7f44889`.
- Integrated candidate inspected: `83d5e09d55dcdb9d0b21d43822d39020e6292ddc`, version `0.30-living-worlds`.
- Browser run: [Department implementation preview 50452430078](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50452430078), Art job `155673380559`.
- Artifact: `17294949226`, `department-art-50452430078`.
- Artifact ZIP SHA-256: `ad9d6fb22c7783a0b618ca127f86a38173d26eb39c613bd1fe74d083d990877e`.

The editor independently checked the downloaded ZIP digest and GitHub artifact metadata, including the run and head SHA. Evidence was inspected under `_qa/departments-v030/run-50452430078/department-art-50452430078/`. No local Chromium launch was attempted.

## Visual evidence actually inspected

The editor opened all 36 original full-frame PNGs: the 18 `baseline-*` and 18 `candidate-*` files for `1100`, `844` and `667` widths, Engineering and Meridian scenes, and front/side/rear views. These were actual rendered game views, examined in matched pairs without relying on enlarged crops. The corresponding heights are 650, 390 and 375 pixels.

| View family | Native-size observation | Decision |
| --- | --- | --- |
| Engineering front, all three layouts | The small warm face is more distinct from the darker neck collar. The face retains its original warm skin-tone family; the unchanged mask, hair and eyes remain recognizable. | Accept. |
| Engineering side, all three layouts | The ear/nose profile and narrow face strip remain legible. The collar separates from the skin, and the visible scarf edge is easier to follow. The geometry and silhouette are unchanged. | Accept. |
| Engineering rear, all three layouts | The lighter lavender scarf separates clearly from the violet armor trim and dark torso. The diagonal shape and hanging tip retain Nightglass's costume identity. | Accept. |
| Meridian front/side, all three layouts | Outdoor shading makes the face change subtler, particularly at 667 pixels wide, but the warm facial strip remains easier to distinguish from the collar. No bleached highlight or bright distraction was introduced. | Accept as an incremental material improvement. |
| Meridian rear, all three layouts | The scarf root, diagonal section and tip read more clearly against the dark back armor. The result preserves the original silhouette and remains subordinate to the scene and controls. | Accept. |

No new edge clipping, lost hero opacity, masked control, geometry intersection or competing highlight was observed in these matched frames. This is a color refinement of the existing model, not evidence of a replacement character model or a completed overhaul of all six heroes.

## Independent source and data checks

Inspected the department brief, queue and original design review; the semantic surface registry; the material module; the full-array test; the candidate handoff; and the recorded rendered reports. Independently ran:

```sh
node tests/world_art/nightglass-materials.test.cjs
```

The test passed against the combined source. It executes the actual mesh builder with baseline and candidate material profiles, validates the baseline against pre-authored array hashes, and compares float32 bit patterns. Exactly **1,240 packed-color components** differ across the nine permitted ranges. Every other Nightglass component/color, every index, rig input and clip remains exact. The other five complete hero arrays are byte-identical. The existing even-blue-bit encoding and normal-play fallback behavior pass.

| Hero | Vertices | Triangles | Hero stream bytes | Changed color components |
| --- | ---: | ---: | ---: | ---: |
| Faultline | 13,781 | 5,718 | 551,240 | 0 |
| Daybreak | 12,215 | 5,196 | 488,600 | 0 |
| Stormwright | 13,502 | 5,625 | 540,080 | 0 |
| Nightglass | 13,811 | 5,728 | 552,440 | 1,240 |
| Silkshift | 13,485 | 6,414 | 539,400 | 0 |
| Aegis | 13,724 | 5,699 | 548,960 | 0 |

The editor also independently compared the two capture reports. All 18 paired views have identical viewport, scene, player position/facing, idle pose, game time `2.25`, camera, model bounds and version. All six warmed resource rows match. The Engineering fixture retains four draw calls and 487,920 non-hero stream bytes; Meridian retains five draw calls and 68,880 non-hero stream bytes. Nightglass retains one 552,440-byte hero upload. No new recurring pose storage or dynamic-array allocation appears in these samples.

Both capture reports pass, contain 18 views and six resource rows, and record no page errors. Every view has an empty stale-message field, no game/GL error and full hero opacity. Pixel-mask bounds match exactly. The color-based hero pixel counts differ by at most five pixels between a few pairs; these tiny differences do not change bounds or geometry and are not evidence of missing geometry.

## Evidence hashes

| Evidence | SHA-256 |
| --- | --- |
| Integrated `portrait-mesh.js` | `19f3adde67db1c8aa20a1d94dcd492121ca72ebd5777e04998935d9eca6e4883` |
| `features/world_art/nightglass-materials.js` | `977847f1e4fa3e3626bd2dec9193107433cdbb43c0fca1cb32b9b506b85ddfca` |
| Candidate Nightglass vertex array | `14c60da0a02d8965cca30303526e766c0451af726d7984cc14f53e18fdee9a02` |
| Artifact `baseline-captures.json` | `8f60f74c0a03083cf9b198651985d02ab15d0cf6a20d30695e7cff1b47f45461` |
| Artifact `candidate-captures.json` | `9a24c6873e1703a1d781da8c571752cdaff0056da50687bcf55cc24f8160188e` |
| Artifact `material-array-report.json` | `7d935716f41f6ee8d7cd29566f589335edc9bc96aa1fc559e7cf2241f5970395` |

## Remaining release requirements and limits

No component blocker remains. The static matched study does not replace combined animation, ship/input/camera and six-hero regression. The coordinator must bind the accepted material source to the final release candidate, retain the existing complete gates, verify the deployed commit/bytes and finish live browser acceptance before marking ART-001 live.

The evidence comes from Chromium with software rendering and emulated phone viewports. It is not physical iPhone/Safari acceptance or a phone FPS measurement. Original skill atlases/vista, shaders, textures, save contracts and controls are outside this material change. No runtime source, brief, backlog or original review hash was modified by this independent editor.

## Current public artifact review — production #73

**The ART-001 material component's public rendered evidence is independently accepted for source `609ed3179e3e8b80106facde16a5577a9b3e134b`.** This remains a subtle refinement of the existing Nightglass materials. It establishes neither a character redesign nor completion of the later five-hero art queue. Overall production approval and ticket-state updates remain with the coordinator after every required gate and independent review is complete.

| Public evidence | Exact reference |
| --- | --- |
| Main workflow | [Production run 50458562435 (#73)](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50458562435) |
| Source recorded in artifact metadata | `609ed3179e3e8b80106facde16a5577a9b3e134b` |
| Artifact | `17299808483`, `live-art-50458562435` |
| Independently recomputed ZIP SHA-256 | `fab1b68992f625d61af3ce8ab47fe61c00342d5a8d32c759b920e3f7b860fe98` |
| Original-material capture URL | `https://damiensandoval77-lang.github.io/Worlds-Collide/?verify=1&artStudy=baseline` |
| Candidate-material capture URL | `https://damiensandoval77-lang.github.io/Worlds-Collide/?verify=1&artStudy=candidate` |

The editor inspected the extracted artifact under `_qa/departments-v030/run-50458562435/live-art-50458562435/`, recomputed its ZIP digest, and checked the saved GitHub artifact metadata for artifact ID, run, main branch and exact source. Both capture reports identify the public URL and `0.30-living-worlds`, pass with 18 views each, and contain no page errors. The department report passes. The baseline is the original-material control on the same public build; it is not an earlier deployed version.

The current material-array report is **byte-identical** to the previously independently validated report. Its mesh/material hashes and full-array findings remain the accepted ones: 1,240 packed-color changes inside the nine permitted surface ranges, all other Nightglass components unchanged and the other five complete hero vertex arrays unchanged. No old source test was rerun merely to reproduce that identical evidence.

Independently recomputed all **18 public matched-view comparisons** and all **six resource rows**. Viewport, scene, player/facing, idle pose, clock 2.25, actual camera, model and pixel-mask bounds match exactly. Full opacity, empty stale-message fields and zero game/GL errors remain recorded. The only color-mask pixel-count variation is at most five pixels. All recorded render-resource counters match; variable CPU timing is excluded from resource equality and is not interpreted as physical-device performance. Engineering retains four draw calls and 487,920 non-hero stream bytes; Meridian retains five and 68,880; Nightglass retains one 552,440-byte hero upload.

All **36 current PNG files are byte-identical** to their corresponding earlier fully inspected originals. The editor additionally opened **12 current full-frame PNGs** in six original/candidate pairs: Engineering front at 844 and 667, Meridian front at 844 and 667, Engineering rear at 844, and Meridian rear at 667. The face/collar difference is slight, particularly outdoors; the scarf's lighter lavender separation is easier to see from behind. These native-size views retain the same identity, silhouette, controls and composition, with no new visual blocker. Current side/desktop coverage is carried by verified image identity to the prior direct inspection; this addendum does not claim all 36 files were reopened.

| Current report | SHA-256 |
| --- | --- |
| `baseline-captures.json` | `7550c17f870aa57b0f70a0a5e5b51ab296f3f2cf315386ac1bf6ef33a46f1bba` |
| `candidate-captures.json` | `6906d3c3414fca291cf0a395d911a247dd49cf1e9791d946070c8dfe471a312f` |
| `material-array-report.json` | `7d935716f41f6ee8d7cd29566f589335edc9bc96aa1fc559e7cf2241f5970395` |
| `departments/art/report.json` | `3222053c92e0da05e3fdac380f665de48e0731180aae33952bdbef8746e90105` |

This review adds current public component evidence only. It makes no physical iPhone/Safari or phone-FPS claim and changes no runtime, backlog or original design-review metadata. The coordinator separately records deployed-byte verification and the complete release outcome.
