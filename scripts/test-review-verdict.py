#!/usr/bin/env python3
"""Test skills/pr-review/scripts/review-verdict.py against posting.md."""

import json
from pathlib import Path
import re
import subprocess
import sys
import unittest

SKILL = Path(__file__).resolve().parents[1] / "skills/pr-review"
SCRIPT = SKILL / "scripts/review-verdict.py"
HEAD = "a" * 40
OTHER = "b" * 40
BOT = "github-actions[bot]"


def marker(sha=HEAD, tier="standard", verdict="approve"):
    field = "" if verdict is None else " verdict=%s" % verdict
    return "<!-- pr-review:head=%s tier=%s%s -->" % (sha, tier, field)


def review(**changes):
    value = {"id": 1, "user": {"login": BOT}, "state": "COMMENTED", "commit_id": HEAD,
             "submitted_at": "2026-01-01T00:00:00Z", "body": "Summary\n\n" + marker()}
    value.update(changes)
    return value


class ReviewVerdictTests(unittest.TestCase):
    def run_script(self, data, *args):
        args = args or ("--head", HEAD, "--authors", BOT)
        return subprocess.run([sys.executable, str(SCRIPT), *args], input=data.encode(), capture_output=True)

    def expect(self, data, status, reason, *args):
        done = self.run_script(data if isinstance(data, str) else json.dumps(data), *args)
        output = done.stdout.decode()
        colour = "green" if status == 0 else "red"
        self.assertEqual(done.returncode, status, output + done.stderr.decode())
        self.assertRegex(output, r"^review-verdict: %s reason=%s head=\S+ review=\S+ tier=\S+\n$" % (colour, reason))
        return output

    def test_approve(self):
        self.assertEqual(self.expect([review(id=7)], 0, "approve"),
                         "review-verdict: green reason=approve head=%s review=7 tier=standard\n" % HEAD)

    def test_no_record(self):
        self.expect([], 1, "no-record")

    def test_other_login(self):
        for login in ("someone", "GitHub-Actions[bot]"):
            self.expect([review(user={"login": login})], 1, "no-record")

    def test_other_commit(self):
        self.expect([review(commit_id=OTHER, body=marker(OTHER))], 1, "other-commit")

    def test_other_verdicts(self):
        for verdict in ("request-changes", "needs-discussion"):
            self.expect([review(body=marker(verdict=verdict))], 1, verdict)

    def test_no_verdict(self):
        self.expect([review(body=marker(verdict=None))], 1, "broken-record")

    def test_unknown_verdict_tier_or_marker_sha(self):
        for body in (marker(verdict="approved"), marker(tier="huge"), marker(OTHER), marker(HEAD[:7])):
            self.expect([review(body=body)], 1, "broken-record")

    def test_two_markers(self):
        self.expect([review(body=marker(verdict="request-changes") + "\n" + marker())], 1, "broken-record")

    def test_marker_not_at_the_end(self):
        self.expect([review(body=marker() + "\nMore text")], 1, "broken-record")
        self.expect([review(body=marker() + " \r\n\n")], 0, "approve")

    def test_other_commit_id(self):
        self.expect([review(commit_id=OTHER)], 1, "broken-record")

    def test_the_newest_review_decides(self):
        old = review(id=1)
        new = review(id=2, submitted_at="2026-01-02T00:00:00Z", body=marker(verdict="request-changes"))
        broken = review(id=3, submitted_at="2026-01-03T00:00:00Z", body=marker(verdict=None))
        same_time = review(id=4, body=marker(verdict="needs-discussion"))
        for order in (list, lambda items: list(reversed(items))):
            self.assertIn("review=2 ", self.expect(order([old, new]), 1, "request-changes"))
            self.expect(order([old, broken]), 1, "broken-record")
            self.expect(order([old, same_time]), 1, "needs-discussion")

    def test_review_that_cannot_be_ordered(self):
        for changes in ({"submitted_at": None}, {"id": "2"}):
            self.expect([review(), review(**changes)], 1, "broken-record")

    def test_pending_is_ignored(self):
        self.expect([review(state="PENDING")], 1, "no-record")

    def test_two_arrays(self):
        first = json.dumps([review(id=1, body=marker(verdict="request-changes"))])
        second = json.dumps([review(id=2, submitted_at="2026-01-02T00:00:00Z")])
        for separator in ("", "\n"):
            self.expect(first + separator + second, 0, "approve")

    def test_bad_input(self):
        for data in ("", " \n", "not json", '"text"', "{}", "[1]", "[] trailing", "[" * 100000):
            self.expect(data, 2, "bad-input")

    def test_usage_errors(self):
        for args in (("--authors", BOT), ("--head", HEAD[:7], "--authors", BOT),
                     ("--head", HEAD.upper(), "--authors", BOT), ("--head", HEAD, "--authors", ""),
                     ("--head", HEAD, "--authors", " , "), ("--help",), ("--hea", HEAD, "--authors", BOT)):
            self.expect("[]", 2, "bad-input", *args)

    def test_null_user_and_body(self):
        self.expect([review(user=None), review(body=None), review()], 0, "approve")

    def test_second_login(self):
        self.expect([review(user={"login": "poller"})], 0, "approve", "--head", HEAD, "--authors", BOT + ", poller")

    def test_documented_example_is_green(self):
        posting = (SKILL / "references/posting.md").read_text()
        found = re.search(r"<!-- pr-review:head=([0-9a-f]{40}) tier=[a-z]+ verdict=approve -->", posting)
        self.assertIsNotNone(found, "posting.md has no example marker line")
        sha = found.group(1)
        self.expect([review(commit_id=sha, body=found.group(0))], 0, "approve", "--head", sha, "--authors", BOT)


if __name__ == "__main__":
    unittest.main()
