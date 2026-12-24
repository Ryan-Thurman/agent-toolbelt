#!/usr/bin/env python3
"""Test the mutation check and the report path script of simplify-code on temporary folders."""

import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile
import time
import unittest

sys.dont_write_bytecode = True
SCRIPTS = Path(__file__).resolve().parents[1] / "skills/simplify-code/scripts"
MUTATION = SCRIPTS / "mutation-check.py"
REPORT = SCRIPTS / "report-path.py"
CODE = "def add(a, b):\n    total = a + b\n    return total\n"
TEST = "from calc import add\nassert add(2, 2) == 4, 'sum is wrong'\n"


class MutationCheckTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="mutation-check-test-")
        self.addCleanup(temporary.cleanup)
        self.base = Path(temporary.name).resolve()
        self.scratch = self.base / "scratch"
        self.scratch.mkdir()
        self.work = self.base / "work"
        self.work.mkdir()
        self.environment = {"PATH": os.environ["PATH"], "HOME": str(self.base), "TMPDIR": str(self.scratch),
                            "PYTHONDONTWRITEBYTECODE": "1"}
        (self.work / "calc.py").write_text(CODE)
        (self.work / "test_calc.py").write_text(TEST)

    def check(self, *options, lines="2-3", expect="sum is wrong|NameError", command=None, keep=False):
        before = (self.work / "calc.py").read_bytes()
        done = subprocess.run(
            [sys.executable, str(MUTATION), "--file", "calc.py", "--lines", lines, "--expect", expect, *options, "--",
             *(command or [sys.executable, "test_calc.py"])],
            cwd=self.work, env=self.environment, capture_output=True, text=True, timeout=60)
        self.assertEqual((self.work / "calc.py").read_bytes(), before, "the file was not restored")
        if not keep:
            self.assertEqual(list(self.scratch.iterdir()), [], "a backup stayed")
        return done

    def assert_result(self, done, code, text):
        self.assertEqual(done.returncode, code, done.stdout + done.stderr)
        self.assertIn(text, done.stdout + done.stderr)

    def test_protected_lines_are_caught(self):
        done = self.check("--replace", "    return 0")
        self.assert_result(done, 0, "CAUGHT: AssertionError: sum is wrong")
        for step in ("baseline: exit 0", "restored: byte-equal", "mutated (lines 2-3 replaced): exit 1", "rerun: exit 0"):
            self.assertIn(step, done.stdout)

    def test_removed_lines_that_break_the_import_do_not_match(self):
        self.assert_result(self.check(expect="sum is wrong"), 1, "does not match --expect")

    def test_lines_that_no_test_protects(self):
        (self.work / "calc.py").write_text(CODE + "\n\ndef unused():\n    return 1\n")
        self.assert_result(self.check("--replace", "    return 2", lines="7", expect="x"), 1,
                           "no test protects these lines")

    def test_failing_baseline_is_not_proof(self):
        (self.work / "test_calc.py").write_text("raise SystemExit('broken')\n")
        self.assert_result(self.check(), 1, "fail before the mutation")

    def test_flaky_rerun_is_not_proof(self):
        flag = self.base / "runs"
        script = ("import os, sys, subprocess\nn = int(open(sys.argv[1]).read()) + 1 if os.path.exists(sys.argv[1]) else 1\n"
                  "open(sys.argv[1], 'w').write(str(n))\nsys.exit(1 if n == 3 else subprocess.call([sys.executable, 'test_calc.py']))\n")
        done = self.check("--replace", "    return 0", command=[sys.executable, "-c", script, str(flag)])
        self.assert_result(done, 1, "fail after the restore")

    def test_crlf_endings_stay(self):
        (self.work / "calc.py").write_bytes(CODE.replace("\n", "\r\n").encode())
        self.assert_result(self.check("--replace", "    return 0"), 0, "CAUGHT")

    def test_timeout_is_not_proof(self):
        script = "import sys, time\nif 'total' not in open('calc.py').read(): time.sleep(30)\n"
        done = self.check("--timeout", "1", command=[sys.executable, "-c", script])
        self.assert_result(done, 1, "did not finish")

    def test_setup_errors_exit_2(self):
        self.assert_result(self.check(lines="9"), 2, "has 3 lines")
        self.assert_result(self.check(lines="3-2"), 2, "must not end before")
        self.assert_result(self.check(lines="a"), 2, "N or N-M")
        self.assert_result(self.check(expect="("), 2, "ERROR")
        self.assert_result(self.check(expect=" "), 2, "cannot be empty")
        self.assert_result(self.check(command=["no-such-command"]), 2, "cannot run")
        self.assert_result(self.check("--replace", "    total = a + b", lines="2"), 2, "does not change")
        self.assert_result(self.check("--replace", "a\nb"), 2, "one line")
        os.symlink(self.work / "calc.py", self.work / "link.py")
        done = subprocess.run([sys.executable, str(MUTATION), "--file", "link.py", "--lines", "1", "--expect", "x", "--",
                               "true"], cwd=self.work, env=self.environment, capture_output=True, text=True)
        self.assert_result(done, 2, "not a link")

    def test_a_change_during_the_run_is_kept_with_the_backup(self):
        script = "open('calc.py', 'a').write('# edited\\n')\nraise SystemExit('sum is wrong')\n"
        command = [sys.executable, "-c", "import os, sys\nif 'total' in open('calc.py').read(): sys.exit(0)\n" + script]
        before = (self.work / "calc.py").read_text()
        done = subprocess.run(
            [sys.executable, str(MUTATION), "--file", "calc.py", "--lines", "2-3", "--expect", "sum", "--", *command],
            cwd=self.work, env=self.environment, capture_output=True, text=True, timeout=60)
        self.assert_result(done, 2, "did not overwrite it")
        backups = list(self.scratch.glob("*/calc.py"))
        self.assertEqual([b.read_text() for b in backups], [before])
        self.assertTrue((self.work / "calc.py").read_text().endswith("# edited\n"))

    def test_a_change_during_the_baseline_is_kept_and_not_proof(self):
        edited = CODE + "# edited\n"
        script = ("import sys\nif 'edited' not in open('calc.py').read(): open('calc.py', 'a').write('# edited\\n')\n"
                  "sys.exit(0 if 'total' in open('calc.py').read() else 'sum is wrong')\n")
        done = subprocess.run(
            [sys.executable, str(MUTATION), "--file", "calc.py", "--lines", "2-3", "--expect", "sum", "--",
             sys.executable, "-c", script],
            cwd=self.work, env=self.environment, capture_output=True, text=True, timeout=60)
        self.assert_result(done, 2, "changed during the baseline run")
        self.assertNotIn("CAUGHT", done.stdout)
        self.assertEqual((self.work / "calc.py").read_text(), edited)
        self.assertEqual(list(self.scratch.iterdir()), [], "a backup stayed")

    def test_terminate_and_hangup_restore_the_file(self):
        for number in (signal.SIGTERM, signal.SIGHUP):
            ready = self.base / ("ready-%d" % number)
            script = ("import os, sys, time\nif 'total' in open('calc.py').read(): sys.exit(0)\n"
                      "open(sys.argv[1] + '.new', 'w').write(str(os.getpid()))\n"
                      "os.rename(sys.argv[1] + '.new', sys.argv[1])\ntime.sleep(30)\n")
            process = subprocess.Popen(
                [sys.executable, str(MUTATION), "--file", "calc.py", "--lines", "2-3", "--expect", "x", "--",
                 sys.executable, "-c", script, str(ready)],
                cwd=self.work, env=self.environment, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            try:
                deadline = time.monotonic() + 30
                while not ready.exists() and time.monotonic() < deadline:
                    time.sleep(0.05)
                self.assertTrue(ready.exists())
                process.send_signal(number)
                self.assertEqual(process.wait(30), 2)
            finally:
                process.kill()
                process.wait()
            self.assertEqual((self.work / "calc.py").read_text(), CODE)
            self.assertEqual(list(self.scratch.iterdir()), [], "a backup stayed")
            with self.assertRaises(ProcessLookupError):
                os.kill(int(ready.read_text()), 0)


class ReportPathTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="report-path-test-")
        self.addCleanup(temporary.cleanup)
        self.repo = Path(temporary.name).resolve() / "repo"
        (self.repo / "src").mkdir(parents=True)
        self.git("init", "-q", "-b", "feature/Add-Login")

    def git(self, *args):
        subprocess.run(["git", "-C", str(self.repo), "-c", "user.email=t@example.invalid", "-c", "user.name=T", *args],
                       check=True, capture_output=True)

    def report(self, *args, cwd=None):
        return subprocess.run([sys.executable, str(REPORT), *args], cwd=cwd or self.repo, capture_output=True, text=True)

    def path(self, *args, cwd=None):
        done = self.report(*args, cwd=cwd)
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        return done.stdout.strip()

    def test_scope_slug_and_repository_root(self):
        expected = str(self.repo / ".atb-work/simplify-code/src-api-v2.md")
        self.assertEqual(self.path("src/API/v2/", cwd=self.repo / "src"), expected)
        self.assertEqual(self.path("--repo", str(self.repo), "src/API/v2/", cwd=self.repo.parent), expected)
        self.assertTrue((self.repo / ".atb-work/simplify-code").is_dir())
        self.assertEqual((self.repo / ".atb-work/.gitignore").read_text(), "*\n")
        self.assertFalse(Path(expected).exists())
        self.assertEqual(len(self.path("x" * 200).rsplit("/", 1)[1]), 83)

    def test_default_scope_is_the_branch_then_the_commit(self):
        self.assertTrue(self.path().endswith("/feature-add-login.md"))
        self.git("commit", "-q", "--allow-empty", "-m", "one")
        self.git("checkout", "-q", "--detach")
        self.assertRegex(self.path(), r"/head-[0-9a-f]{7,}\.md$")

    def test_ignore_file_gets_the_line_once(self):
        (self.repo / ".atb-work").mkdir()
        (self.repo / ".atb-work/.gitignore").write_text("notes")
        self.path("a")
        self.path("b")
        self.assertEqual((self.repo / ".atb-work/.gitignore").read_text(), "notes\n*\n")

    def test_folder_outside_git_needs_a_scope(self):
        plain = self.repo.parent / "plain"
        plain.mkdir()
        self.assertEqual(self.path("--repo", str(plain), "lib"), str(plain / ".atb-work/simplify-code/lib.md"))
        done = self.report("--repo", str(plain))
        self.assertEqual(done.returncode, 2)
        self.assertIn("give a SCOPE", done.stdout)

    def test_errors(self):
        done = self.report("!!!")
        self.assertEqual(done.returncode, 2)
        self.assertIn("no letters or digits", done.stdout)
        outside = self.repo.parent / "outside"
        outside.mkdir()
        os.symlink(outside, self.repo / ".atb-work")
        done = self.report("a")
        self.assertEqual(done.returncode, 2)
        self.assertIn("not a link", done.stdout)
        self.assertEqual(list(outside.iterdir()), [])


if __name__ == "__main__":
    unittest.main()
