#!/usr/bin/env python3
"""Test skills/bug-to-fix/scripts/red-green.py on temporary Git repositories."""

import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "skills/bug-to-fix/scripts/red-green.py"
BUG = "def add(a, b):\n    return a - b\n"
FIX = "def add(a, b):\n    return a + b\n"
TEST = "from calc import add\nassert add(2, 2) == 4, 'sum is wrong'\n"


class RedGreenTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="red-green-test-")
        self.addCleanup(temporary.cleanup)
        self.base = Path(temporary.name)
        self.scratch = self.base / "scratch"
        self.scratch.mkdir()
        self.environment = {"PATH": os.environ["PATH"], "HOME": str(self.base), "TMPDIR": str(self.scratch),
                            "PYTHONDONTWRITEBYTECODE": "1"}
        self.repo = self.make_repo("repo")
        self.write("calc.py", BUG)
        self.git("add", ".")
        self.git("commit", "-qm", "bug")
        self.write("calc.py", FIX)
        self.write("test_calc.py", TEST)

    def make_repo(self, name):
        repo = self.base / name
        repo.mkdir()
        self.git("init", "-q", "-b", "main", repo=repo)
        return repo

    def git(self, *args, repo=None):
        return subprocess.run(["git", "-C", str(repo or self.repo), "-c", "user.email=f@example.invalid",
                               "-c", "user.name=F", *args], env=self.environment,
                              capture_output=True, text=True, check=True).stdout

    def write(self, name, text):
        (self.repo / name).write_text(text)

    def state(self):
        return (self.git("status", "--porcelain"), self.git("show-ref"), self.git("worktree", "list"),
                self.git("stash", "list"), (self.repo / ".git/index").read_bytes(),
                sorted(p.name for p in self.repo.iterdir()), (self.repo / "calc.py").read_text())

    def check(self, *options, expect="sum is wrong", test="test_calc.py", command=None, extra=None, cwd=None):
        before = self.state()
        done = subprocess.run(
            [sys.executable, str(SCRIPT), "--base", "HEAD", "--test", test, "--expect", expect, *options, "--",
             *(command or [sys.executable, "test_calc.py"])],
            cwd=cwd or self.repo, env=dict(self.environment, **(extra or {})), capture_output=True, text=True, timeout=60)
        self.assertEqual(self.state(), before, "the user's repository changed")
        self.assertEqual(list(self.scratch.iterdir()), [], "a temporary folder stayed")
        return done

    def assert_result(self, done, code, text):
        self.assertEqual(done.returncode, code, done.stdout + done.stderr)
        self.assertIn(text, done.stdout + done.stderr)

    def test_uncommitted_fix_and_untracked_test_are_proven(self):
        self.assert_result(self.check(), 0, "RED then GREEN")

    def test_committed_head(self):
        self.git("add", ".")
        self.git("commit", "-qm", "fix")
        done = subprocess.run([sys.executable, str(SCRIPT), "--base", "HEAD~1", "--head", "HEAD", "--test", "test_calc.py",
                               "--expect", "sum is wrong", "--", sys.executable, "test_calc.py"],
                              cwd=self.repo, env=self.environment, capture_output=True, text=True)
        self.assert_result(done, 0, "RED then GREEN")

    def test_import_error_is_not_proof(self):
        self.write("helper.py", "X = 1\n")
        self.write("test_calc.py", "import helper\n" + TEST)
        self.assert_result(self.check(), 1, "does not match --expect")

    def test_test_that_passes_without_the_fix(self):
        self.write("test_calc.py", "assert True\n")
        self.assert_result(self.check(), 1, "pass on the base")

    def test_test_that_fails_with_the_fix(self):
        self.write("calc.py", "def add(a, b):\n    return 0\n")
        self.assert_result(self.check(), 1, "fail with the fix")

    def test_timeout_is_not_proof_and_cleans_up(self):
        done = self.check("--timeout", "1", command=[sys.executable, "-c", "import time; time.sleep(30)"])
        self.assert_result(done, 1, "did not finish")

    def test_setup_errors_exit_2(self):
        self.assert_result(self.check(command=["no-such-command"]), 2, "cannot run")
        self.assert_result(self.check(test="missing.py"), 2, "no test file")
        self.assert_result(self.check(test="../outside"), 2, "inside the repository")
        self.assert_result(self.check(expect="("), 2, "ERROR")
        self.assert_result(self.check(expect=" "), 2, "cannot be empty")
        done = subprocess.run([sys.executable, str(SCRIPT), "--base", "HEAD", "--test", "x", "--", "true"],
                              cwd=self.repo, env=self.environment, capture_output=True, text=True)
        self.assert_result(done, 2, "--expect")

    def test_base_symlink_cannot_send_the_copy_outside(self):
        outside = self.base / "outside"
        outside.mkdir()
        os.symlink(outside, self.repo / "tests")
        self.git("add", "tests")
        self.git("commit", "-qm", "link")
        (self.repo / "tests").unlink()
        (self.repo / "tests").mkdir()
        self.write("tests/t.py", TEST)
        self.assert_result(self.check(test="tests/t.py"), 2, "leaves the worktree")
        self.assertEqual(list(outside.iterdir()), [])

    def test_inherited_git_dir_is_ignored(self):
        decoy = self.make_repo("decoy")
        self.git("commit", "-q", "--allow-empty", "-m", "decoy", repo=decoy)
        def snapshot():
            return sorted((str(p), p.read_bytes()) for p in decoy.rglob("*") if p.is_file())
        before = snapshot()
        done = self.check(extra={"GIT_DIR": str(decoy / ".git"), "GIT_WORK_TREE": str(decoy),
                                 "GIT_INDEX_FILE": str(decoy / ".git/index")})
        self.assert_result(done, 0, "RED then GREEN")
        self.assertEqual(snapshot(), before)


if __name__ == "__main__":
    unittest.main()
