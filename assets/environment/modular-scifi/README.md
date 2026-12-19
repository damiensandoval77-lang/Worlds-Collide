# Modular SciFi MegaKit – Zenith first pass

Source: user-supplied Modular SciFi MegaKit [Standard], models by Quaternius (https://quaternius.com). CC0 1.0 Universal: https://creativecommons.org/publicdomain/zero/1.0/. The supplied Standard license explicitly identifies the models as CC0.

Three source glTF meshes are represented in models.json. Source positions were normalized to 8-bit coordinates, coincident positions deduplicated, triangle winding retained, and base-color textures sampled at seven barycentric points per face into RGB565. The vent's authored node scale was applied and two degenerate triangles after quantization were removed. The wall and vent are oriented for vertical placement. The assets are not original procedural replacements; their triangle topology derives from the supplied pack. Normal/ORM maps, continuous UV texture lookup, and the other 187 models are not included in this increment.

The wall replaces existing decorative panel geometry inside the old 8–10.6 world-unit cladding range, leaving windows, hull, doors, deck plan, camera collision, and interactions unchanged. Vent accents are restricted to wider engineering wall sections. Crates replace the movable cargo model and existing hangar decorative props, keeping the original envelope. No runtime fetch or external dependency. GitHub assembly verifies asset SHA-256 and indices before publication.
