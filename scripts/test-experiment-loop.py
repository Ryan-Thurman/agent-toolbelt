#!/usr/bin/env python3
"""Exercise the experiment-loop helper against real temporary Git repos."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HELPER = Path(__file__).resolve().parents[1] / "skills/experiment-loop/scripts/experiment_loop.py"


class ExperimentLoopTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="experiment-loop-")
        self.addCleanup(self.temp.cleanup)
        self.repo = Path(self.temp.name) / "repo"
        self.repo.mkdir()
        for args in (["init", "-q", "-b", "main"], ["config", "user.email", "f@example.invalid"], ["config", "user.name", "F"]):
            self.git(*args)
        self.write(".gitignore", ".atb-work/\n")
        self.write("value.txt", "10\n")
        self.git("add", ".")
        self.git("commit", "-qm", "base")
        self.log = ".atb-work/experiments/t/log.jsonl"

    def git(self, *args):
        return subprocess.run(["git", "-C", str(self.repo), *args], capture_output=True, text=True, check=True).stdout.strip()

    def write(self, name, text):
        (self.repo / name).write_text(text)

    def run_helper(self, *args, ok=True):
        result = subprocess.run([sys.executable, str(HELPER), *args], cwd=self.repo, capture_output=True, text=True, check=False)
        if ok:
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        else:
            self.assertNotEqual(result.returncode, 0, result.stdout)
        return result

    def start(self, direction="lower"):
        self.git("checkout", "-q", "-b", "experiment/t")
        self.run_helper("init", "--log", self.log, "--name", "t", "--metric-name", "m", "--direction", direction)

    def test_refuses_main_and_other_protected_branches(self):
        self.assertIn("protected", self.run_helper("preflight", ok=False).stderr)
        self.git("checkout", "-q", "-b", "release/1.0")
        self.assertIn("protected", self.run_helper("preflight", ok=False).stderr)
        self.git("checkout", "-q", "-b", "feature/x")
        self.assertIn("experiment/", self.run_helper("preflight", ok=False).stderr)

    def test_refuses_dirty_tree_and_allows_clean_experiment_branch(self):
        self.git("checkout", "-q", "-b", "experiment/t")
        self.run_helper("preflight")
        self.write("value.txt", "11\n")
        self.assertIn("uncommitted", self.run_helper("preflight", ok=False).stderr)

    def test_refuses_an_untracked_file_that_git_hides(self):
        self.git("checkout", "-q", "-b", "experiment/t")
        self.git("config", "status.showUntrackedFiles", "no")
        self.write("new.txt", "x\n")
        self.assertIn("uncommitted", self.run_helper("preflight", ok=False).stderr)

    def test_revert_resets_to_a_session_commit_and_keeps_the_log(self):
        self.start()
        self.write("value.txt", "9\n")
        self.git("commit", "-qam", "try 9")
        kept = self.git("rev-parse", "HEAD")
        self.write("value.txt", "99\n")
        self.write("stray.txt", "x\n")
        self.run_helper("revert", "--log", self.log, "--to", kept)
        self.assertEqual((self.repo / "value.txt").read_text(), "9\n")
        self.assertFalse((self.repo / "stray.txt").exists())
        self.assertTrue((self.repo / self.log).exists())

    def test_revert_refuses_commits_before_the_session_and_other_branches(self):
        base = self.git("rev-parse", "HEAD")
        self.start()
        self.write("value.txt", "9\n")
        self.git("commit", "-qam", "try 9")
        self.run_helper("revert", "--log", self.log, "--to", "HEAD~1")  # the start commit itself is allowed
        self.write("value.txt", "8\n")
        self.git("commit", "-qam", "try 8")
        self.write("other.txt", "1\n")
        self.git("add", "other.txt")
        self.git("commit", "-qm", "other")
        self.git("checkout", "-q", "main")
        self.assertIn("protected", self.run_helper("revert", "--log", self.log, "--to", base, ok=False).stderr)
        self.assertEqual(self.git("rev-parse", "HEAD"), base)

    def test_measure_takes_the_median_and_reports_crashes(self):
        script = self.repo / "bench.py"
        script.write_text("import sys\nprint('METRIC m=7')\nprint('METRIC other=1')\n")
        result = self.run_helper("measure", "--metric-name", "m", "--runs", "3", "--", sys.executable, str(script))
        self.assertEqual(result.stdout.strip(), "7")
        self.assertIn("no 'METRIC n=", self.run_helper("measure", "--metric-name", "n", "--", sys.executable, str(script), ok=False).stderr)
        script.write_text("raise SystemExit(3)\n")
        self.assertIn("crash", self.run_helper("measure", "--metric-name", "m", "--", sys.executable, str(script), ok=False).stderr)

    def test_evaluate_and_log_follow_the_direction(self):
        self.start("lower")
        self.assertIn("baseline", self.run_helper("evaluate", "--log", self.log, "--metric", "10").stdout)
        self.run_helper("log", "--log", self.log, "--metric", "10", "--status", "keep", "--description", "baseline")
        self.assertIn("DECISION: keep", self.run_helper("evaluate", "--log", self.log, "--metric", "9").stdout)
        self.assertIn("DECISION: discard", self.run_helper("evaluate", "--log", self.log, "--metric", "10").stdout)
        self.assertIn("DECISION: discard", self.run_helper("evaluate", "--log", self.log, "--metric", "11").stdout)
        for value, status in ((9, "keep"), (10.5, "discard"), (9.5, "discard")):
            self.run_helper("log", "--log", self.log, "--metric", str(value), "--status", status, "--description", "t")
        status = json.loads(self.run_helper("status", "--log", self.log).stdout)
        self.assertEqual((status["runs"], status["kept"], status["baseline"], status["bestKept"]), (4, 2, 10.0, 9.0))
        self.assertIsNotNone(status["confidence"])

    def test_higher_is_better(self):
        self.start("higher")
        self.run_helper("log", "--log", self.log, "--metric", "10", "--status", "keep", "--description", "baseline")
        self.assertIn("DECISION: keep", self.run_helper("evaluate", "--log", self.log, "--metric", "11").stdout)
        self.assertIn("DECISION: discard", self.run_helper("evaluate", "--log", self.log, "--metric", "9").stdout)

    def test_init_refuses_to_overwrite_a_session(self):
        self.start()
        self.assertIn("exists", self.run_helper("init", "--log", self.log, "--name", "t", "--metric-name", "m", ok=False).stderr)


if __name__ == "__main__":
    unittest.main()
