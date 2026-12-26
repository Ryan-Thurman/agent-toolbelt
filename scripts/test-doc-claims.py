#!/usr/bin/env python3
"""Exercise the doc-drift claim checker against a real temporary Git repo."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HELPER = Path(__file__).resolve().parents[1] / "skills/doc-drift/scripts/doc_claims.py"

DOC = """# Guide

Run `npm run build` or `npm run deploy`. Use `make lint` and `make audit`.

```sh
./scripts/check.sh
./scripts/gone.sh
```

The `parse_config()` function reads `src/app.py`; `src/old.py` was removed.
Pass `--verbose` or `--dry-run`. The `RetryPolicy` class and `LegacyAdapter` class.
See [the design](docs/design.md) and [the old design](docs/old.md) and https://example.com/x.
Ignore `true` and `id`.
"""

TEXT_WITHOUT_REPORT = """doc:line | kind | name | status | evidence
README.md:3 | command | `npm run deploy` | missing | 
README.md:3 | command | `make audit` | missing | 
README.md:7 | command | `./scripts/gone.sh` | missing | 
README.md:10 | path | `src/old.py` | missing | 
README.md:11 | flag | `--dry-run` | missing | 
README.md:11 | symbol | `LegacyAdapter` | missing | 
README.md:12 | path | `docs/old.md` | missing | 

15 names checked, 7 missing, 0 unverifiable.
"""


def finding(path="README.md", line=20, target="docs/gone.md", reason="missing file"):
    return {"path": path, "line": line, "target": target, "reason": reason}


class DocClaimsTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="doc-claims-")
        self.addCleanup(self.temp.cleanup)
        self.repo = Path(self.temp.name)
        self.write("README.md", DOC)
        self.write("docs/design.md", "# Design\n")
        self.write("src/app.py", "def parse_config():\n    pass\n\nclass RetryPolicy:\n    pass\n\nFLAG = '--verbose'\n")
        self.write("scripts/check.sh", "#!/bin/sh\n")
        self.write("package.json", json.dumps({"scripts": {"build": "tsc"}}))
        self.write("Makefile", "lint:\n\techo ok\n")
        subprocess.run(["git", "-C", str(self.repo), "init", "-q"], check=True)
        subprocess.run(["git", "-C", str(self.repo), "add", "."], check=True)

    def write(self, name, text):
        path = self.repo / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def scan(self, *extra):
        result = subprocess.run(
            [sys.executable, str(HELPER), "--root", str(self.repo), "--json", *extra, "README.md"],
            capture_output=True, text=True, check=True,
        )
        return {(r["kind"], r["name"]): r["status"] for r in json.loads(result.stdout)}

    def test_missing_names_are_reported(self):
        missing = self.scan()
        self.assertEqual(
            sorted(name for (_, name), status in missing.items() if status == "missing"),
            sorted(["--dry-run", "LegacyAdapter", "docs/old.md", "make audit", "npm run deploy", "src/old.py", "./scripts/gone.sh"]),
        )

    def test_found_names_are_listed_only_with_all(self):
        everything = self.scan("--all")
        for key in [("path", "src/app.py"), ("symbol", "parse_config()"), ("symbol", "RetryPolicy"), ("flag", "--verbose"),
                    ("command", "npm run build"), ("command", "make lint"), ("command", "./scripts/check.sh"), ("path", "docs/design.md")]:
            self.assertEqual(everything.get(key), "found", key)
        self.assertNotIn(("symbol", "parse_config()"), self.scan())

    def test_urls_and_common_words_are_ignored(self):
        names = {name for _, name in self.scan("--all")}
        self.assertNotIn("https://example.com/x", names)
        self.assertNotIn("true", names)
        self.assertNotIn("id", names)

    def test_doc_outside_repository_is_rejected(self):
        result = subprocess.run(
            [sys.executable, str(HELPER), "--root", str(self.repo), "../elsewhere.md"],
            capture_output=True, text=True, check=False,
        )
        self.assertNotEqual(result.returncode, 0)

    def run_script(self, *args, docs=("README.md",)):
        return subprocess.run(
            [sys.executable, str(HELPER), "--root", str(self.repo), *args, *docs],
            capture_output=True, text=True, check=False,
        )

    def with_report(self, report, *args, docs=("README.md",)):
        self.write("refs.json", report if isinstance(report, str) else json.dumps(report))
        return self.run_script("--refs-report", str(self.repo / "refs.json"), *args, docs=docs)

    def added(self, report, *args, docs=("README.md",)):
        result = self.with_report(report, "--json", *args, docs=docs)
        self.assertEqual(result.returncode, 0, result.stderr)
        return [r for r in json.loads(result.stdout) if str(r["evidence"]).startswith("report:")]

    def test_text_output_without_report_does_not_change(self):
        self.assertEqual(self.run_script().stdout, TEXT_WITHOUT_REPORT)

    def test_report_finding_becomes_a_row(self):
        self.assertEqual(
            self.added({"refs": {"links": [finding()]}}),
            [{"doc": "README.md", "line": 20, "kind": "link", "name": "docs/gone.md",
              "status": "missing", "evidence": "report: missing file"}],
        )

    def test_finding_for_a_doc_out_of_scope_is_not_added(self):
        result = self.with_report({"links": [finding(path="docs/design.md")]})
        self.assertEqual(result.stdout, TEXT_WITHOUT_REPORT + "0 reference findings from the report.\n")

    def test_new_replaces_the_outer_lists(self):
        outer = [finding(target="outer.md")]
        rows = self.added({"refs": {"links": outer, "new": {"links": [finding(target="new.md")]}}})
        self.assertEqual([r["name"] for r in rows], ["new.md"])
        empty = {"links": [], "anchors": [], "commands": []}
        self.assertEqual(self.added({"refs": {"links": outer, "new": empty}}), [])

    def test_top_level_lists_and_kinds(self):
        rows = self.added({"anchors": [finding(target="#a")], "commands": [finding(line=21, target="make x")]})
        self.assertEqual([(r["kind"], r["name"]) for r in rows], [("anchor", "#a"), ("command", "make x")])

    def test_unsafe_paths_are_skipped(self):
        links = [finding(path=str(self.repo / "README.md")), finding(path="docs/../README.md")]
        self.assertEqual(self.added({"links": links}), [])

    def test_repeated_finding_is_listed_once(self):
        report = {"links": [finding(line=12, target="docs/old.md"), finding(), finding(path="./README.md")]}
        result = self.with_report(report, "--json")
        names = [r["name"] for r in json.loads(result.stdout)]
        self.assertEqual(names.count("docs/old.md"), 1)
        self.assertEqual(names.count("docs/gone.md"), 1)

    def test_report_finding_for_a_found_name_is_suppressed(self):
        self.write("docs/dev.md", "[setup](README.md)\n")
        report = {"links": [finding(path="docs/dev.md", line=1, target="README.md")]}
        found = {"doc": "docs/dev.md", "line": 1, "kind": "path", "name": "README.md",
                 "status": "found", "evidence": "README.md"}
        for args, expected in (((), []), (("--all",), [found])):
            with self.subTest(args=args):
                result = self.with_report(report, "--json", *args, docs=("docs/dev.md",))
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(json.loads(result.stdout), expected)
            with self.subTest(args=args, output="text"):
                result = self.with_report(report, *args, docs=("docs/dev.md",))
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertTrue(result.stdout.endswith("0 reference findings from the report.\n"))
                self.assertNotIn("| missing |", result.stdout)
                self.assertEqual(result.stdout.count("| found |"), len(expected))

    def test_rows_are_sorted_by_doc_order_then_line(self):
        self.write("docs/dev.md", "`src/nope.py`\n")
        report = {"links": [finding(path="docs/dev.md", line=2), finding(line=1)]}
        result = self.with_report(report, "--json", docs=("README.md", "docs/dev.md"))
        order = [(r["doc"], r["line"]) for r in json.loads(result.stdout)]
        self.assertEqual(order, sorted(order, key=lambda key: (key[0] != "README.md", key[1])))
        self.assertEqual(order[0], ("README.md", 1))

    def test_summary_line_and_accepted_count(self):
        report = {"refs": {"links": [finding()], "baseline": {"known": 31}}}
        self.assertTrue(self.with_report(report).stdout.endswith(
            "15 names checked, 7 missing, 0 unverifiable.\n"
            "1 reference findings from the report. 31 accepted findings are not listed.\n"))
        report["refs"]["baseline"]["known"] = True
        self.assertTrue(self.with_report(report).stdout.endswith("1 reference findings from the report.\n"))

    def test_bad_report_is_an_input_error(self):
        results = [self.run_script("--refs-report", str(self.repo / "absent.json"))]
        for text in ("not json", "[]", "[" * 100000, "{}" + " " * 5_000_000):
            results.append(self.with_report(text))
        for result in results:
            self.assertEqual((result.returncode, result.stdout), (2, ""), result.stderr)
            self.assertTrue(result.stderr.startswith("error: "), result.stderr)

    def test_malformed_parts_are_ignored(self):
        report = {"extra": 1, "links": "no", "anchors": ["no", {"path": "README.md"}, {"target": "x"}],
                  "commands": [{"path": "README.md", "target": "make y", "other": 1}]}
        self.assertEqual([(r["name"], r["line"]) for r in self.added(report)], [("make y", 0)])

    def test_report_values_cannot_add_output_lines(self):
        report = {"links": [finding(target="a\nb", reason="c\u2028d\ud800")]}
        result = self.with_report(report)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("| `a b` | missing | report: c d \n", result.stdout)


if __name__ == "__main__":
    unittest.main()
