#!/usr/bin/env python3
"""Fixture tests for the skill security comparison. They do not run SkillSpector.

Covers: a new finding fails, a baseline finding passes, a removed finding passes,
a moved line does not change the identity, a repeated finding counts as new, the
check scans skills, commands, and shared, a folder that is not scanned fails the
check, and the committed baseline holds only repo-relative paths.

Usage: test-skill-security-scan.py
"""

import importlib.util
import io
import json
import subprocess
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
from unittest.mock import patch
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location(
    "check_skill_security", ROOT / "scripts" / "check-skill-security.py"
)
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)


def report(*skills):
    return {"skills": list(skills)}


def skill(path, *issues):
    return {"path": path, "issues": list(issues)}


def issue(category="Excessive Agency", pattern="run any command", file="SKILL.md",
          line=3, fingerprint="abc123", severity="MEDIUM", occurrences=None):
    item = {
        "category": category,
        "pattern": pattern,
        "severity": severity,
        "finding": f"{pattern} in {file}",
        "match_fingerprint": fingerprint,
        "location": {"file": file, "start_line": line},
    }
    if occurrences is not None:
        item["occurrences"] = occurrences
    return item


class FindingEntryTests(unittest.TestCase):
    def test_paths_are_repo_relative_and_posix(self):
        entries = checker.finding_entries(
            report(skill("pr-review", issue(file="facets/_shared.md")))
        )
        self.assertEqual(entries[0]["path"], "skills/pr-review/facets/_shared.md")

    def test_each_occurrence_is_one_entry(self):
        occurrences = [
            {"file": "SKILL.md", "start_line": 3},
            {"file": "references/a.md", "start_line": 9},
        ]
        entries = checker.finding_entries(
            report(skill("pr-review", issue(occurrences=occurrences)))
        )
        self.assertEqual(
            [e["path"] for e in entries],
            ["skills/pr-review/SKILL.md", "skills/pr-review/references/a.md"],
        )

    def test_missing_fingerprint_falls_back_to_text_hash(self):
        item = issue(fingerprint=None)
        first = checker.finding_entries(report(skill("s", item)))[0]["fingerprint"]
        again = checker.finding_entries(report(skill("s", item)))[0]["fingerprint"]
        self.assertEqual(len(first), 16)
        self.assertEqual(first, again)


class CompareTests(unittest.TestCase):
    def setUp(self):
        self.base = checker.finding_entries(
            report(skill("pr-review", issue(fingerprint="f1")))
        )

    def test_new_finding_fails(self):
        current = checker.finding_entries(
            report(
                skill("pr-review", issue(fingerprint="f1")),
                skill("bug-to-fix", issue(fingerprint="f2", pattern="other")),
            )
        )
        new, removed = checker.compare(current, self.base)
        self.assertEqual([e["path"] for e in new], ["skills/bug-to-fix/SKILL.md"])
        self.assertEqual(removed, [])

    def test_baseline_finding_passes(self):
        current = checker.finding_entries(
            report(skill("pr-review", issue(fingerprint="f1")))
        )
        new, removed = checker.compare(current, self.base)
        self.assertEqual(new, [])
        self.assertEqual(removed, [])

    def test_removed_finding_passes_and_is_reported(self):
        new, removed = checker.compare([], self.base)
        self.assertEqual(new, [])
        self.assertEqual(len(removed), 1)

    def test_moved_line_is_not_a_new_finding(self):
        moved = checker.finding_entries(
            report(skill("pr-review", issue(fingerprint="f1", line=120)))
        )
        new, removed = checker.compare(moved, self.base)
        self.assertEqual((new, removed), ([], []))

    def test_changed_matched_text_is_a_new_finding(self):
        changed = checker.finding_entries(
            report(skill("pr-review", issue(fingerprint="f2")))
        )
        new, removed = checker.compare(changed, self.base)
        self.assertEqual(len(new), 1)
        self.assertEqual(len(removed), 1)

    def test_repeated_finding_counts_as_new(self):
        doubled = checker.finding_entries(
            report(
                skill(
                    "pr-review",
                    issue(fingerprint="f1"),
                    issue(fingerprint="f1", line=40),
                )
            )
        )
        new, removed = checker.compare(doubled, self.base)
        self.assertEqual(len(new), 1)
        self.assertEqual(removed, [])


class ScanReportTests(unittest.TestCase):
    def setUp(self):
        detail = {"execution_successful": True, "is_complete": True}
        self.skill = {**skill("demo"), "analysis_completeness": detail.copy()}
        self.result = {
            **report(self.skill),
            "analysis_completeness": detail,
            "skills_omitted": 0,
            "skills_output_omitted": 0,
        }

    def test_returns_partial_skill_names(self):
        self.skill["analysis_completeness"]["is_complete"] = False
        self.assertEqual(checker.validate_scan_report(self.result, {"demo"}), ["demo"])

    def test_rejects_omitted_output(self):
        for field in ("skills_omitted", "skills_output_omitted"):
            with self.subTest(field=field), self.assertRaisesRegex(ValueError, field):
                checker.validate_scan_report({**self.result, field: 1}, {"demo"})

    def test_rejects_missing_skill_result(self):
        with self.assertRaisesRegex(ValueError, "do not match"):
            checker.validate_scan_report(self.result, {"demo", "another-skill"})

    def test_rejects_duplicate_skill_result(self):
        with self.assertRaisesRegex(ValueError, "do not match"):
            checker.validate_scan_report({**self.result, **report(self.skill, self.skill)}, {"demo"})

    def test_rejects_result_without_issues(self):
        del self.skill["issues"]
        with self.assertRaisesRegex(ValueError, "no findings list"):
            checker.validate_scan_report(self.result, {"demo"})

    def test_rejects_baseline_update_with_wrong_version(self):
        with (
            redirect_stderr(io.StringIO()) as stderr,
            patch.object(checker.shutil, "which", return_value="skillspector"),
            patch.object(checker, "installed_version", return_value="2.13.7"),
            patch.object(checker, "run_scan") as scan,
        ):
            self.assertEqual(checker.main(["--update-baseline"]), 2)
            scan.assert_not_called()
            self.assertIn("The baseline is for 2.14.0.", stderr.getvalue())


def flat_report(root, *issues):
    scan_dir = ROOT / root
    return {
        "issues": list(issues),
        "components": [
            {"path": p.relative_to(scan_dir).as_posix()} for p in scan_dir.rglob("*") if p.is_file()
        ],
        "analysis_completeness": {
            "execution_successful": True,
            "is_complete": True,
            "entirely_uninspected_files": 0,
        },
    }


def skills_report():
    detail = {"execution_successful": True, "is_complete": True}
    names = [
        p.parent.relative_to(ROOT / "skills").as_posix()
        for p in (ROOT / "skills").rglob("SKILL.md")
    ]
    return {
        "skills": [{**skill(name), "analysis_completeness": detail} for name in names],
        "analysis_completeness": detail,
        "skills_omitted": 0,
        "skills_output_omitted": 0,
    }


class FolderScanTests(unittest.TestCase):
    def run_main(self, argv=(), issues=None, timed_out=None):
        """Run main() with fake scans. Return (exit code, scanned folders, stderr, write mock)."""
        issues = issues or {}
        roots = []

        def fake_scan(binary, root, out_path):
            roots.append(root)
            if root == timed_out:
                raise RuntimeError("no result after 600 s")
            if root == "skills":
                return skills_report()
            return flat_report(root, *issues.get(root, []))

        with (
            redirect_stdout(io.StringIO()),
            redirect_stderr(io.StringIO()) as stderr,
            patch.object(checker.shutil, "which", return_value="skillspector"),
            patch.object(checker, "installed_version", return_value=checker.SCANNER_VERSION),
            patch.object(checker, "run_scan", side_effect=fake_scan),
            patch.object(checker, "load_baseline", return_value={"findings": []}),
            patch.object(checker, "write_baseline") as write,
        ):
            code = checker.main(list(argv))
        return code, roots, stderr.getvalue(), write

    def test_scans_all_three_folders(self):
        code, roots, _, _ = self.run_main()
        self.assertEqual((code, roots), (0, ["skills", "commands", "shared"]))

    def test_new_finding_in_a_flat_folder_fails(self):
        for root, file in (("commands", "planted.md"), ("shared", "contracts/planted.md")):
            with self.subTest(root=root):
                code, _, stderr, _ = self.run_main(issues={root: [issue(file=file)]})
                self.assertEqual(code, 1)
                self.assertIn(f"{root}/{file}:", stderr)

    def test_folder_that_does_not_finish_is_not_scanned(self):
        code, roots, stderr, _ = self.run_main(timed_out="commands")
        self.assertEqual((code, roots), (2, ["skills", "commands", "shared"]))
        self.assertIn("commands/: not scanned (no result after 600 s)", stderr)

    def test_baseline_is_not_written_when_a_folder_is_not_scanned(self):
        code, _, _, write = self.run_main(["--update-baseline"], timed_out="shared")
        self.assertEqual(code, 2)
        write.assert_not_called()

    def test_only_skills_scan_is_recursive_and_each_scan_has_a_time_limit(self):
        done = subprocess.CompletedProcess([], 0, "", "")
        with (
            patch.object(checker.subprocess, "run", return_value=done) as run,
            patch.object(checker.Path, "read_text", return_value="{}"),
        ):
            for root in checker.SCAN_ROOTS:
                checker.run_scan("skillspector", root, Path("out.json"))
        for root, call in zip(checker.SCAN_ROOTS, run.call_args_list):
            with self.subTest(root=root):
                self.assertEqual("--recursive" in call.args[0], root == "skills")
                self.assertEqual("--max-skills" in call.args[0], root == "skills")
                self.assertEqual(call.kwargs["timeout"], checker.SCAN_TIMEOUT_SECONDS)

    def test_time_limit_becomes_an_error(self):
        expired = subprocess.TimeoutExpired("skillspector", 600)
        with patch.object(checker.subprocess, "run", side_effect=expired):
            with self.assertRaisesRegex(RuntimeError, "no result after 600 s"):
                checker.run_scan("skillspector", "shared", Path("out.json"))


class FlatReportTests(unittest.TestCase):
    def setUp(self):
        self.result = flat_report("commands")
        self.files = {c["path"] for c in self.result["components"]}

    def test_returns_partial_state(self):
        self.assertFalse(checker.validate_flat_report(self.result, self.files))
        self.result["analysis_completeness"]["is_complete"] = False
        self.assertTrue(checker.validate_flat_report(self.result, self.files))

    def test_rejects_incomplete_results(self):
        detail = self.result["analysis_completeness"]
        cases = {
            "not complete": {"analysis_completeness": {**detail, "execution_successful": False}},
            "did not inspect": {"analysis_completeness": {**detail, "entirely_uninspected_files": 1}},
            "no findings list": {"issues": None},
            "each file": {"components": self.result["components"][1:]},
        }
        for message, change in cases.items():
            expected = "did not complete" if message == "not complete" else message
            with self.subTest(message=message), self.assertRaisesRegex(ValueError, expected):
                checker.validate_flat_report({**self.result, **change}, self.files)


class BaselineTests(unittest.TestCase):
    def test_absolute_path_is_rejected(self):
        with self.assertRaises(ValueError):
            checker.validate_baseline(
                {"schema": 1, "findings": [{"path": "/Users/x/skills/a/SKILL.md"}]}
            )

    def test_parent_path_is_rejected(self):
        with self.assertRaises(ValueError):
            checker.validate_baseline(
                {"schema": 1, "findings": [{"path": "skills/../secrets.md"}]}
            )

    def test_wrong_schema_is_rejected(self):
        with self.assertRaises(ValueError):
            checker.validate_baseline({"schema": 2, "findings": []})

    def test_committed_baseline_is_valid_and_portable(self):
        text = checker.BASELINE.read_text(encoding="utf-8")
        data = json.loads(text)
        checker.validate_baseline(data)
        self.assertNotIn("/Users/", text)
        for entry in data["findings"]:
            self.assertIn(entry["path"].split("/")[0], checker.SCAN_ROOTS, entry["path"])


if __name__ == "__main__":
    suite = unittest.defaultTestLoader.loadTestsFromModule(sys.modules[__name__])
    result = unittest.TextTestRunner(verbosity=1).run(suite)
    sys.exit(0 if result.wasSuccessful() else 1)
