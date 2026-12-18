# Independent Enemy AI & Bosses package review

- Editor: `/root/enemies_editor`
- Lead: `/root/enemies_lead`
- Source baseline: `1cad1b651adb1bdbdae782dbddad8e006aa5b023` (v0.28)
- Review date: December 18, 2026
- Decision: **Approved for building the bounded scope**, after the corrections below.

This is an independent source and design-readiness review. It does not approve an implemented feature, report a new gameplay pass, or mark enemy behavior live. AI-001 remains ready; AI-002 through AI-004 remain queued. Exact reviewed document hashes are in `review.json`.

## Evidence inspected

The review inspected the actual `update()`, `spawn()`, `enemyMove()`, warning rendering, checkpoint and campaign code in immutable `build-parts/part-013.txt`; the `hurt()`, `damagePlayer()`, root/movement, finish and update adapters in `rpg-combat.js`; the query-gated fixture and simulation stepping in `rpg-verify.js`; `trainingRoute()` and `trainingAI()` in `hero-movement.js`; the assertions in `identity-combat-verify.cjs`; the count-checked RPG assembly insertion; and the ship update wrapper. The package's referenced source paths were also validated.

The lead correctly identified independent ordinary attack starts, the existing melee/beam/blast roles, 0.42/0.72-second ordinary warnings, 0.9-second boss warnings, third-attack boss melee selection, boss resistance, and the single incoming-damage adapter. The Null Regent approach issue remains a source inference awaiting reproduction, as the brief states.

## Findings and corrections

| Severity | Finding | Correction accepted in this package |
| --- | --- | --- |
| High | The default RPG fixture runs the separate practice-course AI. Reducing its cooldown would not exercise the campaign attack director. | AI-001 now requires chapter 0 with a real fight/fight2 phase, mission update loop/map, and inactive practice-course loop. The old hero fixtures and training AI stay unchanged. `hero-movement.js` is included in the source map. |
| Medium | A least-recently-served rule could still grant to the first array caller without examining all eligible enemies. | Arbitration now collects the complete eligible set before granting each simulation step's turn, rechecks the selected enemy, and must not reorder the shared enemy array. The three-attacker fairness criterion remains explicit. |
| Medium | Slot completion was ambiguous when an attack missed, was blocked/absorbed, or left a visible beam tail. A successful HP reduction must not be the release trigger. | The ordinary slot ends at authoritative contact resolution, including miss, obstruction, invulnerability, perfect block and full absorption. The 0.34-second beam visual tail is cosmetic. Focused negative cases must prove exactly one release and a subsequent grant after the gap. |
| Medium | The queued boss recovery proposal could imply there was no existing recovery delay or shorten the baseline cooldown. | The brief and AI-003 now preserve the 2.0-second commitment cooldown. The proposed 0.6-second stationary punish window fits within that cooldown. |
| Low | The proposal did not explicitly contrast current windup pausing during stun with its new cancellation behavior. | The source table now records current stun timing and identifies ordinary stun cancellation as a behavior change requiring Combat's contract review. Root remains movement-only. |
| Low | The ownership table omitted the department's request directory. | Added `company/requests/enemies/**`; requests do not grant themselves edit permission. |

## Remaining implementation obligations

Integration must still provide the bounded assembly hook and active fixture without modifying `build-parts`. Combat must agree on the proposed enemy event namespace, cancellation and damage contract. These are dependencies of runtime wiring, not existing APIs or completed work. The 0.25-second turn gap and boss stationary window are starting design targets awaiting real play and rendered review.

The editor for the implementation must inspect actual warning/contact sequences and verify all six heroes, save/checkpoint reset, defensive outcomes, rewards and training isolation. Emulated touch evidence must not be described as physical-phone testing. No runtime file, shared workflow, asset or save format changed during this package review.

## Package verification

The backlog contains four ordered tickets, exactly one ready and three queued. Every source path exists. The package passes the company's department validator with independent identities and hashes for the final brief/backlog. No fresh gameplay suite or visual candidate was run for these document-only corrections.
