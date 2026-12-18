# Company foundation verification

Recorded December 18, 2026. Scope: the company setup and tooling, not implementation of the six queued feature programs.

## Baseline preservation

- Repository main was checked at 1cad1b651adb1bdbdae782dbddad8e006aa5b023.
- The existing deployment workflow, game source, styles, assembly layers and immutable build parts were not modified by this setup.
- Running python assemble-game.py produced the v0.28 build successfully.
- Assembled _site/index.html SHA256: 24cc30144749093a97021cae4f6caea3693ea92ec7ec9e42289761a32abe3006.
- This exactly matches the previously verified v0.28 public-build checksum in manifest.json.
- No new game deployment or fresh claim of physical-device acceptance is part of this setup.

## Coordination checks completed

The twelve executable safety cases in test_studio.py passed:

1. A new file in a department's owned module directory is allowed.
2. Local manifest/lease edits cannot grant that department shared ownership.
3. A coordinator lease permits changes to its unchanged source version.
4. A shared-source change invalidates the stale lease.
5. Immutable original build parts are rejected even when listed in a lease.
6. Reapplying worktree setup preserves an existing dirty department checkout.
7. A conflicting path is rejected before any worktree creation.
8. Changing a reviewed brief invalidates its recorded review hash.
9. An already-forked department observes a coordinator lease revocation.
10. An already-forked department observes a newer shared-source contract.
11. A lease for a newer source version cannot authorize an unsynchronized older checkout.
12. Editor prompts prioritize work awaiting review.

The worktree preview and apply commands were run against the real seven-checkout setup. All six existing department trees were kept; no working files were reset. The company workflow parsed with only contents:read permission and a coordination job.

Each package's final brief/backlog hashes and independent approval are recorded in its review.json. The validate command passed for all six independently reviewed packages and 24 tickets after collection. GitHub Actions provides the remote result for the exact published company commit.

## Limits

Coordination checks do not test new gameplay. All initial feature tickets remain ready or queued. Source findings and editor corrections are evidence of the setup work; they are not evidence of implemented animation, AI, art, room activities, mission states or replay presentation.

The preserved gameplay acceptance record is [v0.28 deployment #65](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50286829070). Future runtime work must produce new candidate, rendered and live evidence.
