# v0.30 shared integration and release-safeguard review

## Finding

**No unresolved source-level release blocker found in the reviewed integration.** A retained ship verifier's obsolete v0.29 expectation was a concrete compatibility problem; the coordinator corrected it to a strict v0.30 expectation. That fix is included in the reviewed candidate and does not relax the ship assertions.

This is an independent integration review by /root/review_combat_enemies_v030 on 2026-12-19, America/New_York. It supplements department component reviews. It does not declare the full candidate or the public release passed; those executions must finish against the exact release source.

## Exact source and method

Reviewed candidate: [95c8e2feebff989d7974357e2eace80011a4849c](https://github.com/damiensandoval77-lang/Worlds-Collide/commit/95c8e2feebff989d7974357e2eace80011a4849c), branch release/living-worlds-v030, tree 454c835be37d4e762a4b58d5d2d551cf390d45fc.

The editor independently fetched the Git commit and recursive tree through the GitHub connector. The commit points to the stated tree and preserves the integration baseline plus six department parents. All 23 reviewed local files in the hash table below have Git blob hashes matching that exact remote tree.

Runtime, test and workflow files were read only. No build or browser was launched for this integration audit. Existing generated output was inspected without modification. The only edits authorized separately were the Combat/Enemies state-only bookkeeping described below and this report.

The fourteen immutable build-parts concatenate to SHA-256 5557d537bd3e8bfcfce17dea05dd33d42e2cfa3f94a48e73d445db2d102ff4c4, independently verified. Existing assembled index SHA-256 is aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842. The coordinator separately reported a successful fresh assembly and performance preflight; this editor does not represent those as newly rerun checks.

## Assembly and shared runtime boundaries

The source ordering is coherent and was confirmed in the existing assembled output. Progression receipt rules precede RPG combat; combat precedes the finisher and enemy/mission modules; completion adapter precedes its UI instance. Input and hero movement initialize before ship activities, service state, ship artwork, hub and the shared activity adapter. These modules initialize before the initial hub/menu call. Exactly one final 0.30-living-worlds version marker is present.

apply-departments.py asserts each engine integration string occurs once. Its enemy hooks collect before the original loop, gate the original start branch, record the original commitment, and bracket the unchanged damagePlayer call. Its mission hooks reset state, begin objectives, extend/restore the checkpoint, and substitute mission presentation and interactions at the designated original sites. apply-spaceship.py runs afterward, retaining the canonical station/cargo adaptations. No second independent enemy loop or incoming-damage path is inserted.

The enemy reset wrapper executes before the original reset clears actor/world data. The mission reset occurs inside that original reset; restoration subsequently reconstructs the correct objective/encounter. Original start, hub, checkpoint restore and completeSite transitions remain responsible for phase and spawning. Canonical first/second-wave counts and finish behavior are not duplicated by the adapters.

The finish wrapper captures the credited hero and progress immediately around the existing 90-XP grant, then invokes canonical finish once. The cleared guard remains. Only afterward does Chapter 1 receive the presentation receipt. Canonical campaign persistence and checkpoint removal retain ownership; the receipt does not award or save another reward.

## Pointer ownership and receipt lifetime

The ship activity adapter retains the existing interact pointer owner and original down/up/cancel/lost-capture handlers. It captures intent only after the original handler accepts that pointer. A second pointer cannot overwrite the accepted intent. Release validation occurs synchronously around the original up handler, and finally clears the scoped release record.

Optional ship actions must match anchor and visit. Mission objectives use a key containing objective, generation and group identity. A press on one keyed target cannot release into a different target or ordinary action. Release still passes through the canonical bounds/availability checks; cancellation and lost capture clear the corresponding owner. Existing keyboard/compatibility-click handling remains in place. Both optional providers observe context changes even when canonical actions have priority, so leaving the deck or encounter invalidates their prior visit.

Completion navigation consumes its token before calling Next, Station or Replay. Reentrant/double/detached handlers cannot navigate a later run. Modal replacement and close invalidate the current receipt/token, while the original menu pointer filter remains. Present runs after canonical buttons and handlers exist; receipt insertion then wraps those handlers. The original sticky storage-failure flag is reflected rather than overwritten with a success claim. No reward retry or persistence repair is added by presentation.

## Release gates and retained test compatibility

The workflow's original verify job still assembles, checks static performance and existing ship rules, captures the ship/camera preview, runs all-six-hero RPG acceptance, and runs campaign input/gameplay smoke. The added six-way department matrix supplements these checks.

Publication requires both verify and the entire departments matrix. There is no continue-on-error escape. fail-fast:false preserves all department results without making failure acceptable. Publication is restricted to main; a release-branch run cannot deploy.

The uploaded Pages artifact is uniquely named with run ID and attempt. The deployment job reassembles the checked-out source and compares public index bytes with that exact assembly before accepting the URL. Existing public RPG/gameplay tests follow. The six live department jobs depend on successful deployment verification and receive its URL. The art subprocesses inherit GAME_URL as well; the live art path is not silently redirected to a local server.

The changed retained test assertions were examined against the baseline:

- rpg-smoke.cjs now requires exactly 0.30-living-worlds.
- tests/spaceship/ship-expansion-acceptance.cjs now requires exactly 0.30-living-worlds. This is the coordinator's concrete compatibility fix; its other assertions are unchanged.
- performance-verify.cjs loads the required new material module for its existing math VM. No performance threshold or comparison was weakened.
- The existing gameplay, movement, joystick, jump, camera, control, traversal, combat-feel, identity, save and ship expansion suites remain registered.

The strict-version search found no remaining 0.29-expanded-zenith expectation in executable source/tests/workflows. New focused checks do not replace full regression. A passing component preview alone is not sufficient to mark the release live.

## State-only bookkeeping independently refreshed

The editor changed COM-001 and AI-001 from ready to review. Programmatic whole-object comparison and the actual diff confirm that this is the only backlog change in each file. Their six later tickets remain queued with unchanged scope, acceptance and cross-department dependencies.

| Backlog | Prior SHA-256 | New SHA-256 |
| --- | --- | --- |
| combat/backlog.json | 1feca3bd0dad765f16c859495540fe4c15c0dcdfe9f0fdab9705a379aa420d63 | c503ab050cbcf3e29d62f0d07184864c39ccdefb3e80c938bcc105f50ac0e08e |
| enemies/backlog.json | b3c716eb661ecdb0d95c12fd853d7cadc00ec74c97150e5db8f1852697ed1765 | dfe4ec96cbc8dfd47b088c1a0c3dfbf084493176d37c6ad6c46684768b034dd6 |

Each design review keeps its original lead/editor identity, approved_for_build status, brief hash and findings. Only its backlog hash was rebound, with a separate state_review record naming this actual editor, both hashes, the component report, preview source, unchanged scope and pending release/public verification.

The editor independently ran python company/studio.py validate: **six packages and 24 tickets passed**. This validates coordination metadata, not gameplay. The six first-ticket component reviews may progress through candidate acceptance and then live only with corresponding exact-source candidate/public evidence. The later 18 tickets should remain queued until individually selected and their retained dependencies are satisfied; queued work must not be described as already implemented or continuously running.

## Reviewed candidate file hashes

| File | SHA-256 |
| --- | --- |
| assemble-game.py | 776e7ab725f87d318a2aca9a0065e807573d43e6095e88acdc9af43921e9301e |
| apply-rpg.py | 8403635912346e4a72c28e5301a787fb0361da96b0a8e3085c2a1c192acca516 |
| apply-feel.py | 3dbd4e4b7fa48e624bea64137d83c956a865e6fd95abac8c7afd3c8213d9b0fc |
| apply-identity.py | 9b1cfa08cc1c177d0b706693fcffc0387fcf03be35c14a48367e4627fcfe553c |
| apply-departments.py | 058e243a20c1d267e3c678ce852506ddb392f027317466857fffd6151eb5defd |
| apply-spaceship.py | 896be631853be68d9a4d07fbe3a6c56a708b96497023c5052932e62e8d3b3e42 |
| apply-art-direction.py | 88f19a5384fd2d093950585de8d822fd80ebc3316da5d4e14ffb37fb801ec13d |
| rpg-combat.js | 59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04 |
| rpg-ui.js | 4fd5ff38ae46ea50bd63abe258ce079bc69a217de5f79f4c0ea40b29596c81af |
| game-input.js | 8a332a9a80a2968661b34b79566374bc9faa2cb6bf85bffbb42000c87577c2b7 |
| ship-activity-adapter.js | 89dd9f1157f79e7f1d0fdebf4224cb146f3c99e7df43427e8a205d0b28ed4fcf |
| spaceship-hub.js | 8067f7286e13fbedae40424416f8f5494e8d93962c43d06aaee4d671595cf388 |
| features/progression/clear-receipt.js | 7f35bb926b4fbf17a7888bbbe530cd07a5303ab7c77c2b6ba85e19c84b9c31ab |
| features/progression/completion-adapter.js | 302e6762b02d1fed030dda28e0192a0250a543e0aa9f214ade11183ff962466a |
| features/missions/meridian-rescue-adapter.js | 1bfcae14154d2ad2df9cfd2f17ec60f51548a33c3300c49ac713101fb105a1ed |
| features/spaceship/service-diagnostic.js | e30605adf40aed8b09ec3e054e0c96039d74b37ca5e2782fafa477f218a5f0ef |
| company/requests/missions/MIS-001-hooks.json | df3f539c456a8d98854ed913acdebb4a4af456a4b4d110bf166dc82921be8574 |
| .github/workflows/pages.yml | 1c26c2cccbe6844cabc5921bdf8db5f7fe729b94027c615cb004e50e90599a7e |
| department-acceptance.cjs | 9aede0df89b0015acf1660bf7050d030e58404061f5d9ea9a9160e5bfb7deaa1 |
| rpg-smoke.cjs | 418a0e132bce99d9319894cb10b240d932dbb986b7b7fae5c30327a22d60d0e1 |
| gameplay-smoke.cjs | 46edf1f67ab3a2f20ee78916e8a70c25b048174b7fbb2585d4b9397b28447c45 |
| performance-verify.cjs | 87c6549f430610317de6580991163bd4fdbb9e4f1c349e7c8f197f59cba641e1 |
| tests/spaceship/ship-expansion-acceptance.cjs | a0f9ab3b23773b5f21530bf44495b55f62817fc1a9a10eb11eaaecab30401b0d |

## Remaining release condition

No additional optional test expansion is requested by this review. Finish the already-required exact-candidate suites and remaining department editor gates, publish only after they pass, and then finish the existing public-byte and live suites. If a relevant reviewed source file changes, evaluate that diff before carrying this approval forward. This document itself is release evidence to be added after the reviewed candidate snapshot.

## Verification-only delta accepted for release run 71

Independent editor /root/review_combat_enemies_v030 audited this delta on 2026-12-19. **No source blocker or weakened acceptance assertion was found.** This accepts the verification corrections; it does not mark the complete candidate or public release passed.

Current candidate: [23b4b38dd688a89fbd7213dffd337a7e1787acef](https://github.com/damiensandoval77-lang/Worlds-Collide/commit/23b4b38dd688a89fbd7213dffd337a7e1787acef), tree 84dcda5c321da62e21f6f74425f20ef4f6d459ab, [release run 50454263907, number 71](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50454263907).

The editor independently fetched both exact remote trees, the current commit and the prior three file contents. Comparing the complete trees against the previously reviewed 95c8e2feebff989d7974357e2eace80011a4849c found exactly the three changed files below, with no added or removed files. All three local files match their current remote Git blobs. No runtime, asset, assembly or publication workflow changed. The existing assembled HTML still independently hashes to aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842.

| Changed verification file | Current SHA-256 | Current Git blob |
| --- | --- | --- |
| tests/missions/meridian-rescue-acceptance.cjs | cac84af07f820ab8ae146ffe85b3b694cbebbabcf39d1c229a21c3f2e1d5645b | 6d7488a58b3997c72bb0566d1056c0e5ba6ffd79 |
| tests/spaceship/service-diagnostic-acceptance.cjs | 190b617b8b0e8b868551da431e27b665c612ba08a8881238ffc291d6ada3db1a | ef4d3d47b51234a5de12da75eb21b1569661a0ef |
| department-acceptance.cjs | f5dc471c571ef8ce2f7b7c8d1d1d1bbe250590a6af2e54af77734394eaf4415d | 3ba409af664dd8253d35617b57e1ded3d7952f43 |

These hashes supersede the prior versions only for this current delta; the earlier source and evidence records remain historical provenance.

### Correction review

The mission driver changes only the camera contact ID from 32 to 15. It remains separate from joystick contact 11 and Use contact 14. The native CDP touch path, ownership waits, actual yaw-change assertion, route traversal, completion and state assertions are unchanged. This repairs the reported Chromium contact rejection without substituting a query action or skipping an assertion.

The service verifier freezes simulation before Play and runs the same visibility and six-hero approach prelude for both baseline and activated captures. The original idle-frame, actual arm visibility, native input, motion, lifecycle and save checks remain. Its description now accurately calls the baseline the unchanged idle arm on this candidate. This is a controlled inactive-feature comparison, not a claim that the baseline page is an older release.

The department runner requires that idle control before running the active cycle. It pairs five phases in each of the verifier's three fixed layouts: idle/start, 0.75 seconds, 1.50 seconds, 2.25 seconds and 3.00 seconds. All 15 pairs require actual arm-frame records, baseline phase idle, no visual override and zero diagnostic starts; matching simulation time within 1e-8; identical player position, hero bounds and camera fields; and finite, equal drawCalls, streamBytes, heroBytes and heroUploads. The finite checks prevent missing metrics from passing through equality of undefined values. Existing service assertions separately require the active phase, visible motion, exactly one start/completion and three-second duration. An assertion failure propagates to the department job.

### Run evidence observed

The GitHub run API independently confirms run number 71, the current head SHA and release/living-worlds-v030 branch. At this audit snapshot the full candidate job and Spaceship were in progress; the following department jobs had completed successfully:

| Department | Job ID | Artifact ID |
| --- | --- | --- |
| Combat | 155679274235 | 17296735134 |
| Enemies | 155679274397 | 17295614905 |
| Missions | 155679274291 | 17296920517 |
| Art | 155679274389 | 17296411978 |
| Progression | 155679274246 | 17296017813 |

The matched baseline/cycle execution must finish successfully; this source audit does not pre-approve its result. No new tests or runtime edits were made for this delta audit. Prior component visual approval is retained for unchanged runtime, and current Combat/Enemies rerun references are appended to their individual reports. Public-byte and live verification remain required after all candidate/editor gates pass.


