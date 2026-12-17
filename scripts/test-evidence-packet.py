#!/usr/bin/env python3
"""Exercise the session evidence packet against a real temporary Git repo."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HELPER = Path(__file__).resolve().parents[1] / "shared/contracts/scripts/evidence-packet.py"


class EvidencePacketTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="evidence-packet-")
        self.addCleanup(self.temp.cleanup)
        self.repo = Path(self.temp.name)
        self.git("init", "-q", "-b", "main")
        self.git("config", "user.email", "test@example.com")
        self.git("config", "user.name", "Test")
        self.write("app.py", "VALUE = 1\n")
        self.write("README.md", "# App\n")
        self.git("add", ".")
        self.git("commit", "-q", "-m", "base")
        self.git("checkout", "-q", "-b", "feature")

    def git(self, *args):
        return subprocess.run(["git", "-C", str(self.repo), *args], capture_output=True, text=True, check=True).stdout.strip()

    def write(self, name, text):
        path = self.repo / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def commit(self, message):
        self.git("add", ".")
        self.git("commit", "-q", "-m", message)

    def record(self, *command):
        return subprocess.run([sys.executable, str(HELPER), "record", "--", *command],
                              cwd=self.repo, capture_output=True, text=True, check=False)

    def build(self, *extra, fmt="json"):
        result = subprocess.run(
            [sys.executable, str(HELPER), "build", "--base", "main", "--head", "HEAD", "--format", fmt, *extra],
            cwd=self.repo, capture_output=True, text=True, check=True,
        )
        return json.loads(result.stdout) if fmt == "json" else result.stdout

    def check(self, packet, command):
        return next(c for c in packet["checks"] if c["command"] == command)

    def test_record_passes_through_the_exit_code(self):
        self.assertEqual(self.record(sys.executable, "-c", "raise SystemExit(3)").returncode, 3)
        self.assertEqual(self.record("no-such-command-atb").returncode, 127)
        self.assertTrue((self.repo / ".atb-work/.gitignore").is_file())
        self.assertEqual(self.git("status", "--porcelain"), "")

    def test_check_on_committed_tree_is_current(self):
        self.write("app.py", "VALUE = 2\n")
        self.commit("change")
        self.record(sys.executable, "-c", "pass")
        packet = self.build()
        check = self.check(packet, f"{sys.executable} -c pass")
        self.assertEqual((check["result"], check["freshness"]), ("passed", "current"))
        self.assertEqual(packet["files"]["pr_files"], ["app.py"])

    def test_edit_after_passing_run_makes_the_check_stale(self):
        self.write("app.py", "VALUE = 2\n")
        self.record(sys.executable, "-c", "pass")
        self.write("app.py", "VALUE = 3\n")
        self.write("extra.py", "X = 1\n")
        self.commit("change after test")
        packet = self.build()
        check = self.check(packet, f"{sys.executable} -c pass")
        self.assertEqual(check["freshness"], "stale")
        self.assertEqual(check["changed_since_run"], ["app.py", "extra.py"])
        self.assertIn({"source": "check-log", "state": "partial", "detail": "no recorded check ran on the head tree"},
                      packet["capture_gaps"])

    def test_uncommitted_edit_before_run_counts_when_committed_unchanged(self):
        self.write("app.py", "VALUE = 2\n")
        self.record(sys.executable, "-c", "pass")
        self.commit("commit what was tested")
        self.assertEqual(self.check(self.build(), f"{sys.executable} -c pass")["freshness"], "current")

    def test_latest_run_wins_and_failures_are_kept(self):
        self.record(sys.executable, "-c", "pass")
        self.record(sys.executable, "-c", "raise SystemExit(1)")
        self.record(sys.executable, "-c", "raise SystemExit(1)")
        packet = self.build()
        failed = self.check(packet, f"{sys.executable} -c 'raise SystemExit(1)'")
        self.assertEqual((failed["result"], failed["exit_code"], failed["runs"]), ("failed", 1, 2))

    def test_claims_are_compared_with_runs(self):
        self.record(sys.executable, "-c", "pass")
        self.record(sys.executable, "-c", "raise SystemExit(2)")
        self.write("app.py", "VALUE = 9\n")
        self.record("true")
        self.commit("late edit")
        claims = self.repo / ".atb-work/claims.txt"
        claims.write_text(f"# claimed\n{sys.executable}   -c pass\ntrue\nnpm test\n{sys.executable} -c 'raise SystemExit(2)'\n")
        packet = self.build("--claims", str(claims))
        statuses = {c["claim"]: c["status"] for c in packet["claims"]}
        self.assertEqual(statuses["npm test"], "not-run")
        self.assertEqual(statuses["true"], "current-pass")
        self.assertEqual(statuses[f"{sys.executable}   -c pass"], "stale")
        self.assertEqual(statuses[f"{sys.executable} -c 'raise SystemExit(2)'"], "stale-failed")

    def test_written_files_are_compared_with_pr_files(self):
        self.write("app.py", "VALUE = 2\n")
        self.write("other.py", "Y = 1\n")
        self.commit("change")
        self.write("scratch.py", "Z = 1\n")
        written = self.repo / ".atb-work/written.txt"
        written.parent.mkdir(parents=True, exist_ok=True)
        written.write_text("app.py\nscratch.py\n")
        files = self.build("--written", str(written))["files"]
        self.assertEqual(files["written_not_in_pr"], ["scratch.py"])
        self.assertEqual(files["in_pr_not_written"], ["other.py"])
        self.assertEqual(files["uncommitted"], ["scratch.py"])

    def test_missing_sources_are_capture_gaps(self):
        gaps = {(g["source"], g["state"]) for g in self.build()["capture_gaps"]}
        self.assertEqual(gaps, {("check-log", "missing"), ("claims", "missing"),
                                ("written-files", "missing"), ("working-tree", "present")})

    def test_unreadable_log_lines_are_partial(self):
        self.record("true")
        with (self.repo / ".atb-work/evidence/checks.jsonl").open("a") as handle:
            handle.write("not json\n")
        gaps = {(g["source"], g["state"]) for g in self.build()["capture_gaps"]}
        self.assertIn(("check-log", "partial"), gaps)

    def test_head_not_checked_out_is_inconclusive(self):
        self.write("app.py", "VALUE = 2\n")
        self.commit("change")
        head = self.git("rev-parse", "HEAD")
        self.git("checkout", "-q", "main")
        result = subprocess.run(
            [sys.executable, str(HELPER), "build", "--base", "main", "--head", head],
            cwd=self.repo, capture_output=True, text=True, check=True,
        )
        packet = json.loads(result.stdout)
        self.assertNotIn("uncommitted", packet["files"])
        self.assertIn(("working-tree", "inconclusive"), {(g["source"], g["state"]) for g in packet["capture_gaps"]})

    def test_packet_is_deterministic_and_renders_markdown(self):
        self.record("true")
        self.assertEqual(self.build(), self.build())
        markdown = self.build(fmt="markdown")
        self.assertEqual(markdown, self.build(fmt="markdown"))
        self.assertIn("| `true` | 0 | passed | current | 1 | - |", markdown)
        self.assertIn("## Capture gaps", markdown)


if __name__ == "__main__":
    unittest.main()
