# Independent Progression package review

Reviewer: `/root/progression_editor`. Lead: `/root/progression_lead`.
Baseline: `1cad1b651adb1bdbdae782dbddad8e006aa5b023` (v0.28).
Decision: **Approved for build scope**, after the clarifications below. PROG-001 remains ready; PROG-002 through PROG-004 remain queued. This is not implemented-feature, visual-quality or live-release acceptance.

## Independent source inspection

Inspected `rpg-combat.js` storage normalization, `getProgress()`, `gainXP()`, `persistMastery()`, `switchHero()`, `hurt()` and the guarded `finish()` wrapper. Checked the immutable original campaign loader, `persist()`, checkpoint functions, `start()`, `resetPlayer()`, `finish()` and `lose()` in `build-parts/part-013.txt` without modifying them.

Inspected `rpg-ui.js` mastery presentation, campaign navigation, modal/focus wrappers, menu pointer-origin filtering and keyboard behavior; `game-input.js` keyboard-click classification; and the existing RPG/mastery and ship save fixtures.

The source supports the lead's core findings: 120 XP per level, mastery cap 11 at 1200 XP, 18/70 kill grants outside training, a guarded 90 XP clear grant, existing per-hero skill trees/loadouts, and already available campaign replay. The completion screen lacks the proposed clear receipt and direct same-chapter action. The new slice must present existing rewards rather than create another reward path.

## Findings and corrections

| Finding | Severity | Resolution |
| --- | --- | --- |
| Cap-boundary prose could be read as suppressing the final point when a grant reaches the cap. Available points also differ from points earned when upgrades were bought. | Medium | Added exact 0/100/1190/1200 XP outcomes, including +1 point for 1190→1200 and +0 for 1200→1200. Required spent-point fixtures and captured before/after grant snapshots. |
| Mastery, campaign and checkpoint writes can fail independently. A correct in-memory reward receipt does not establish that every key persisted. | High for future implementation | Documented the existing nontransactional writes and sticky `storageOK` flag. Required separate write/removal failure cases, canonical warnings, and reload checks against actual persisted values. No new transaction, rollback, grant retry or saving guarantee is introduced. |
| Rapid Replay acceptance did not define ownership after another navigation, dismissal or replacement completion. `start()` itself is not a one-shot menu action. | Medium | Required one transient completion-instance guard shared by Replay/Next/Station, consumed by the first accepted navigation and invalidated on dismissal/replacement. Added stale-handler, keyboard-repeat and later-completion checks while preserving existing input/focus behavior. |
| Receipt data could be recomputed from a later active hero or unspent balance. | Medium | Required captured credited-hero identity and immutable before/after snapshots for that clear. No new hero selector or ownership change. |

## Integration conditions

Shared clear-grant, completion UI, navigation and optional close/invalidation hooks remain coordinator-owned. The pure department module may format captured data; it must not call reward, storage or canonical completion functions. Preserve the existing `cleared` guard and grant order. Any hook conflict must be returned to integration instead of copying the original completion function.

Missions' checkpoint extension remains separate, and this package does not author a new save schema. The receipt must coexist with old and accepted new checkpoint shapes through canonical completion/start behavior. Spaceship activities remain non-rewarding; they cannot trigger this receipt or XP grant.

Actual implementation approval still requires full lifecycle and meaningful UI evidence, including native-size 667×375 and 844×390 renders, touch/keyboard interaction, six-hero behavior, save success/failure, and the existing candidate/live gates. No physical-device or gameplay pass follows from this source review.

## Review verification

Validated package schema, existing source paths, distinct lead/editor identities and the exact final brief/backlog hashes with `python company/studio.py validate --department progression`. Checked the four department files for trailing whitespace and confirmed no tracked runtime/shared changes. No commit, runtime edit, new browser test or fresh rendered candidate was produced by this review.
