#!/usr/bin/env python3
"""Test skills/phase-gate/scripts/merge-check.py with stub gh and az. No host is contacted."""

import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "skills/phase-gate/scripts/merge-check.py"

# The stub prints the next reply for its command, and repeats the last one.
STUB = """#!%s
import json, os, sys
from pathlib import Path
folder = Path(__file__).resolve().parent
args = sys.argv[1:]
with open(folder / "calls", "a") as log:
    log.write(Path(__file__).name + " " + " ".join(args) + "\\n")
if any(key in os.environ for key in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE")):
    sys.exit("GIT_ variable inherited")
key = "policy" if "policy" in args else "pr"
replies = json.loads((folder / (key + ".json")).read_text())
count = folder / (key + ".count")
seen = int(count.read_text()) if count.exists() else 0
count.write_text(str(seen + 1))
reply = replies[min(seen, len(replies) - 1)]
if reply is None:
    sys.exit("stub failure")
print(json.dumps(reply))
""" % sys.executable


def check_run(conclusion="SUCCESS", status="COMPLETED", name="test", started="2026-01-01T00:00:00Z"):
    return {"__typename": "CheckRun", "name": name, "workflowName": "ci", "status": status,
            "conclusion": conclusion, "startedAt": started}


class MergeCheckTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="merge-check-")
        self.addCleanup(temporary.cleanup)
        root = Path(temporary.name)
        self.repo, self.tools = root / "repo", root / "bin"
        self.repo.mkdir()
        self.tools.mkdir()
        for name in ("gh", "az"):
            (self.tools / name).write_text(STUB)
            (self.tools / name).chmod(0o755)
        self.git("init", "-q", "-b", "feature")
        (self.repo / "a.txt").write_text("1\n")
        self.git("add", ".")
        self.git("commit", "-qm", "one")
        self.git("remote", "add", "origin", "https://github.com/example/example.git")
        self.sha = self.git("rev-parse", "HEAD")

    def git(self, *args):
        environment = {"PATH": os.environ["PATH"], "HOME": str(self.repo.parent)}
        return subprocess.run(["git", "-C", str(self.repo), "-c", "user.email=f@example.invalid", "-c", "user.name=F", *args],
                              capture_output=True, text=True, check=True, env=environment).stdout.strip()

    def pr(self, *checks, **changes):
        data = {"headRefOid": self.sha, "headRefName": "feature", "state": "OPEN", "isDraft": False,
                "statusCheckRollup": list(checks)}
        data.update(changes)
        return data

    def check(self, *replies, args=(), sha=None, pr="5", extra=None, policy=None):
        for counter in self.tools.glob("*.count"):
            counter.unlink()
        (self.tools / "pr.json").write_text(json.dumps(list(replies)))
        (self.tools / "policy.json").write_text(json.dumps(policy or [[]]))
        environment = {"PATH": "%s:%s" % (self.tools, os.environ["PATH"]), "HOME": str(self.repo.parent)}
        environment.update(extra or {})
        done = subprocess.run([sys.executable, str(SCRIPT), pr, sha or self.sha, "--interval", "0", *args],
                              cwd=self.repo, capture_output=True, text=True, env=environment, timeout=60)
        last = {0: "NEXT: merge-if-reviewed", 1: "NEXT: hold", 2: "NEXT: fix-setup"}[done.returncode]
        self.assertEqual(done.stdout.splitlines()[-1], last, done.stderr)
        return done

    def test_help_prints_no_next_step(self):
        done = subprocess.run([sys.executable, str(SCRIPT), "--help"], capture_output=True, text=True, timeout=60)
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertNotIn("\nNEXT:", done.stdout)

    def assert_no(self, done, *texts):
        self.assertEqual(done.returncode, 1, done.stdout + done.stderr)
        for text in texts:
            self.assertIn(text, done.stdout)

    def test_passing_github_pr_exits_0_and_only_reads(self):
        done = self.check(self.pr(check_run(), {"__typename": "StatusContext", "context": "ext", "state": "SUCCESS"}))
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        self.assertIn("2 checks passed", done.stdout)
        calls = (self.tools / "calls").read_text().splitlines()
        self.assertEqual(len(calls), 2)  # The first clean read is confirmed once.
        self.assertTrue(all(call.startswith("gh pr view 5 --json") for call in calls), calls)

    def test_no_checks_is_a_failure_and_the_flag_is_recorded(self):
        self.assert_no(self.check(self.pr()), "no checks are reported")
        done = self.check(self.pr(), args=("--allow-no-ci",))
        self.assertEqual(done.returncode, 0, done.stdout)
        self.assertIn("NO-CI FLAG USED", done.stdout)
        done = self.check(self.pr(check_run("FAILURE")), args=("--allow-no-ci",))
        self.assert_no(done, "NO-CI FLAG USED", "did not pass")

    def test_wait_covers_late_and_unfinished_checks_and_is_bounded(self):
        done = self.check(self.pr(), self.pr(check_run(None, "IN_PROGRESS")), self.pr(check_run()), args=("--wait", "30"))
        self.assertEqual(done.returncode, 0, done.stdout)
        self.assert_no(self.check(self.pr(), args=("--wait", "1")), "no checks are reported")
        self.assert_no(self.check(self.pr(check_run(None, "QUEUED")), args=("--wait", "1")), "is not finished")

    def test_a_check_that_registers_late_is_seen(self):
        late = self.pr(check_run(), check_run(None, "QUEUED", name="second"))
        self.assert_no(self.check(self.pr(check_run()), late), "'second' is not finished")

    def test_check_results(self):
        for conclusion in ("FAILURE", "CANCELLED", "TIMED_OUT", "ACTION_REQUIRED", "STALE", None):
            self.assert_no(self.check(self.pr(check_run(), check_run(conclusion, name="other"))), "'other' did not pass")
        self.assert_no(self.check(self.pr(check_run("SKIPPED"))), "all checks were skipped")
        done = self.check(self.pr(check_run(), check_run("SKIPPED", name="docs"), check_run("CANCELLED"),
                                  check_run(started="2026-01-02T00:00:00Z")))
        self.assertEqual(done.returncode, 0, done.stdout)

    def test_skipped_or_neutral_run_does_not_replace_a_cancelled_run(self):
        for later in ("SKIPPED", "NEUTRAL", "CANCELLED"):
            done = self.check(self.pr(check_run("CANCELLED"), check_run(later, started="2026-01-02T00:00:00Z"),
                                      check_run(name="lint")))
            self.assert_no(done, "'test' did not pass (CANCELLED)")

    def test_queued_replacement_without_a_start_time_is_waited_for(self):
        for started in (None, "", "0001-01-01T00:00:00Z"):
            queued = self.pr(check_run("CANCELLED"), check_run("", "QUEUED", started=started))
            done = self.check(queued, self.pr(check_run("CANCELLED"), check_run(started="2026-01-02T00:00:00Z")),
                              args=("--wait", "30"))
            self.assertEqual(done.returncode, 0, done.stdout)

    def test_unknown_draft_state_fails(self):
        data = self.pr(check_run())
        del data["isDraft"]
        self.assert_no(self.check(data), "draft")
        self.assert_no(self.check(self.pr(check_run(), isDraft=None)), "draft")

    def test_passed_check_names_are_printed(self):
        done = self.check(self.pr(check_run(), check_run(name="lint")))
        self.assertIn("2 checks passed: test, lint", done.stdout)

    def test_wrong_reply_type_exits_2(self):
        missing = self.pr()
        del missing["statusCheckRollup"]
        for reply in ([], "x", 5, self.pr(statusCheckRollup={}), self.pr(statusCheckRollup=["x"]), missing):
            done = self.check(reply, args=("--allow-no-ci",))
            self.assertEqual(done.returncode, 2, "%r %s%s" % (reply, done.stdout, done.stderr))
            self.assertIn("ERROR:", done.stdout)
            self.assertNotIn("Traceback", done.stderr)

    def test_pr_state_and_head(self):
        self.assert_no(self.check(self.pr(check_run(), isDraft=True)), "draft")
        self.assert_no(self.check(self.pr(check_run(), state="MERGED")), "not open")
        self.assert_no(self.check(self.pr(check_run(), headRefOid="0" * 40)), "is not the reviewed SHA")
        done = self.check(self.pr(check_run(), headRefOid="0" * 40), self.pr(check_run()))
        self.assertEqual(done.returncode, 0, done.stdout)

    def test_local_tree_and_every_failure_is_printed(self):
        (self.repo / "new.txt").write_text("x\n")
        self.assert_no(self.check(self.pr(check_run())), "not clean")
        self.git("checkout", "-qb", "other")
        self.git("add", ".")
        self.git("commit", "-qm", "two")
        (self.repo / "more.txt").write_text("x\n")
        self.assert_no(self.check(self.pr()), "not clean", "current branch", "local HEAD", "no checks")

    def test_untracked_file_counts_when_git_hides_it(self):
        self.git("config", "status.showUntrackedFiles", "no")
        (self.repo / "new.txt").write_text("x\n")
        self.assert_no(self.check(self.pr(check_run())), "not clean")

    def test_usage_and_host_errors_exit_2(self):
        self.assertEqual(self.check(self.pr(), sha=self.sha[:12]).returncode, 2)
        self.assertEqual(self.check(None).returncode, 2)
        self.git("remote", "set-url", "origin", "https://example.invalid/x.git")
        self.assertEqual(self.check(self.pr()).returncode, 2)

    def test_inherited_git_dir_is_ignored(self):
        decoy = self.repo.parent / "decoy"
        decoy.mkdir()
        done = self.check(self.pr(check_run()), extra={"GIT_DIR": str(decoy), "GIT_WORK_TREE": str(decoy)})
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)

    def test_azure_policies(self):
        self.git("remote", "set-url", "origin", "https://dev.azure.com/org/project/_git/repo")
        data = {"lastMergeSourceCommit": {"commitId": self.sha}, "sourceRefName": "refs/heads/feature",
                "status": "active", "isDraft": False}

        def policy(status, kind="Build", **context):
            return {"status": status, "context": context,
                    "configuration": {"isEnabled": True, "type": {"displayName": kind}, "settings": {}}}

        reviewers = policy("queued", "Minimum number of reviewers")
        done = self.check(data, policy=[[policy("approved"), reviewers]])
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        self.assert_no(self.check(data, policy=[[reviewers]]), "no checks are reported")
        self.assert_no(self.check(data, policy=[[policy("rejected")]]), "did not pass (rejected)")
        self.assert_no(self.check(data, policy=[[policy("running", "Status")]]), "is not finished")
        self.assert_no(self.check(data, policy=[[policy("approved", isExpired=True)]]), "(expired)")
        self.assert_no(self.check(dict(data, isDraft=None), policy=[[policy("approved")]]), "draft")
        for kind in ("Construction", None):
            done = self.check(data, policy=[[policy("approved"), policy("rejected", kind)]])
            self.assert_no(done, "did not pass (rejected)")
        optional = policy("rejected", "Construction")
        optional["configuration"]["isBlocking"] = False
        done = self.check(data, policy=[[policy("approved"), optional, policy("rejected", "Required reviewers")]])
        self.assertEqual(done.returncode, 0, done.stdout)
        for reply in ({}, {"value": []}, "x", ["x"], [{"configuration": "x"}]):
            done = self.check(data, policy=[reply], args=("--allow-no-ci",))
            self.assertEqual(done.returncode, 2, "%r %s%s" % (reply, done.stdout, done.stderr))
        done = self.check([data], policy=[[]])
        self.assertEqual(done.returncode, 2, done.stdout + done.stderr)
        url = "https://dev.azure.com/org/project/_git/repo/pullrequest/5"
        self.assertEqual(self.check(data, pr=url, policy=[[policy("approved")]]).returncode, 0)
        self.assertIn("az repos pr policy list --id 5", (self.tools / "calls").read_text())


if __name__ == "__main__":
    unittest.main()
