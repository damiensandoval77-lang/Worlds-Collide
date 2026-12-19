# Worlds Collide company board

The company foundation is established. All six packages have a separate lead and independent editor. This board records the foundation implementation scope; it does not mark the queued features as built or live.

## Expanded ship release

The user's larger, more varied spaceship request is live through the [Zenith expansion program](programs/ship-expansion.md), with separate Architecture, World Art and Missions worktrees. The integrated build adds six rooms, twelve corridor connections, original room landmarks and four kinds of optional activity. Independent geometry/art and interaction editors reviewed the combined build. Version `0.29-expanded-zenith`, game commit `e00df9cacd68fd302c9e5e99a06d8c5fa78e6578`, passed candidate #67 and [production workflow #68](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50428708626), including exact public-byte verification and the full live RPG/campaign suites. The [release record](programs/ship-expansion-release.md) contains measured scope, exact source and observed acceptance evidence.

This program supersedes the initial small ship diagnostic scope for this release. It does not complete the separate combat, enemy, character-art, campaign-mission or progression tickets below.

## Foundation queue

Six first increments are ready to build. Eighteen later tickets are queued.

| Department | Ticket | State | Player outcome |
| --- | --- | --- | --- |
| [Combat & Animation](departments/combat/BRIEF.md) | COM-001 | ready | Align Faultline's third-hit presentation with existing windup and confirmed contact |
| [Combat & Animation](departments/combat/BRIEF.md) | COM-002 | queued | Refine the remaining heroes' existing basic-attack poses |
| [Combat & Animation](departments/combat/BRIEF.md) | COM-003 | queued | Clarify existing skill and ultimate presentation without changing hit geometry |
| [Combat & Animation](departments/combat/BRIEF.md) | COM-004 | queued | Refine existing guard, barrier and HP-loss reaction distinctions |
| [Enemy AI & Bosses](departments/enemies/BRIEF.md) | AI-001 | ready | Coordinate ordinary enemy attack turns in the first chapter |
| [Enemy AI & Bosses](departments/enemies/BRIEF.md) | AI-002 | queued | Give ordinary ranged enemies readable spacing without evasive jitter |
| [Enemy AI & Bosses](departments/enemies/BRIEF.md) | AI-003 | queued | Make Null Regent approach for its third melee attack and expose recovery |
| [Enemy AI & Bosses](departments/enemies/BRIEF.md) | AI-004 | queued | Roll accepted enemy coordination through the eight-chapter campaign |
| [World Art & Rendering](departments/world_art/BRIEF.md) | ART-001 | ready | Nightglass face, collar and scarf material study at playing distance |
| [World Art & Rendering](departments/world_art/BRIEF.md) | ART-002 | queued | Finish the remaining five heroes through individual material and contour reviews |
| [World Art & Rendering](departments/world_art/BRIEF.md) | ART-003 | queued | Create one mission landmark and adjacent building material slice |
| [World Art & Rendering](departments/world_art/BRIEF.md) | ART-004 | queued | Refine one occupied ship room with coordinated original dressing |
| [Living Spaceship](departments/spaceship/BRIEF.md) | SHIP-001 | ready | Activate one crew-led diagnostic in the existing drone service bay |
| [Living Spaceship](departments/spaceship/BRIEF.md) | SHIP-002 | queued | Make two crew roles react to an established campaign milestone |
| [Living Spaceship](departments/spaceship/BRIEF.md) | SHIP-003 | queued | Give one additional existing room a coherent optional activity |
| [Living Spaceship](departments/spaceship/BRIEF.md) | SHIP-004 | queued | Audit the integrated living ship for interruption, density and accessibility |
| [Mission Design](departments/missions/BRIEF.md) | MIS-001 | ready | Give Meridian's rescue two persistent, independently reachable groups |
| [Mission Design](departments/missions/BRIEF.md) | MIS-002 | queued | Author one active signal-disarm encounter in Nocturne Ward |
| [Mission Design](departments/missions/BRIEF.md) | MIS-003 | queued | Give storm-conductor recovery an authored route choice |
| [Mission Design](departments/missions/BRIEF.md) | MIS-004 | queued | Review and roll accepted objective patterns through the campaign |
| [Progression & Replayability](departments/progression/BRIEF.md) | PROG-001 | ready | Show an honest Chapter 1 clear receipt and direct replay action |
| [Progression & Replayability](departments/progression/BRIEF.md) | PROG-002 | queued | Measure mastery pacing before proposing reward changes |
| [Progression & Replayability](departments/progression/BRIEF.md) | PROG-003 | queued | Prototype one optional Chapter 1 replay goal |
| [Progression & Replayability](departments/progression/BRIEF.md) | PROG-004 | queued | Extend accepted replay presentation across the campaign |

## Team operation

Each department has a company/<department> branch and a separate Git worktree, with its own lead and editor identities in manifest.json. The coordinator owns company/integration and shared-source integration. There are three concurrent specialist slots alongside the coordinator; work and review proceed in waves.

[Operating guide](README.md) · [Shared contracts and build order](CONTRACTS.md) · [Foundation checks](FOUNDATION_VERIFICATION.md)

Use python company/studio.py status for the current queue view, or add --json for JSON. A task is live only after its actual deployed commit and public/live acceptance are recorded. No unattended agent service is enabled.
