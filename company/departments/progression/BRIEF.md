# Progression & Replayability

## Assignment and baseline

Lead: `/root/progression_lead`. Independent editor: `/root/progression_editor`. Branch: `company/progression`. Worktree: `../worlds-collide-teams/progression`.

Source inspected: v0.28, commit `1cad1b651adb1bdbdae782dbddad8e006aa5b023`.

The department makes existing advancement and replay choices understandable, then develops optional replay goals without invalidating old progress. This package establishes a builder/editor queue. It does not implement a new progression system or certify new gameplay as live. Camera, joystick, movement and button improvements remain regression requirements; reward presentation cannot slow or remap play.

## Existing systems and source evidence

| Area | Existing behavior | Source |
| --- | --- | --- |
| Per-hero mastery | Six independent progress records; 120 XP per level; maximum mastery 11; two initial points plus one per level. | `rpg-combat.js`: `key`, `XP_STEP`, `MAX_LEVEL`, `progress`, `getProgress()`, `gainXP()` |
| Trees | Six nodes per hero, two ranks each; prerequisite and point enforcement; real combat effects; free complete respec. | `rpg-combat.js`: generated `kits[].nodes`, `unlock()`, `respec()`, `rank()` and ability functions; `rpg-smoke.cjs`: prerequisites, real damage and respec assertions |
| Loadouts | Three existing skills reorder by swapping slots. Other heroes' skills are rejected; cooldowns remain keyed by ability ID. | `rpg-combat.js`: `equip()`, `skillForSlot()`, `skillStatus()`; `rpg-ui.js`: `wcLoadout()` |
| Mastery saves | Separate `worlds-collide-rpg-v1` key with version 1 and per-hero XP/ranks/loadout. Loader clamps XP, enforces prerequisite order and point budget, and filters invalid/duplicate abilities before filling missing skills. | `rpg-combat.js`: storage reader, `int()`, `progress`, `persistMastery()` |
| Earned XP | Ordinary mission kills grant 18 XP, bosses 70; training enemies grant none. Wrapped `finish()` grants 90 XP to the active hero before original completion and returns when already `cleared`. `gainXP()` clamps at cap. | `rpg-combat.js`: wrapped `hurt()`, `finish()`, `gainXP()`; `rpg-smoke.cjs`: mission/practice XP assertions |
| Replay | Eight sequential chapter unlocks. Completed chapters already replay with any hero. Completion offers Next chapter/Return to hub and Zenith Station, but no direct same-chapter replay or displayed chapter-clear mastery receipt. | `rpg-ui.js`: `missionMenu()`; immutable `build-parts/part-013.txt`: campaign loader, `persist()`, `start()`, `finish()` |
| Retry/checkpoint | Major objective phases persist; failure can restore checkpoint or restart. Completion clears checkpoint, marks completion and advances unlocks. | immutable `build-parts/part-013.txt`: `saveCheckpoint()`, `restoreCheckpoint()`, `clearCheckpoint()`, `lose()`, `finish()` |
| Saving feedback | Mastery, campaign and checkpoint writes are separate operations. Any caught write failure sets the shared, sticky `storageOK` flag false; completion can still earn XP in memory. These writes are not an atomic transaction. | `rpg-combat.js`: `persistMastery()`; immutable `build-parts/part-013.txt`: `persist()`, `clearCheckpoint()`, `finish()` |
| Shards | Campaign balance, separate from XP. Pickups increase it; first use of an existing station discovery grants three once. HUD displays balance. No purchase operation was found in inspected runtime sources. | immutable `build-parts/part-013.txt`: `useStation()`, `update()`, `persist()`; `rpg-ui.js`: `WC.updateHUD()` |
| UI/tests | Mastery meters, points, prerequisites and loadouts exist. Tests exercise actual upgrades, reload and old campaign values. | `rpg-ui.js`: `wcMastery()`, `wcTree()`, `wcLoadout()`; `rpg-smoke.cjs`; `spaceship-verify.cjs` |

Do not rebuild existing XP, trees, loadouts or replay as missing features. The absent clear receipt/direct replay action is source-observed. New optional challenges improving motivation is a design hypothesis requiring play evidence, not a diagnosed production defect.

## Ownership and integration

Exclusive future scope:

- `company/departments/progression/**`
- `company/requests/progression/**`
- `features/progression/**`
- `tests/progression/**`

Source focus is a reading map, not editing permission. Existing RPG/UI/CSS, assembly patches, root verifiers, input/camera and assets remain shared. `build-parts/**` stays immutable. Integration owns count-checked hooks and exact-file leases. A lease is internal coordination, not new user permission.

Proposed first hooks, **not existing APIs**:

1. Capture active hero and before/after `getProgress(capturedHero)` synchronously around existing `WC.gainXP(90)`. Preserve `cleared` guard and grant order; receipt code cannot grant XP. Freeze those values for this clear rather than recomputing them from a later active hero or current point balance.
2. After canonical completion, read the resulting `storageOK` flag, present the Chapter 1 receipt and bind Replay to `start(completedStage)`, capturing stage before navigation. Use one transient completion-instance guard for Replay, Next and Station: first accepted navigation consumes it; close/dismissal or replacement invalidates it. A detached old button or repeated event cannot act on a later run. Preserve the existing menu pointer-origin and keyboard behavior instead of introducing a second independent activation path.
3. Connect a focused `tests/progression/` fixture through the query-gated verifier for duplicate completion, cap boundaries, retry and replay without weakening current assertions.

The feature module transforms captured data into display data; it cannot mutate storage or call grant functions. Do not copy the original `finish()` wholesale. If no narrow hook preserves behavior, block with the exact integration conflict.

## First playable increment — PROG-001

After clearing Chapter 1, show mastery earned **for that clear** and allow replay without revisiting the map. Proposed labels: “Chapter-clear XP +N,” credited hero, mastery level, points gained from that grant, and next-level progress or “Max mastery.” Do not claim a total of enemy XP or shards from the run.

`N` is XP after minus before the existing grant, never hard-coded 90. Points gained means the increase caused by this grant, not the total unspent balance. The exact boundary expectations are:

| XP before grant | XP after | Clear XP | Mastery after | Points gained | Progress label |
| --- | --- | --- | --- | --- | --- |
| 0 | 90 | +90 | 1 | +0 | 90 / 120 XP |
| 100 | 190 | +90 | 2 | +1 | 70 / 120 XP |
| 1190 | 1200 | +10 | 11 | +1 | Max mastery |
| 1200 | 1200 | +0 | 11 | +0 | Max mastery |

Reaching the cap from 1190 still earns its final point; already being capped earns none. Shards, if shown, are “Shard balance,” not “Earned.” The receipt describes earned in-memory progress. Retain the canonical generic saving warning whenever `storageOK` is false, including a previous failure; do not claim all keys persisted, reset the flag, retry the grant, or add transaction/rollback behavior in this presentation slice.

Replay calls canonical `start()` for completed Chapter 1, starting one normal run with no reward for clicking. Keep Next chapter and Zenith Station. No new hero selector in this slice. Only the active hero receives clear XP; earlier enemy XP stays with its earning hero. No balances, ranks, loadouts, enemy counts, controls, movement, gates or save schemas change.

### Lifecycle and acceptance

- Complete real Chapter 1 objectives/boss: one existing grant, correct completion/unlocks, cleared checkpoint and receipt. Repeated `finish()` for the same clear gives no extra XP or second reward.
- Test the exact XP/level/point table above, including heroes with spent points so “points gained” cannot accidentally display total available points. Training stays non-rewarding.
- Switch heroes during a run. Only current hero receives clear XP; other five records and all ranks/loadouts stay intact.
- Replay once, rapid double tap and keyboard repeat: one intended start, no selection XP; a later complete replay intentionally earns the existing grant once. Exercise a stale old Replay callback after Next, Station, dismissal and a new completion. It cannot restart or navigate the current run. Duplicate callbacks, rerenders, menu reopening and canceled input are not reward sources.
- Failure/abandon gives no clear grant. Checkpoint restore/reload retain behavior. With successful storage writes, reload after completion preserves saved values and never replays a grant. Receipt is transient; no need to persist it.
- Inject a failure separately into mastery write, campaign write and checkpoint removal. Keep the actual earned receipt and canonical generic saving warning; do not pretend a partially saved clear is fully durable. Reload reflects whichever values actually persisted, under existing normalization, and creates neither a new receipt nor a new grant. Preserve existing behavior rather than introducing new transactional saves.
- Seed old campaign without mastery, valid version-1 mastery with custom ranks/loadouts, invalid/duplicate loadout entries and out-of-range XP according to existing normalization. Presentation cannot add/remove/rename keys; checkpoint, discoveries and control settings stay untouched.
- Independent editor views actual 667×375, 844×390 and desktop completion renders. Three actions and saving status must be readable/touch/keyboard reachable without clipped footer, overlap or lost focus. Check orientation recovery. Selector existence is insufficient.
- Focused lifecycle fixture plus integration-required RPG, six-hero, campaign and relevant touch regressions. No relaxed assertions; emulation is not physical iPhone/Safari evidence.

## Later queue

`backlog.json` is authoritative. PROG-002 measures advancement pacing before proposing balance changes. PROG-003 prototypes one optional Chapter 1 replay goal around accepted mission/enemy work with existing normal play/rewards intact. PROG-004 extends accepted patterns across the campaign with chapter-specific evidence.

Shard spending, new currencies, loot rarity and extra skill slots are outside this queue; value and save/balance consequences need a concrete proposal. No paid systems.

## Collaboration contracts

| Partner | Contract |
| --- | --- |
| Missions | Owns objective phases, clear conditions, retry/checkpoints and power gates. Canonical `finish()` stays sole completion path; Progression observes/presents. Its two-rescue-group Chapter 1 slice retains `completeSite → fight2 → relay → boss → finish` and adds no rewards. Both leads confirmed compatibility during setup. |
| Enemies | XP remains on real mission deaths, never training, decoys or duplicate notifications. Grant values stay unchanged. Proposed events are not existing APIs. |
| Combat | Preserve hero identity/timing, rank effects, loadouts/cooldowns. Serialize shared `rpg-combat.js`. |
| Spaceship | Existing discovery IDs/+3 first claims remain canonical. Proposed service-bay diagnostic grants no XP, shards or save writes. Reactions read completed/unlocked state; showing them cannot call `finish()`, `gainXP()`, `useStation()` or `persist()`. Leads exchanged this contract during setup. |
| World Art | Review reward hierarchy, icons and native phone-size composition. Preserve atlas provenance/mappings. No new art required for PROG-001. |
| Integration | Owns assembly, leases, save compatibility, candidate/live gates and publication. Department approval is not deployment. |

## Builder → editor → integration

Builder takes one ready ticket and hands over exact branch/commit, owned files, shared requests, save comparisons, command results, XP boundary/duplicate-event proof and actual before/after UI images. One pilot does not complete the roadmap.

Independent editor checks source claims, player outcome, truthful labels, cap arithmetic, hero ownership, replay/retry, touch/keyboard behavior and exact reviewed files. Setup review records findings/resolutions and hashes this brief/backlog. Later acceptance reviews actual implementation and renders; setup approval means ready to build only.

Integration combines accepted work, runs candidate gates and owns publication/live checks. Local passes cannot mark a ticket live. Durable files do not create a background service or permanent staffing.

## Setup verification

Source inspection and this brief/four-ticket backlog only. No runtime, save, test, workflow, art or shared-file changes; no fresh browser/gameplay/live pass claimed. Independent setup review and its corrections are recorded in `REVIEW.md`; `review.json` binds that approval to these exact files. Actual implementation and rendered acceptance remain future work.
