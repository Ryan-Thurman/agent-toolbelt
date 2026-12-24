#!/usr/bin/env python3
"""Exercise the toolsmith helper: library search, the use log, and the save and promotion rules."""

import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HELPER = Path(__file__).resolve().parents[1] / "skills/toolsmith/scripts/toolsmith.py"

MANIFEST = """name = "csv-dedupe"
summary = "Drop duplicate rows from a CSV by key columns."
scope = "project"
script = "csv_dedupe.py"
tests = ["test_csv_dedupe.py"]
use_for = ["Clean a CSV export before an import."]

[[inputs]]
name = "path"
description = "The CSV file."

[[outputs]]
name = "stdout"
description = "The CSV without duplicate rows."
"""


class ToolsmithTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="toolsmith-")
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name).resolve()
        self.log = self.base / "state" / "uses.jsonl"
        self.env = {**os.environ, "TOOLSMITH_NOW": "2026-12-20T12:00:00+00:00"}
        self.env.pop("TOOLSMITH_LOG", None)

    def run_helper(self, *args, ok=True, cwd=None, env=None):
        result = subprocess.run(
            [sys.executable, str(HELPER), *args],
            cwd=cwd or self.base, env=env or self.env, capture_output=True, text=True, check=False,
        )
        if ok:
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        else:
            self.assertNotEqual(result.returncode, 0, result.stdout)
        return result

    def repo(self, name):
        folder = self.base / name
        (folder / ".git").mkdir(parents=True, exist_ok=True)
        return folder

    def record(self, task, eval_ref=None, key="csv-dedupe", when=None, cwd=None):
        args = ["record", "--log", str(self.log), "--key", key, "--task", task]
        if eval_ref:
            args += ["--eval", eval_ref]
        env = {**self.env, "TOOLSMITH_NOW": when} if when else None
        return self.run_helper(*args, env=env, cwd=cwd)

    def mark(self, *args, key="csv-dedupe", cwd=None, ok=True):
        return self.run_helper("mark", "--log", str(self.log), "--key", key, *args, cwd=cwd, ok=ok)

    def status(self, key="csv-dedupe", cwd=None):
        out = self.run_helper("status", "--log", str(self.log), "--key", key, "--json", cwd=cwd).stdout
        return json.loads(out)[0]

    def status_text(self, key="csv-dedupe", cwd=None):
        return self.run_helper("status", "--log", str(self.log), "--key", key, cwd=cwd).stdout

    def test_second_use_asks_to_save(self):
        self.assertIn("\tonce\t", self.record("TICKET-1").stdout)
        self.assertIn("\tsave\t", self.record("TICKET-2").stdout)

    def test_mark_saved_needs_a_recorded_use(self):
        result = self.mark("--saved", "csv-dedupe", "--scope", "personal", ok=False)
        self.assertIn("no recorded use", result.stderr)

    def test_mark_saved_needs_a_scope_and_a_repository_for_the_project_scope(self):
        self.record("TICKET-1")
        self.assertIn("needs --scope", self.mark("--saved", "csv-dedupe", ok=False).stderr)
        self.assertIn("needs a Git repository", self.mark("--saved", "csv-dedupe", "--scope", "project", ok=False).stderr)

    def test_promotion_needs_three_uses_with_eval_from_two_tasks(self):
        self.record("TICKET-1", "test_csv_dedupe.py::test_keys")
        self.record("TICKET-1", "test_csv_dedupe.py::test_empty")
        self.mark("--saved", "csv-dedupe", "--scope", "personal")
        self.record("TICKET-1", "test_csv_dedupe.py::test_quotes")
        self.assertEqual(self.status()["verdict"], "saved", "three uses from one task must not promote")
        self.record("TICKET-2")
        self.assertEqual(self.status()["verdict"], "saved", "a use without an eval must not count")
        self.record("TICKET-2", "diff against the hand-made export: no rows differ")
        summary = self.status()
        self.assertEqual(summary["verdict"], "promote")
        self.assertEqual([t["task"] for t in summary["tasks_with_eval"]], ["TICKET-1", "TICKET-2"])
        self.mark("--promoted", "AGENTS.md")
        self.assertEqual(self.status()["verdict"], "promoted")

    def test_promotion_counts_only_the_window(self):
        old = "2026-11-01T12:00:00+00:00"
        self.record("TICKET-1", "case-a", when=old)
        self.record("TICKET-2", "case-b", when=old)
        self.mark("--saved", "csv-dedupe", "--scope", "personal")
        self.record("TICKET-3", "case-c")
        summary = self.status()
        self.assertEqual(summary["verdict"], "saved")
        self.assertEqual(summary["uses_with_eval"], 1)

    def test_promotion_window_is_fixed_at_thirty_days(self):
        old = "2026-11-01T12:00:00+00:00"
        for task, ref in (("TICKET-1", "case-a"), ("TICKET-2", "case-b"), ("TICKET-2", "case-c")):
            self.record(task, ref, when=old)
        self.mark("--saved", "csv-dedupe", "--scope", "personal")
        env = {**self.env, "TOOLSMITH_NOW": "2026-12-23T12:00:00+00:00"}
        out = self.run_helper("status", "--log", str(self.log), "--key", "csv-dedupe", "--json", env=env).stdout
        summary = json.loads(out)[0]
        self.assertEqual(summary["verdict"], "saved")
        self.assertEqual(summary["window_days"], 30)
        self.run_helper("status", "--log", str(self.log), "--days", "60", env=env, ok=False)
        self.mark("--promoted", "AGENTS.md", "--days", "60", ok=False)
        self.assertIn("does not meet the promotion rule", self.mark("--promoted", "AGENTS.md", ok=False).stderr)

    def test_uses_after_now_do_not_count(self):
        future = "2027-01-10T12:00:00+00:00"
        self.record("TICKET-1", "case-a")
        self.mark("--saved", "csv-dedupe", "--scope", "personal")
        self.record("TICKET-2", "case-b", when=future)
        self.record("TICKET-3", "case-c", when=future)
        summary = self.status()
        self.assertEqual(summary["verdict"], "saved")
        self.assertEqual(summary["uses_with_eval"], 1)
        self.assertIn("does not meet the promotion rule", self.mark("--promoted", "AGENTS.md", ok=False).stderr)

    def test_mark_promoted_refuses_before_the_rule_is_met(self):
        self.record("TICKET-1", "case-a")
        self.record("TICKET-2", "case-b")
        self.mark("--saved", "csv-dedupe", "--scope", "personal")
        result = self.mark("--promoted", "AGENTS.md", ok=False)
        self.assertIn("does not meet the promotion rule", result.stderr)

    def test_a_project_tool_does_not_leak_to_another_repository(self):
        a, b = self.repo("repo-a"), self.repo("repo-b")
        self.record("TICKET-1", "case-a", key="project-report", cwd=a)
        self.record("TICKET-2", "case-b", key="project-report", cwd=a)
        self.mark("--saved", "project-report", "--scope", "project", key="project-report", cwd=a)
        self.assertIn("\tonce\t", self.record("TICKET-1", "case-c", key="project-report", cwd=b).stdout)
        self.assertIn("\tsave\t", self.record("TICKET-2", "case-d", key="project-report", cwd=b).stdout)
        summary = self.status(key="project-report", cwd=a)
        self.assertEqual(summary["verdict"], "saved")
        self.assertEqual(summary["scope"], "project")
        self.assertEqual(summary["uses"], 2, "uses in repository B must not count for the tool of A")
        self.assertEqual(summary["other_repos"], [str(b)])
        self.mark("--saved", "project-report", "--scope", "project", key="project-report", cwd=b)
        self.assertEqual(self.status(key="project-report", cwd=b)["uses"], 2)
        elsewhere = self.run_helper("status", "--log", str(self.log), "--key", "project-report", cwd=self.repo("repo-c")).stdout
        self.assertIn("belong to a project tool of another repository", elsewhere)

    def test_a_project_promotion_does_not_leak_to_another_repository(self):
        a, b = self.repo("repo-a"), self.repo("repo-b")
        for task, ref in (("TICKET-1", "case-a"), ("TICKET-2", "case-b"), ("TICKET-2", "case-c")):
            self.record(task, ref, cwd=a)
        self.mark("--saved", "csv-dedupe", "--scope", "project", cwd=a)
        self.mark("--promoted", "AGENTS.md", cwd=a)
        self.assertEqual(self.status(cwd=a)["verdict"], "promoted")
        self.record("TICKET-9", "case-d", cwd=b)
        self.mark("--saved", "csv-dedupe", "--scope", "project", cwd=b)
        summary = self.status(cwd=b)
        self.assertEqual(summary["verdict"], "saved")
        self.assertEqual(summary["uses_with_eval"], 1)

    def test_a_personal_tool_is_shared_across_repositories(self):
        a, b = self.repo("repo-a"), self.repo("repo-b")
        self.record("TICKET-1", "case-a", cwd=a)
        self.assertIn("from 2 repositories", self.record("TICKET-1", "case-b", cwd=b).stdout)
        self.mark("--saved", "csv-dedupe", "--scope", "personal", cwd=b)
        self.assertEqual(self.status(cwd=a)["verdict"], "saved")
        self.record("TICKET-1", "case-c", cwd=a)
        summary = self.status(cwd=b)
        self.assertEqual(summary["verdict"], "promote", "the same task name in two repositories is two tasks")
        self.assertEqual(sorted(t["repo"] for t in summary["tasks_with_eval"]), sorted([str(a), str(b)]))

    def test_a_move_to_the_personal_scope_keeps_the_uses_of_the_project(self):
        a, b = self.repo("repo-a"), self.repo("repo-b")
        self.record("TICKET-1", "case-a", cwd=a)
        self.record("TICKET-2", "case-b", cwd=a)
        self.mark("--saved", "csv-dedupe", "--scope", "project", cwd=a)
        self.record("TICKET-3", "case-c", cwd=b)
        self.assertIn("--move", self.status_text(cwd=a))
        self.mark("--saved", "csv-dedupe", "--scope", "personal", "--move", cwd=a)
        for folder in (a, b):
            summary = self.status(cwd=folder)
            self.assertEqual(summary["scope"], "personal", "the move must retire the project tool of A")
            self.assertEqual(summary["uses"], 3, "the uses of A must count for the moved tool")
            self.assertEqual(summary["verdict"], "promote")
        self.assertEqual(self.status(cwd=self.repo("repo-c"))["scope"], "personal")

    def test_a_personal_save_without_move_warns_and_keeps_the_project_tool(self):
        a = self.repo("repo-a")
        self.record("TICKET-1", "case-a", cwd=a)
        self.mark("--saved", "csv-dedupe", "--scope", "project", cwd=a)
        result = self.mark("--saved", "csv-dedupe", "--scope", "personal", cwd=a)
        self.assertIn("add --move", result.stderr)
        self.assertEqual(self.status(cwd=a)["scope"], "project")

    def test_move_needs_a_tool_to_move(self):
        a = self.repo("repo-a")
        self.record("TICKET-1", "case-a", cwd=a)
        self.assertIn("Nothing to move", self.mark("--saved", "csv-dedupe", "--scope", "personal", "--move",
                                                   cwd=a, ok=False).stderr)
        self.assertIn("go with --saved", self.mark("--promoted", "AGENTS.md", "--move", cwd=a, ok=False).stderr)

    def test_a_move_to_the_project_scope_retires_the_personal_tool(self):
        a, b = self.repo("repo-a"), self.repo("repo-b")
        self.record("TICKET-1", "case-a", cwd=a)
        self.record("TICKET-2", "case-b", cwd=b)
        self.mark("--saved", "csv-dedupe", "--scope", "personal", cwd=a)
        self.mark("--saved", "csv-dedupe", "--scope", "project", "--move", cwd=a)
        summary = self.status(cwd=a)
        self.assertEqual((summary["scope"], summary["uses"]), ("project", 2), "the moved tool keeps all its uses")
        summary = self.status(cwd=b)
        self.assertIsNone(summary["scope"], "the personal tool must not apply after the move")
        self.assertEqual((summary["verdict"], summary["uses"]), ("once", 0))

    def test_a_moved_tool_starts_without_the_old_promotion(self):
        a = self.repo("repo-a")
        for task, ref in (("TICKET-1", "case-a"), ("TICKET-2", "case-b"), ("TICKET-2", "case-c")):
            self.record(task, ref, cwd=a)
        self.mark("--saved", "csv-dedupe", "--scope", "project", cwd=a)
        self.mark("--promoted", "AGENTS.md", cwd=a)
        result = self.mark("--saved", "csv-dedupe", "--scope", "personal", "--move", cwd=a)
        self.assertIn("points to csv-dedupe", result.stderr)
        summary = self.status(cwd=a)
        self.assertEqual(summary["scope"], "personal")
        self.assertEqual(summary["verdict"], "promote")
        self.assertIsNone(summary["promoted_to"])

    def test_a_replacement_tool_starts_without_the_promotion_and_the_uses(self):
        for task, ref in (("TICKET-1", "case-a"), ("TICKET-2", "case-b"), ("TICKET-2", "case-c")):
            self.record(task, ref)
        self.mark("--saved", "csv-dedupe", "--scope", "personal")
        self.mark("--promoted", "AGENTS.md")
        self.mark("--saved", "csv-dedupe", "--scope", "personal")
        self.assertEqual(self.status()["verdict"], "promoted", "a save of the same tool again keeps the promotion")
        result = self.mark("--saved", "csv-unique", "--scope", "personal")
        self.assertIn("points to csv-dedupe in the personal scope", result.stderr)
        summary = self.status()
        self.assertEqual(summary["tool"], "csv-unique")
        self.assertEqual((summary["verdict"], summary["uses"]), ("saved", 0))
        self.assertIn("does not meet the promotion rule", self.mark("--promoted", "AGENTS.md", ok=False).stderr)
        for task, ref in (("TICKET-3", "case-d"), ("TICKET-4", "case-e"), ("TICKET-4", "case-f")):
            self.assertEqual(self.status()["verdict"], "saved")
            self.record(task, ref)
        self.assertEqual((self.status()["verdict"], self.status()["uses"]), ("promote", 3))
        self.mark("--promoted", "AGENTS.md")
        self.assertEqual(self.status()["verdict"], "promoted")
        self.mark("--saved", "csv-dedupe", "--scope", "personal")
        self.assertEqual(self.status()["uses"], 0, "a return to the old name is a replacement too")

    def test_a_project_tool_does_not_take_the_uses_of_the_personal_tool(self):
        a, b = self.repo("repo-a"), self.repo("repo-b")
        self.record("TICKET-1", "case-a", cwd=a)
        self.mark("--saved", "csv-dedupe", "--scope", "personal", cwd=a)
        self.record("TICKET-2", "case-b", cwd=a)
        self.record("TICKET-2", "case-c", cwd=a)
        self.mark("--saved", "csv-dedupe", "--scope", "project", cwd=a)
        summary = self.status(cwd=a)
        self.assertEqual((summary["scope"], summary["verdict"], summary["uses"]), ("project", "saved", 0))
        self.assertEqual(summary["other_repos"], [], "the uses of the personal tool must not ask for a move")
        self.record("TICKET-3", "case-d", cwd=a)
        self.assertEqual(self.status(cwd=a)["uses"], 1)
        summary = self.status(cwd=b)
        self.assertEqual((summary["scope"], summary["verdict"], summary["uses"]), ("personal", "promote", 3))

    def test_a_project_replacement_does_not_inherit_the_uses(self):
        a = self.repo("repo-a")
        for task, ref in (("TICKET-1", "case-a"), ("TICKET-2", "case-b"), ("TICKET-2", "case-c")):
            self.record(task, ref, cwd=a)
        self.mark("--saved", "csv-dedupe", "--scope", "project", cwd=a)
        self.assertEqual(self.status(cwd=a)["verdict"], "promote")
        self.mark("--saved", "csv-unique", "--scope", "project", cwd=a)
        summary = self.status(cwd=a)
        self.assertEqual((summary["verdict"], summary["uses"]), ("saved", 0))

    def test_a_move_onto_another_tool_brings_only_its_own_uses(self):
        a, b = self.repo("repo-a"), self.repo("repo-b")
        self.record("TICKET-1", "case-a", cwd=a)
        self.mark("--saved", "csv-dedupe", "--scope", "project", cwd=a)
        for task, ref in (("TICKET-2", "case-b"), ("TICKET-3", "case-c"), ("TICKET-3", "case-d")):
            self.record(task, ref, cwd=b)
        self.mark("--saved", "csv-dedupe", "--scope", "personal", cwd=b)
        self.mark("--promoted", "GLOBAL.md", cwd=b)
        result = self.mark("--saved", "csv-dedupe", "--scope", "personal", "--move", cwd=a)
        self.assertIn("replaces the personal tool csv-dedupe", result.stderr)
        self.assertIn("rule line in GLOBAL.md points to csv-dedupe", result.stderr)
        summary = self.status(cwd=b)
        self.assertEqual((summary["verdict"], summary["uses"]), ("saved", 1))

    def test_a_move_keeps_the_tool_name(self):
        a = self.repo("repo-a")
        self.record("TICKET-1", "case-a", cwd=a)
        self.mark("--saved", "csv-dedupe", "--scope", "project", cwd=a)
        before = self.log.read_text()
        result = self.mark("--saved", "csv-unique", "--scope", "personal", "--move", cwd=a, ok=False)
        self.assertIn("a move keeps the tool name: csv-dedupe", result.stderr)
        self.assertEqual(self.log.read_text(), before)

    def test_a_promotion_of_another_tool_does_not_apply(self):
        self.record("TICKET-1", "case-a")
        self.mark("--saved", "csv-dedupe", "--scope", "personal")
        with self.log.open("a", encoding="utf-8") as handle:
            handle.write(json.dumps({"time": "2026-12-20T12:00:00+00:00", "event": "promoted", "key": "csv-dedupe",
                                     "scope": "personal", "tool": "other-tool", "where": "AGENTS.md"}) + "\n")
        self.assertEqual(self.status()["verdict"], "saved")

    def test_one_task_name_in_one_repository_is_one_task(self):
        a = self.repo("repo-a")
        for ref in ("case-a", "case-b", "case-c"):
            self.record("TICKET-1", ref, cwd=a)
        self.mark("--saved", "csv-dedupe", "--scope", "project", cwd=a)
        self.assertEqual(self.status(cwd=a)["verdict"], "saved")

    def test_repository_identity_is_the_origin_remote_without_credentials(self):
        clones = []
        for name, url in (("https", "https://user:secret@GitHub.com/owner/repo.git"),
                          ("ssh", "git@github.com:owner/repo.git")):
            folder = self.base / name
            folder.mkdir()
            subprocess.run(["git", "init", "-q", str(folder)], check=True)
            subprocess.run(["git", "-C", str(folder), "remote", "add", "origin", url], check=True)
            clones.append(folder)
        self.record("TICKET-1", "case-a", cwd=clones[0])
        self.mark("--saved", "csv-dedupe", "--scope", "project", cwd=clones[0])
        summary = self.status(cwd=clones[1])
        self.assertEqual(summary["repo"], "github.com/owner/repo")
        self.assertEqual(summary["verdict"], "saved", "two clones of one repository share the project tool")
        self.assertNotIn("secret", self.log.read_text())

    def test_project_option_names_the_repository(self):
        a = self.repo("repo-a")
        self.run_helper("record", "--log", str(self.log), "--key", "csv-dedupe", "--task", "T1", "--project", str(a))
        self.assertEqual(self.status(cwd=a)["uses"], 1)

    def test_rejects_a_bad_key(self):
        result = self.run_helper("record", "--log", str(self.log), "--key", "CSV Dedupe", "--task", "T", ok=False)
        self.assertIn("lowercase", result.stderr)

    def test_rejects_a_log_inside_git(self):
        repo = self.base / "repo"
        (repo / ".git").mkdir(parents=True)
        result = self.run_helper("record", "--log", str(repo / "uses.jsonl"), "--key", "k", "--task", "T", ok=False)
        self.assertIn("inside the Git work tree", result.stderr)

    def test_status_lists_every_key(self):
        self.record("T1", key="csv-dedupe")
        self.record("T1", key="jsonl-fields")
        out = self.run_helper("status", "--log", str(self.log)).stdout
        self.assertIn("csv-dedupe\tonce", out)
        self.assertIn("jsonl-fields\tonce", out)

    def test_find_matches_every_word_in_the_project_and_personal_libraries(self):
        repo = self.base / "repo"
        (repo / ".git").mkdir(parents=True)
        tool = repo / ".toolsmith" / "library" / "csv-dedupe"
        tool.mkdir(parents=True)
        (tool / "tool.toml").write_text(MANIFEST)
        env = {**self.env, "TOOLSMITH_PERSONAL_LIBRARY": str(self.base / "personal")}
        hit = self.run_helper("find", "csv", "duplicate", cwd=repo, env=env).stdout
        self.assertIn("csv-dedupe\tproject", hit)
        miss = self.run_helper("find", "csv", "pdf", cwd=repo, env=env, ok=False)
        self.assertEqual(miss.returncode, 1)
        self.assertIn("no tool matches", miss.stderr)

    def test_find_reports_a_bad_manifest(self):
        tool = self.base / "lib" / "broken"
        tool.mkdir(parents=True)
        (tool / "tool.toml").write_text("name = \n")
        result = self.run_helper("find", "x", "--root", str(self.base / "lib"), ok=False)
        self.assertIn("not valid TOML", result.stderr)


if __name__ == "__main__":
    unittest.main()
