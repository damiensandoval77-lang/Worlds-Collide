# PROG-002 independent starting-profile preparation review

Reviewer: `/root/review_missions_progression_v030`\
Date: 2026-12-19\
Manifest author: `/root/progression_build_v030`

Reviewed [PROG-002-profile-manifest.md](PROG-002-profile-manifest.md), exact SHA-256 **`c3db1b83a372264e689cdb1e3697f504c5bb25ada89bed96375a19a96a697fe7`**, against [PROG-002-measurement-plan.md](PROG-002-measurement-plan.md), SHA-256 `14fea2b823cf15efd41f3d3648f62d5aa47ef8d3cc46a7dfe1360c2dc1eae21a`.

## Decision

**APPROVED as a bounded starting-profile definition and measurement-preparation artifact. No correction is required in the reviewed manifest.** The fixed seven-point build, custom ability order, default control preferences and campaign envelopes are explicit, valid experimental choices consistent with the existing measurement plan.

This accepts the profile definition, not execution or results. Integration's verified public v0.30 binding, confirmation of unchanged encounter/reward rules, and actual isolated starting-state exports remain required before measurement. PROG-002 remains queued. This preparation review is separate from current publication and changes no release gate, runtime, tests, rewards, saves or backlog state. Only this separate review file was written.

## Independent preparation checks actually performed

I inspected the actual loader/serializer and neighboring lifecycle source, recomputed the documentation recipe's UTF-8 values, and used isolated in-memory initialization with read-only supplied storage values. These are preparation checks, not gameplay or pacing observations.

- All four mastery strings match their specified byte lengths and complete SHA-256 values.
- All **24 hero/profile records** passed through the actual inspected mastery initialization and `getProgress()` source without changes to XP, rank keys/values or loadout order. Derived level, spent/available points and XP progress match the manifest.
- All **24 campaign-envelope/selected-hero combinations** retain their documented fields under the actual campaign loader.
- The default control string is exactly **94 bytes**, hashes as declared, and retains its exact value through the inspected control-preference initializer.
- All **12 listed primary-source fingerprints** match the inspected local files. Local commit `894e3b32adf92841e73370c7fe3f3a72fbaa2339` resolves to tree `d9229b2243380b36c6677c562975dd1f135a706b`. The local assembled HTML matches `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842`.
- Initialization made **zero storage-write calls**. No grant, combat, phase, finish or browser operation was used to manufacture an observation. No browser, CI or new gameplay test was run.

The local source/runtime checks do not establish public-byte identity or deployment acceptance. The manifest correctly leaves that binding unassigned.

## Profile and loader findings

| Profile | XP / level | Total points / spent / available | Loadout | Decision |
| --- | --- | --- | --- | --- |
| `fresh-0` | 0 / 1 | 2 / 0 / 2 | Canonical order | Valid explicit fresh mastery payload, distinct from a missing legacy key. |
| `established-600` | 600 / 6 | 7 / 7 / 0 | Canonical indices `[1,2,0]` | Valid seven-point selected build for every hero. |
| `cap-approach-1030` | 1030 / 9 | 10 / 7 / 3 | Same custom order | Valid; 70 XP into the current 120-XP step. |
| `capped-1200` | 1200 / 11 | 12 / 7 / 5 | Same custom order | Valid; `xpIntoLevel=0`, `xpNext=0`, with unspent points allowed. |

The actual node order is force, reach, sustain, reserve, impact, mastery, each capped at two ranks. Reach requires force, reserve requires sustain, and mastery requires impact. Pattern `[2,1,1,1,1,1]` satisfies these prerequisites in loader order and spends exactly seven points; it is retained without normalization loss for all six heroes. The six IDs and all default/custom ability arrays match the source. This is a reproducible selected build, not an observed typical or equally powerful player build.

The mastery serializer stores only XP, ranks and loadout under the six hero IDs inside `version:1`. Derived level, point totals and XP progress correctly stay out of storage. The manifest also keeps profile/attempt identifiers and hashes in external evidence, preserving the existing schema.

### Verified mastery-value digests

| Profile | Bytes | SHA-256 |
| --- | ---: | --- |
| `fresh-0` | 1204 | `d0949395df6c5840f1007162c64fc2b6d9fd55e52ec25f9c0969d3d0308ff1ca` |
| `established-600` | 1216 | `bbd6924017f88d3064d0368e3c6b726ca819026bb4cce748a53ec6f754192687` |
| `cap-approach-1030` | 1222 | `f10ec8939f9ff5e8f7f3ba7a9040b656ed6f1a959830ed0bb143a1dc9286152f` |
| `capped-1200` | 1222 | `f22663d0498c9e5188d10d4e72e81093219fa8228bcdaf707eab23971bed4dd8` |

These identify the documented input strings, not browser-exported saves or measured outcomes.

## Campaign and storage separation

All six existing keys and value types are correctly distinguished: campaign JSON, `version:1` mastery JSON, absent checkpoint at a new full-run start, control JSON without a version field, station-discovery array, and raw `operations` deck string. The station IDs match the source. The controls' separate `persisted` flag and deck write handling are not incorrectly combined with the sticky campaign/mastery/checkpoint `storageOK` flag.

The selected stage 0/1/2/7 envelopes use unlock counts 1/2/3/8 and prior-completion lists `[]`, `[0]`, `[0,1]`, and `[0,1,2,3,4,5,6]`. They preserve canonical gate checks for each selected hero. They are explicitly constructed fixture histories; the document correctly avoids claiming organic beginner progression or onboarding evidence from a later-chapter fresh hero or an established hero paired with an uncompleted campaign.

Identical saved control preferences can resolve to different pixels after viewport fitting. The requirement to capture actual layout, input mode, viewport and adjustments therefore remains necessary. The verified preference-string hash is `c2c734360a62c41ffe047ebb76fcd34e2352124fb0f9154adf479a5fcdb871d8`.

## XP, ownership and retry ledgers

The manifest's arithmetic matches the bound reward and receipt source. The following are **source-derived expectations**, not performed runs:

| Meridian start | After ordinary kills / after boss | Effective clear XP | Final XP / level | New points over full run / clear alone |
| --- | --- | ---: | --- | --- |
| 0 XP | 90 / 160 | 90 | 250 / 3 | 2 / 1 |
| 600 XP | 690 / 760 | 90 | 850 / 8 | 2 / 1 |
| 1030 XP | 1120 / 1190 | 10 | 1200 / 11 | 2 / 1 |
| 1200 XP | 1200 / 1200 | 0 | 1200 / 11 | 0 / 0 |

With the documented spending frozen, final available points are respectively 4, 2, 5 and 5. A legitimate retained-state second full run ends at 500, 1100, 1200 and 1200 XP under the same single-hero/no-retry assumptions. The 1030 profile reaches 1084 and level 10 on the third opening kill, then 1190 before clear; injecting 1190 at start would be a different clear-only fixture.

The split-hero control is also correct. Switching after the opening gives the first fresh hero 54 XP and the second 196. Starting both at 1030 instead puts the second hero at 1136 before clear, making its effective clear grant 64, not 10. This demonstrates why per-recipient before/after ledgers are necessary. A captured receipt remains attached to the hero credited at clear. The receipt source calculates earned points from the change in available-plus-spent budget, so starting/unspent points are not misreported as newly earned.

At the cap, an actual positive nominal grant can still call persistence while adding zero effective XP. Training excludes the ordinary kill grant entirely. The manifest correctly treats these as different events rather than equating every zero delta with training or a missing grant.

Whole-wave retry retains already credited mastery; legitimate reconstructed-enemy kills can earn 18 again, subject to the recipient's cap. The plan and manifest correctly keep attempt identity distinct from duplicate grant/finish callbacks. New fixture samples can be reset independently, but replay, retry, abandon/resume and reload must retain their actual state without reseeding. Spending or changing ability order creates a changed-build sample, rather than silently altering the baseline comparison.

## Recovery and durability findings

Recovery branches must originate from actual runtime checkpoints with their raw values and all six hero records captured. The manifest does not invent checkpoint positions or enemy state. It correctly separates the existing stage-0 `missionObjective` object from the base `{stage,phase,x,y}` shape. Valid known group IDs are filtered/deduplicated in canonical order; an invalid extension restores 0/2. A valid two-group task payload can enter the canonical reinforcement transition on restoration without awarding XP.

Checkpoint validation, selected-hero restoration, full-wave reconstruction and the stage-7 natural-versus-restored roster difference remain unchanged. A one-group rescue checkpoint restores its saved rescue progress without recreating the opening wave. Hub return retains the checkpoint, while explicit chapter start clears it. Abandonment preserves kill XP but awards no clear; loading itself grants nothing and creates no new receipt.

The failure ledger correctly keeps mastery write, checkpoint removal and campaign write distinct. In-memory progress and durable values can diverge, and the shared saving warning is sticky. A leftover boss checkpoint after failed removal can be restored on reload; that is not an automatic new clear grant. Fault-injection samples must record surviving bytes and subsequent reload behavior without rollback, grant retry or an init script reseeding the original profile. Controls/deck failures retain their separate treatment. No atomic-save promise is introduced.

## Measurement-plan consistency and remaining readiness

The primary six-hero fresh/600 cohorts, stage 1/2/7 comparators, Meridian cap controls, ownership control, training exclusion and recovery ledgers remain the reviewed plan's scope. Defining four reusable profile families does not authorize a broader encounter matrix or changed enemy budgets. In particular, the Meridian 1190 pre-clear expectation cannot be transferred to other chapter counts. Future AI-002 and MIS-002 behavior remains outside the preserved baseline study.

The manifest makes the required evidence separation clearly: source expectations; explicitly assisted deterministic accounting; and later native-input observations from the accepted runtime. Preparation normalization does not establish route completion, elapsed combat time, cap-arrival timing, human playtime, device FPS, touch usability or balance. The campaign fixtures are disclosed as constructed inputs, and the profile hashes are not presented as actual browser exports.

This review satisfies the independent profile-definition preparation decision. Before execution, Integration must still bind the accepted public commit/runtime and evidence, confirm unchanged source contracts, and capture the actual raw key values and normalized six-hero/control starting snapshots in an isolated context. Preserve absence versus JSON null and the raw deck string, seed only a new independent sample, and retain an immutable external export before the first measured action. Source/runtime changes require a focused rebind. The current player's durable save is outside this fixture work.

## Primary-source basis

The manifest's twelve-file fingerprint table was independently matched in full. The substantive checks used [rpg-combat.js](../../../rpg-combat.js) for initialization, serializers, grants, switching and training; [build-parts/part-013.txt](../../../build-parts/part-013.txt) for campaign/checkpoint/discovery loaders and lifecycle; [control-settings.js](../../../control-settings.js) and [spaceship-hub.js](../../../spaceship-hub.js) for their separate preferences; [meridian-rescue.js](../../../features/missions/meridian-rescue.js), its [adapter](../../../features/missions/meridian-rescue-adapter.js) and [hooks](../missions/MIS-001-hooks.json) for rescue restoration; and [clear-receipt.js](../../../features/progression/clear-receipt.js) with its [completion adapter](../../../features/progression/completion-adapter.js) for actual deltas, navigation and saving notices. The existing [attack-director adapter](../../../features/enemies/attack-director-adapter.js), [input adapter](../../../game-input.js) and [counted assembly](../../../apply-departments.py) retain their reviewed boundaries.

Approval binds only the exact manifest and plan digests named at the start. No preparation result in this report certifies public release or changes ticket state.
