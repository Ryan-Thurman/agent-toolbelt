#!/usr/bin/env python3
"""Check that `worktree.sh rm` does not delete git-ignored files without --force.

Each test builds a temporary repository with one linked worktree. The real
repository is not changed.
"""

import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent.parent / "skills" / "worktree" / "bin" / "worktree.sh"
IGNORE = ".env\n.env.*\n.atb-work/\nnode_modules/\ndist/\n__pycache__/\n*.log\n"
ENV = {**os.environ, "GIT_CONFIG_GLOBAL": os.devnull, "GIT_CONFIG_NOSYSTEM": "1"}


class WorktreeRemoveTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="worktree-rm-")
        self.addCleanup(temp.cleanup)
        self.main = Path(temp.name).resolve() / "repo"
        self.tree = self.main.parent / "tree"
        self.main.mkdir()
        self.git("init", "-q")
        self.git("config", "user.name", "Test")
        self.git("config", "user.email", "test@example.com")
        self.write(self.main, ".gitignore", IGNORE)
        self.git("add", ".gitignore")
        self.git("commit", "-q", "-m", "base")
        self.git("worktree", "add", "-q", "-b", "task", str(self.tree))

    def git(self, *args):
        subprocess.run(["git", *args], cwd=self.main, env=ENV, check=True, capture_output=True)

    def write(self, root, rel, text="x\n"):
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def remove(self, *flags, env=ENV, timeout=None):
        return subprocess.run(
            ["bash", str(SCRIPT), "rm", "task", *flags],
            cwd=self.main, env=env, capture_output=True, text=True, check=False, timeout=timeout,
        )

    def assert_refused(self, result, count, *names):
        self.assertNotEqual(result.returncode, 0, result.stderr)
        self.assertIn(f"deletes {count} git-ignored file(s)", result.stderr)
        for name in names:
            self.assertIn(f"  {name}\n", result.stderr)
        self.assertTrue(self.tree.is_dir())

    def assert_removed(self, result):
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(self.tree.exists())

    def test_ignored_env_and_ledger_block_removal(self):
        self.write(self.tree, ".env")
        self.write(self.tree, ".atb-work/ledger.md")
        self.write(self.tree, "app/my notes.log")
        self.assert_refused(self.remove(), 3, ".env", ".atb-work/ledger.md", "app/my notes.log")

    def test_rebuildable_folders_do_not_block(self):
        self.write(self.tree, "node_modules/pkg/index.js")
        self.write(self.tree, "node_modules/pkg/.env")
        self.write(self.tree, "web/dist/app.js")
        self.write(self.tree, "src/__pycache__/a.pyc")
        self.assert_removed(self.remove())

    def test_env_and_ledger_inside_build_folder_block_removal(self):
        self.write(self.tree, "dist/.env.local")
        self.write(self.tree, "dist/.atb-work/run.md")
        self.write(self.tree, "dist/app.js")
        self.assert_refused(self.remove(), 2, "dist/.env.local", "dist/.atb-work/run.md")

    def test_long_list_is_cut_with_a_count(self):
        for number in range(14):
            self.write(self.tree, f"run-{number:02}.log")
        result = self.remove()
        self.assert_refused(result, 14)
        self.assertIn("... and 4 more", result.stderr)
        self.assertEqual(result.stderr.count(".log"), 10, result.stderr)

    def test_symlink_to_main_tree_file_does_not_block(self):
        self.write(self.main, ".env")
        (self.tree / ".env").symlink_to(self.main / ".env")
        self.assert_removed(self.remove())
        self.assertTrue((self.main / ".env").is_file())

    def test_force_removes(self):
        self.write(self.tree, ".env")
        self.assert_removed(self.remove("--force"))

    def test_untracked_file_blocks_removal_when_git_hides_it(self):
        self.git("config", "status.showUntrackedFiles", "no")
        self.write(self.tree, "new-file.txt")
        result = self.remove()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("uncommitted changes", result.stderr)
        self.assertTrue((self.tree / "new-file.txt").is_file())

    def test_clean_worktree_is_removed(self):
        self.assert_removed(self.remove())

    def test_deleted_worktree_folder_is_removed(self):
        shutil.rmtree(self.tree)
        self.assert_removed(self.remove())

    def test_many_ignored_files_do_not_take_quadratic_time(self):
        folder = self.tree / "coverage"
        folder.mkdir()
        for number in range(15000):
            (folder / f"component-number-{number:05}.log").touch()
        # A quadratic loop needs some minutes for this count. A linear one needs some seconds.
        self.assert_refused(self.remove(timeout=60), 15000, "coverage/component-number-00000.log")

    def test_each_file_is_listed_once_and_env_files_come_first(self):
        self.write(self.tree, "a.log")
        self.write(self.tree, ".env")
        self.write(self.tree, ".env.d/key")
        self.write(self.tree, ".atb-work/run.log")
        self.write(self.tree, "new\nline.log")
        result = self.remove()
        self.assert_refused(result, 5, ".env", ".atb-work/run.log", ".env.d/key", "a.log", "new\nline.log")
        for name in (".env", ".atb-work/run.log"):
            self.assertLess(result.stderr.index(f"  {name}\n"), result.stderr.index("  a.log\n"))

    def test_failed_file_list_stops_the_removal(self):
        fake = self.main.parent / "bin" / "git"
        fake.parent.mkdir()
        fake.write_text('#!/bin/sh\ncase " $* " in *" ls-files "*) exit 9 ;; esac\n'
                        f'exec "{shutil.which("git")}" "$@"\n')
        fake.chmod(0o755)
        result = self.remove(env={**ENV, "PATH": f"{fake.parent}{os.pathsep}{ENV['PATH']}"})
        self.assertNotEqual(result.returncode, 0, result.stderr)
        self.assertIn("cannot list the ignored files", result.stderr)
        self.assertTrue(self.tree.is_dir())


if __name__ == "__main__":
    unittest.main()
