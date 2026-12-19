# Worlds Collide Studio

A working development structure for six departments, each with its own Git branch, worktree, lead agent, independent editor and ordered queue.

This setup establishes the team and its source-grounded work packages. The six feature programs are not complete. The foundation baseline is verified v0.28, commit 1cad1b651adb1bdbdae782dbddad8e006aa5b023 ([deployment #65](https://github.com/damiensandoval77-lang/Worlds-Collide/actions/runs/50286829070)). Subsequent implementation and release evidence is recorded on the [current integration board](https://github.com/damiensandoval77-lang/Worlds-Collide/blob/company/integration/company/BOARD.md).

## Departments

| Department | Branch | Lead | Independent editor |
| --- | --- | --- | --- |
| Combat & Animation | company/combat | combat_lead | combat_editor |
| Enemy AI & Bosses | company/enemies | enemies_lead | enemies_editor |
| World Art & Rendering | company/world_art | world_art_lead | world_art_editor |
| Living Spaceship | company/spaceship | spaceship_lead | spaceship_editor |
| Mission Design | company/missions | missions_lead | missions_editor |
| Progression & Replayability | company/progression | progression_lead | progression_editor |

[Complete company board and packages](https://github.com/damiensandoval77-lang/Worlds-Collide/tree/company/integration/company)

The manifest is the machine-readable authority. Each department package contains a source-grounded BRIEF.md, a prioritized backlog.json and an independent REVIEW.md/review.json. The editor's approval is bound to the exact SHA256 of the brief and backlog. Changing either requires another review.

## How teams work together

A lead takes one bounded ticket, implements it in that department's tree and hands exact changes and evidence to its editor. The editor checks the player outcome, compatibility and actual visuals where relevant. The coordinator resolves shared-file contracts, integrates approved work and runs the release gates.

Combat and Enemies agree on attack, interruption and confirmed-hit contracts. World Art and Spaceship agree on geometry, collision and camera budgets. Missions and Progression agree on objective, completion, reward and save contracts. Existing APIs must be inspected; proposed APIs in briefs are not assumed to exist.

Four execution slots are available in this session: the coordinator plus three specialists. Work happens in waves. The durable branches and handoffs support later sessions; this is not an unattended, always-running agent service.

## Commands

Run from the repository root with Python 3:

    python company/studio.py status
    python company/studio.py worktrees
    python company/studio.py worktrees --apply
    python company/studio.py prompt combat --role lead
    python company/studio.py prompt combat --role editor
    python company/studio.py validate
    python company/studio.py ownership --department combat --base company/integration

The worktrees command previews by default. Apply creates missing branches and checkouts only. Matching existing worktrees, including dirty ones, are left intact. A conflicting checkout is an error, not permission to overwrite it. Paths are resolved from the coordinator checkout; use --root to choose that checkout when invoking from a department tree.

The prompt command prints a reusable, self-contained assignment for the selected role. It does not spawn a background process. Status reports observed queue and review state; it does not infer feature completion from team setup.

## File ownership

Each department owns only these four prefixes, with its ID substituted:

- company/departments/<id>/
- company/requests/<id>/
- features/<id>/
- tests/<id>/

Existing files are shared even when a brief references them as its source focus. Use templates/shared-change.md for exact-file requests. The coordinator may grant a lease in leases.json with id, department, paths, base_sha and status=active. The base_sha records the existing source version before the lease is committed. That version must be incorporated into the department's merge base, and those exact shared files must remain unchanged through the requested integration tip. The protected build-parts directory remains immutable.

The ownership check reads the coordinator's manifest and lease document at the current requested integration tip; a department cannot grant itself a lease by editing its local copy or retain a revoked lease by staying on an older branch. The merge base defines only the department's changed-file boundary. The check rejects all changes outside owned prefixes or an applicable exact-file lease.

## States and gates

| State | Required meaning |
| --- | --- |
| ready | Scoped task with acceptance criteria, available for a builder. |
| active | A builder is currently working on it. |
| review | Exact changes and evidence are with an independent editor. |
| candidate_passed | Required candidate tests and rendered review passed. |
| integrated | Accepted change is on the integration branch. |
| live | Deployed commit and public/live acceptance are recorded. |
| queued / blocked / changes_requested | Waiting for its turn, dependency, or concrete corrections. |

The company coordination workflow is read-only. It validates manifests, queues, exact reviewed hashes and branch ownership. It has no publication permission. Its success is not game acceptance. The existing pages.yml candidate and production workflows remain the publication gates.

The initial company foundation changes no runtime files. Its assembled HTML must match the verified v0.28 baseline SHA256 recorded in manifest.json. This is a setup audit, not a permanent restriction on future game improvements.
