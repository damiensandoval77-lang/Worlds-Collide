# Worlds Collide — v0.29 integration and release gate

**Purpose:** Get the combat update playable without waiting for the rest of the roadmap. This is an independent QA lane; it does not change the game, save format, or production deployment.

## Baseline

- Last verified v0.28: `1cad1b651adb1bdbdae782dbddad8e006aa5b023`, [deployment #65](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50286829070).
- Candidate and live RPG acceptance, rendered ship checks, and campaign checks passed on that baseline. Landscape touch was emulated; Safari and a physical iPhone are not established by that run.
- Use a fresh isolated browser profile and a separate synthetic legacy save. Never use a player's actual save for destructive testing.

## The one room that has to work

Use the current **Train** course and its existing three opponents. No new room, quest menu, or save system is needed for combat acceptance.

| Gate | Play it through the existing controls | Release condition |
|---|---|---|
| First five seconds | Deploy each of the six heroes without changing upgrades. Attack and move immediately; repeat with one close enemy and one outside range. | Contact reads clearly, a miss doesn't feel like a hit, and each hero's rhythm or reach is distinct without a tooltip. |
| Real pressure | On landscape touch, move continuously, charge and release Jump, then land into Attack; pan the camera and do it again. Repeat a short overlap with Guard/Dash. | Movement doesn't drop or latch; charge doesn't fire twice; aim doesn't snap to the wrong target or act on the wrong button. |
| Chain and interruption | Rapidly tap and hold Attack, queue a skill, then repeat while pausing, changing heroes and getting defeated. | Exactly one valid follow-up, costs charged once, and no queued action or status leaks into the next hero/run. |
| Hero identity | Spot-check Stormwright against a group, Nightglass's opener, Silkshift's pull vs. a boss, and Aegis's one-use block counter. | Those abilities still behave differently and respect their existing rules, not just different damage values. |
| Campaign and saves | Open a synthetic v0.28 save, fight, return to ship, traverse a lift, reload, and continue. Repeat from a fresh save. | Campaign state, hero progress and customized inputs survive separately; a fresh player can reach the same systems through normal navigation. |
| Display and input | Desktop keyboard and landscape emulation at 667×375 and 844×390, then real iPhone Safari if available. | Buttons stay reachable; no visible clipping or input overlap. Record the device/browser used. Don't report physical iPhone verification from emulation. |

## Parallel branches without a merge pile-up

1. **Combat is the first release:** combat branch owns tuning and hit feedback. Give the enemy branch a small, explicit interface for damage, stagger, targeting, and interruptions rather than letting it change combat and hero controls in parallel.
2. **Other lanes can build against the pinned baseline:** enemy AI, environment art, living ship, missions, and replayability each keep an isolated branch and a small playable proof. Start mission/replay reward design now, but defer changes to campaign save/progression until the actual mission contract is stable.
3. **One integrator owns shared surfaces:** coordinate changes to `assemble-game.py`, `build-parts/`, and generated `index.html`; change canonical sources, regenerate once at integration, and avoid hand-merging generated HTML. Keep a branch's unrelated experiments out of its release diff.
4. **Fail fast, then run the full gate:** re-use `combat-feel-verify.cjs`, `identity-combat-verify.cjs`, and `controls-feel-verify.cjs` via `rpg-smoke.cjs` for the technical assertions. Follow with `gameplay-smoke.cjs` and `ship-visual-smoke.cjs` on the integrated candidate. Existing checks are not a substitute for the five-second feel playtest.
5. **Publish only the integrated candidate:** record candidate SHA, completed checks and exact public postdeploy receipt. If controls, save continuity, or first-room readability regress, keep v0.28 available; don't ship the rest of the roadmap to get past a failing gate.

**Handoff per lane:** branch/commit · playable entry point · what changed · tests actually run · one screenshot or short capture if visual · what is still unverified. Report shipped behavior separately from prototypes.
