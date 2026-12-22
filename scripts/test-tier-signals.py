#!/usr/bin/env python3
"""Exercise the pr-review tier signal script with numstat text, diffs, and a temporary Git repo."""

import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "skills/pr-review/scripts/tier-signals.py"


class TierSignalsTests(unittest.TestCase):
    def run_script(self, *args, stdin="", cwd=None, code=0):
        result = subprocess.run([sys.executable, str(SCRIPT), *args], input=stdin.encode(), cwd=cwd,
                                capture_output=True, check=False)
        self.assertEqual(result.returncode, code, result.stderr.decode())
        return json.loads(result.stdout) if code == 0 else result.stderr.decode()

    def numstat(self, *paths, added=1):
        return self.run_script("--numstat", stdin="".join("%s\t0\t%s\n" % (added, path) for path in paths))

    def hits(self, report):
        return [(hit["path"], hit["rule"]) for hit in report["hot_path_hits"]]

    def test_production_names_that_contain_test_or_spec(self):
        report = self.numstat("src/inspect.ts", "app/latest.py", "src/specialize.go", "lib/attestation.ts")
        self.assertFalse(report["low_risk_only"])
        self.assertEqual((report["prod_files"], report["prod_added"]), (4, 4))

    def test_more_production_names(self):
        paths = ["src/Contest.java", "pkg/pod_spec.go", "api/openapi.spec.yaml", "spec/openapi.json",
                 "src/testimonials.tsx", "install/test-case-design.sh", "src/docs/page.tsx"]
        self.assertEqual(self.numstat(*paths)["prod_files"], len(paths))

    def test_conventional_test_names_and_folders(self):
        for path in ["foo.test.ts", "foo_test.go", "test_foo.py", "foo.spec.ts", "FooTests.cs",
                     "FooTest.java", "src/__tests__/a.ts", "tests/helpers.py", "src/test/java/A.java",
                     "app.e2e-spec.ts", "user_spec.rb", "conftest.py", "Api.Tests/Fixture.cs"]:
            with self.subTest(path=path):
                self.assertTrue(self.numstat(path)["low_risk_only"])

    def test_docs_locks_and_snapshots(self):
        report = self.numstat("README.md", "docs/setup.png", "LICENSE", "yarn.lock",
                              "web/package-lock.json", "a/__snapshots__/b.snap", added=10)
        self.assertTrue(report["low_risk_only"])
        self.assertEqual((report["files"], report["added"], report["prod_files"], report["prod_added"]),
                         (6, 60, 0, 0))

    def test_keywords_match_segments_and_words_only(self):
        report = self.numstat("auth/index.ts", "auth.ts", "session_store.py", "src/AuthController.cs",
                              "src/routes/auth/auth.service.ts")
        self.assertEqual(self.hits(report), [
            ("auth/index.ts", "keyword:auth"), ("auth.ts", "keyword:auth"),
            ("session_store.py", "keyword:session"), ("src/AuthController.cs", "keyword:auth"),
            ("src/routes/auth/auth.service.ts", "keyword:auth")])
        for path in ["author.ts", "tokenizer.ts", "src/api/users.ts", "src/routes/article.ts", "oracle.py"]:
            with self.subTest(path=path):
                self.assertEqual(self.hits(self.numstat(path)), [])

    def test_globs_and_hits_in_test_files(self):
        report = self.numstat("db/migrations/001.py", "schema.sql", "src/middleware/log.ts",
                              "tests/login_test.py")
        self.assertEqual([rule for _, rule in self.hits(report)],
                         ["glob:*/migrations/*", "glob:*.sql", "glob:*/middleware/*", "keyword:login"])

    def test_binary_spaces_and_quotes(self):
        report = self.run_script("--numstat", stdin='-\t-\tassets/my logo.png\n2\t0\t"src/a \\"b\\".ts"\n'
                                 '1\t0\t"caf\\303\\251/auth.ts"\n')
        self.assertEqual((report["files"], report["added"], report["prod_files"], report["prod_added"]),
                         (3, 3, 3, 3))
        self.assertEqual(self.hits(report), [("caf\u00e9/auth.ts", "keyword:auth")])

    def test_renames_check_both_paths(self):
        for stdin in ["3\t0\tsrc/{auth => util}/a.ts\n", "3\t0\tsrc/auth/a.ts => src/util/a.ts\n",
                      "3\t0\t\0src/auth/a.ts\0src/util/a.ts\0"]:
            with self.subTest(stdin=stdin):
                report = self.run_script("--numstat", stdin=stdin)
                self.assertEqual(self.hits(report), [("src/auth/a.ts", "keyword:auth")])
                self.assertEqual((report["files"], report["prod_added"]), (1, 3))
        moved = self.run_script("--numstat", stdin="0\t0\tsrc/run.ts => tests/run.ts\n")
        self.assertFalse(moved["low_risk_only"])

    def test_bad_input_and_empty_input(self):
        self.assertIn("not a numstat line", self.run_script("--numstat", stdin="garbage\n", code=2))
        self.assertIn("error", self.run_script("--diff", stdin="garbage\n", code=2))
        for mode in ["--numstat", "--diff"]:
            report = self.run_script(mode)
            self.assertEqual((report["files"], report["low_risk_only"]), (0, False))
        self.assertEqual(len(self.numstat("a.ts")["undecided"]), 3)

    def test_range_and_diff_from_a_real_repository(self):
        with tempfile.TemporaryDirectory(prefix="tier-signals-") as folder:
            repo = Path(folder)

            def git(*args):
                return subprocess.run(["git", "-C", folder, *args], capture_output=True, text=True,
                                      check=True).stdout

            git("init", "-q")
            git("config", "user.email", "f@example.invalid")
            git("config", "user.name", "F")
            (repo / "auth").mkdir()
            (repo / "sub").mkdir()
            (repo / "auth/old name.ts").write_text("a\nb\nc\nd\ne\n")
            (repo / "logo.bin").write_bytes(b"a\0b")
            git("add", ".")
            git("commit", "-qm", "one")
            git("mv", "auth/old name.ts", "new name.ts")
            (repo / "new name.ts").write_text("a\nb\nc\nd\ne\nf\n")
            (repo / "logo.bin").write_bytes(b"c\0d")
            git("add", ".")
            git("commit", "-qm", "two")
            from_range = self.run_script("HEAD~1...HEAD", cwd=repo / "sub")
            from_diff = self.run_script("--diff", stdin=git("diff", "-M", "HEAD~1"), cwd=repo / "sub")
            self.assertIn("error", self.run_script("no-such-ref", cwd=repo, code=2))
        self.assertEqual(from_range, from_diff)
        self.assertEqual((from_range["files"], from_range["added"], from_range["prod_added"]), (2, 1, 1))
        self.assertEqual(self.hits(from_range), [("auth/old name.ts", "keyword:auth")])

    def repository(self, folder):
        env = {**os.environ, "GIT_CONFIG_GLOBAL": os.devnull, "GIT_CONFIG_NOSYSTEM": "1"}

        def git(*args):
            return subprocess.run(["git", "-C", str(folder), *args], capture_output=True, check=True,
                                  env=env).stdout.decode("utf-8", "surrogateescape")

        git("init", "-q")
        git("config", "user.email", "f@example.invalid")
        git("config", "user.name", "F")
        return git

    def test_diff_mode_does_not_change_the_repository_that_git_dir_names(self):
        with tempfile.TemporaryDirectory(prefix="tier-signals-") as folder:
            main, tree = Path(folder) / "main", Path(folder) / "tree"
            main.mkdir()
            git = self.repository(main)
            git("commit", "-qm", "one", "--allow-empty")
            git("worktree", "add", "-q", "-b", "task", str(tree))
            git_dir = subprocess.run(["git", "-C", str(tree), "rev-parse", "--absolute-git-dir"],
                                     capture_output=True, text=True, check=True).stdout.strip()
            before = (main / ".git/config").read_bytes()
            diff = "diff --git a/x.py b/x.py\nnew file mode 100644\n--- /dev/null\n+++ b/x.py\n@@ -0,0 +1 @@\n+a\n"
            done = subprocess.run([sys.executable, str(SCRIPT), "--diff"], input=diff.encode(), cwd=tree,
                                  env={**os.environ, "GIT_DIR": git_dir}, capture_output=True, check=False)
            self.assertEqual((main / ".git/config").read_bytes(), before)
            self.assertEqual(git("config", "core.bare").strip(), "false")
            self.assertEqual(done.returncode, 0, done.stderr)

    def test_diff_parser_agrees_with_git(self):
        with tempfile.TemporaryDirectory(prefix="tier-signals-") as folder:
            repo = Path(folder)
            git = self.repository(repo)
            lines = "".join("line %d\n" % number for number in range(30))
            for name, text in {"edit.py": lines, "no newline.py": "a\nb", "gone.py": lines[:40],
                               "mode.sh": "echo\n", "old dir/a b.py": lines, "caf\u00e9 \"q\".py": "a\n",
                               "marks.sql": "-- one\n++ two\n", "move.bin": "a\0b", "tab\there.py": "a\n"}.items():
                path = repo / name
                path.parent.mkdir(exist_ok=True)
                path.write_text(text)
            (repo / "logo.bin").write_bytes(b"a\0b")
            git("add", ".")
            git("commit", "-qm", "one")
            (repo / "edit.py").write_text("++ first\n" + lines.replace("line 20\n", "-- x\n++ y\n"))
            (repo / "no newline.py").write_text("a\nc")
            (repo / "marks.sql").write_text("++ three\n-- four\n")
            (repo / "gone.py").unlink()
            (repo / "mode.sh").chmod(0o755)
            (repo / "new dir").mkdir()
            git("mv", "old dir/a b.py", "new dir/c d.py")
            git("mv", "move.bin", "moved.bin")
            (repo / "caf\u00e9 \"q\".py").write_text("b\n")
            (repo / "tab\there.py").write_text("b\n")
            (repo / "logo.bin").write_bytes(b"c\0d")
            (repo / "empty.py").write_text("")
            (repo / "added.bin").write_bytes(b"a\0b")
            git("add", "-A")
            git("commit", "-qm", "two")
            expected = self.run_script("HEAD~1..HEAD", cwd=repo)
            diffs = {"plain": git("diff", "-M", "HEAD~1"), "binary": git("diff", "-M", "--binary", "HEAD~1"),
                     "mail": git("format-patch", "-M", "--stdout", "HEAD~1"),
                     "raw paths": git("-c", "core.quotepath=false", "diff", "-M", "HEAD~1")}
        self.assertEqual(expected["files"], 12)
        for label, diff in diffs.items():
            with self.subTest(label=label):
                result = subprocess.run([sys.executable, str(SCRIPT), "--diff"], capture_output=True,
                                        input=diff.encode("utf-8", "surrogateescape"), check=False)
                self.assertEqual(result.returncode, 0, result.stderr.decode())
                self.assertEqual(json.loads(result.stdout), expected)

    def test_plain_unified_diff_and_broken_diffs(self):
        report = self.run_script("--diff", stdin="--- a/x.py\t2026-01-01\n+++ b/x.py\t2026-01-02\n"
                                 "@@ -1 +1,2 @@\n-a\n+b\n+c\n")
        self.assertEqual((report["files"], report["added"]), (1, 2))
        head = "diff --git a/x.py b/x.py\n--- a/x.py\n+++ b/x.py\n"
        for label, diff in {"truncated": head + "@@ -1,3 +1,3 @@\n a\n", "bad line": head + "@@ -1 +1 @@\n?\n",
                            "no header": "@@ -1 +1 @@\n-a\n+b\n",
                            "combined": "diff --cc x.py\n@@@ -1 -1 +1 @@@\n"}.items():
            with self.subTest(label=label):
                self.assertIn("error", self.run_script("--diff", stdin=diff, code=2))

    def test_lockfiles_build_files_and_license_like_code(self):
        locks = ["pnpm-lock.yaml", "go.sum", "web/npm-shrinkwrap.json", "go.work.sum", "bun.lockb",
                 "Package.resolved", "packages.lock.json", ".terraform.lock.hcl", "LICENSE.md", "LICENSE-MIT"]
        self.assertEqual(self.numstat(*locks)["prod_files"], 0)
        code = ["requirements.txt", "requirements-dev.txt", "docs/requirements.txt", "CMakeLists.txt",
                "src/CMakeLists.txt", "LICENSE.py", "LICENSE-check.ts", "LICENSE.sh"]
        self.assertEqual(self.numstat(*code)["prod_files"], len(code))


if __name__ == "__main__":
    unittest.main()
