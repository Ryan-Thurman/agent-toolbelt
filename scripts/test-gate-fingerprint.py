#!/usr/bin/env python3
"""Test skills/code-quality-gate/scripts/fingerprint.sh: a PASS must not stay valid after the change differs."""

from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "skills/code-quality-gate/scripts/fingerprint.sh"


class GateFingerprintTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.repo = Path(temp.name) / "repo"
        self.paths = Path(temp.name) / "paths.nul"
        self.repo.mkdir()
        self.git("init", "-q")
        self.commit("base")

    def git(self, *args):
        subprocess.run(["git", "-C", str(self.repo), "-c", "user.name=Test", "-c", "user.email=test@example.invalid",
                        "-c", "commit.gpgsign=false", *args], check=True, capture_output=True)

    def commit(self, text):
        (self.repo / "tracked.txt").write_text(text)
        self.git("add", "tracked.txt")
        self.git("commit", "-qm", text)

    def run_script(self, *allowed):
        self.paths.write_bytes(b"".join(path.encode() + b"\0" for path in allowed))
        return subprocess.run(["bash", str(SCRIPT), "--base", "HEAD", "--allowed-paths-file", str(self.paths)],
                              cwd=self.repo, capture_output=True, text=True)

    def value(self, *allowed):
        done = self.run_script(*allowed)
        self.assertEqual(done.returncode, 0, done.stderr)
        return done.stdout

    def test_untracked_content_changes_it(self):
        (self.repo / "tracked.txt").write_text("changed")
        (self.repo / "untracked.txt").write_text("one")
        first = self.value("tracked.txt", "untracked.txt")
        self.assertIn("coverage=final\n", first)
        self.assertEqual(first, self.value("tracked.txt", "untracked.txt"))
        (self.repo / "untracked.txt").write_text("two")
        self.assertNotEqual(first, self.value("tracked.txt", "untracked.txt"))

    def test_file_outside_the_scope_gives_partial_coverage(self):
        (self.repo / "tracked.txt").write_text("changed")
        (self.repo / "untracked.txt").write_text("one")
        self.assertIn("coverage=partial\n", self.value("tracked.txt"))

    def test_new_clean_commit_changes_it(self):
        first = self.value()
        self.commit("second")
        self.assertNotEqual(first, self.value())

    def test_paths_outside_the_repository_are_refused(self):
        for path in ("../outside.txt", "/outside.txt"):
            self.assertNotEqual(self.run_script(path).returncode, 0, path)


if __name__ == "__main__":
    unittest.main()
