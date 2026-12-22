#!/usr/bin/env python3
"""Test skills/pr-review/scripts/fingerprint.py against rejection-memory.md."""

import hashlib
from pathlib import Path
import re
import subprocess
import sys
import unittest

SKILL = Path(__file__).resolve().parents[1] / "skills/pr-review"
SCRIPT = SKILL / "scripts/fingerprint.py"


class FingerprintTests(unittest.TestCase):
    def run_script(self, issue, *args):
        return subprocess.run([sys.executable, str(SCRIPT), *args], input=issue, capture_output=True, text=True)

    def value(self, issue, facet="security", path="src/a.ts"):
        done = self.run_script(issue, facet, path)
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertRegex(done.stdout, r"^[0-9a-f]{12}\n$")
        return done.stdout.strip()

    def expect(self, key):
        return hashlib.sha256(key.encode()).hexdigest()[:12]

    def test_normalization_steps(self):
        self.assertEqual(self.value("  Read `a.b` and 'c' and \"d\" at 0xFF,\n\tline 142  "),
                         self.expect("security|src/a.ts|read q and q and q at h, line n"))

    def test_line_numbers_do_not_change_it(self):
        self.assertEqual(self.value("token === stored at L142"), self.value("token === stored at L150\n"))

    def test_facet_and_path_change_it(self):
        base = self.value("same")
        self.assertNotEqual(base, self.value("same", facet="tests"))
        self.assertNotEqual(base, self.value("same", path="src/b.ts"))

    def test_bad_input_exits_2(self):
        for issue, args in (("", ("a", "b")), ("x", ("a",)), ("x", ("", "b"))):
            self.assertEqual(self.run_script(issue, *args).returncode, 2)

    def test_documented_examples_match_the_script(self):
        memory = (SKILL / "references/rejection-memory.md").read_text()
        issue = re.search(r'"rootIssue": "(.+)",', memory).group(1)
        value = self.value(issue, "security", "src/auth/session.ts")
        self.assertIn('"fingerprint": "%s"' % value, memory)
        posting = (SKILL / "references/posting.md").read_text()
        self.assertEqual(re.findall(r"pr-review:security:([0-9a-f]+)", posting), [value, value])


if __name__ == "__main__":
    unittest.main()
