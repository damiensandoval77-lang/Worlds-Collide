# Free graphics production program
Baseline: accepted v0.30, main 609ed3179e3e8b80106facde16a5577a9b3e134b. Company baseline 8075142fa9806972b61b9017b2bf9a3fbfa0fc00. Budget: no paid generation, API credits, or additional subscriptions. Use the existing public-repository CI runner; no new hosting service. Prototype branch only, never auto-deploy.
 
## Pilot implementation
- Pin source assets and licenses to the Git blobs in graphics-lab/manifest.json. Quaternius CC0 assets mirrored at the pinned FreeModels commit. All model and atlas files verified before use; resize atlases to <=512 pixels on the long side. Keep original geometry, rig and animation data in the lab.
- Three.js lab: actual rigged Spacesuit base, animated EyeDrone, textured Locker. Load local assets; orbit, select clips and light settings, track draw calls. These are third-party studies, not approved Faultline or other hero replacements. Spacesuit has solid material colors; the locker and drone have texture maps.
- Actual game pilot: three imported locker meshes replace the existing Command quarters locker visuals only, when graphics=imported is supplied. Normalize to the exact existing 28×110×84 envelope; keep collisions and camera geometry untouched. Sample the original albedo via a reserved material path in the legacy shader. No normal-map or full PBR support is claimed for the legacy path; full PBR materials are evaluated in the Three.js lab. No new production gameplay or saved-state changes.
- Baseline HTML is preserved byte-for-byte; experimental HTML is separate in the preview artifact. Automated acceptance at desktop and both phone viewport sizes checks loading, animation clock, game geometry, save parity and draw calls. Independent visual and physical-device reviews are still required.
 
## Workstream assignments (planned, not active unattended agents)
| Lane | Owner / deliverable | Acceptance |
| --- | --- | --- |
| Asset production | World Art: obtain original hero references, use free rigged bases and Blender for actual anatomy, original custom armor and faces, gear and LODs | Full native-size front/rear/side, movement and combat views. Explicit provenance, scale, skeleton mapping. One approved hero before rollout. |
| Ship architecture | Spaceship + World Art: modular curved walls, trim, consoles, chairs and more distinct rooms | Preserve navigable bounds, lifts and station IDs. Before/after whole-room views. |
| Animation | Combat: retarget idle, run, stop, turn, jump, landing and attack poses; maintain authoritative gameplay timing | Native movement/attack tests; no root motion drift or phantom damage. |
| Enemy assets | Enemies: drone/robot study then original recognizable enemy types and warning poses | No new damage path or attack timing changes; readable warning and recovery. |
| Renderer | Integration: build a depth-correct shared-world renderer migration behind opt-in flag | No canvas overlay trick or broken occlusion; same camera, input, collision and saves; original renderer fallback. |
| Materials & VFX | Art + Combat: albedo/normal/roughness/metalness, selective shadows, effects | Native size comparisons; preserve readable telegraphs and HUD. |
| Mobile QA | Integration + independent reviewers: measure 30 FPS floor / 60 FPS target on actual supported phones, optimize draw calls, texture and geometry budget | No physical-device claim from software renderer; record measured bytes, frame times, loading and errors. |
 
Next: review real pilot captures and costs, then custom hero modeling and rig retargeting. No full renderer swap or model migration is accepted by this first experiment.
