# AI-001 independent implementation and visual review

## Decision

**Accepted for integration: the first-chapter ordinary-enemy attack-turn pilot. No component source or visual blocker found. The full candidate and public-release gates remain Integration's responsibility.**

Reviewer: independent implementation editor /root/review_combat_enemies_v030. Review date: 2026-12-19, America/New_York. No runtime, test, backlog or review.json changes were made by this editor. This approval covers AI-001, not later spacing, boss-pattern or campaign-rollout tickets.

## Provenance

| Item | Exact reference |
| --- | --- |
| Local integration baseline | 51e7d91a432f5b7194c267fa528401491193b3a2, with intentional integration changes |
| Department builder commit | cb10db79b86bb7451355dbea3dfa65073d4816d9 |
| Reviewed combined-preview source | 83d5e09d55dcdb9d0b21d43822d39020e6292ddc |
| Reviewed tree | 078b21a7ce8d721b726e4705a2052c30460249ba |
| Run / enemy job | 50452430078 / 155673380592 |
| Artifact ID | 17294952604 |
| ZIP SHA-256 | fb0ed52e65465ae2100c163672a5437f1264d856a983004751a31265a8f6b322 |
| report.json SHA-256 | 130fec57874af6ac88c58d5ff442c6c772221647f1a9a30b3e0c344e1382c677 |
| ai-001-evidence.json SHA-256 | b54ee8929f27f6191addc30368510ac9ec80749fe74d564c829b6941ac1d5e1b |

[Preview run](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50452430078).

The editor downloaded the artifact through GitHub, independently matched the expected digest, rejected traversal/symlinks/excessive sizes, and extracted it under _qa/departments-v030/run-50452430078/department-enemies-50452430078/departments/enemies/. Both reports were examined and **all 27 actual timed PNGs were directly opened**. No local browser was launched.

## Source findings and Combat boundary review

Scope is chapter index 0, ordinary fight/fight2 actors, outside practice: player-facing Chapter 1. Bosses, other chapters and training retain their prior attack behavior.

The pure director collects the complete eligible set before selecting by least-recently-served order and stable encounter-local IDs. It does not reorder the shared enemy array. Commitment rechecks readiness; an unsuccessful recheck consumes no turn. Intent IDs remain monotonic across reset, and matching actor/token guards reject stale callbacks.

The adapter projects the original stun/cooldown decrement during selection, then checks current readiness at the real attack-start branch. Waiting actors keep cooldown and attackCount and receive no hidden warning. Original tells remain 0.42 seconds for melee/blast and 0.72 seconds for beam. Committed target coordinates are copied and remain fixed.

The slot ends at the original contact check, independently of HP loss. Miss, obstruction, invulnerability, perfect block and full barrier absorption release it; the 0.25-second simulation gap follows resolution/cancellation. The beam's visual tail does not hold a slot.

**Combat interruption contract accepted:** a positive stun cancels a pending ordinary warning, clears only wind/mode, preserves stun and cooldown, and requires a full new warning later. Root remains movement-only. Death, removal, encounter replacement, reset, defeat and backward simulation time release/reset state. Scheduling uses simulation time and freezes while paused.

Counted assembly hooks gate the existing ordinary start branch and bracket the original damage expression: if(hit&&lineClear(e,p))damagePlayer(e.boss?19+stage*1.5:9+stage*.5,.55). All incoming damage still enters the existing Combat defense adapter. There is no alternate HP subtraction, health increase, reward change or director persistence field. Trace history is bounded and snapshots copy records. Integrated resetPlayer/lose hooks clear reservations. Immutable build-parts are not edited.

## Focused verification independently rerun

Command: node --test tests/combat/finisher-presentation.test.cjs tests/combat/finisher-resolver.test.cjs tests/enemies/attack-director.test.cjs.

The command succeeds. AI contributes **nine passing groups** covering complete-set fairness/stable ties, failed recheck, cancellation/world/clock/stale-token behavior, a 12-second immutable campaign loop, cooldown/stun projection, root/death/removal, HP-independent resolution, pause, and out-of-scope encounters.

The immutable-loop harness executes the original loop with focused engine stubs. The real assembled browser gate supplements that evidence for defenses, saves, integration and rendered warnings.

## Actual browser results

The department report is passed and records **16 acceptance groups**. Its real campaign fixture uses walkable positions on the chapter-0 collision map, canonical first/second-wave counts, original actor order and the original update path. Practice is explicitly inactive, and no invulnerability is granted to hide overlap.

| Evidence | Observed result |
| --- | --- |
| Twelve-second mixed-role trace | 720 simulation frames; 16 commitments and 15 resolved contacts |
| Maximum simultaneous ordinary windups | 1 |
| Fairness | IDs 1 → 2 → 3 repeatedly; every initially eligible actor served before repetition |
| Inter-turn gap | 0.25 seconds, within floating-point roundoff |
| Original tells | 0.42 seconds melee/blast; 0.72 seconds beam |
| Normal damage continues | Faultline HP 175 → 53.5 over the unattended trace |
| Second wave | Canonical two actors, same slot contract |
| Miss/obstruction/invulnerability | Release once with zero HP loss |
| Aegis actual perfect block/counter | Zero HP loss; counter damages the recovering attacker |
| Stoneguard actual absorption | Barrier 60 → 51.9, no HP loss, following turn proceeds |
| Stun/root/reset/death/checkpoint/pause | Expected cancellation or movement-only behavior; no stale contact |
| Six heroes | Every hero damages an enemy during warning and cooldown recovery |
| Scope | Boss, another chapter and practice do not acquire director turns; practice grants zero XP |
| Equivalent saves | Coordinator disabled/enabled runs have byte-identical saved values for equivalent actions |
| Runtime errors | Gate finishes after asserting no page exceptions |

The six heroes' first-basic warning/recovery damage is respectively 28/28, 20/20, 22/22, 18/18, 16/16 and 26/26. This confirms that coordination does not create immunity during an attack or recovery.

Save equality isolates the AI switch within the combined preview. It does not claim that unrelated Missions checkpoint changes are absent from v0.30; the same candidate mission fields occur in both compared runs. No AI state is stored.

## Independent visual assessment

All nine timed frames at each of desktop 1280×800, touch 844×390 and touch 667×375 were opened: before 0.10/0.46/0.78 seconds, and after 0.10/0.46/0.85/1.46/1.78/2.18 seconds. Filenames use ai-001-VIEWPORT-before/after-TIME.png.

| Relative time | Observed after sequence |
| --- | --- |
| 0.10 seconds | One melee ring and committed actor; the other two remain waiting |
| 0.46 seconds | Melee resolves; no new active warning during the gap |
| 0.85 seconds | Beam actor raises its attack and shows a target ring at the committed location |
| 1.46 seconds | Player is displaced to a walkable location; the beam remains aimed at the old point and misses |
| 1.78 seconds | The brute's distinct large blast warning starts |
| 2.18 seconds | Blast resolves, with its original effect and damage feedback |

The before frames show three overlapping red warning rings. The after sequence is visibly easier to parse because the core warning is isolated. Red warnings remain visible against the bright plaza; the attacker's raised arm, ground ring and later effect form a readable sequence. The central cues and the beam's fixed endpoint remain visible in both landscape-touch widths. The existing UI covers parts of some outer ring arcs, especially on 667×375, but does not hide the active actor or core cue in the reviewed scenes. No new rendering defect or misleading simultaneous damaging warning was observed.

The visual evasion is staged with the query fixture's validated walkable player-position change. It proves fixed-target avoidance in the real attack loop; it does not prove native touch-input latency or physical-phone ergonomics. Full warning duration and the precise gap are established by the trace, not inferred solely from sparse screenshots.

## Reviewed local source hashes

| File | SHA-256 |
| --- | --- |
| features/enemies/attack-director.js | 2a43dffd9f154c4bb22b342688bc647cdbe2857d20298cfb94f4342b025f2752 |
| features/enemies/attack-director-adapter.js | d32148bd3f9395880ca1475cd99d57e80168a5991b733b9298cd74f780d14326 |
| apply-departments.py | 058e243a20c1d267e3c678ce852506ddb392f027317466857fffd6151eb5defd |
| rpg-combat.js | 59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04 |
| tests/enemies/attack-director.test.cjs | 408acdf83cc78b68efaa15692eb29c6e4f425e0bc8381fef25a245d7a5ef9384 |
| tests/enemies/campaign-loop-harness.cjs | 9b8fa7539a0d588e7a992562e59bb6fa84bf6ee4ef0608d1e9b93b31529f76cd |
| tests/enemies/attack-turns-fixture.js | 5bbb38426ffda424ed3201e7de9fbd2b3cf77697d531e59ddce4373111fccd27 |
| tests/enemies/attack-turns-verify.cjs | bed12224d2f1134f7b6599f511739455ea1b4df1349c1d3642f6412dd5f3b15f |

## Release boundary

The source, focused behavior and actual visuals meet this pilot's component acceptance. Integration still owns full combined candidate checks and public verification. Any later relevant runtime change requires review of its effect. This report does not declare v0.30 live or complete the later Enemy AI & Bosses queue.

## Exact-source candidate rerun: release run 71

On 2026-12-19, independent editor /root/review_combat_enemies_v030 confirmed the following successful rerun through GitHub job and artifact metadata:

| Item | Reference |
| --- | --- |
| Candidate commit | 23b4b38dd688a89fbd7213dffd337a7e1787acef |
| Candidate tree | 84dcda5c321da62e21f6f74425f20ef4f6d459ab |
| Release run / number | 50454263907 / 71 |
| Enemies job / conclusion | 155679274397 / success |
| Artifact ID / name | 17295614905 / candidate-enemies-50454263907 |
| GitHub-recorded artifact SHA-256 | be33561b674d5cd448df039e14e555608c341fbe544163dc0f27edb1732dbbcb |

[Exact-source rerun](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50454263907).

Complete remote-tree comparison against the prior integration review found only the mission touch-driver correction, service comparison staging and spaceship-only runner assertions. Enemy runtime, campaign fixture and verifier are unchanged. Existing assembled HTML still hashes to aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842. The detailed delta audit is recorded in company/programs/v030-integration-review.md.

This update records the successful current job and published artifact metadata; the manual visual evidence remains the 27 directly inspected frames described above. The current archive was not downloaded again and no new image inspection is claimed. Component acceptance carries forward. Full candidate completion and subsequent public verification remain required before live status.

## Public component acceptance: production run 73

On 2026-12-19, independent editor `/root/review_combat_enemies_v030` **accepts AI-001 on the published build** after reviewing the current public reports and critical original timed frames. This is the Enemies component decision; Integration still owns the complete release decision and ticket-state transition. The preceding 11,216 bytes remain unchanged, with SHA-256 `647881177ece636ff9be94aec12e3d71e606a217d2a8627951048a2a01e520e1`.

| Binding | Exact reference |
| --- | --- |
| Public game | https://damiensandoval77-lang.github.io/Worlds-Collide/ |
| Production run / branch | `50458562435` / `main` |
| Published source | `609ed3179e3e8b80106facde16a5577a9b3e134b` |
| Accepted source tree | `7797b8e33de5eb432cd8d86aaa5e55c72d79376c` |
| Live Enemies job | `155710100934` |
| Artifact ID / name | `17299774397` / `live-enemies-50458562435` |
| Independently calculated ZIP SHA-256 | `f9c34bfbf7f055eafea98bfaf2a7a9fdc8e3c7bb4e8e51a2c321d2ecd50810a6` |
| Public `report.json` SHA-256 | `2d68394fb98c7a2b523a1d5a8bfb8f73ecb8dc45f9288b367be176ceb75ac7c8` |
| Public `ai-001-evidence.json` SHA-256 | `01b6b288a3d3643bc0c193a772a648b85b5a8f2723261a01175135df52e2f783` |

The saved GitHub artifact metadata identifies the exact run, main branch and source above; its recorded digest matches the locally calculated ZIP digest. All 29 extracted files match their archive members byte for byte. Evidence is under `_qa/departments-v030/run-50458562435/live-enemies-50458562435/`. The reviewed workflow passes the deployed Pages output as `GAME_URL` to the live department job. Integration separately verified the completed job log's public URL and all 16 passing groups, plus the public-core byte comparison and gameplay gates. That public-byte check binds this source to the unchanged 1,596,032-byte HTML, SHA-256 `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842`; no additional browser session or test run is claimed by this editor.

Both current public reports were inspected. The department result is passed with **16 acceptance groups and 27 recorded timed frames**. The actual 720-frame mixed-role trace again contains 16 commitments and 15 contacts, maximum one active warning, turn order `1 → 2 → 3` before repetition, original 0.42/0.72-second tells, and a minimum measured inter-turn gap of 0.2499999999999991 seconds. HP falls from 175 to 53.5 during the unattended trace. Actual miss, obstruction, invulnerability, perfect block and barrier absorption release the turn without requiring HP loss. Stun cancellation, movement-only root, stale-callback rejection, checkpoint restoration, pause, all six heroes' warning/recovery damage, out-of-scope encounters and equivalent-save checks remain successful.

**Fourteen current public PNGs were directly opened:** desktop before 0.10 and after 0.10/1.46 seconds; 844×390 before 0.10 and after 0.10/1.46/1.78; 667×375 before 0.10 and all six after frames at 0.10/0.46/0.85/1.46/1.78/2.18. The baseline shows overlapping warnings; the coordinated sequence isolates the melee warning, clears it during the gap, shows the beam's fixed target and miss after displacement, then gives the brute its own large warning and contact effect. The active actor and central cue remain visible in all inspected layouts. Existing touch controls and dialogue cover portions of outer ring arcs, especially at 667 pixels, without introducing a new hidden core warning in these views.

The current visual evasion still uses the fixture's validated walkable displacement. These frames and simulation traces support the bounded campaign coordination contract, not native-input latency, physical-phone ergonomics, Safari behavior or later AI-002 spacing. The exhaustive earlier source and visual review is retained above; unchanged component code was not retested locally. No runtime, tests, backlog or `review.json` were changed. **No public AI-001 blocker was found.**
