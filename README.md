# Worlds Collide — Heroes Awaken

A landscape action RPG with six original heroes and an eight-chapter campaign.

Play: https://damiensandoval77-lang.github.io/Worlds-Collide/

## Version 0.22 — movement and combat feel

Fast attack taps, skills and ultimates can queue one follow-up during a short recovery. A queued skill takes priority over a held basic attack; costs and cooldowns start when the action executes. Dodge follows explicit movement input. Short attack-facing latches keep the character oriented through the swing, while faster movement response, a smaller camera lead and capped shake make direction changes easier to read. Barrier absorbs retain shield feedback without showing health damage.

Foreground walls and buildings cut away around the hero when they block the camera. The view follows jumping and flight height; the lower wall base, full collision boundary and underlying world geometry remain intact.

Animation changes blend briefly, walking follows actual displacement, and only real health loss triggers a hurt pose. The mobile frame scheduler targets 60 frames per second instead of the previous 32 ms cap, preserves frame-pacing remainder, and splits delayed updates into small steps. Actual frame rate still depends on the device. Static world geometry and bone-pose storage are reused, the HUD changes only when needed, and unused legacy character data is removed from the page. Mesh detail, edge quality, artwork, ability balance and saved progression are retained.

Phone controls use a compact right-thumb group with traversal beside the movement stick. Use appears only beside a valid interaction. Multiple touch owners are tracked independently, and pause, lost focus and rotation clear held input. Hero menus remember their last preview/tab; selecting nodes, learning ranks and reordering abilities preserve the relevant controls, focus and scroll position.

## Version 0.21 — original skill artwork

Six transparent hero atlases provide 96 original image-generated emblems: 18 active abilities, six ultimates, six basic chains, six passives, six traversal abilities, 36 tree upgrades and 18 block/dodge/jump controls. Each hero has a consistent palette and distinct silhouettes. All existing skills and upgrades retain their names and gameplay/save IDs.

The artwork appears in Overview, Abilities, Skill Tree, Loadout and combat controls. Locked nodes retain their art with a separate lock badge. Text labels, costs, cooldowns and rank badges remain HTML. Textures load per hero, use content-hashed URLs and preserve a readable fallback symbol if an image cannot load. See [the artwork catalog](assets/skills/README.md) and [exact generation prompts](assets/skills/prompts/).

The hero interface uses a large character showcase, a compact six-hero roster and four tabs: Overview, Abilities, Skill Tree and Loadout. Selecting a portrait previews that hero; Deploy Hero equips them. Train opens the station practice deck with a charged ultimate and three practice drones.

Every hero has a three-hit basic chain, three active abilities, an ultimate, a passive and traversal behavior. Faultline focuses on displacement and stone barriers; Daybreak on solar attacks and flight; Stormwright on chaining lightning and persistent fields; Nightglass on stun, smoke and empowered openings; Silkshift on roots and movement; Aegis on barriers, ricochets and counters.

Each hero has six upgrade nodes across three connected branches, with two ranks per node. Two starting points allow an immediate build choice. Combat grants mastery XP: 18 for an ordinary enemy, 70 for a boss and 90 for chapter completion. Every 120 XP raises mastery by one level and grants another point, up to level 11. Practice grants no XP. Resetting a tree refunds its points. Loadout changes swap skill positions and retain cooldowns.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Move | Left stick | WASD or arrow keys |
| Basic combo | Hold Attack | Hold Space |
| Active abilities | Three hero-specific icons | Q or 1, then 2 and 3 |
| Ultimate | Ultimate ring | R |
| Dodge / signature movement | Dodge | Shift |
| Jump / Daybreak flight | Jump / Fly / Land | J |
| Block | Hold Block | Hold F |
| Interact / Faultline vehicle carry | Use / Grab / Throw | E |
| Pause | Pause icon | Escape |

## Saves

Campaign progress remains in `worlds-collide-v1`; checkpoints retain their existing key. Hero mastery, skill ranks and loadouts use a separate versioned key, `worlds-collide-rpg-v1`. The loader validates XP bounds, rank limits, prerequisites, point budgets and loadout membership. Save data stays in the current browser on the current device.

## Build and verification

Run `python assemble-game.py` to build `_site/index.html` and `_site/assets/skills/`. The assembler checks the original source checksum, applies the existing character mesh and edge-quality upgrade, integrates the RPG layer and copies the original generated PNGs without image manipulation. It emits a build version, HTML SHA-256 and six image hashes in `_site/build.json`.

Install Playwright and Chromium, then run:

```sh
npm install --no-save playwright
npx playwright install --with-deps chromium
node gameplay-smoke.cjs
node rpg-smoke.cjs
node performance-verify.cjs
```

`CHROMIUM_EXECUTABLE` optionally selects an already-installed browser. `GAME_URL` runs the same acceptance checks against a hosted build. Verification contexts are isolated from a player's browser. Test hooks are available only with the explicit `verify` query parameter.

The `rpg-refresh` branch runs candidate checks and exports screenshots without publishing. On `main`, the workflow publishes only after candidate checks pass, compares the public page bytes with the assembled build, and runs the gameplay and RPG checks against the live URL. The suites cover six visible character meshes, all 18 active skills, all six ultimates, cooldown protection, collision, tree spending and refunds, save persistence, existing campaign preservation, and 844×390 / 667×375 touch layouts. Generated-art checks cover all 96 named mappings, exact image hashes, successful decoding, every menu and combat control, loadout reordering and image-load failure fallbacks. Focused feel checks cover buffered commands, directional dodges, shield feedback, simultaneous touch input, pause cleanup, context-sensitive interactions and uninterrupted menu controls. Renderer checks compare cached and uncached geometry, poses and pixels, and measure repeated work in a moving four-enemy scene. These are browser checks; they do not constitute physical-device or Safari acceptance, and software-renderer timings are not phone FPS measurements.

## Design references

Original interface and icons; no reference-game assets are bundled. Reference patterns include the character emphasis in [MARVEL Future Fight](https://apps.apple.com/us/app/marvel-future-fight/id955705796), the action-control grouping in [Wuthering Waves](https://apps.apple.com/us/app/wuthering-waves/id6475033368) and [Punishing: Gray Raven](https://apps.apple.com/us/app/punishing-gray-raven/id1571685286), and connected progression paths in [Blizzard's Diablo Immortal design overview](https://news.blizzard.com/en-us/article/23572633/character-and-skill-progression-in-diablo-immortal). The Blizzard article is a historical Technical Alpha reference, not a claim about the current game's exact progression rules.
