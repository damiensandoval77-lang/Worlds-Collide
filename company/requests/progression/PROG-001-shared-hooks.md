# PROG-001 shared integration request

- **Department and ticket:** Progression & Replayability, PROG-001.
- **Branch and base:** `company/progression`, built from `51e7d91a432f5b7194c267fa528401491193b3a2`. The baseline runtime is v0.29.
- **Exact shared paths:** `rpg-combat.js`, `rpg-ui.js`, `apply-rpg.py`, `rpg-smoke.cjs`, and the coordinator's focused/release workflow artifact lists. No changes to `build-parts/**`.
- **Coordinator decision:** `/root` confirmed the hooks below and owns every shared edit. No shared-file lease is requested.

## Assembly

Load these owned sources into the same existing assembled game script:

1. `features/progression/clear-receipt.js` before `rpg-combat.js`.
2. `features/progression/completion-adapter.js` before `rpg-ui.js` and after the receipt module.
3. `features/progression/verification-fixture.js` after `rpg-verify.js`. It exposes test APIs only when **both** `verify` and `progression` query parameters are present.

Append `features/progression/completion.css` after `rpg-ui.css`. It is scoped to the new completion screen, with three native actions at least 44 pixels tall. The selector `#panel.wc-completion-panel` depends on the normal `wcSetScreen('completion')` call.

Use counted/asserted assembly replacements where an existing string is changed. The owned module load order does not modify immutable source parts.

## The sole existing grant remains in the existing finish wrapper

Keep `if(cleared)return`, clear combat input, then capture the active hero and stage synchronously around the one existing grant:

```js
const completedStage=stage, creditedHero=save.hero;
const clearCapture={stage:completedStage,hero:creditedHero,
 heroName:WC.kits[creditedHero].name,before:WC.getProgress(creditedHero)};
WC.gainXP(90);
const clearAfter=WC.getProgress(creditedHero);
wcOriginalFinish();
if(completedStage===0)WC.progression.present({...clearCapture,after:clearAfter,storageOK});
```

The adapter must run **after** original finish creates the completion modal and installs its canonical `#next` / `#home` callbacks. Original finish still owns checkpoint removal, `cleared`, completion/unlocks, campaign persistence, saving copy and the existing destinations. Capturing `after` before original finish prevents unrelated later state from becoming part of the earned delta. Reading `storageOK` after original finish retains any mastery, checkpoint or campaign failure.

Other chapters receive their original completion behavior. The new receipt module never grants XP, writes a save or repairs a failed write.

## Initialize the native-button adapter in rpg-ui.js

After `wcSetScreen` is defined and before the modal/close wrappers:

```js
WC.progression=WCProgression.createCompletionAdapter({
 getPanel:()=>$('panel'),
 startChapter:index=>start(index),
 getStorageOK:()=>storageOK,
 onPresent:()=>wcSetScreen('completion')
});
```

Add `WC.progression?.invalidate()`:

- At the beginning of the existing `modal` wrapper, before replacing its contents.
- In the existing `close` wrapper **after** the rig-assets early-return gate succeeds.

Do not invalidate inside `wcSetScreen`: `onPresent` uses it after the new token is created. Add `completion: 'Chapter complete'` to the existing overlay label map if desired for the dialog's accessible name.

The adapter appends a receipt and native Replay button, then wraps the **existing** Next and Station handlers. All three use one transient token. Its first accepted action consumes the token before calling the canonical callback. Close/replacement invalidation and subsequent completion tokens reject detached handlers. The adapter installs no document, pointer or keyboard listeners; the current menu pointer-origin filter, focus trap and keyboard-click acceptance remain authoritative.

### Markup contract

- Receipt: `#wcClearReceipt`, `.wc-clear-heading`, `.wc-clear-caption`, `.wc-clear-earned`, `.wc-clear-progress`.
- Values: `#wcClearReceiptTitle`, `#wcClearXP`, `#wcClearPoints`, `#wcClearProgress`.
- Actions: `.wc-completion-actions`, existing `#next`, new `#replayChapter`, existing `#home`.
- Canonical saving paragraph: `.wc-completion-feedback`, with `.wc-save-unavailable` if actual saving is unavailable. Its generic warning is retained verbatim; refresh never converts a warning to success.

## Affected departments and compatibility

Missions confirmed `WC.missionRescue.snapshot()` returns active status and two group coordinates. The query fixture chooses each unrescued group, approaches a collision-free point with line of sight, and calls canonical `interact()`. It then defeats the unchanged reinforcement wave, activates the canonical relay, defeats the actual boss, switches to the credited hero and lets normal `update()` invoke `finish()`. No reward or phase transition is bypassed.

No new persisted fields, keys, currencies, point budgets, rewards or transactions are introduced. The legacy campaign, mastery version 1 and existing checkpoint key remain canonical. The receipt includes copies of pre/post progress for inspection but is transient. Existing controls, camera, collision and six-hero behavior are untouched.

## Focused and release acceptance

Local observed command:

```sh
node --test tests/progression/clear-receipt.test.cjs
```

The focused browser entry is:

```sh
node tests/progression/clear-receipt-acceptance.cjs
```

It also exports the existing verifier shape:

```js
await require('./tests/progression/clear-receipt-acceptance.cjs')({browser,url,prefix,report,pass});
```

Collect `_qa/progression/**`, including the acceptance JSON and actual desktop/844/667 screenshots. The verifier writes partial failure evidence. Keep all existing release gates. Local Chromium is unavailable; no browser or rendered acceptance is claimed by the builder. Independent review must bind actual combined-candidate renders and results before promotion.
