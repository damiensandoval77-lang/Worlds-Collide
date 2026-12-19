# Expanded Zenith — Worlds Collide v0.29

## Release status

Live and verified. Candidate #67 and production workflow #68 both passed. Workflow #68 completed on December 18, 2026 at 9:34:53 PM Eastern, including exact public-byte verification and the full public RPG and campaign suites.

- Version: `0.29-expanded-zenith`
- Game source commit: `e00df9cacd68fd302c9e5e99a06d8c5fa78e6578`
- Assembled HTML SHA-256: `0e394db57d98a64127d6f3fd63b93def6cafb9fe5d582702a345fbd1d0d9a65c`
- [Play Worlds Collide](https://damiensandoval77-lang.github.io/Worlds-Collide/)
- [Accepted candidate #67](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50426331450)
- [Production workflow #68](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50428708626)

## Player-facing changes

The existing three-deck ship grows from 19 to 25 rooms. Six new rooms have twelve connecting corridor zones, giving each a second approach. The exact union of room and corridor floor zones grows from 4,958,600 to 7,114,000 square world units, or 43.47%. This is floor footprint before wall thickness and furniture, with overlaps counted once.

| Deck | New rooms | Distinct features and activities |
| --- | --- | --- |
| Command | Hydroponic conservatory; stellar cartography lounge | Grow beds, framed canopy and a flow/light/nutrients sequence; warm seating and three selectable stellar displays |
| Operations | Xenoscience laboratory; crew ready room | Open specimen frames, suspended specimens and analyzer equipment; lockers, briefing equipment and optional crew hints |
| Engineering | Cargo foundry; sensor workshop | Gantry crane, freight and a cargo-alignment timing challenge; a full sensor dish, antennas and instrument bench |

Optional activities have visible feedback, allow retries and safe cancellation, and retain state during the current deck visit. Changing decks or scenes resets this optional activity state. They do not grant campaign rewards or write campaign progression. The five existing station IDs, eight campaign gates, both elevators, six hero identities, saved progress and v0.28 camera/control improvements remain compatible.

## Separate implementation and review

| Team | Branch | Integrated department commit |
| --- | --- | --- |
| Architecture | `company/spaceship` | `3988dd3d17416000d2cf7fab2d8fee9a4a1155eb` |
| World Art | `company/world_art` | `9b5341fee0757dfe708e0f46e68439b7286de7f1` |
| Activities | `company/missions` | `761ffeeed0d34463052cb1637b55697c33587e5f` |

Builders used separate Git worktrees. Independent geometry/art and interaction editors reviewed their work, with a separate browser-QA author and execution reviewer. The coordinator integrated shared rendering, input adapters, assembly, versioning and publication.

Review corrected three visual issues before publication: room landmarks now render in the current frame instead of retaining stale culling; cargo feedback shows its actual timing band; and open laboratory frames keep the specimens visible. Release testing also exposed a modal-close HUD race. Closing a menu now restores contextual controls immediately, and a native Resume-event observer verifies that state before another animation frame can repair it.

## Accepted candidate evidence

- 97 RPG regression groups passed, including the existing movement, joystick, manual-camera, simultaneous-input, UI, hero-route, combat, progression, save and rendering checks.
- 98 ship preview captures and 20 motion records passed with no renderer errors or framing violations.
- The new activity suite passed at desktop 1100×650 and touch-emulated 844×390 and 667×375, producing 60 captures.
- Every layout passed six room captures, six actual approach walks, full sensor-dish and gantry camera views, all activities, eight rejection and visibility cases, and unchanged activity-only save comparisons.
- All three native Resume observations recorded a trusted event, running gameplay, a closed overlay, an interactive HUD, an available cargo action and its visible control before the next animation frame.
- The separate campaign smoke passed for all six heroes and completed the mission-input check.
- Candidate artifact `17284484707` matched SHA-256 `c55a1f0e24d2f9a0b7fca4c3b3e6d8fb21a81c467b3067cc8b95fafa2e209bae` and identifies the exact source commit above.

## Production evidence

Workflow #68 passed every required step in both jobs: main candidate verification (`155596563252`) and publication/live verification (`155603289368`). The main branch and workflow identify the exact game source commit above. The publication job reassembled the accepted source, published it, compared the public HTML against the assembled file, and then ran the full RPG and campaign suites against the public URL.

The coordinator also opened the normal public URL without verification parameters, observed V0.29 and `0.29-expanded-zenith`, and boarded the Operations deck successfully.

Independent review of live artifact `17285884580` (`live-screenshots-50428708626`) confirmed:

- All 97 RPG groups passed against the public game, with the same names and order as the accepted candidate.
- All three expansion layouts passed, producing 60 captures. Every native Resume observation restored the contextual control before the next animation frame.
- All 15 activity-only save comparisons were unchanged. All 12 stale releases across deck, rebuild, canonical-interaction and mission transitions produced zero activity events.
- Every activity capture had correct running UI visibility, zero GL errors, no lost context and no game error.
- All six heroes rendered and played in the public campaign smoke with GL error 0, followed by `MISSION INPUT SMOKE PASS`.
- Both the public HTML and assembled build matched SHA-256 `0e394db57d98a64127d6f3fd63b93def6cafb9fe5d582702a345fbd1d0d9a65c`.
- The downloaded live artifact matched GitHub metadata and the upload-log SHA-256 `6c9f0a5fc25253d48d0b02bd18a23f0047a4aa03966a60a3d6c5b26ed66d62bf`; its metadata identifies the exact accepted source commit.

The coordinator read the final reports and deploy log and inspected the original live stellar-lounge and cargo-gantry captures. The separate reviewer inspected the live activity evidence and all three requested room captures. Final company coordination validation passed for six department packages, 24 tickets, independent reviews and ownership metadata; this validation remains separate from gameplay acceptance.

## Scope and limits

This release completes the expanded-ship program. The separate combat, enemy, character-art, campaign-mission and progression backlog remains on the company board; those future features are not marked complete by this release.

Browser acceptance covers Chromium desktop and emulated touch layouts. It is not physical iPhone/Safari acceptance or a measurement of phone frame rate. The company branches and reviewed queues persist, while agents execute within the active session rather than as an unattended service.
