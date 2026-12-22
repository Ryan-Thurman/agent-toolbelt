#!/usr/bin/env python3
"""Exercise the pr-review tier signal script with numstat text, diffs, and a temporary Git repo."""

import json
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


if __name__ == "__main__":
    unittest.main()
