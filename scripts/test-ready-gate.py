#!/usr/bin/env python3
"""Exercise the optional ready gate hook against a real temporary Git repo."""

import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

HOOKS = Path(__file__).resolve().parents[1] / "optional/ready-gate"
GATE = HOOKS / "ready-gate.sh"
EVIDENCE = HOOKS / "ready-evidence.sh"


class ReadyGateTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="ready-gate-")
        self.addCleanup(self.temp.cleanup)
        self.repo = Path(self.temp.name)
        for args in (["init", "-q", "-b", "feature"], ["config", "user.email", "f@example.invalid"], ["config", "user.name", "F"]):
            self.git(*args)
        (self.repo / "a.txt").write_text("1\n")
        self.git("add", ".")
        self.git("commit", "-qm", "one")

    def git(self, *args):
        return subprocess.run(["git", "-C", str(self.repo), *args], capture_output=True, text=True, check=True).stdout.strip()

    def evidence(self, *args):
        return subprocess.run(["bash", str(EVIDENCE), *args], cwd=self.repo, capture_output=True, text=True, check=False)

    def gate(self, command, harness="claude", env=None):
        payload = {"tool_name": "Bash", "tool_input": {"command": command}} if harness == "claude" else {"command": command}
        return subprocess.run(["bash", str(GATE)], input=json.dumps(payload), cwd=self.repo, capture_output=True, text=True,
                              env={**os.environ, "CLAUDE_PROJECT_DIR": str(self.repo), "CURSOR_PROJECT_DIR": str(self.repo), **(env or {})},
                              check=False)

    def test_other_commands_and_drafts_pass_without_evidence(self):
        for command in ("git push", "gh pr view 3", "echo gh pr create", "gh pr create --draft --title x", "gh pr create -d",
                        "gh pr ready --undo", "ls"):
            self.assertEqual(self.gate(command).returncode, 0, command)

    def test_non_draft_create_and_ready_are_blocked_without_evidence(self):
        for command in ("gh pr create --title x", "git push && gh pr create --fill", "gh pr ready 12", "cd x; gh pr create"):
            result = self.gate(command)
            self.assertEqual(result.returncode, 2, command)
            self.assertIn("ready-evidence.sh run", result.stderr)
            self.assertIn("--draft", result.stderr)

    def test_cursor_gets_a_deny_decision(self):
        result = self.gate("gh pr create --fill", harness="cursor")
        self.assertEqual(result.returncode, 0)
        decision = json.loads(result.stdout)
        self.assertEqual(decision["permission"], "deny")
        self.assertIn("ready-evidence.sh run", decision["user_message"])

    def test_unpinned_merge_is_blocked_with_the_fix(self):
        for command in ("gh pr merge", "gh pr merge 5 --squash", "git push && gh pr merge 5", "cd x; gh pr merge 5 | cat",
                        "cd x\ngh pr merge 5", "gh pr -R o/r merge 5", "GH_TOKEN=x gh pr merge 5", "if true; then gh pr merge 5; fi",
                        "echo \"$(gh pr merge 5)\"", "gh pr merge 5 && echo --match-head-commit abc",
                        "gh pr merge 5 --body \"--match-head-commit abc\"", "gh pr merge 5 # --match-head-commit abc",
                        "gh pr merge 5 --match-head-commit", "gh pr create --draft && gh pr merge 5",
                        "gh pr merge 5 --match-head-commit abc && gh pr merge 6"):
            for harness in ("claude", "cursor"):
                result = self.gate(command, harness=harness)
                text = result.stderr if harness == "claude" else json.loads(result.stdout or "{}").get("agent_message", "")
                self.assertIn("--match-head-commit <reviewed-sha>", text, command)

    def test_pinned_and_harmless_merge_commands_pass_without_evidence(self):
        for command in ("gh pr merge 5 --squash --match-head-commit abc123", "gh pr merge 5 --match-head-commit=abc123",
                        "gh pr merge 5 --match-head-commit \"$SHA\"", "gh pr merge $(cat n) --match-head-commit abc",
                        "gh pr merge 5 \\\n  --match-head-commit abc", "gh pr merge 5 -b \"a; b && c\" --match-head-commit abc",
                        "gh pr merge 5 --match-head-commit abc 2>&1 | tee log", "gh pr merge --help", "gh pr merge 5 -h",
                        "gh pr merge 5 --disable-auto", "echo gh pr merge 5", "echo \"x; gh pr merge 5\"",
                        "git commit -m \"explain gh pr merge\"", "git merge main"):
            result = self.gate(command)
            self.assertEqual(result.returncode, 0, command + result.stderr)

    def test_admin_and_auto_are_blocked_even_with_a_pin(self):
        for flag in ("--admin", "--auto"):
            result = self.gate("gh pr merge 5 %s --match-head-commit abc123" % flag)
            self.assertEqual(result.returncode, 2, flag)
            self.assertIn(flag, result.stderr)

    def test_azure_create_needs_evidence_but_completion_is_not_covered(self):
        self.assertEqual(self.gate("az repos pr create --title x").returncode, 2)
        self.assertEqual(self.gate("az repos pr create --draft false").returncode, 2)
        self.assertEqual(self.gate("az repos pr create --draft true").returncode, 0)
        self.assertEqual(self.gate("az repos pr update --id 5 --status completed").returncode, 0)

    def test_merge_check_still_applies_without_python(self):
        tools = self.repo.parent / (self.repo.name + "-bin")
        tools.mkdir()
        self.addCleanup(shutil.rmtree, tools)
        for name in ("bash", "cat", "grep", "sed", "awk", "dirname"):
            (tools / name).symlink_to(shutil.which(name))
        env = {"PATH": str(tools)}
        self.assertEqual(self.gate("gh pr merge 5", env=env).returncode, 2)
        self.assertEqual(self.gate("gh pr merge 5 --match-head-commit abc", env=env).returncode, 0)

    def test_passing_check_for_head_opens_the_gate(self):
        self.assertEqual(self.evidence("run", "true").returncode, 0)
        self.assertEqual(self.gate("gh pr create --fill").returncode, 0)
        self.assertEqual(self.gate("gh pr ready").returncode, 0)

    def test_failing_check_does_not_count_and_keeps_its_exit_code(self):
        self.assertEqual(self.evidence("run", "false").returncode, 1)
        self.assertEqual(self.gate("gh pr create --fill").returncode, 2)

    def test_note_alone_does_not_count_without_a_config(self):
        self.evidence("note", "looks fine")
        self.assertEqual(self.gate("gh pr create --fill").returncode, 2)

    def test_new_commit_makes_old_evidence_stale(self):
        self.evidence("run", "true")
        (self.repo / "a.txt").write_text("2\n")
        self.git("commit", "-qam", "two")
        result = self.gate("gh pr create --fill")
        self.assertEqual(result.returncode, 2)
        self.assertIn("another commit", result.stderr)

    def test_config_lists_required_checks(self):
        (self.repo / ".ready-gate").write_text("# required\nsh -c exit 0\npr-ready-check\n")
        self.evidence("run", "sh", "-c", "exit 0")
        result = self.gate("gh pr create --fill")
        self.assertEqual(result.returncode, 2)
        self.assertIn("pr-ready-check", result.stderr)
        self.assertNotIn("sh -c exit 0\n", result.stderr.split("Missing:")[1].split("Run each")[0])
        self.evidence("note", "pr-ready-check: Ready")
        self.assertEqual(self.gate("gh pr create --fill").returncode, 0)

    def test_environment_switch_and_non_git_directory_fail_open(self):
        self.assertEqual(self.gate("gh pr create --fill", env={"TOOLBELT_READY_GATE": "0"}).returncode, 0)
        with tempfile.TemporaryDirectory() as plain:
            result = subprocess.run(["bash", str(GATE)], input=json.dumps({"tool_input": {"command": "gh pr create"}}), cwd=plain,
                                    capture_output=True, text=True, env={**os.environ, "CLAUDE_PROJECT_DIR": plain}, check=False)
            self.assertEqual(result.returncode, 0)

    def test_evidence_folder_stays_out_of_git_status(self):
        self.evidence("run", "true")
        self.assertEqual(self.git("status", "--porcelain"), "")
        self.assertIn("pass", self.evidence("show").stdout)


if __name__ == "__main__":
    unittest.main()
