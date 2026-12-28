#!/usr/bin/env python3
"""Exercise the pr-review line check script with diffs and findings in a temporary folder."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "skills/pr-review/scripts/check-lines.py"

# Line 3 is added. A block is removed between lines 8 and 9.
DIFF = """diff --git a/app.py b/app.py
--- a/app.py
+++ b/app.py
@@ -1,5 +1,6 @@
 one = 1
 two = 2
+total = one + two
 three = 3
 four = 4
 five = 5
@@ -6,6 +7,4 @@
 six = 6
 seven = 7
-if seven is None:
-    raise ValueError
 eight = 8
 nine = 9
"""

RENAME = """diff --git a/old name.py b/new name.py
similarity index 80%
rename from old name.py
rename to new name.py
--- a/old name.py\t
+++ b/new name.py\t
@@ -1,3 +1,3 @@
 first
-second
+changed
 third
@@ -8,2 +8,2 @@
 eighth
 ninth
"""


def finding(start, end=None, file="app.py", **extra):
    return {"file": file, "lineStart": start, "lineEnd": start if end is None else end, **extra}


class CheckLinesTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        self.root = self.folder / "repo"
        self.root.mkdir()

    def run_script(self, findings, diff=DIFF, code=0):
        diff_file, findings_file = self.folder / "diff.raw.patch", self.folder / "findings.json"
        diff_file.write_text(diff, encoding="utf-8")
        findings_file.write_text(findings if isinstance(findings, str) else json.dumps(findings), encoding="utf-8")
        result = subprocess.run([sys.executable, str(SCRIPT), str(diff_file), str(findings_file), str(self.root)],
                                capture_output=True, check=False)
        self.assertEqual(result.returncode, code, result.stderr.decode())
        return json.loads(result.stdout) if code == 0 else result.stderr.decode()

    def verdicts(self, findings, diff=DIFF):
        """Return the list name of each finding, in the input order."""
        report = self.run_script(findings, diff)
        where = {}
        for name, entries in report.items():
            for entry in entries:
                item = entry if name == "kept" else entry["finding"]
                where[json.dumps(item, sort_keys=True)] = name
        self.assertEqual(sum(map(len, report.values())), len(findings))
        return [where[json.dumps(item, sort_keys=True)] for item in findings]

    def test_a_comment_outside_the_diff_is_dropped(self):
        inside, outside = finding(3), finding(5)
        report = self.run_script({"findings": [inside, outside]})
        self.assertEqual(report, {"kept": [inside], "flagged": [],
                                  "outside": [{"finding": outside, "reason": "outside the diff"}]})

    def test_lines_next_to_a_removed_block_are_changed(self):
        self.assertEqual(self.verdicts([finding(8), finding(9), finding(7), finding(10)]),
                         ["kept", "kept", "outside", "outside"])

    def test_one_changed_line_keeps_a_range(self):
        self.assertEqual(self.verdicts([finding(1, 3), finding(3, 6), finding(4, 7)]), ["kept", "kept", "outside"])

    def test_wrong_existing_code_is_flagged_inside_and_outside(self):
        report = self.run_script([finding(3, existingCode="total = one - two"),
                                  finding(5, existingCode="eval(x)"),
                                  finding(3, existingCode="total = one + two")])
        self.assertEqual([entry["reason"] for entry in report["flagged"]],
                         ["existingCode is not at the cited lines"] * 2)
        self.assertEqual(len(report["kept"]), 1)

    def test_a_renamed_and_edited_file(self):
        findings = [finding(2, file="new name.py"), finding(8, file="new name.py"), finding(2, file="old name.py")]
        self.assertEqual(self.verdicts(findings, RENAME), ["kept", "outside", "kept"])

    def test_files_without_new_lines_keep_their_findings(self):
        diff = """diff --git a/gone.py b/gone.py
deleted file mode 100644
--- a/gone.py
+++ /dev/null
@@ -1,2 +0,0 @@
-a
-b
diff --git a/moved.py b/there.py
similarity index 100%
rename from moved.py
rename to there.py
diff --git a/logo.png b/logo.png
Binary files a/logo.png and b/logo.png differ
"""
        findings = [finding(2, file=name, existingCode="b") for name in ("gone.py", "moved.py", "there.py",
                                                                         "logo.png")]
        self.assertEqual(self.verdicts(findings, diff), ["kept"] * 4)

    def test_a_new_file_with_a_space_in_its_path(self):
        diff = """diff --git a/my notes.py b/my notes.py
new file mode 100644
--- /dev/null
+++ b/my notes.py\t
@@ -0,0 +1,2 @@
+a
+++ b
\\ No newline at end of file
"""
        self.assertEqual(self.verdicts([finding(2, file="./my notes.py", existingCode="++ b")], diff), ["kept"])

    def test_a_hunk_without_context_or_new_lines(self):
        diff = "--- a/app.py\n+++ b/app.py\n@@ -2 +1,0 @@\n-gone\n"
        self.assertEqual(self.verdicts([finding(1), finding(2), finding(3)], diff), ["kept", "kept", "outside"])

    def test_a_finding_without_a_valid_line_is_flagged(self):
        findings = [{"file": "app.py"}, finding(0), finding(4, 3), finding("3"), {"lineStart": 3}]
        self.assertEqual(self.verdicts(findings), ["flagged"] * 5)
        self.assertEqual(self.verdicts([{"file": "app.py", "lineStart": 3}]), ["kept"])

    def test_a_quote_over_several_lines_matches_within_the_cited_range(self):
        quote = "total = one + two\nthree = 3"
        self.assertEqual(self.verdicts([finding(3, 4, existingCode=quote)]), ["kept"])

    def test_quotes_beyond_the_cited_range_are_flagged_inside_and_outside(self):
        findings = [finding(3, existingCode="total = one + two\nthree = 3"),
                    finding(5, existingCode="four = 4\nfive = 5")]
        report = self.run_script(findings)
        self.assertEqual(report, {"kept": [], "outside": [], "flagged": [
            {"finding": item, "reason": "existingCode is not at the cited lines"}
            for item in findings]})

    def test_literal_whitespace_mismatches_are_flagged_inside_and_outside(self):
        for literal in ['"a  b"', '"a\tb"', '"""a\nb"""']:
            with self.subTest(literal=literal):
                text = "value = " + literal
                diff = DIFF.replace("total = one + two", text.replace("\n", "\n+"))
                diff = diff.replace("four = 4", text.replace("\n", "\n "))
                if "\n" in literal:
                    diff = diff.replace("@@ -1,5 +1,6 @@", "@@ -1,6 +1,8 @@")
                    diff = diff.replace("@@ -6,6 +7,4 @@", "@@ -7,6 +9,4 @@")
                (self.root / "other.py").write_text(text + "\n", encoding="utf-8")
                width = text.count("\n")
                findings = [finding(3, 3 + width, existingCode='value = "a b"'),
                            finding(5 + width, 5 + 2 * width, existingCode='value = "a b"'),
                            finding(1, 1 + width, file="other.py", existingCode='value = "a b"')]
                if width:
                    for item in findings:
                        item["existingCode"] = 'value = """a b"""'
                report = self.run_script(findings, diff)
                self.assertEqual(report, {"kept": [], "outside": [], "flagged": [
                    {"finding": item, "reason": "existingCode is not at the cited lines"}
                    for item in findings]})
                exact = [{**item, "existingCode": text} for item in findings]
                self.assertEqual(self.verdicts(exact, diff), ["kept", "outside", "outside"])

    def test_the_diff_comes_before_the_file_at_the_root(self):
        (self.root / "app.py").write_text("stale\n" * 20, encoding="utf-8")
        self.assertEqual(self.verdicts([finding(3, existingCode="total = one + two"),
                                        finding(15, existingCode="stale"),
                                        finding(40, existingCode="stale")]),
                         ["kept", "outside", "flagged"])

    def test_a_file_outside_the_root_is_not_read(self):
        (self.folder / "secret.txt").write_text("hidden\n", encoding="utf-8")
        report = self.run_script([finding(1, file="../secret.txt", existingCode="hidden")])
        self.assertEqual([entry["reason"] for entry in report["flagged"]],
                         ["the text of the cited lines is not available"])

    def test_broken_input_sorts_nothing(self):
        cut = DIFF[:DIFF.index(" four")]
        for diff in ["", "no diff here\n", cut, "diff --cc app.py\n", "@@ -1 +1 @@\n-a\n+b\n"]:
            with self.subTest(diff=diff[:30]):
                self.assertTrue(self.run_script([finding(3)], diff, code=2).startswith("error: "))
        for findings in ["not json", "{}"]:
            with self.subTest(findings=findings):
                self.assertTrue(self.run_script(findings, code=2).startswith("error: "))


if __name__ == "__main__":
    unittest.main()
