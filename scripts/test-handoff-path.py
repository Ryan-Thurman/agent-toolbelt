#!/usr/bin/env python3
"""Exercise the handoff path script on small repository layouts."""

import hashlib
import os
from pathlib import Path
import re
import shlex
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
HELPER = ROOT / "skills/handoff/scripts/handoff_path.py"


class HandoffPathTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="handoff-path-")
        self.addCleanup(self.temp.cleanup)
        # Resolved, because the temporary folder is behind a symlink on macOS.
        self.root = Path(self.temp.name).resolve()
        self.home = self.root / "home"
        self.home.mkdir()
        self.env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
        self.env["HOME"] = str(self.home)

    def git(self, folder, *args):
        subprocess.run(["git", "-C", str(folder), *args], env=self.env,
                       capture_output=True, text=True, check=True)

    def folder(self, path):
        path = self.root / path
        path.mkdir(parents=True)
        return path

    def run_path(self, folder):
        return subprocess.run([sys.executable, str(HELPER), str(folder)], env=self.env,
                              capture_output=True, text=True, check=False)

    def path_of(self, folder):
        result = self.run_path(folder)
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout.rstrip("\n")

    def expected(self, name, common):
        digest = hashlib.sha256(os.fsencode(common)).hexdigest()[:8]
        return str(self.home / ".agent-handoffs" / f"{name}-{digest}.md")

    def linked(self, gitdir, commondir=None):
        """Make a work tree with a hand-made .git file for the given git folder."""
        tree = self.folder("linked")
        (tree / ".git").write_text(f"gitdir: {gitdir}\n")
        target = (tree / gitdir).resolve()
        target.mkdir(parents=True)
        if commondir:
            (target / "commondir").write_text(f"{commondir}\n")
        return tree

    def test_worktree_main_tree_and_subfolder_give_one_path(self):
        main = self.folder("project")
        self.git(main, "init", "-q")
        self.git(main, "config", "user.name", "Test")
        self.git(main, "config", "user.email", "test@example.com")
        self.git(main, "commit", "-q", "--allow-empty", "-m", "first")
        tree = self.root / "other-name"
        self.git(main, "worktree", "add", "-q", str(tree))
        sub = self.folder("project/a/b")
        expected = self.expected("project", main / ".git")
        for folder in (main, tree, sub):
            self.assertEqual(self.path_of(folder), expected)
        self.assertFalse((self.home / ".agent-handoffs").exists())

    def test_equal_folder_names_give_two_paths(self):
        first, second = self.folder("one/app"), self.folder("two/app")
        (first / ".git").mkdir()
        (second / ".git").mkdir()
        paths = [self.path_of(first), self.path_of(second)]
        self.assertNotEqual(paths[0], paths[1])
        for path in paths:
            self.assertTrue(Path(path).name.startswith("app-"), path)

    def test_phase_context_install_includes_working_handoff_helper(self):
        project = self.folder("installed-project")
        self.git(project, "init", "-q")
        installed = subprocess.run(
            ["bash", str(ROOT / "install.sh"), "--harness", "codex",
             "phase-context-workflow", str(project)],
            env=self.env, capture_output=True, text=True)
        self.assertEqual(installed.returncode, 0, installed.stderr)
        helper = project / ".agents/skills/handoff/scripts/handoff_path.py"
        result = subprocess.run([sys.executable, str(helper), str(project)],
                                env=self.env, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.strip(),
                         self.expected("installed-project", project / ".git"))

    def test_documented_commit_command_rejects_unborn_head(self):
        skill = (ROOT / "skills/handoff/SKILL.md").read_text()
        command = shlex.split(re.search(r"`(git rev-parse [^`]+)`", skill).group(1))
        main = self.folder("new-project")
        self.git(main, "init", "-q")
        self.assertEqual(self.path_of(main), self.expected("new-project", main / ".git"))
        result = subprocess.run(command, cwd=main, env=self.env,
                                capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(result.stdout, "")

        self.git(main, "-c", "user.name=Test", "-c", "user.email=test@example.com",
                 "commit", "-q", "--allow-empty", "-m", "first")
        result = subprocess.run(command, cwd=main, env=self.env,
                                capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        expected = subprocess.run(["git", "rev-parse", "--verify", "HEAD^{commit}"],
                                  cwd=main, env=self.env, capture_output=True,
                                  text=True, check=True)
        self.assertEqual(result.stdout, expected.stdout)

    def test_outside_a_repository_gives_a_message(self):
        result = self.run_path(self.folder("plain"))
        self.assertEqual((result.returncode, result.stdout), (1, ""))
        self.assertIn("not in a Git repository", result.stderr)

    def test_git_file_with_a_relative_path(self):
        tree = self.linked("../main/.git/worktrees/linked", "../..")
        self.assertEqual(self.path_of(tree), self.expected("main", self.root / "main/.git"))

    def test_git_file_with_absolute_paths(self):
        common = self.root / "main/.git"
        tree = self.linked(common / "worktrees/linked", common)
        self.assertEqual(self.path_of(tree), self.expected("main", common))

    def test_git_folder_without_commondir_is_the_common_folder(self):
        tree = self.linked("../super/.git/modules/part")
        self.assertEqual(self.path_of(tree),
                         self.expected("part", self.root / "super/.git/modules/part"))

    def test_bare_repository_name_drops_the_suffix(self):
        tree = self.linked("../x.git/worktrees/linked", "../..")
        self.assertEqual(self.path_of(tree), self.expected("x", self.root / "x.git"))

    def test_bad_git_file_gives_a_message_and_no_traceback(self):
        tree = self.folder("broken")
        for content in ("nothing here\n", "gitdir: ../missing\n"):
            (tree / ".git").write_text(content)
            result = self.run_path(tree)
            self.assertEqual((result.returncode, result.stdout), (2, ""))
            self.assertIn("handoff_path:", result.stderr)
            self.assertNotIn("Traceback", result.stderr)


if __name__ == "__main__":
    unittest.main()
