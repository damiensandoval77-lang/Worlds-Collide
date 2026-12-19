# Meridian rescue pilot

Chapter 1's existing rescue task has two civilian groups: East crossing at `(440, 0)` and Transfer stop at `(440, 285)`. Either group can be freed first. The same nearest-pending resolver serves the prompt and action, with the original 85-unit range and a clear street sight line. Carried-object Throw wins; when no group is eligible, Faultline retains the nearby-car action.

The first group changes the HUD to `Rescue the civilian groups · 1/2` and attempts one complete checkpoint write. The second group calls the original `completeSite()` once. Opening enemies remain three, reinforcements remain two, and the relay, Null Regent, clear reward, outro and unlocks keep their canonical paths.

The optional checkpoint field is:

```json
{"missionObjective":{"id":"meridian-rescue","version":1,"rescued":["east-crossing"]}}
```

Only stage 0/task interprets this field. Old tasks start at 0/2; later checkpoint phases remain intact. Invalid shape, ID or version starts at 0/2, while known string IDs are deduplicated and unknown strings ignored. A valid 2/2 task restore calls canonical completion once after the original phase reconstruction. Failed storage retains in-session progress but cannot create a durable reload guarantee.

The two formations use existing procedural world primitives, a gold crossing beacon and a cyan transfer beacon/medical case. They introduce no collision solids, NPC AI, rewards or external assets. Safe groups leave a muted floor marker and a SAFE label while the other group remains active. HUD, labels, markers and interaction all read one objective state.

## Local checks

```sh
node --test tests/missions/meridian-rescue.test.cjs tests/missions/meridian-rescue-campaign.test.cjs
node --check tests/missions/meridian-rescue-fixture.js
node --check tests/missions/meridian-rescue-acceptance.cjs
```

The root acceptance runner calls `tests/missions/meridian-rescue-acceptance.cjs` against an assembled `?verify=1` URL after loading the query fixture. Shared integration details and exact replacements are in `company/requests/missions/MIS-001-integration.md` and `MIS-001-hooks.json`.

## Evidence status

The builder observed 21 passing Node test groups: nine pure-state groups and twelve canonical-engine VM groups. Both proposed sites have clear seeded-map ground-grid paths for all six heroes. Browser routes, the twelve phone-size captures, independent visual judgment and combined release gates are pending execution by Integration; the local environment has no working Chromium binary. This implementation is not a live release claim.
