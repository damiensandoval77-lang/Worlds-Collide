# Worlds Collide — Heroes Awaken

A landscape action RPG with six original heroes and an eight-chapter campaign.

Play: https://damiensandoval77-lang.github.io/Worlds-Collide/

## Version 0.30 — Living Worlds

This pass adds one playable improvement from each of the six studio departments. The [company board](https://github.com/damiensandoval77-lang/Worlds-Collide/blob/company/integration/company/BOARD.md) records the current candidate or live state and links the acceptance evidence.

| Department | Player-facing change |
| --- | --- |
| Combat & Animation | Faultline's third basic attack has a clearer anticipation pose and a brief upper-body accent when it actually hits an enemy. |
| Enemy AI & Bosses | Ordinary enemies in Meridian take fair attack turns, retaining their warning time and leaving a short gap between attacks. |
| World Art & Rendering | Nightglass's warmer face, darker collar and lighter violet scarf separate more clearly in ship and mission lighting. |
| Living Spaceship | The Engineering technician can start a three-second service-arm diagnostic. Drag the camera to view the arm; the cycle can be watched and interrupted. |
| Mission Design | Meridian has two survivor groups. Rescue them in either order; a successful checkpoint save retains the first rescue across reloads. |
| Progression & Replayability | Meridian's clear screen reports the mastery XP and skill points actually gained, with Replay, Next Chapter and Return to Zenith actions. |

The rescue still leads to the existing two-enemy reinforcement wave, relay and boss. The clear receipt respects the mastery cap and reports saving failures. Replaying starts the chapter through the existing campaign path. The optional service cycle grants no reward and returns to idle on a new Engineering visit. These changes preserve the existing movement, manual camera, touch layout preferences, six hero kits, ship geometry and canonical reward amounts.

Each increment has its own branch, builder, independent editor and focused acceptance. The release workflow runs all six department gates alongside the existing rendered ship, six-hero, controls, save and campaign checks; public verification repeats the department checks against the deployed game. Later department tickets remain in the queue, with individual scope and acceptance criteria.

## Version 0.29 — an expanded, inhabited Zenith

The three connected decks now contain 25 rooms. Six new destinations and twelve broad connecting passages add alternate routes around the ship. The union of room and corridor floors grows from 4,958,600 to 7,114,000 square world units, an increase of 43.47%; this measures the floor footprint without counting overlaps twice, before subtracting furniture.

| Deck | New room | Visual identity and purpose |
| --- | --- | --- |
| Command | Conservatory | Framed greenhouse canopy, grow beds and a three-control irrigation sequence |
| Command | Stellar lounge | Warm seating and an animated orrery with three selectable stellar displays |
| Operations | Research lab | Specimen capsules, an analyzer and cyan laboratory materials |
| Operations | Crew ready room | Gear lockers, a briefing display and optional crew hints |
| Engineering | Cargo foundry | Gantry crane, suspended freight and a timed cargo-alignment activity |
| Engineering | Sensor workshop | Large sensor dish, antenna array and an instrument bench |

Each new room has its own floor and wall palette, original procedural landmarks, and a second route to the existing ship. Substantial furnishings share their bounds with movement and camera collision. The space vista surrounds all four sides of the hull so the added side windows show a proper view. Coalesced floor and ceiling surfaces preserve the same enclosed footprint while reducing repeated geometry.

Use or E operates nearby ship activities. The greenhouse responds to flow, light and nutrients in order. Cargo alignment asks for a deliberate stop in the green band and allows retries. The stellar display cycles through binary stars, a ringed world and an ion nebula. Crew hints are brief and optional. These activities keep transient state during a ship visit; they do not grant campaign rewards or modify saved progression. Existing stations, eight deployment gates, both elevators and the v0.28 controls remain compatible.

The ship expansion is built in separate Architecture, World Art and Missions branches, then reviewed by independent geometry and interaction editors. Release acceptance includes actual rendered room and camera views, all-six-hero routes, real Use input and the existing campaign/control/save suites. Source measurements alone do not establish visual acceptance. The preview branch is separate from the live game; publication still requires the mandatory release workflow.

## Version 0.28 — responsive movement and comfortable touch controls

Jump is now a large right-thumb control beside Attack, so the left thumb can keep steering while the right thumb holds and releases a charged jump. Dash and Block sit above the primary buttons, with abilities in the upper arc. Pause → Controls offers button size, joystick response, camera sensitivity, and an editable control layout with Save, Cancel, and Reset. Preferences are stored on this device separately from campaign progress. Layouts adapt to the available screen and keep touch targets at least 44 pixels across.

The joystick uses a continuous radial 7% dead zone and preserves oblique directions without snapping. A steady thumb keeps its world direction when the camera turns. Deliberately steering the thumb captures the current camera direction immediately, without requiring a release; small contact jitter and speed-only changes retain the previous course. Neutral/repress and keyboard chord behavior remain supported. Joystick sensitivity changes the response curve while preserving direction and full speed at full deflection; camera sensitivity scales both orbit axes.

All six heroes accelerate, brake, and reverse more responsively. Their base movement speed increases are Faultline 25%, Daybreak 15%, Stormwright 18%, Nightglass 10%, Silkshift 12%, and Aegis 22%. Daybreak's flight also gains 15%. Faultline can walk at 60% of his new normal pace while holding a leap charge; the jump launches on release. Jump heights, charge durations, dash identities, and campaign saves remain compatible. Locomotion cadence follows the increased travel speed.

Release verification includes measured movement response, real touch steering through camera changes, walking while charging, independent combat/look contacts, control preference persistence, editable layouts, and both 667×375 and 844×390 landscape layouts. These join the existing rendered ship, six-hero, elevator, campaign, and save checks before publication and on the live site. CI jobs have 45 minutes to complete the expanded suite; no gameplay or visual assertion is waived.

## Version 0.27 — camera control and ship exploration

Drag empty game space with a finger or the left or right mouse button to rotate the camera around the hero and tilt it up or down. The chosen view stays in place after release. The camera button beside Pause, or C, returns to automatic framing. Manual control works on the ship, in missions and on the training course; collision checks keep the lens clear of the ship's hull, walls, ceilings and furnishings. Mission buildings retain their visibility treatment.

The movement stick, camera gesture and combat buttons have independent contacts. Looking around does not change the world direction of an uninterrupted movement hold; releasing and pressing movement again uses the new camera angle. Pause, losing focus, cancelled contacts and device rotation clear held controls without discarding the chosen view. The look gesture starts only on the open game view, outside HUD surfaces and buttons.

Zenith has broader central commons, wider passages and doorways, and connected side areas for the crew mess, galley and drone service bay. Expanded rooms form alternate routes while the five stations, eight chapter gates and lift locations remain compatible with existing progress. Furnished pockets include a dispatch map, staffed terminals, seating, plants, food preparation, service machinery and cargo staging. Six additional working crew, an animated repair arm and a moving map indicator give these areas visible activity. Furniture and crew bounds participate in the same movement and camera collision geometry; the main walking routes remain clear.

## Version 0.26 — an enclosed three-deck station

Visual polish candidate: Command uses ivory and slate, Operations uses teal instrumentation, and Engineering uses muted steel with recessed vent detailing. World-anchored overhead light pools and stronger contact shading separate the floor from the walls. Flexible armor sections use blended vertex normals while hard plates, original geometry counts, bone weights, animation clips and gameplay remain unchanged. These changes require rendered candidate verification; they are not a claim of physical-phone or subjective art acceptance. The deployment workflow collects camera, RPG and campaign test results independently after successful assembly and browser installation, while every check remains mandatory before publication.

Zenith now has three distinct decks connected by physical lift cabins. Command contains the bridge, observation lounge and crew quarters; Operations contains the armory, medical bay, tactical room and holodeck; Engineering contains maintenance, the reactor room and the eight campaign deployment gates. Sixteen named rooms connect through longer enclosed corridors, side passages and elbow junctions. Repeated wall bays, ceiling lights, equipment and staffed work areas give the routes scale. Space is visible through intentional bridge and lounge windows.

The camera sits inside the station at a lower height. It evaluates cardinal views along the room or corridor, favoring longer unobstructed views. Movement is screen-relative at the start of a held input and retains that orientation until neutral, with the minimap north marker providing a stable reference. A swept collision check pulls it forward before walls, doorframes or furniture obstruct it, and it extends smoothly when space clears. Close-wall hero fading preserves the nearby view without cutting holes in the walls or ceiling. Full-height walls and a solid ceiling contain jumps and flight; jumping from high furniture also respects the roof. The campaign camera retains its existing behavior.

Lift travel uses the existing Use button or E. Destination signs and minimap markers identify the next deck, and the HUD names the current floor. Deck changes preserve the selected hero, health, energy, skill ranks, loadouts and campaign progress. The last visited floor uses a separate `wcZenithDeckV1` key; existing saves and the five station-discovery IDs remain compatible. Every hero has a ground route to every room, lift and campaign gate.

The focused preview records actual rendered views on keyboard and landscape touch layouts, including lateral passages, hallway turns, lift landings and the outer Engineering boundary. Full deployment gates also exercise real lift inputs and roundtrips, save preservation, ceiling contact, all-six-hero reachability on all three decks, and independent camera clearance against the rendered architecture.

## Version 0.25.1 — clear foreground architecture

The ship camera now lowers an obstructing structural section as a whole, including corridor frames as well as bulkheads. A focused rendered route preview covers the concourse at multiple positions on keyboard and landscape touch sizes, alongside the normal full deployment checks. Collision, controls, save keys and progression remain compatible.

## Version 0.25 — reference-led ship and character art

Zenith now uses thick chamfered ivory bulkheads, recessed wall panels, overhead side housings and dark inset deck grates. Bridge consoles and chairs, warm lounge seating, sleeping pods, medical scanning equipment, workbenches and a few background crew give the rooms scale and an identifiable purpose. The existing central route and station actions remain intact. Small furniture collision footprints keep the new equipment grounded while preserving all 22 checked destinations.

An original generated space vista is embedded in the game and rendered behind the panoramic windows. Warm-neutral key lighting and a slightly closer ship camera separate the ivory hull from the dark floor. Soft camera-side character lighting and larger rear costume color masses make each hero's gear readable during ordinary play. The campaign camera, controls, progression IDs and save format are unchanged.

Actual screenshot references were inspected before this pass: [LEGO Star Wars: The Skywalker Saga — Boarding Party](https://www.gamepressure.com/lego-star-wars-the-skywalker-saga/boarding-party/zffa53) for modular architecture and readable interactables, and [Marvel's Guardians of the Galaxy — Milano](https://www.gamepressure.com/marvels-guardian-of-the-galaxy/the-ship-milano/zbf221) for furnishing clusters, warm upholstery and occupied spaces. Mass Effect's Normandy provided a supplementary reference for staffed console banks and a central command walkway. Reference pictures are research material, not shipped game assets.

The six original costumes now have rear-view identity: amber fracture armor for Faultline, a cream/gold solar mantle for Daybreak, a silver/blue mantle and cyan staff for Stormwright, a violet scarf/sash for Nightglass, paired filament cartridges for Silkshift, and a gold crest and decorated shield rear for Aegis. The nineteen-bone animation rig and all six existing kits remain intact.

The visual gate is a rendered comparison at landscape phone size, alongside the existing keyboard/touch, campaign-route, save, camera and performance suite. Functional test counts alone do not establish visual quality. See `assets/environment/README.md` for the original vista prompt and asset provenance.

## Version 0.24 — one Leap and a traversable command ship

Faultline has one traversal Leap button. The former duplicate leap skill is now **Fault Rupture**, a grounded directional fracture that damages and staggers targets without launching or moving the hero. The saved `faultstep` skill ID, ability-slot order and learned damage ranks remain compatible. Its combat icon uses the existing fractured-stone emblem, distinct from the traversal boot.

Ground heroes charge the existing Jump control while holding it and launch on release. Short, medium and full holds produce different jump heights, capped by each hero's kit. Faultline has the largest leap, Silkshift the next largest, while Stormwright, Nightglass and Aegis retain more modest jumps. Faultline plants to charge; the others can keep moving. Daybreak keeps tap-to-hop and hold-to-fly, and Silkshift's marked-ledge zip or wall kick takes priority over charging. Cancel, blur and hero switching clear a held charge; holding through landing never launches by itself.

The charge ring and **Release** label use the same traversal button. No extra jump control or menu is added. The keyboard control remains J.

Phone Use interactions activate on the release of their original captured contact. Opening the roster cannot send the same tap through to its Train button. Cancelling or dragging away abandons the interaction, while combat presses stay immediate and keyboard E stays immediate.

Zenith is a connected command ship with a chamfered hull and nine spaces: a panoramic bridge, central concourse, port armory, hero quarters, starboard holodeck, observation lounge, medical bay, engineering and an aft deployment hangar. The armory opens the existing roster, the holodeck enters the shared training course, the medical station restores the hero, and the bridge and observation stations retain their existing discoveries. Eight chapter gates are now deployment gantries in the hangar. Existing station IDs, claims, campaign locks and progression are preserved. Quarters, the engineering core and parked shuttles provide traversable ship scenery; the shuttles are not piloted vehicles.

Open ceiling ribs, arched bulkheads, a forward space view and distinct room materials replace the old square platform. A low command display replaces the briefing orb. Connected ground routes reach every station and chapter gate for every hero, and the hull boundary also contains jumping, flight and long bursts. The holodeck course remains a separate training area and Return to Zenith restores the ship.

## Version 0.23 — six immediate hero identities

The same controls now produce distinct acceleration, stopping, turning, jump arcs, bursts and attack rhythms before any upgrades are opened.

| Hero | Movement and signature behavior |
| --- | --- |
| Faultline | Slowest acceleration and reversal. Hold Leap to plant and charge; release into the largest ground leap and heavy landing. Use lifts and throws heavy cargo. |
| Daybreak | Tap Fly for a hop; hold to lift into sustained, energy-consuming flight. Press again to dive and land. Flight handles more slowly near walls. Sunstrike dives into its existing impact. |
| Stormwright | Moderate running speed and the longest direction-locked burst. Staff attacks have deliberate windup; lightning chains reward grouped opponents. |
| Nightglass | Fastest flat sprint, quickest reversals and shortest attack cadence. A short directional dodge and one-use Smoke Veil opener reward precise entries. |
| Silkshift | Strong air steering, quick zips to visible marked ledges and an airborne wall kick. Filament Bind pulls light enemies into combo range; brutes and bosses resist the pull. |
| Aegis | Short shield rush, low hop and fast movement relative to his run while guarding. A block timed within 0.18 seconds of contact readies one instant counter on Attack. |

The existing Train action opens one course with a sprint lane, reversal marker, low ledge, wide gap, marked upper ledges, identical three-enemy encounter and heavy cargo. A flat side path lets every hero bypass traversal shortcuts. Return to Zenith restores the station. The campaign and mastery save formats, skill IDs, upgrade IDs and loadout slots remain compatible.

Six redesigned meshes use segmented armor, bevelled shoulder plates, distinct gear, narrower joints, flat boots and controlled accent colors. Aegis visibly raises his shield while guarding. The briefing orb is now a small, low hologram; nearby destination labels avoid overlap and the field HUD uses quieter surfaces. All 96 existing generated skill icons remain in use.

Real keyboard and landscape touch inputs drive the same course in the browser acceptance suite. The report records movement, reversal, burst, jump, vertical-route and encounter results for all six heroes. Ground reachability checks cover the objective, relay and boss approach in all eight chapters for every hero. These checks supplement existing save, art, cooldown, menu and renderer coverage.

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

| Action | Touch | Keyboard / mouse |
| --- | --- | --- |
| Move | Left stick | WASD or arrow keys |
| Look around | Drag empty game space | Drag with the left or right mouse button |
| Reset camera | Camera icon beside Pause | C |
| Basic combo | Hold Attack | Hold Space |
| Active abilities | Three hero-specific icons | Q or 1, then 2 and 3 |
| Ultimate | Ultimate ring | R |
| Dodge / signature movement | Dodge / Burst / Rush / Surge | Shift |
| Jump / traversal | Hold and release Leap / Jump / Hop; Fly and Zip retain their hero actions | Hold J, release to jump; Daybreak taps to hop and holds to fly |
| Block / Aegis shield advance | Hold Block / Shield | Hold F |
| Interact / Faultline vehicle carry | Use / Grab / Throw | E |
| Pause | Pause icon | Escape |
| Adjust controls | Pause → Controls | Pause → Controls |

## Saves

Campaign progress remains in `worlds-collide-v1`; checkpoints retain their existing key. Hero mastery, skill ranks and loadouts use a separate versioned key, `worlds-collide-rpg-v1`. The loader validates XP bounds, rank limits, prerequisites, point budgets and loadout membership. The station remembers its last deck separately in `wcZenithDeckV1`. Save data stays in the current browser on the current device.

Control size, sensitivity and custom positions use `worlds-collide-controls-v1`. Reset Defaults restores only the controls; campaign progress, mastery and checkpoints stay intact.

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
