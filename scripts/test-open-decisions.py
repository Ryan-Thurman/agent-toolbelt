#!/usr/bin/env python3
"""Exercise the system-design open decision report on small design files."""

from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
HELPER = ROOT / "skills/system-design/scripts/open_decisions.py"

QUESTIONS = """## Open questions

| ID | Question or missing evidence | Affects | Default | Consequence | Owner or Unassigned | Resolution method | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Q1 | Which store holds sessions? | Web app | Postgres | Late change | Unassigned | Ask | open |
| Q2 | Which region? | All | One region | Latency | Lead | Ask | `Decided` |
| Q3 | How long do we keep logs? | Logs | 30 days | Cost | Lead | Ask | |
"""

ENDPOINTS = """## Endpoints

| Endpoint | `Who may use it` | Why public | Status |
| --- | --- | --- | --- |
| GET /health | Anyone | Load balancer probe | decided |
| POST /orders | | not public | open |
| GET /a\\|b | TBD | not public | open |
"""


class OpenDecisionsTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="open-decisions-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def run_path(self, path):
        return subprocess.run([sys.executable, str(HELPER), str(path)],
                              capture_output=True, text=True, check=False)

    def output(self, text):
        path = self.root / "design.md"
        path.write_text(text)
        result = self.run_path(path)
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout

    def test_open_questions_are_listed_and_decided_ones_are_not(self):
        out = self.output(QUESTIONS + ENDPOINTS)
        self.assertIn("line 5: open question Q1: Which store holds sessions? "
                      "| Affects: Web app | Default: Postgres", out)
        self.assertNotIn("Q2", out)
        self.assertIn("open question Q3", out)
        self.assertIn("2 open of 3 questions", out)

    def test_only_empty_access_cells_are_listed(self):
        out = self.output(QUESTIONS + ENDPOINTS)
        self.assertNotIn("/health", out)
        self.assertIn("endpoint with no access: POST /orders", out)
        self.assertIn("endpoint with no access: GET /a\\|b", out)
        self.assertIn("2 of 3 endpoints with no access", out)

    def test_missing_question_table_is_reported(self):
        out = self.output(ENDPOINTS)
        self.assertIn("open question table: not found, so open questions are unknown", out)
        self.assertNotIn("0 open", out)

    def test_missing_endpoint_table_is_reported(self):
        out = self.output(QUESTIONS)
        self.assertIn("endpoint table: not found, so endpoint access is unknown", out)
        self.assertNotIn("0 of 0 endpoints", out)

    def test_old_question_table_counts_as_not_found(self):
        out = self.output("| ID | Question or missing evidence | Consequence |\n"
                          "| --- | --- | --- |\n| Q1 | Which region? | Latency |\n")
        self.assertIn("open question table: not found", out)
        self.assertIn("Status column", out)

    def test_fenced_table_is_ignored(self):
        out = self.output("````markdown\n```\n" + QUESTIONS + "```\n````\n")
        self.assertIn("open question table: not found", out)
        self.assertNotIn("Q1", out)

    def test_missing_file_is_a_usage_error(self):
        result = self.run_path(self.root / "absent.md")
        self.assertEqual(result.returncode, 2)
        self.assertIn("cannot read", result.stderr)

    def test_shipped_template_has_both_tables(self):
        result = self.run_path(ROOT / "templates/system-design.md")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn("not found", result.stdout)
        self.assertIn("0 open of 0 questions, 0 of 0 endpoints", result.stdout)


if __name__ == "__main__":
    unittest.main()
