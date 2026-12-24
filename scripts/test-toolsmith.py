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

    def record(self, task, eval_ref=None, key="csv-dedupe", when=None):
        args = ["record", "--log", str(self.log), "--key", key, "--task", task]
        if eval_ref:
            args += ["--eval", eval_ref]
        env = {**self.env, "TOOLSMITH_NOW": when} if when else None
        return self.run_helper(*args, env=env)

    def status(self, key="csv-dedupe"):
        out = self.run_helper("status", "--log", str(self.log), "--key", key, "--json").stdout
        return json.loads(out)[0]

    def test_second_use_asks_to_save(self):
        self.assertIn("\tonce\t", self.record("TICKET-1").stdout)
        self.assertIn("\tsave\t", self.record("TICKET-2").stdout)

    def test_mark_saved_needs_a_recorded_use(self):
        result = self.run_helper("mark", "--log", str(self.log), "--key", "csv-dedupe", "--saved", "csv-dedupe", ok=False)
        self.assertIn("no recorded use", result.stderr)

    def test_promotion_needs_three_uses_with_eval_from_two_tasks(self):
        self.record("TICKET-1", "test_csv_dedupe.py::test_keys")
        self.record("TICKET-1", "test_csv_dedupe.py::test_empty")
        self.run_helper("mark", "--log", str(self.log), "--key", "csv-dedupe", "--saved", "csv-dedupe")
        self.record("TICKET-1", "test_csv_dedupe.py::test_quotes")
        self.assertEqual(self.status()["verdict"], "saved", "three uses from one task must not promote")
        self.record("TICKET-2")
        self.assertEqual(self.status()["verdict"], "saved", "a use without an eval must not count")
        self.record("TICKET-2", "diff against the hand-made export: no rows differ")
        summary = self.status()
        self.assertEqual(summary["verdict"], "promote")
        self.assertEqual(summary["tasks_with_eval"], ["TICKET-1", "TICKET-2"])
        self.run_helper("mark", "--log", str(self.log), "--key", "csv-dedupe", "--promoted", "AGENTS.md")
        self.assertEqual(self.status()["verdict"], "promoted")

    def test_promotion_counts_only_the_window(self):
        old = "2026-11-01T12:00:00+00:00"
        self.record("TICKET-1", "case-a", when=old)
        self.record("TICKET-2", "case-b", when=old)
        self.run_helper("mark", "--log", str(self.log), "--key", "csv-dedupe", "--saved", "csv-dedupe")
        self.record("TICKET-3", "case-c")
        summary = self.status()
        self.assertEqual(summary["verdict"], "saved")
        self.assertEqual(summary["uses_with_eval"], 1)

    def test_mark_promoted_refuses_before_the_rule_is_met(self):
        self.record("TICKET-1", "case-a")
        self.record("TICKET-2", "case-b")
        self.run_helper("mark", "--log", str(self.log), "--key", "csv-dedupe", "--saved", "csv-dedupe")
        result = self.run_helper("mark", "--log", str(self.log), "--key", "csv-dedupe", "--promoted", "AGENTS.md", ok=False)
        self.assertIn("does not meet the promotion rule", result.stderr)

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
