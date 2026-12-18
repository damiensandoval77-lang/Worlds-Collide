#!/usr/bin/env python3
"""Safe, local coordination tools for Worlds Collide Studio (no agent daemon)."""
import argparse
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

EXPECTED = {"combat", "enemies", "world_art", "spaceship", "missions", "progression"}


class StudioError(Exception):
    pass


def git(root, *args, check=True):
    result = subprocess.run(["git", "-C", str(root), *args], text=True,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if check and result.returncode:
        raise StudioError(result.stderr.strip() or "Git command failed")
    return result.stdout.strip() if check else result


def read_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise StudioError(f"{path}: {exc}") from exc


def manifest(root):
    return read_json(root / "company/manifest.json")


def department(data, name):
    for item in data["departments"]:
        if item["id"] == name:
            return item
    raise StudioError(f"Unknown department: {name}")


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def safe_path(value):
    path = Path(value)
    return (isinstance(value, str) and bool(value) and not path.is_absolute()
            and ".." not in path.parts and "\\" not in value
            and not any(char in value for char in "*?[\n\r\0"))


def check_review(root, item):
    package = root / item["package"]
    review = read_json(package / "review.json")
    if review.get("department") != item["id"]:
        raise StudioError(f"{item['id']}: review department mismatch")
    if review.get("lead_agent") != item["lead_agent"]:
        raise StudioError(f"{item['id']}: lead identity mismatch")
    if review.get("editor_agent") != item["editor_agent"]:
        raise StudioError(f"{item['id']}: editor identity mismatch")
    if review["lead_agent"] == review["editor_agent"]:
        raise StudioError(f"{item['id']}: editor must be independent")
    if review.get("status") != "approved_for_build":
        raise StudioError(f"{item['id']}: package is not approved for building")
    expected = {f"{item['package']}/BRIEF.md", f"{item['package']}/backlog.json"}
    hashes = review.get("reviewed_files", {})
    if set(hashes) != expected:
        raise StudioError(f"{item['id']}: review must hash the exact brief and backlog")
    for name, digest in hashes.items():
        if not re.fullmatch(r"[0-9a-f]{64}", str(digest)) or sha256(root / name) != digest:
            raise StudioError(f"{item['id']}: reviewed file changed: {name}")
    if not (package / "REVIEW.md").is_file():
        raise StudioError(f"{item['id']}: missing independent review notes")
    return review


def validate(root, name=None):
    data = manifest(root)
    errors = []
    items = data.get("departments", [])
    if data.get("schema_version") != 1:
        errors.append("Unsupported manifest schema")
    if len(items) != 6 or {x.get("id") for x in items} != EXPECTED:
        errors.append("Manifest must contain exactly the six unique departments")
    for field in ("branch", "worktree", "lead_agent", "editor_agent", "package"):
        values = [x.get(field) for x in items]
        if not all(values) or len(set(values)) != len(values):
            errors.append(f"Manifest requires unique nonempty {field} values")
    owners = []
    for item in items:
        name_id = item.get("id", "")
        if item.get("branch") != f"company/{name_id}":
            errors.append(f"{name_id}: branch must match department")
        if item.get("package") != f"company/departments/{name_id}":
            errors.append(f"{name_id}: package must match department")
        if item.get("lead_agent") == item.get("editor_agent"):
            errors.append(f"{name_id}: self-review is forbidden")
        prefixes = item.get("owned_paths", [])
        expected = [f"company/departments/{name_id}/", f"company/requests/{name_id}/",
                    f"features/{name_id}/", f"tests/{name_id}/"]
        if prefixes != expected:
            errors.append(f"{name_id}: owned paths differ from the four exclusive prefixes")
        for prefix in prefixes:
            if not safe_path(prefix):
                errors.append(f"{name_id}: unsafe owned prefix {prefix}")
            for other, owner in owners:
                if prefix.startswith(other) or other.startswith(prefix):
                    errors.append(f"Overlapping ownership: {name_id} and {owner}")
            owners.append((prefix, name_id))
        for source in item.get("source_focus", []):
            if not safe_path(source) or not (root / source).exists():
                errors.append(f"{name_id}: source focus does not exist: {source}")
    if "build-parts/" not in data.get("protected_paths", []):
        errors.append("Immutable build-parts protection is missing")
    selected = [department(data, name)] if name else items
    ids = set()
    total = 0
    for item in selected:
        dept = item["id"]
        try:
            package = root / item["package"]
            if not (package / "BRIEF.md").is_file():
                raise StudioError(f"{dept}: missing brief")
            backlog = read_json(package / "backlog.json")
            tickets = backlog.get("tickets", [])
            if backlog.get("department") != dept or not tickets:
                raise StudioError(f"{dept}: invalid or empty queue")
            priorities = []
            for ticket in tickets:
                ticket_id = ticket.get("id", "")
                if (not re.fullmatch(re.escape(item["ticket_prefix"]) + r"-\d{3}", ticket_id)
                        or ticket_id in ids):
                    raise StudioError(f"{dept}: invalid or duplicate ticket {ticket_id}")
                ids.add(ticket_id)
                if not ticket.get("title") or ticket.get("state") not in data["task_states"]:
                    raise StudioError(f"{ticket_id}: title/state is invalid")
                priority = ticket.get("priority")
                if not isinstance(priority, int) or isinstance(priority, bool) or priority < 1:
                    raise StudioError(f"{ticket_id}: priority must be a positive integer")
                priorities.append(priority)
                for field in ("scope", "acceptance", "source_paths"):
                    values = ticket.get(field)
                    if not isinstance(values, list) or not values or not all(
                            isinstance(v, str) and v.strip() for v in values):
                        raise StudioError(f"{ticket_id}: {field} must be a nonempty string list")
                if not isinstance(ticket.get("dependencies"), list) or not all(
                        isinstance(v, str) and v.strip() for v in ticket["dependencies"]):
                    raise StudioError(f"{ticket_id}: dependencies must be a string list")
                for source in ticket["source_paths"]:
                    if not safe_path(source) or not (root / source).exists():
                        raise StudioError(f"{ticket_id}: missing source path: {source}")
                total += 1
            if priorities != sorted(set(priorities)):
                raise StudioError(f"{dept}: queue priorities must be ordered and unique")
            check_review(root, item)
        except (StudioError, KeyError, TypeError, OSError) as exc:
            errors.append(str(exc))
    leases = read_json(root / "company/leases.json")
    lease_ids = set()
    for lease in leases.get("leases", []):
        if not lease.get("id") or lease["id"] in lease_ids:
            errors.append("Lease IDs must be nonempty and unique")
        lease_ids.add(lease.get("id"))
        if lease.get("department") not in EXPECTED or lease.get("status") not in ("active", "closed"):
            errors.append(f"Invalid lease department/status: {lease.get('id')}")
        if not re.fullmatch(r"[0-9a-f]{40}", str(lease.get("base_sha", ""))):
            errors.append(f"Lease needs exact base SHA: {lease.get('id')}")
        if not lease.get("paths"):
            errors.append(f"Lease needs exact paths: {lease.get('id')}")
        for path in lease.get("paths", []):
            if (not safe_path(path) or path.endswith("/")
                    or any(path.startswith(p) for p in data["protected_paths"])):
                errors.append(f"Invalid/protected lease path: {path}")
    if errors:
        raise StudioError("\n".join(errors))
    print(f"PASS: {len(selected)} department packages, {total} tickets, independent reviews and ownership metadata.")
    print("This validates company coordination, not gameplay implementation or publication.")


def status(root, as_json=False):
    data = manifest(root)
    result = {"studio": data["name"], "baseline": data["baseline"]["version"],
              "integration_branch": data["integration_branch"],
              "persistent_agent_service": False, "departments": []}
    for item in data["departments"]:
        row = {"id": item["id"], "branch": item["branch"], "lead": item["lead_agent"],
               "editor": item["editor_agent"], "package_review": "missing", "tickets": []}
        try:
            backlog = read_json(root / item["package"] / "backlog.json")
            row["tickets"] = [{"id": t["id"], "title": t["title"], "state": t["state"]}
                              for t in backlog["tickets"]]
            check_review(root, item)
            row["package_review"] = "approved_for_build"
        except (StudioError, KeyError, OSError) as exc:
            row["package_review"] = str(exc)
        result["departments"].append(row)
    if as_json:
        print(json.dumps(result, indent=2))
        return
    print(f"{result['studio']} — verified game baseline {result['baseline']}")
    print("Coordinator + three specialists; sequential waves; no background agent service.\n")
    for row in result["departments"]:
        print(f"{row['id']} [{row['branch']}] — package: {row['package_review']}")
        for ticket in row["tickets"]:
            print(f"  {ticket['id']} {ticket['state']:18} {ticket['title']}")
    print("\nPackage approval means ready to build; live status requires published-game evidence.")


def worktree_registry(root):
    raw = git(root, "worktree", "list", "--porcelain", "-z")
    registry = {}
    for block in raw.split("\0\0"):
        values = {}
        for line in block.split("\0"):
            key, _, value = line.partition(" ")
            if key:
                values[key] = value
        if "worktree" in values:
            registry[Path(values["worktree"]).resolve()] = values
    return registry


def worktrees(root, apply=False, base=None):
    data = manifest(root)
    registry = worktree_registry(root)
    integration = "refs/heads/" + data["integration_branch"]
    coordinator = [path for path, info in registry.items() if info.get("branch") == integration]
    if len(coordinator) != 1:
        raise StudioError("Select a checkout with one registered company/integration worktree.")
    home = coordinator[0]
    base = base or data["integration_branch"]
    git(root, "rev-parse", "--verify", base + "^{commit}")
    plans = []
    for item in data["departments"]:
        target = (home / item["worktree"]).resolve()
        branch = item["branch"]
        expected = "refs/heads/" + branch
        if target in registry:
            if registry[target].get("branch") != expected:
                raise StudioError(f"Refusing conflicting checkout: {target}")
            plans.append(("keep", item, target, None))
            continue
        if target.exists():
            raise StudioError(f"Refusing existing unregistered path: {target}")
        elsewhere = [str(path) for path, info in registry.items() if info.get("branch") == expected]
        if elsewhere:
            raise StudioError(f"{branch} is already checked out at {elsewhere[0]}")
        local = git(root, "show-ref", "--verify", "--quiet", expected, check=False).returncode == 0
        remote = git(root, "show-ref", "--verify", "--quiet",
                     "refs/remotes/origin/" + branch, check=False).returncode == 0
        start = None if local else ("origin/" + branch if remote else base)
        plans.append(("add", item, target, start))
    for action, item, target, start in plans:
        if action == "keep":
            print(f"KEEP {item['branch']} {target} (including any current work)")
        elif not apply:
            print(f"WOULD ADD {item['branch']} {target} from {start or 'existing branch'}")
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            args = ["worktree", "add"]
            if start:
                args += ["-b", item["branch"], str(target), start]
            else:
                args += [str(target), item["branch"]]
            git(root, *args)
            print(f"ADDED {item['branch']} {target}")
    if not apply:
        print("Preview only. Add --apply to create missing worktrees; existing work is never reset.")


def prompt(root, name, role):
    data = manifest(root)
    item = department(data, name)
    package = read_json(root / item["package"] / "backlog.json")
    states = (("review", "changes_requested", "active", "ready") if role == "editor"
              else ("changes_requested", "active", "ready"))
    eligible = [t for t in package["tickets"] if t["state"] in states]
    ticket = min(eligible, key=lambda t: (states.index(t["state"]), t.get("priority", 1))) if eligible else None
    print(f"You are {item[role + '_agent']}, the {role} for {item['name']}.")
    print(f"Repository: {data['repository']}")
    print(f"Branch: {item['branch']}; worktree relative to coordinator: {item['worktree']}")
    print(f"Read AGENTS.md, company/README.md, {item['package']}/BRIEF.md, backlog.json and review files.")
    print("Inspect current source and git status. Never overwrite another agent's work.")
    print("Exclusive ownership: " + ", ".join(item["owned_paths"]))
    print("Source reading map: " + ", ".join(item["source_focus"]))
    print("Existing shared files require a coordinator request/lease. build-parts is immutable.")
    print(f"Verified baseline: {data['baseline']['version']} at {data['baseline']['commit']}.")
    if ticket:
        print("\nCurrent bounded ticket:\n" + json.dumps(ticket, indent=2))
    else:
        print("\nNo eligible ticket for this role; report the dependency instead of inventing work.")
    if role == "lead":
        print("\nImplement only the selected ticket. Preserve camera/input, six heroes, saves and campaign.")
        print("Use company/templates/handoff.md for exact changes, tests, actual renders and limitations.")
        print("Request independent editor review; do not approve your own implementation.")
    else:
        print("\nIndependently inspect exact changes, actual evidence and negative/retry/save cases.")
        print("Require source-grounded acceptance; functional counts alone do not establish visual quality.")
        print("Record actionable findings and exact reviewed commit/hashes; request corrections as needed.")
    print("Do not call work live before deployed-commit and public/live-browser acceptance.")
    print("This is a session assignment. It does not create unattended background execution.")


def ownership(root, name, base):
    # Current integration governs permissions; merge-base only defines the changed-file boundary.
    base_commit = git(root, "rev-parse", "--verify", base + "^{commit}")
    comparison = git(root, "merge-base", base_commit, "HEAD")
    try:
        data = json.loads(git(root, "show", base_commit + ":company/manifest.json"))
        leases = json.loads(git(root, "show", base_commit + ":company/leases.json"))
    except (ValueError, StudioError) as exc:
        raise StudioError("Integration tip lacks trusted company governance; integrate the foundation first.") from exc
    item = department(data, name)
    allowed = set()
    for lease in leases.get("leases", []):
        if (lease.get("department") == name and lease.get("status") == "active"
                and re.fullmatch(r"[0-9a-f]{40}", str(lease.get("base_sha", "")))):
            source_base = lease["base_sha"]
            ancestor = git(root, "merge-base", "--is-ancestor", source_base, comparison,
                           check=False).returncode == 0
            paths = lease.get("paths", [])
            unchanged = bool(paths) and git(root, "diff", "--quiet", source_base,
                                           base_commit, "--", *paths, check=False).returncode == 0
            if ancestor and unchanged:
                allowed.update(paths)
    changed = set(filter(None, git(root, "diff", "--name-only", "-z", "--no-renames",
                                   comparison, "--").split("\0")))
    changed.update(filter(None, git(root, "ls-files", "--others", "--exclude-standard", "-z").split("\0")))
    rejected = []
    for path in sorted(changed):
        protected = any(path.startswith(p) for p in data["protected_paths"])
        owned = any(path.startswith(p) for p in item["owned_paths"])
        if protected or not (owned or path in allowed):
            rejected.append(path)
    if rejected:
        raise StudioError(f"{name}: changes outside owned paths / trusted leases:\n" + "\n".join(rejected))
    print(f"PASS: {name}, {len(changed)} changed paths, integration {base_commit}, diff base {comparison}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    sub = parser.add_subparsers(dest="command", required=True)
    p = sub.add_parser("status")
    p.add_argument("--json", action="store_true")
    p = sub.add_parser("worktrees")
    p.add_argument("--apply", action="store_true")
    p.add_argument("--base")
    p = sub.add_parser("prompt")
    p.add_argument("department", choices=sorted(EXPECTED))
    p.add_argument("--role", choices=("lead", "editor"), default="lead")
    p = sub.add_parser("validate")
    p.add_argument("--department", choices=sorted(EXPECTED))
    p = sub.add_parser("ownership")
    p.add_argument("--department", choices=sorted(EXPECTED), required=True)
    p.add_argument("--base", required=True)
    args = parser.parse_args()
    root = args.root.resolve()
    try:
        if args.command == "status":
            status(root, args.json)
        elif args.command == "worktrees":
            worktrees(root, args.apply, args.base)
        elif args.command == "prompt":
            prompt(root, args.department, args.role)
        elif args.command == "validate":
            validate(root, args.department)
        elif args.command == "ownership":
            ownership(root, args.department, args.base)
    except (StudioError, KeyError, TypeError, OSError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
