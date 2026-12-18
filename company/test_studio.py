"""Regression checks for worktree preservation and trusted ownership boundaries."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

import studio


class StudioSafetyTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="wc-studio-")
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name) / "coordinator"
        self.root.mkdir()
        self.run_git("init", "--initial-branch=company/integration")
        self.run_git("config", "user.name", "Studio safety fixture")
        self.run_git("config", "user.email", "fixture@example.invalid")
        self.data = json.loads(Path(__file__).with_name("manifest.json").read_text())
        self.write("company/manifest.json", json.dumps(self.data))
        self.write("company/leases.json", '{"schema_version":1,"leases":[]}')
        self.write("rpg-combat.js", "baseline shared source\n")
        self.write("build-parts/part-fixture.txt", "immutable original\n")
        self.write(".gitignore", "__pycache__/\n")
        shutil.copyfile(Path(__file__).with_name("studio.py"), self.root / "company/studio.py")
        self.commit("Fixture foundation")
        self.initial = self.run_git("rev-parse", "HEAD")

    def run_git(self, *args):
        result = subprocess.run(["git", "-C", str(self.root), *args], text=True,
                                stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout.strip()

    def write(self, path, content):
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")

    def commit(self, message):
        self.run_git("add", ".")
        self.run_git("commit", "-m", message)

    def command(self, *args, expect=0):
        result = subprocess.run(["python", str(self.root / "company/studio.py"), *args],
                                cwd=self.root, text=True, stdout=subprocess.PIPE,
                                stderr=subprocess.PIPE)
        self.assertEqual(result.returncode, expect, result.stdout + result.stderr)
        return result.stdout + result.stderr

    def grant(self, paths):
        lease = {"id": "fixture-lease", "department": "combat", "paths": paths,
                 "base_sha": self.initial, "status": "active"}
        self.write("company/leases.json", json.dumps({"schema_version": 1, "leases": [lease]}))
        self.commit("Coordinator grants exact source lease")

    def test_owned_untracked_file_is_allowed(self):
        self.write("features/combat/presentation.js", "new bounded feature\n")
        self.command("ownership", "--department", "combat", "--base", "company/integration")

    def test_department_cannot_grant_itself_shared_ownership(self):
        self.data["departments"][0]["owned_paths"].append("rpg-combat.js")
        self.write("company/manifest.json", json.dumps(self.data))
        self.write("company/leases.json", json.dumps({"leases": [{
            "department": "combat", "status": "active", "base_sha": self.initial,
            "paths": ["rpg-combat.js"]}]}))
        self.write("rpg-combat.js", "unauthorized edit\n")
        output = self.command("ownership", "--department", "combat",
                              "--base", "company/integration", expect=1)
        self.assertIn("rpg-combat.js", output)
        self.assertIn("company/manifest.json", output)

    def test_coordinator_lease_accepts_unchanged_source_base(self):
        self.grant(["rpg-combat.js"])
        self.run_git("switch", "-c", "company/combat")
        self.write("rpg-combat.js", "authorized change\n")
        self.command("ownership", "--department", "combat", "--base", "company/integration")

    def test_lease_expires_after_coordinator_changes_its_source(self):
        self.grant(["rpg-combat.js"])
        self.write("rpg-combat.js", "new integration contract\n")
        self.commit("Source moves beyond granted version")
        self.run_git("switch", "-c", "company/combat")
        self.write("rpg-combat.js", "stale department edit\n")
        self.command("ownership", "--department", "combat", "--base",
                     "company/integration", expect=1)

    def test_old_department_branch_observes_revoked_lease(self):
        self.grant(["rpg-combat.js"])
        self.run_git("branch", "company/combat")
        leases = json.loads((self.root / "company/leases.json").read_text())
        leases["leases"][0]["status"] = "closed"
        self.write("company/leases.json", json.dumps(leases))
        self.commit("Coordinator revokes lease")
        self.run_git("switch", "company/combat")
        self.write("rpg-combat.js", "old branch tries revoked permission\n")
        self.command("ownership", "--department", "combat", "--base",
                     "company/integration", expect=1)

    def test_old_department_branch_observes_new_shared_source(self):
        self.grant(["rpg-combat.js"])
        self.run_git("branch", "company/combat")
        self.write("rpg-combat.js", "new coordinator source contract\n")
        self.commit("Coordinator updates shared source")
        self.run_git("switch", "company/combat")
        self.write("rpg-combat.js", "old source change\n")
        self.command("ownership", "--department", "combat", "--base",
                     "company/integration", expect=1)

    def test_new_lease_cannot_authorize_an_unsynchronized_department(self):
        self.run_git("branch", "company/combat")
        self.write("rpg-combat.js", "new coordinator source contract\n")
        self.commit("New source baseline")
        new_source = self.run_git("rev-parse", "HEAD")
        self.write("company/leases.json", json.dumps({"schema_version": 1, "leases": [{
            "id": "new-source-lease", "department": "combat", "status": "active",
            "base_sha": new_source, "paths": ["rpg-combat.js"]}]}))
        self.commit("Grant permission for new source")
        self.run_git("switch", "company/combat")
        self.write("rpg-combat.js", "old unsynchronized source edit\n")
        self.command("ownership", "--department", "combat", "--base",
                     "company/integration", expect=1)

    def test_editor_prompt_prioritizes_work_awaiting_review(self):
        self.write("company/departments/combat/backlog.json", json.dumps({
            "department": "combat", "tickets": [
                {"id": "COM-001", "title": "Ready item", "state": "ready", "priority": 1},
                {"id": "COM-002", "title": "Review this handoff", "state": "review", "priority": 2}
            ]}))
        output = self.command("prompt", "combat", "--role", "editor")
        self.assertIn('"id": "COM-002"', output)
        self.assertNotIn('"id": "COM-001"', output)

    def test_immutable_original_is_rejected_even_with_a_lease(self):
        self.grant(["build-parts/part-fixture.txt"])
        self.write("build-parts/part-fixture.txt", "must reject\n")
        self.command("ownership", "--department", "combat", "--base",
                     "company/integration", expect=1)

    def test_apply_keeps_existing_dirty_department_work(self):
        self.command("worktrees", "--apply")
        tree = self.root.parent / "worlds-collide-teams/combat"
        pending = tree / "uncommitted-player-work.txt"
        pending.write_text("keep this exactly\n")
        before = subprocess.check_output(["git", "-C", str(tree), "rev-parse", "HEAD"], text=True)
        output = self.command("worktrees", "--apply")
        after = subprocess.check_output(["git", "-C", str(tree), "rev-parse", "HEAD"], text=True)
        self.assertEqual(pending.read_text(), "keep this exactly\n")
        self.assertEqual(before, after)
        self.assertEqual(output.count("KEEP company/"), 6)

    def test_conflicting_path_is_rejected_before_any_creation(self):
        target = self.root.parent / "worlds-collide-teams/progression"
        target.mkdir(parents=True)
        (target / "unrelated.txt").write_text("keep\n")
        self.command("worktrees", "--apply", expect=1)
        self.assertEqual((target / "unrelated.txt").read_text(), "keep\n")
        self.assertFalse((target.parent / "combat").exists())

    def test_independent_review_is_invalid_after_content_changes(self):
        item = self.data["departments"][0]
        package = item["package"]
        self.write(package + "/BRIEF.md", "reviewed brief\n")
        self.write(package + "/backlog.json", '{"department":"combat","tickets":[]}\n')
        self.write(package + "/REVIEW.md", "Independent findings\n")
        hashes = {package + "/" + name: hashlib.sha256(
            (self.root / package / name).read_bytes()).hexdigest()
            for name in ("BRIEF.md", "backlog.json")}
        review = {"department": "combat", "lead_agent": item["lead_agent"],
                  "editor_agent": item["editor_agent"], "status": "approved_for_build",
                  "reviewed_files": hashes}
        self.write(package + "/review.json", json.dumps(review))
        studio.check_review(self.root, item)
        self.write(package + "/BRIEF.md", "changed after review\n")
        with self.assertRaises(studio.StudioError):
            studio.check_review(self.root, item)


if __name__ == "__main__":
    unittest.main()
