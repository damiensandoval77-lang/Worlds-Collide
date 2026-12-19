# PROG-002 proposed starting-save profile manifest

## Status and source binding

**Measurement preparation only.** This document fixes proposed profile inputs and their source-derived normalized values for independent review. No PROG-002 gameplay, pacing, duration, cap-arrival or device measurements were collected. No runtime, test, save schema, reward, encounter, backlog or release gate is changed. PROG-002 remains queued; this preparation does not gate the current v0.30 release.

Prepared by `/root/progression_build_v030` on 2026-12-19 for the existing [PROG-002 measurement plan](PROG-002-measurement-plan.md). Profile approval and Integration's accepted public baseline are **pending**. Production #73 being in progress is not public acceptance.

| Inspected preparation input | Exact binding |
| --- | --- |
| Local source commit | `894e3b32adf92841e73370c7fe3f3a72fbaa2339` |
| Local committed tree | `d9229b2243380b36c6677c562975dd1f135a706b` |
| Measurement-plan SHA-256, including its Enemies/Combat acknowledgement | `14fea2b823cf15efd41f3d3648f62d5aa47ef8d3cc46a7dfe1360c2dc1eae21a` |
| Locally assembled runtime | `0.30-living-worlds` |
| Local `_site/index.html` SHA-256 | `aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842` |
| Public measurement baseline | **Unassigned.** Integration must record the accepted public commit, runtime hash and acceptance evidence before execution. |

The local runtime digest matches the proposal's inspected runtime; that comparison does not establish deployment or public-byte identity. If relevant source or the accepted runtime differs, compare and rebind this manifest before measurement. The source fingerprints at the end bind the rules used below.

## 1. Existing storage contract

All values below belong to existing keys. Profile names, attempt labels, hashes and observation records belong in external evidence; they are not additional saved fields or keys.

| Existing localStorage key | Actual value format | Proposed initial fixture value / handling |
| --- | --- | --- |
| `worlds-collide-v1` | JSON object with `unlocked`, `completed`, `hero`, `fragments` | One campaign envelope from section 2. No `version`, mastery, attempt or profile field. |
| `worlds-collide-rpg-v1` | JSON object `{version:1,heroes:{...}}`; each hero stores only `xp`, `ranks`, `loadout` | One complete six-hero payload from section 3. |
| `worlds-collide-v9-checkpoint` | JSON object with `stage`, `phase`, finite numeric `x`,`y`; existing optional `missionObjective` extension | **Absent** at a new full-run start. Recovery cases retain an actual checkpoint produced during that attempt, as specified in section 5. Do not encode absence as an empty object or a new schema. |
| `worlds-collide-controls-v1` | JSON object with `buttonScale`, `joystickSensitivity`, `cameraSensitivity`, `deadzone`, `positions` | The exact default-preference JSON below, shared by all four profile families. This value has no `version` field. |
| `worlds-collide-v10-station-discoveries` | JSON array of existing station IDs | `[]` in these isolated starting templates. Existing valid IDs are `east`, `west`, `south`, `north`, `observatory`. Do not clear this key during a measured lifecycle or claim a discovery solely to configure a profile. |
| `wcZenithDeckV1` | Raw string, not JSON | `operations`. Existing accepted values are `command`, `operations`, `engineering`; absence/invalid values leave the current default at `operations`. |

Source: [campaign/checkpoint/discovery loader](../../../build-parts/part-013.txt), [mastery loader and serializer](../../../rpg-combat.js), [control preferences](../../../control-settings.js), [deck preference](../../../spaceship-hub.js), and the existing [mission checkpoint hooks](../missions/MIS-001-hooks.json). Service-worker cache/session bookkeeping is outside these game-save profiles and must not be represented as mastery or campaign progress.

### Controls remain a separate, constant input

The canonical UTF-8 value, with no trailing newline, is:

```json
{"buttonScale":1,"joystickSensitivity":1,"cameraSensitivity":1,"deadzone":0.07,"positions":{}}
```

Its length is **94 bytes** and SHA-256 is `c2c734360a62c41ffe047ebb76fcd34e2352124fb0f9154adf479a5fcdb871d8`.

The current loader clamps button scale to 0.85–1.25, joystick sensitivity to 0.75–1.4 and camera sensitivity to 0.5–1.8, fixes deadzone at 0.07, and accepts finite normalized position coordinates clamped to 0–1. Supported position IDs are `attack`, `jump`, `dash`, `guard`, `special`, `skill2`, `skill3`, `ultimate`, `interact`, `stick`. All four proposed families leave `positions` empty, allowing the existing layout solver to place the current controls. Record the actual viewport, input mode, resolved layout and any fitting/adjustment separately; the same saved preferences need not produce the same pixel positions on different screens. Do not alter joystick, camera, movement or action behavior to normalize timings.

Controls saving has its own `persisted` status. Its failure is not the same flag as the campaign/mastery/checkpoint `storageOK` warning. Ship-deck persistence also has separate error handling. Record the actual affected key instead of treating all local saving as one transaction. These distinctions follow the sources above.

## 2. Campaign envelope and selected hero

Hero indices are fixed: **0 Faultline, 1 Daybreak, 2 Stormwright, 3 Nightglass, 4 Silkshift, 5 Aegis**. Bind each separate cohort run to one index `h`. Change only the `hero` number in the selected starting envelope; all six mastery records come from the same complete profile family. Keep the other five records available for before/after ownership comparisons.

| Planned route | `unlocked` | `completed` | `hero` | `fragments` |
| --- | ---: | --- | --- | ---: |
| Chapter 1 / stage 0, first clear in this isolated campaign | 1 | `[]` | `h` | 0 |
| Chapter 2 / stage 1 comparator | 2 | `[0]` | `h` | 0 |
| Chapter 3 / stage 2 comparator | 3 | `[0,1]` | `h` | 0 |
| Chapter 8 / stage 7 comparator | 8 | `[0,1,2,3,4,5,6]` | `h` | 0 |

For example, the exact Chapter 1/Faultline campaign value is:

```json
{"unlocked":1,"completed":[],"hero":0,"fragments":0}
```

These are valid, explicitly selected fixture histories. A 600-XP or capped hero paired with an uncompleted Chapter 1 is not evidence of an organically played beginner save. Likewise, a fresh hero in a later chapter describes zero mastery with an already-unlocked campaign, not fresh-player onboarding. Comparator templates preserve the normal gate checks; no function may bypass the `stage < save.unlocked` condition. Primary fresh/600 cohorts and selected comparators remain the measurement plan's scope; defining all profile variants does not claim they have been run or expand encounter budgets.

The campaign loader accepts integer completed stages 0–7, normalizes unlock count to 1–8 and hero index to 0–5, and normalizes fragments independently of mastery. All proposed inputs are already within those bounds. The shard balance starts at zero here; pickups/discoveries during a run are actual campaign changes to record, not clear XP or a new reward currency.

**Legitimate replay continues the real post-clear state.** Use the existing Replay action and retain the actual mastery, campaign flags, selected hero, shard balance, controls and discoveries. Do not reseed a starting profile between a clear and its replay, death/retry, abandon/resume or reload. An independently reset comparison is a new fixture sample and must be labelled as such. Source: [canonical start/finish/restore](../../../build-parts/part-013.txt), [hero switching and rewards](../../../rpg-combat.js), [guarded completion navigation](../../../features/progression/completion-adapter.js).

## 3. Exact six-hero mastery profiles

### Existing normalization and derived fields

The loader reads only mastery `version:1`. For each hero, XP is a finite-number conversion floored and clamped to 0–1200; mastery level is `min(11, 1 + floor(xp / 120))`. The total point budget is **2 + level − 1**. Each node is processed in the existing order, requires its prerequisite to have a positive accepted rank, caps at rank 2 and cannot spend more than the remaining budget. Loadouts retain valid unique ability IDs and append missing IDs in the hero's canonical order. [Source](../../../rpg-combat.js).

`level`, available `points`, `spent`, `xpIntoLevel` and `xpNext` are derived runtime snapshot fields. **Do not persist them.** The serializer stores only `xp`, `ranks`, `loadout` beneath each hero ID. At the cap `xpIntoLevel=0` and `xpNext=0`, with `Max mastery` presentation; zero `xpNext` is not another zero-sized level to gain.

### Full roster and ability order

| Index | Hero ID | Default loadout, slots 1 → 3 | Custom loadout, slots 1 → 3 |
| ---: | --- | --- | --- |
| 0 | `faultline` | `seismic`, `stoneguard`, `faultstep` | `stoneguard`, `faultstep`, `seismic` |
| 1 | `daybreak` | `lance`, `nova`, `sunstrike` | `nova`, `sunstrike`, `lance` |
| 2 | `stormwright` | `chain`, `tempest`, `conductor` | `tempest`, `conductor`, `chain` |
| 3 | `nightglass` | `darts`, `smoke`, `ambush` | `smoke`, `ambush`, `darts` |
| 4 | `silkshift` | `bind`, `cocoon`, `zipkick` | `cocoon`, `zipkick`, `bind` |
| 5 | `aegis` | `ricochet`, `bastion`, `counter` | `bastion`, `counter`, `ricochet` |

Every hero's six rank keys are its exact hero ID followed by `-force`, `-reach`, `-sustain`, `-reserve`, `-impact`, `-mastery`, in that order. `reach` requires `force`, `reserve` requires `sustain`, and `mastery` requires `impact`. The established pattern **[2,1,1,1,1,1]** spends 7 points and satisfies every prerequisite. The fresh pattern **[0,0,0,0,0,0]** spends none. The complete expansion recipe below enumerates every hero and generates all 36 exact keys without aliases.

| Profile ID, external evidence only | XP for each of the six heroes | Rank pattern | Loadout | Level | Total budget | Spent | Available | `xpIntoLevel` / `xpNext` |
| --- | ---: | --- | --- | ---: | ---: | ---: | ---: | --- |
| `fresh-0` | 0 | `[0,0,0,0,0,0]` | Default | 1 | 2 | 0 | 2 | 0 / 120 |
| `established-600` | 600 | `[2,1,1,1,1,1]` | Custom | 6 | 7 | 7 | 0 | 0 / 120 |
| `cap-approach-1030` | 1030 | `[2,1,1,1,1,1]` | Custom | 9 | 10 | 7 | 3 | 70 / 120 |
| `capped-1200` | 1200 | `[2,1,1,1,1,1]` | Custom | 11 | 12 | 7 | 5 | 0 / 0, Max mastery |

The 600/1030/1200 profiles deliberately keep ranks and ability order identical, so their cap comparison does not silently add a different build. This is a selected reproducible build, not a claim that it is typical, optimal or equally powerful across heroes. Capped heroes can still have unspent points; being level 11 does not mean every upgrade is purchased. Freeze ranks and loadout during a baseline sample; record any actual spending/equipment change as a changed-build sample rather than attributing it to XP pacing.

### Complete deterministic payload recipe

This documentation recipe returns the exact existing mastery JSON string. It performs no storage or game operation and adds no runtime API. Its profile names and lookup table are preparation metadata only; the returned value contains just the existing save schema.

```js
const roster = [
  ['faultline', ['seismic', 'stoneguard', 'faultstep']],
  ['daybreak', ['lance', 'nova', 'sunstrike']],
  ['stormwright', ['chain', 'tempest', 'conductor']],
  ['nightglass', ['darts', 'smoke', 'ambush']],
  ['silkshift', ['bind', 'cocoon', 'zipkick']],
  ['aegis', ['ricochet', 'bastion', 'counter']]
];
const suffixes = ['force', 'reach', 'sustain', 'reserve', 'impact', 'mastery'];
const definitions = {
  'fresh-0': {xp: 0, ranks: [0,0,0,0,0,0], order: [0,1,2]},
  'established-600': {xp: 600, ranks: [2,1,1,1,1,1], order: [1,2,0]},
  'cap-approach-1030': {xp: 1030, ranks: [2,1,1,1,1,1], order: [1,2,0]},
  'capped-1200': {xp: 1200, ranks: [2,1,1,1,1,1], order: [1,2,0]}
};
function masteryPayload(profileName) {
  const profile = definitions[profileName];
  if (!profile) throw new Error('Unknown documented profile');
  const heroes = {};
  for (const [id, abilities] of roster) {
    heroes[id] = {
      xp: profile.xp,
      ranks: Object.fromEntries(suffixes.map((suffix, index) =>
        [id + '-' + suffix, profile.ranks[index]])),
      loadout: profile.order.map(index => abilities[index])
    };
  }
  return JSON.stringify({version: 1, heroes});
}
```

Hash the returned UTF-8 string exactly: no BOM, indentation, extra wrapper or trailing newline. Object insertion order is the recipe's order. These digests bind the full six-hero mastery values, not an individual record or an observed browser export.

| Profile | Bytes | Mastery-value SHA-256 |
| --- | ---: | --- |
| `fresh-0` | 1204 | `d0949395df6c5840f1007162c64fc2b6d9fd55e52ec25f9c0969d3d0308ff1ca` |
| `established-600` | 1216 | `bbd6924017f88d3064d0368e3c6b726ca819026bb4cce748a53ec6f754192687` |
| `cap-approach-1030` | 1222 | `f10ec8939f9ff5e8f7f3ba7a9040b656ed6f1a959830ed0bb143a1dc9286152f` |
| `capped-1200` | 1222 | `f22663d0498c9e5188d10d4e72e81093219fa8228bcdaf707eab23971bed4dd8` |

**Preparatory source validation:** all four payloads were passed through the actual inspected `rpg-combat.js` mastery initialization in an isolated in-memory VM. All 24 hero/profile records retained the specified XP, ranks and loadout, with the derived values in the table. No `gainXP`, combat, browser or persisted-write operation was executed. This checks input normalization, not measured progression. A missing legacy mastery key also defaults to fresh in-memory progress, but its raw input remains absent and must not be misreported as the explicit `fresh-0` payload; keep legacy-loader evidence separate.

## 4. Source-derived reward expectations to compare with later observations

Every number in this section is an expectation from the bound source, not a new gameplay result. The Meridian full-run rows assume the selected hero receives **all five ordinary kills, the boss kill and one clear**, with no retry, no spending and no hero switch. Ordinary kill grants are nominally 18, the boss 70 and the successful clear 90; actual XP is capped per recipient. Rescue interactions, relay activation, choosing Replay and loading a save are not additional XP grants. [Reward source](../../../rpg-combat.js); [mission flow](../../../build-parts/part-013.txt); [rescue transition](../../../features/missions/meridian-rescue-adapter.js).

| Meridian starting profile | XP after 5 ordinary kills | XP immediately before clear, after boss | Actual clear XP | Final XP / level | New points across whole run | Points from clear alone | Final available points |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| `fresh-0` | 90 | 160 | 90 | 250 / 3 | 2 | 1 | 4 |
| `established-600` | 690 | 760 | 90 | 850 / 8 | 2 | 1 | 2 |
| `cap-approach-1030` | 1120 | 1190 | 10 | 1200 / 11 | 2 | 1 | 5 |
| `capped-1200` | 1200 | 1200 | 0 | 1200 / 11 | 0 | 0 | 5 |

The nominal full-run request is 250 XP. Effective gains in those four rows are respectively **250, 250, 170, 0**. A legitimate immediate second full Meridian run, using the real retained state, would end at **500, 1100, 1200, 1200** respectively under the same assumptions. Selecting Replay itself earns zero. Later chapters retain the measurement plan's separate nominal totals and actual role/phase differences; the Meridian 1190-before-clear expectation must not be copied to a comparator stage.

### Full-run 1030 → 1190 boundary

| Event, same credited hero throughout | XP after event | Level | Available points, 7 spent | Actual XP from this event |
| --- | ---: | ---: | ---: | ---: |
| Initial profile | 1030 | 9 | 3 | — |
| Opening kill 1 | 1048 | 9 | 3 | 18 |
| Opening kill 2 | 1066 | 9 | 3 | 18 |
| Opening kill 3 | 1084 | 10 | 4 | 18 |
| Two survivor groups completed | 1084 | 10 | 4 | 0 |
| Reinforcement kill 1 | 1102 | 10 | 4 | 18 |
| Reinforcement kill 2 | 1120 | 10 | 4 | 18 |
| Boss defeated | 1190 | 10 | 4 | 70 |
| Canonical clear | 1200 | 11 | 5 | 10 |

**1190 is an expected observed pre-clear boundary, not an injected starting value for this full-run profile.** Seeding 1190 and then calling finish would be a clear-only accounting fixture like PROG-001. Instant-killing, moving the player or invoking a phase/finish helper may support explicitly labelled arithmetic checks; those actions cannot be reported as a normally completed route or timed combat sample.

The clear receipt reports the captured active hero's actual before/after delta, not total run XP, all-hero XP or the nominal 90. Earned points are the change in total available-plus-spent budget; the two starting points and pre-existing unspent points are not newly earned. [Receipt source](../../../features/progression/clear-receipt.js).

### Ownership and retry distinctions

For a proposed ownership control, rotate the selected pair through `(h, (h + 1) % 6)` and use a normal hero switch after the opening wave, during the task phase. Record actual recipients of every grant; do not assign the entire run to the hero selected initially. Under `fresh-0`, the source expectation for that split is 54 XP to the opening hero and 196 XP to the second hero. Under the same split in `cap-approach-1030`, the second hero enters the clear at 1136 XP and can earn **64**, not 10, from the nominal 90 clear grant. These are examples to verify, not performed runs. The active hero at a kill/clear governs credit; a later switch cannot change a frozen receipt.

At 1200 XP the existing grant function may still be called and persist an unchanged capped balance. Distinguish a nominal grant request, effective XP delta and earned-point delta. Training enemies carry `training:true` and exclude ordinary kill XP; report that exclusion separately rather than conflating it with a capped campaign grant that has a zero effective delta. Source: [hurt/gainXP/finish and training](../../../rpg-combat.js).

## 5. Recovery, storage and reproducibility rules

Starting templates contain no checkpoint. Create recovery branches from an **actual** checkpoint saved by the accepted runtime, keeping all six mastery records and other keys from that exact boundary. Capture the raw value and normalized state rather than inventing coordinates, phase counters or enemy lists.

The existing checkpoint loader requires an integer unlocked stage and phase `task`, `fight2`, `relay` or `boss`, plus finite `x`,`y`. It does not store the hero, mastery, health, enemy HP/order, controls or an attempt number. Restoration uses the current selected hero and the canonical reset/map/phase reconstruction. In stage 0 `task` only, the existing optional extension is:

```json
{"id":"meridian-rescue","version":1,"rescued":["east-crossing"]}
```

That object belongs under the existing `missionObjective` property of the real checkpoint. The accepted group IDs are `east-crossing` and `east-transfer`; normalization filters unknown IDs, removes duplicates and orders known IDs canonically. A valid empty list means 0/2, either single ID means that group is saved, and both groups allow canonical completion into reinforcements on restoration. A legacy/invalid extension recovers as 0/2 for a valid task checkpoint. No separate rescue-save key is introduced. Source: [rescue normalization/checkpoint](../../../features/missions/meridian-rescue.js), [restore adapter](../../../features/missions/meridian-rescue-adapter.js), [counted integration hooks](../missions/MIS-001-hooks.json).

Recovery accounting must retain these distinctions:

- Death/retry or hub/reload/resume after one rescued group retains that checkpoint's rescue state; restoration itself awards no XP and does not recreate the completed opening wave.
- A reinforcement checkpoint restores the whole canonical wave. Mastery already earned before death remains; a legitimate re-kill can earn another 18 nominal XP, limited by the current hero's cap. Do not reseed pre-attempt XP, suppress legitimate re-kill rewards or treat that re-kill as a duplicate finish grant.
- Canonical new chapter start clears the checkpoint. Returning to the hub alone does not erase the existing campaign checkpoint. After a successful clear, checkpoint removal is separate from mastery and campaign writes.
- Abandoning before finish keeps actual kill XP and awards no successful-clear 90. Reloading performs no new grant and creates no transient receipt. Loading a retained boss checkpoint after a failed removal is different from automatically granting a clear on reload.
- Mastery write, checkpoint removal and campaign write can fail independently. Record the in-memory result, exact persisted key values, sticky saving warning and subsequent reload state. Do not retry a grant, roll back other keys, reseed on reload or label a partial save atomic. Any fault injection is a separate durability-control sample, not an ordinary pacing observation.

Source: [canonical lifecycle](../../../build-parts/part-013.txt), [mastery and credited clear](../../../rpg-combat.js), [saving feedback](../../../features/progression/completion-adapter.js). Natural and checkpoint-restored wave roles can differ because `enemies.length` is rebuilt; retain the measurement plan's stage-7 distinction instead of authoring a substitute roster.

Before future execution, instantiate reviewed templates only in an isolated copy/context, on the publicly accepted runtime. Export the real normalized starting state and the raw six keys, preserving absence versus JSON null and raw deck string versus JSON. Keep an immutable external copy of those exact bytes and their hashes. No current player save is changed by this preparation or its future fixture setup. Seed once before a new independent sample; reload and recovery must observe the actual surviving values without an init script reseeding them. Do not call `gainXP()` to manufacture starting XP inside a measured ledger.

Record the baseline and profile digest, campaign stage/history, selected hero, all six progress snapshots, actual controls/layout, start/replay/retry identity, natural phase transitions, real enemy roster/order, per-grant nominal amount and actual XP/point delta, active recipient, and the actual cap-reaching event. These are observation fields in external evidence, not save fields. Preserve pause time, camera adjustments, failures and any fixture assistance in the record. Use the current enemy/mission budgets; add no save field for a seed or new reproducibility mechanism.

Separate three evidence types explicitly: **source-derived expectations** in this document; **deterministic accounting fixtures** with disclosed assistance; and **native-input observations** from the actual accepted build. Automated native timings are software observations, not representative human completion times. Emulated touch is not physical-phone or Safari performance. No timing, balance or cap-arrival conclusion exists merely because the proposed input normalizes.

## 6. Independent preparation review and execution readiness

The reviewer can approve the bounded definition after checking the six IDs/ability orders, rank prerequisites and budgets, four payload hashes, campaign/control separation, source-derived arithmetic and lifecycle distinctions against the bound files. The fixed 7-point build and default controls are explicit experimental choices to approve, not hidden assumptions. The plan's existing Enemies/Combat encounter acknowledgement does not itself approve this new profile manifest.

Preparation remains separate from execution. Required before measurement: Integration's accepted public source/runtime binding; independent profile/owner approval tied to this file's hash; confirmation that the approved encounter/reward contracts are unchanged; and actual isolated starting-save exports with normalized six-hero and control snapshots. Those browser exports and public identifiers are pending, not supplied as observations here. No new CI job, test, release requirement or backlog transition is requested by this document.

### Inspected primary-source fingerprints

| Primary source | SHA-256 |
| --- | --- |
| [Immutable campaign and save engine](../../../build-parts/part-013.txt) | `78a38935b95db3779b3a6ce11348008e5d55e9eb2bb957befe2b42275e384007` |
| [Hero mastery, loadouts, rewards and clear capture](../../../rpg-combat.js) | `59438396ed654e5ae4b4f86955eead7197f82ac2d6eaf0d23a0613202b27aa04` |
| [Control preferences and validation](../../../control-settings.js) | `be913a963ff9a4f3dbf56916d036ffa52f5b79a7b43a35481e1becf52437ecee` |
| [Current input adapter](../../../game-input.js) | `8a332a9a80a2968661b34b79566374bc9faa2cb6bf85bffbb42000c87577c2b7` |
| [Ship deck preference and canonical stations](../../../spaceship-hub.js) | `8067f7286e13fbedae40424416f8f5494e8d93962c43d06aaee4d671595cf388` |
| [Rescue payload/normalization](../../../features/missions/meridian-rescue.js) | `d4bb279159b3099bf6e2d94c30d54c94d6ff5d6f9642d88c7f72d6f9729b29d1` |
| [Rescue transition/restore adapter](../../../features/missions/meridian-rescue-adapter.js) | `1bfcae14154d2ad2df9cfd2f17ec60f51548a33c3300c49ac713101fb105a1ed` |
| [Mission checkpoint integration hooks](../missions/MIS-001-hooks.json) | `df3f539c456a8d98854ed913acdebb4a4af456a4b4d110bf166dc82921be8574` |
| [Counted department assembly](../../../apply-departments.py) | `058e243a20c1d267e3c678ce852506ddb392f027317466857fffd6151eb5defd` |
| [Current ordinary enemy budget scope](../../../features/enemies/attack-director-adapter.js) | `d32148bd3f9395880ca1475cd99d57e80168a5991b733b9298cd74f780d14326` |
| [Actual clear receipt arithmetic](../../../features/progression/clear-receipt.js) | `7f35bb926b4fbf17a7888bbbe530cd07a5303ab7c77c2b6ba85e19c84b9c31ab` |
| [Completion navigation and saving notice](../../../features/progression/completion-adapter.js) | `302e6762b02d1fed030dda28e0192a0250a543e0aa9f214ade11183ff962466a` |
