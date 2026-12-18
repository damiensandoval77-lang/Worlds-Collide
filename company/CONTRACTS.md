# Integration contracts and first build wave

The six departments can develop isolated modules in parallel. Existing shared source stays under coordinator control. These are implementation requirements, not claims that new runtime APIs already exist.

## Shared boundaries

| Departments | Contract to preserve | First integration requirement |
| --- | --- | --- |
| Combat + World Art | Authoritative action identity, retained rig, final pose composition | Faultline's third basic needs a distinct swing identity and an actual enemy-hit count; the shared power clip and swing.hit flag alone cannot identify a successful finisher. |
| Enemies + Combat | One incoming-damage path, complete telegraphs, interruption and recovery | Arbitration considers the complete eligible enemy set. Attack-slot release follows resolution, including blocked or missed contact, independently of HP loss. |
| Enemies + Missions | Campaign encounter membership, phase and wave budget | Active AI fixtures use the real chapter update path; the separate practice-course loop cannot prove campaign coordination. |
| Missions + Progression | Checkpoint, canonical completion, clear grant and explicit replay | The two rescue groups add no rewards. Progression presents the existing actual clear grant and uses canonical start/finish behavior. |
| Spaceship + Missions + Progression | Hub activities, interaction priority and established saved state | The first diagnostic is transient, grants nothing and does not write campaign/mastery/discovery state. Later crew reactions read established milestones. |
| World Art + Spaceship | Surface identity, collision, occlusion and actual rendering cost | Material studies use exact surface ranges; occupied-room work measures the enclosed ship renderer and preserves routes and camera comfort. |

## Work allocation

The first three implementation slots should go to Combat, World Art and Spaceship. Their bounded presentation/material/activity slices can be developed in separate owned modules while integration agrees their narrow adapters. The next wave covers Enemy coordination, the Mission rescue state and Progression's completion receipt. Review and integration happen as soon as a bounded candidate is ready; no team needs to wait for an entire department program.

This order is a scheduling decision, not a hard dependency between unrelated tickets. The coordinator can change it when a blocker or a usable candidate changes the best order.

## Shared-file sequence

1. A builder inspects the current source and submits the exact shared paths/functions it needs, using the request template.
2. The coordinator chooses either an integration-owned adapter or a narrow lease based on the existing source commit.
3. One agent edits a shared file at a time. Shared RPG, rendering, input and assembly changes are serialized even when the department modules are developed concurrently.
4. The independent editor reviews the actual combined candidate and its evidence, not only the isolated module.
5. Integration preserves existing candidate checks, rendered review and public/live verification before any ticket becomes live.

The immutable build-parts source is never leased. Assembly patches must count and verify their target replacements rather than silently falling back after a source change.

## Acceptance ownership

Every department lead provides exact changes, failure cases and measured results. Its independent editor evaluates those results and the player-visible outcome. The coordinator owns combined six-hero/campaign/save/input/ship regression and publication. An integration pass cannot substitute for a missing department visual review, and a department approval cannot substitute for the combined release gates.
