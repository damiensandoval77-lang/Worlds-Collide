# Zenith expansion — completed release program

User direction: make the ship substantially larger and less plain, with different designs and focused agents building separate aspects. This supersedes the initial small diagnostic-only ship scope for this program.

Implementation, independent review and public acceptance are complete. Version `0.29-expanded-zenith`, commit `e00df9cacd68fd302c9e5e99a06d8c5fa78e6578`, passed candidate #67 and [production workflow #68](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50428708626), including exact public-byte verification and the full live RPG/campaign suites. See the [release record](ship-expansion-release.md) for measured scope, exact integrated department commits, acceptance evidence and limitations.

## Three implementation lanes

- Spaceship / ship_architecture_v029: own spaceship-hub.js under the coordinator lease plus features/spaceship/**. Expand the three existing decks with at least six useful rooms, broad connected routes and loops, preserve all canonical stations/gates/lifts and the current control/camera systems. Measure actual union floor area before and after. Do not edit build-parts.
- World Art / ship_art_v029: own features/world_art/** and tests/world_art/**. Build original, recognizable room landmarks, material palettes, floor/wall details and silhouettes with authoritative collision descriptors. Coordinate coordinates and helper APIs with Architecture; no camera/input edits.
- Missions / ship_activities_v029: own features/missions/** and tests/missions/**. Build optional ship activities through a small explicit context/activate/update/draw/snapshot adapter. Preserve canonical interaction priority and all campaign/mastery/reward/save behavior. Coordinate new-room anchors with Architecture and visual states with Art.

The coordinator integrates assembly, rendering hooks, test fixtures, version metadata and publication. All new modules are source files, not edits to generated HTML. Shared adapters are serialized. Independent editors review the combined implementation and actual captures before publication.

## Acceptance

A larger footprint alone is insufficient. New rooms need recognizable silhouettes and a visible purpose. Ground routes and working elevators remain usable by all six heroes. New solids share movement/camera bounds. Every new room needs native phone-size and desktop rendered review, with manual camera and real input coverage. Optional activities must react visibly, handle repeats/cancellation/transitions and never invent progression rewards.

Required existing candidate and live tests remain intact. Source measurements, actual test results, exact commits and rendered evidence determine completion. Emulated devices do not establish physical phone acceptance.
