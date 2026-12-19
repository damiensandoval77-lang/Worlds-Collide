# AI-001: Chapter 0 ordinary attack turns

Integration request, based on `51e7d91a432f5b7194c267fa528401491193b3a2`. Integration owns every shared edit below. The immutable build parts remain unchanged. Root approved the four loop insertions, owned engine adapter/query fixture, and ordinary stun cancellation in this session.

## Owned files and load order

Load `features/enemies/attack-director.js` and then `features/enemies/attack-director-adapter.js` after `rpg-combat.js` establishes `WC`, before the first update. Append `tests/enemies/attack-turns-fixture.js` after `rpg-verify.js`; it exposes nothing without `?verify`. The pure director does not read the DOM, damage, engine state, or storage. The adapter is called by the existing loop and does not wrap update/input/damage.

## Exact counted loop replacements

Every old snippet must occur **exactly once** in the assembled source; fail assembly if that changes. All snippets below refer to the base campaign loop, not the separate practice AI.

### 1. Prepare once after player movement/attacks, before the campaign condition

Old:

```js
if(stage>=0&&!cleared){for(let e of enemies)
```

New:

```js
WC.enemyTurns.prepare(dt);if(stage>=0&&!cleared){for(let e of enemies)
```

Calling outside the condition also observes hub/out-of-scope transitions. Preparation projects the original stun/cooldown decrement for the entire eligible set before traversal. It selects the least recently served eligible actor, with spawn order as tie-breaker, and never sorts or mutates the enemy array.

### 2. Recheck the selected actor immediately before commitment

Old:

```js
}else if(e.cool<=0){e.attackCount++;
```

New:

```js
}else if(e.cool<=0&&WC.enemyTurns.allow(e)){e.attackCount++;
```

### 3. Record only the actual existing commitment

Old:

```js
e.cool=e.boss?2.0:1.45} }let alive=enemies.filter(e=>e.hp>0);
```

New:

```js
e.cool=e.boss?2.0:1.45;WC.enemyTurns.committed(e)} }let alive=enemies.filter(e=>e.hp>0);
```

All original mode, target, tell, and cooldown assignments stay in place. This receives the actual `.42` melee/blast or `.72` beam warning. It rejects a stale/invalid commitment instead of creating a hidden warning.

### 4. Surround the original damage/contact expression, unchanged

Old:

```js
if(hit&&lineClear(e,p))damagePlayer(e.boss?19+stage*1.5:9+stage*.5,.55);e.mode=null
```

New:

```js
WC.enemyTurns.beforeContact(e,kind,hit);if(hit&&lineClear(e,p))damagePlayer(e.boss?19+stage*1.5:9+stage*.5,.55);WC.enemyTurns.afterContact(e);e.mode=null
```

The original hit calculation, line-of-sight condition, damage amount, invulnerability interval, and `damagePlayer()` call remain unchanged. Contact resolves once even when it misses, is obstructed, or a defense prevents HP loss. The cosmetic `.34` beam tail does not hold the turn. The next turn can begin at least `.25` simulation seconds after resolution/cancellation.

## Immediate lifecycle resets

Add the existing reset adapter's optional reset before entities are replaced; this shared replacement occurs exactly once:

```js
// Old
resetPlayer=function(){wcOriginalReset();WC.reset();};
// New
resetPlayer=function(){WC.enemyTurns?.reset('player-reset');wcOriginalReset();WC.reset();};
```

This covers actual chapter starts, hub, hero reset, and checkpoint restoration through the existing chain. The canonical defeat entry also resets immediately:

```js
// Old
function lose(){let can=checkpoint&&checkpoint.stage===stage;
// New
function lose(){WC.enemyTurns?.reset('defeat');let can=checkpoint&&checkpoint.stage===stage;
```

No pause hook is needed: the actual loop does not advance while paused. The director uses simulation time only. Reset discards intent ownership, leaves no storage fields, and intent IDs remain monotonic so a late completion cannot resolve a new actor's turn.

## Interruption and scope

Only stage index `0`, `fight` or `fight2`, ordinary non-training actors enter the budget. Bosses, other chapters, and practice retain the original behavior. In the pilot, an active actor's death, removal, positive stun, or cleared attack cancels its pending ordinary tell. Cancellation clears only that actor's `wind` and `mode`; its cooldown and stun stay untouched. Root keeps the existing movement-only meaning. The next attack must commit a full new original warning.

## Query fixture and verification entry points

`window.__wcEnemyTurns` is query-gated and drives canonical `start`, `update`, `restoreCheckpoint`, `hub`, and hero actions. `setup({hero,phase,roles,coordinated})` creates a real stage-0 fight/fight2 on the unchanged mission collision map, using actual `spawn()` actors. `step(seconds)` drives the real update in steps of at most 1/60 second, while the normal RAF simulation clock is frozen. `snapshot()` includes game state, coordinator events and actual actor order. Explicit fixture operations cover player placement, actor stun/root/death, current encounter replacement, checkpoint round trips, and exact storage snapshots. It never grants invulnerability for the fairness trace.

`tests/enemies/attack-turns-verify.cjs` exports an async verifier taking `{page, outputDir, pass}`. The caller supplies a loaded assembled candidate at `?verify`; this verifier does not launch a browser or publish. It writes actual timed warning/contact frames if `outputDir` is supplied and returns trace evidence. Parent Integration executes it in Actions with Chromium, then runs all unchanged combined release gates.

No browser or visual pass is claimed by this request. The final department handoff identifies measured local checks and pending Actions/editor results separately.
