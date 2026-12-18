# Independent Mission Design package review

Reviewer: /root/missions_editor. Lead: /root/missions_lead.
Baseline: 1cad1b651adb1bdbdae782dbddad8e006aa5b023 (v0.28).
Decision: **Approved for build scope after corrections.** MIS-001 remains ready; MIS-002 through MIS-004 remain queued. This review approves a bounded implementation plan, not implemented or accepted gameplay.

## Independent source inspection

Inspected the immutable original mission definitions, chapterRoutes, save loader, saveCheckpoint(), clearCheckpoint(), beginSite(), completeSite(), restoreCheckpoint(), resetPlayer(), start(), interact(), finish(), lose(), makeMap(), lineClear() and update() in build-parts/part-013.txt. Read those files as evidence without editing them.

Checked game-input.js context precedence, shared Use action, release-time touch activation, canceled-contact handling, keyboard repeat filtering and HUD. Checked rpg-combat.js reset/finish adapters, mastery grants and hero switching; rpg-ui.js campaign/pause/checkpoint entry points; rpg-verify.js campaignReachability and fixture boundaries.

The source supports the brief's existing six-phase campaign spine, four task kinds and checkpoint limits. Chapter 1 has an opening count of three and a canonical two-enemy reinforcement group. The rescue currently resolves at one site with one Use; the two-group extension does not exist yet.

## Findings and corrections

| Finding | Severity for future implementation | Correction |
| --- | --- | --- |
| An adapter that falls through to the original Chapter 1 task interaction could call completeSite() again from the already-rescued original site, bypassing the other group. | High | The pilot owns the complete Chapter 1 task decision. It must not delegate to the old single-site rescue branch. Carry/Throw remains first; any vehicle fallback is explicit. Other chapters/phases retain normal delegation. |
| A prompt or press-time target could become stale before Use executes. The original rescue interaction uses range, without the pilot's proposed sight check. | Medium | One authoritative nearest-pending resolver serves context and execution. Recheck phase, carry, range, sight and ID at action time through existing input ownership; document line of sight as a new pilot rule. |
| The optional checkpoint payload lacked exact ID/version/type rules and could be written after a base-only snapshot in a second operation. | High | Preserve base-stage/phase/coordinate validation; require the exact objective/version/array shape, normalize to at most two known IDs, and build one complete snapshot before one write. Wrong IDs/versions, duplicates and valid 2/2 task recovery have explicit acceptance. |
| The brief promised 1/2 reload recovery without distinguishing a failed local-storage write. Existing failure copy is in the completion dialog, not a newly implemented immediate checkpoint banner. | Medium | Successful durable writes restore 1/2. Failed writes retain in-session progress and storageOK failure state; reload restores only the last durable snapshot. Preserve completion failure copy and test failure injection. |
| Existing reachability/verification fixtures do not establish the new mission's actual state transitions. | Medium | Require the actual Chapter 1 campaign path with practice AI inactive, one canonical completion transition and exactly two reinforcement enemies, including restored 2/2 and repeated callbacks. |

## Boundaries retained

The second site at (440,285) remains an unverified proposal. Actual collision, sight, camera, six-hero ground routes and phone-size rendered comparison must determine acceptance. The plan does not grant a new power requirement, add escort AI, alter the encounter budget, invent rewards or claim the campaign redesign is complete.

The current opening and reinforcement combat, relay, Null Regent, intro/outro, unlock rules and canonical finish reward route stay in place. Hero switches may perform their existing save write; the mission feature itself does not grant mastery, fragments or other rewards. Comparing save values must account for separately requested canonical actions and pickups.

Shared assembly, context, checkpoint, rendering, minimap and fixture adapters remain coordinator integration requests. No lease is granted by this review. Existing publication and six-hero/camera/control acceptance remain mandatory.

## Verification and limitations

The final package was checked with python company/studio.py validate --department missions, including queue schema, actual source paths, separate lead/editor identity and exact reviewed SHA256 values. All four package files were checked for trailing whitespace. Git confirms no tracked runtime/shared/workflow changes and the baseline HEAD remains unchanged.

No runtime implementation, fresh gameplay suite, browser run, route proof or visual acceptance was performed in this package review. Physical-device acceptance is not inferred from future emulated tests.
