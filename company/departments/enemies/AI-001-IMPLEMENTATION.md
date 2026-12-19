# AI-001 implementation handoff

## Delivered increment

The owned implementation coordinates ordinary attackers in Chapter 0 `fight` and `fight2`. One actor reserves its original warning through the actual contact check; the next warning starts after a 0.25-second simulation gap. Selection considers the complete ready set and uses least recently served, with original actor order as the tie-breaker. Neither cooldowns nor the shared enemy array are reordered/reset to create fairness.

The implementation preserves ordinary `.42`-second melee/blast and `.72`-second beam tells, captured beam targets, damage amounts, spawn counts, health, movement speeds, rewards, and the existing incoming-damage gate. A miss, obstacle, invulnerability, perfect block, or full barrier still resolves the slot once. Beam art may remain after resolution. Root remains movement-only. Root approved ordinary stun cancellation for this pilot: clear the current `wind`/`mode`, retain cooldown/stun, and require the full original warning on a later commitment.

The pure director owns no DOM, engine, or storage writes. Its adapter performs only the narrowly approved ordinary interruption mutation and exposes snapshots. No update, input, damage, renderer, or save wrapper is added. Bosses, other chapters, and training remain outside the pilot.

## Files and shared integration

| File | Purpose |
| --- | --- |
| `features/enemies/attack-director.js` | Pure encounter-local arbitration, monotonic intent IDs, cancellation/resolution, immutable diagnostic snapshots. |
| `features/enemies/attack-director-adapter.js` | Engine reads and approved interruption behavior, called by counted loop hooks. Query-only baseline preview toggle. |
| `tests/enemies/campaign-loop-harness.cjs` | Extracts the real immutable campaign enemy-loop text and applies the four exact counted insertions in memory; supplies minimal engine stubs. |
| `tests/enemies/attack-director.test.cjs` | Pure behavior and actual loop-text checks. |
| `tests/enemies/attack-turns-fixture.js` | Query-only actual Chapter 0 map/waves, canonical update and checkpoint/hub operations, per-step observed actor windups. |
| `tests/enemies/attack-turns-verify.cjs` | Browser assertions and timed before/after frames; caller supplies the assembled candidate and Chromium. |
| `company/requests/enemies/AI-001-attack-turn-hooks.md` | Exact old/new assembly snippets, load order, lifecycle resets, and API contract. |

The builder changed only owned prefixes in the `company/enemies` worktree based on `51e7d91a432f5b7194c267fa528401491193b3a2`. Integration owns the shared assembly edits. No immutable base file, reviewed brief/backlog/review record, build version, workflow, or publication setting was edited.

## Observed local evidence

`node --test tests/enemies/attack-director.test.cjs`: **9 passed, 0 failed**. These include a 12-second real loop-text simulation with three roles; complete-set selection and fairness; the unchanged cooldown/stun decrement order; original tell lengths and damage expression; no simultaneous owned windups; the gap; early/duplicate/stale contact rejection; death/removal/reset; pause; root; and scope exclusions. Minimal engine stubs in this test are explicitly not browser/gameplay or visual acceptance.

`node --check` passed for both runtime modules, the fixture, the loop harness, the Node test, and the browser verifier. `git diff --check` passed. The four immutable-loop replacement targets are count-checked by the harness; all matched once. The exact reset/defeat source targets were checked separately against the base.

## Browser and editor evidence still required

No local Chromium was launched or installed. The wrapper's target executable is absent. Consequently no browser, rendered-review, candidate, live, physical-device, or performance pass is claimed here.

Integration invokes:

```js
const evidence = await require('./tests/enemies/attack-turns-verify.cjs')({
  page, // assembled candidate already loaded at ?verify=1
  outputDir: 'artifacts/enemies',
  pass
});
```

The verifier covers real `fight`/`fight2`, actual per-frame overlapping-windup observations, fixed beam aim and evasion, obstruction, real incoming-damage invulnerability, Aegis perfect block/counter, Stoneguard absorption, ordinary stun/root/death, pause/resume, hub/reset/defeat, checkpoint restoration, stale bridge completion, six heroes attacking warning/recovery states, out-of-scope encounters, and practice XP exclusion. Two fresh contexts perform equivalent actions with coordination on/off and require exact equal stored values.

With `outputDir`, it captures **27 timed actual gameplay frames**: three baseline frames and six coordinated/evasion frames at each of 1280×800 desktop, 844×390 landscape touch, and 667×375 landscape touch. `ai-001-evidence.json` includes event times, real observed windup actor indexes, contact outcomes, exact save comparisons, and frame metadata. Capture assertions do not replace the independent editor looking at those frames. Touch is Chromium emulation, not a physical iPhone/Safari pass. No FPS claim is made.

Integration must also retain the current combined six-hero, control/camera, campaign/checkpoint/save, ship/rendering, candidate, and eventual live gates. AI-002–AI-004 remain queued; this bounded pilot does not claim a complete enemy or boss redesign.
