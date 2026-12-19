# COM-001 integration request and agreed contract

- Department and ticket: Combat & Animation, COM-001.
- Builder worktree: `company/combat`, based on `51e7d91a432f5b7194c267fa528401491193b3a2` (the accepted v0.29 source plus its release record).
- Exact shared paths: `rpg-combat.js`, `game-performance.js`, `rpg-verify.js`, the coordinator's assembly insertion and `rpg-smoke.cjs` registration. The coordinator applies these edits; the builder did not edit shared files.
- Coordinator decision: approved in the active work session. Root implements the adapters. No shared-file lease is needed by the builder.

## Authoritative combat state

`basicAttack()` adds a monotonically increasing positive integer `id`, `action: 'basic'`, and `confirmedHits: 0` to its existing swing record. Preserve zero-based `step`, `hero`, `started`, `at`, `until`, `range`, and the existing processed-phase `hit` flag. `resolveSwing()` sets `confirmedHits` from the actual selected enemy target count. Do not derive confirmation from `swing.hit`, prop damage or objective contact.

`WC.combat.presentationState()` returns the existing live swing record without allocating. It returns null while paused, cleared, dead, guarding, after hero mismatch, after expiry, or when there is no current swing. Existing cancellation/clear/reset paths invalidate that record. This is not an event-history replay API.

The builder ran the actual coordinator resolver through ten VM contract groups. Tested `rpg-combat.js` SHA-256: `d50e38d2b93a50b61d0be6e6af7eefc5729ec30009b41679e53baa51009fef06`. This binds that result to the observed coordinator file, not to future edits.

## Owned presentation API

Load `features/combat/finisher-presentation.js` after WC is initialized and before the retained renderer uses it. The browser attaches `WC.finisherPresentation`; Node exports the same immutable API.

```js
const flags = WC.finisherPresentation.sampleInto(swing, time, retainedAngles);
WC.finisherPresentation.composeInto(retainedAngles, bone, x, y, z, w, retainedQuaternion);
```

- `retainedAngles` is a `Float32Array(57)`: nineteen bones, XYZ angular deltas.
- `retainedQuaternion` is a `Float32Array(4)` reused for each bone.
- Flags: 0 = no contribution; 1 = anticipation; 2 = confirmed contact.
- The sampler clears the complete output buffer on every call, including invalid/ineligible input.
- Only bones 1, 2, 3, 4, 5, 7 and 8 change. Hips/root, legs, hands and gear are unchanged.
- Anticipation is bounded by authoritative `started`/`at`. The confirmed-hit accent lasts at most 0.135 seconds after `at`, and never beyond `until`.
- No draw, storage, input, damage, camera, movement, root-translation or reward operations exist in this module.

Add the two retained arrays once per `poseState` and account for those warm-up allocations. In `rigPose()`, sample once per frame, then compose after writing the unmodified sampled quaternion into `state.q` and before matrix construction. The baseline `state.q`/transition cache must never retain the extra rotations. The existing Aegis brace is preserved.

World Art explicitly approved this boundary: ART-001 changes only whitelisted Nightglass material values and does not alter the retained rig, geometry or Faultline silhouette.

## Query-only verification

The agreed query-gated methods are:

- `__wcRPG.finisher()` → `{swing, flags, angles, time, enabled}` with copied diagnostic data.
- `__wcRPG.finisherPreview(enabled)` → enables/disables only this presentation contribution for matched before/after captures. Default is enabled. Normal play does not expose these methods.

The renderer's disabled preview must clear retained contribution angles. It cannot change the underlying swing or any gameplay state.

`tests/combat/finisher-presentation-verify.cjs` uses `configure({running:true})` after fixture action/advance calls, with the ordinary simulation clock frozen. It never repairs the actual pause/resume assertions first. It reads actual WebGL pixels directly, avoiding the older pixel probe's temporary pause behavior. Movement, attacks, dodge and menus use trusted browser input. Matching before/after captures advance no simulation time and compare gameplay state as well as actual pixels and draw/allocation counters.

## Required remaining gates

Run the owned browser verifier on the unchanged baseline (`--baseline`) and on the integrated candidate, then obtain independent review of the actual motion sequences. Register it in the existing RPG suite and retain all existing tests. Run candidate and public release gates before marking the ticket live. Local Chromium in the builder environment is wrapper-only; no page was opened and no browser pass is claimed here.
