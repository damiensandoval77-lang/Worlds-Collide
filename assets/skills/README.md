# Worlds Collide original skill artwork

Six original transparent PNG textures contain 96 distinct generated emblems. These textures are production assets; no art from reference games is included. Exact generation and refinement prompts are stored in `prompts/`. The PNG bytes are copied unchanged from imagegen output.

## Atlas layout

Every atlas uses an equal 4 × 4 grid in row-major order. CSS positions the whole texture behind each individual icon; no raster cropping, recoloring or resizing is applied to the source image.

| Row | Column 1 | Column 2 | Column 3 | Column 4 |
| --- | --- | --- | --- | --- |
| 1 | Basic attack | Active ability 1 | Active ability 2 | Active ability 3 |
| 2 | Ultimate | Passive | Traversal | Block |
| 3 | Upgrade 1 | Upgrade 2 | Upgrade 3 | Upgrade 4 |
| 4 | Upgrade 5 | Upgrade 6 | Dodge | Jump / Flight |

Labels, ability descriptions, cooldowns, rank badges and lock states remain readable HTML. Names and gameplay IDs are inherited from the existing hero kits. Atlas URLs include their SHA-256 prefix, so replacing art cannot leave a cached old texture at the same URL. Textures load when their hero is used or inspected, with the original navigation-style symbol retained if loading fails.

## Named emblems

### Faultline

| Slot | Category | Name |
| --- | --- | --- |
| 0 | basic | Tectonic Chain |
| 1 | active | Seismic Wave |
| 2 | active | Stoneguard |
| 3 | active | Fault Rupture (uses the existing cell 12 fracture emblem) |
| 4 | ultimate | Worldbreaker |
| 5 | passive | Bedrock |
| 6 | traversal | Titan Leap |
| 7 | block | Block |
| 8 | upgrade | Aftershock |
| 9 | upgrade | Tectonic Reach |
| 10 | upgrade | Granite Skin |
| 11 | upgrade | Deep Reserves |
| 12 | upgrade | Rupture Force |
| 13 | upgrade | World Shaper |
| 14 | dodge | Dodge |
| 15 | jump | Jump |

### Daybreak

| Slot | Category | Name |
| --- | --- | --- |
| 0 | basic | Radiant Chain |
| 1 | active | Solar Lance |
| 2 | active | Radiant Nova |
| 3 | active | Sunstrike |
| 4 | ultimate | Supernova |
| 5 | passive | Solar Circuit |
| 6 | traversal | Solar Flight |
| 7 | block | Block |
| 8 | upgrade | Focused Light |
| 9 | upgrade | Long Horizon |
| 10 | upgrade | Renewal |
| 11 | upgrade | Solar Reserve |
| 12 | upgrade | Falling Star |
| 13 | upgrade | Critical Mass |
| 14 | dodge | Dodge |
| 15 | jump | Flight |

### Stormwright

| Slot | Category | Name |
| --- | --- | --- |
| 0 | basic | Conductive Staff |
| 1 | active | Chain Lightning |
| 2 | active | Tempest Field |
| 3 | active | Conductor |
| 4 | ultimate | Thunderhead |
| 5 | passive | Live Circuit |
| 6 | traversal | Flash Step |
| 7 | block | Block |
| 8 | upgrade | Voltage |
| 9 | upgrade | Arc Length |
| 10 | upgrade | Storm Keeper |
| 11 | upgrade | Cloud Reserve |
| 12 | upgrade | Overcharge |
| 13 | upgrade | Storm Sovereign |
| 14 | dodge | Dodge |
| 15 | jump | Jump |

### Nightglass

| Slot | Category | Name |
| --- | --- | --- |
| 0 | basic | Midnight Sequence |
| 1 | active | Pulse Darts |
| 2 | active | Smoke Veil |
| 3 | active | Shadow Ambush |
| 4 | ultimate | Blackout Protocol |
| 5 | passive | Opening Found |
| 6 | traversal | Grapple Dash |
| 7 | block | Block |
| 8 | upgrade | Needlepoint |
| 9 | upgrade | Signal Lock |
| 10 | upgrade | Long Shadow |
| 11 | upgrade | Quiet Reserve |
| 12 | upgrade | Perfect Entry |
| 13 | upgrade | Lights Out |
| 14 | dodge | Dodge |
| 15 | jump | Jump |

### Silkshift

| Slot | Category | Name |
| --- | --- | --- |
| 0 | basic | Silken Rhythm |
| 1 | active | Filament Bind |
| 2 | active | Cocoon Field |
| 3 | active | Zip Kick |
| 4 | ultimate | Grand Weave |
| 5 | passive | Caught in the Weave |
| 6 | traversal | Filament Zip |
| 7 | block | Block |
| 8 | upgrade | Tensile Strength |
| 9 | upgrade | Tightening Knot |
| 10 | upgrade | Woven Shelter |
| 11 | upgrade | Spool Reserve |
| 12 | upgrade | Impact Thread |
| 13 | upgrade | Master Weaver |
| 14 | dodge | Dodge |
| 15 | jump | Jump |

### Aegis

| Slot | Category | Name |
| --- | --- | --- |
| 0 | basic | Wardblade Chain |
| 1 | active | Shield Ricochet |
| 2 | active | Bastion |
| 3 | active | Counter Stance |
| 4 | ultimate | Citadel Break |
| 5 | passive | Perfect Defense |
| 6 | traversal | Shield Charge |
| 7 | block | Block |
| 8 | upgrade | Sharpened Rim |
| 9 | upgrade | Return Vector |
| 10 | upgrade | Fortification |
| 11 | upgrade | Ward Reserve |
| 12 | upgrade | Reversal |
| 13 | upgrade | Living Citadel |
| 14 | dodge | Dodge |
| 15 | jump | Jump |
