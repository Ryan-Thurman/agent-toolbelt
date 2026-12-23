#!/usr/bin/env python3
"""Check the facts that an agent merge depends on. It reads only and never merges.

It cannot know that a review happened. The caller owns the review rule in
references/merge.md and passes the SHA that the review read.

  merge-check.py <pr-number-or-url> <reviewed-sha> [--provider github|azure]
                 [--wait SECONDS] [--interval SECONDS] [--allow-no-ci]

Exit 0: the PR head, the local tree, and the CI checks all agree with the SHA.
Exit 1: a condition failed. Each one is printed on a "NO:" line.
Exit 2: the script could not run the check (usage, host, or CLI error).
"""
import argparse
import json
import os
import re
import subprocess
import sys
import time

# An inherited GIT_DIR would point git at another repository. Git names the variables that do that.
for name in subprocess.run(["git", "rev-parse", "--local-env-vars"], capture_output=True, text=True).stdout.split():
    os.unsetenv(name)

LAG_READS = 3  # The host can report the old head for a few seconds after a push.


class CheckError(Exception):
    """The check could not run."""


def run(*command):
    try:
        done = subprocess.run(command, capture_output=True, text=True, timeout=120)
    except (OSError, subprocess.TimeoutExpired) as error:
        raise CheckError("cannot run %s: %s" % (command[0], error))
    if done.returncode:
        raise CheckError("%s failed: %s" % (" ".join(command[:4]), done.stderr.strip()))
    return done.stdout.strip()


def host_json(*command):
    try:
        return json.loads(run(*command))
    except ValueError:
        raise CheckError("%s did not print JSON" % " ".join(command[:4]))


def detect(pr, given):
    if given:
        return given
    url = pr if "://" in pr else run("git", "remote", "get-url", "origin")
    if "github.com" in url:
        return "github"
    if "dev.azure.com" in url or "visualstudio.com" in url:
        return "azure"
    raise CheckError("unknown host, so do not auto-merge. Give --provider if the host is GitHub or Azure Repos")


def read_github(pr):
    data = host_json("gh", "pr", "view", pr, "--json",
                     "headRefOid,headRefName,state,isDraft,statusCheckRollup")
    rollup = data.get("statusCheckRollup") or []
    checks = []
    for item in rollup:
        label = item.get("name") or item.get("context") or "unnamed check"
        if item.get("__typename") == "StatusContext":
            value = item.get("state")
        else:
            value = item.get("conclusion") if item.get("status") == "COMPLETED" else "PENDING"
        # A cancelled run does not count when a later run of the same job replaced it.
        if value == "CANCELLED" and any(
                other.get("name") == item.get("name")
                and other.get("workflowName") == item.get("workflowName")
                and (other.get("startedAt") or "") > (item.get("startedAt") or "")
                for other in rollup):
            continue
        kind = {"SUCCESS": "pass", "SKIPPED": "skip", "NEUTRAL": "skip",
                "PENDING": "pending", "EXPECTED": "pending"}.get(value, "fail")
        checks.append((label, kind, value))
    return {"head": data.get("headRefOid"), "branch": data.get("headRefName"),
            "open": data.get("state") == "OPEN", "state": data.get("state"),
            "draft": data.get("isDraft"), "checks": checks}


def read_azure(pr):
    found = re.search(r"(?:pullrequest/|^)(\d+)(?:\D*)$", pr)
    if not found:
        raise CheckError("give the Azure Repos PR id or URL")
    number = found.group(1)
    data = host_json("az", "repos", "pr", "show", "--id", number, "-o", "json")
    checks = []
    for item in host_json("az", "repos", "pr", "policy", "list", "--id", number, "-o", "json"):
        config = item.get("configuration") or {}
        kind_name = (config.get("type") or {}).get("displayName")
        if kind_name not in ("Build", "Status") or config.get("isEnabled") is False:
            continue  # Reviewer and comment policies are not CI.
        settings = config.get("settings") or {}
        label = settings.get("displayName") or settings.get("statusName") or kind_name
        value = item.get("status")
        kind = {"approved": "pass", "notApplicable": "skip",
                "queued": "pending", "running": "pending"}.get(value, "fail")
        if kind == "pass" and (item.get("context") or {}).get("isExpired"):
            kind, value = "fail", "expired"
        checks.append((label, kind, value))
    return {"head": (data.get("lastMergeSourceCommit") or {}).get("commitId"),
            "branch": re.sub(r"^refs/heads/", "", data.get("sourceRefName") or ""),
            "open": data.get("status") == "active", "state": data.get("status"),
            "draft": data.get("isDraft"), "checks": checks}


def read_until_settled(read, args):
    """Re-read for host lag, for --wait, and once more after a first clean read."""
    deadline = time.monotonic() + args.wait
    lag_reads, confirmed = 0, False
    while True:
        snap = read(args.pr)
        if snap["head"] != args.sha and lag_reads < LAG_READS:
            lag_reads += 1
        else:
            kinds = [kind for _, kind, _ in snap["checks"]]
            missing = not kinds and not args.allow_no_ci
            unfinished = missing or "pending" in kinds
            if unfinished and "fail" not in kinds and time.monotonic() < deadline:
                pass
            elif confirmed or unfinished or "fail" in kinds or snap["head"] != args.sha:
                return snap
            else:
                confirmed = True  # A second workflow can register late.
        time.sleep(args.interval)


def local_problems(sha, branch):
    if run("git", "status", "--porcelain", "--untracked-files=normal"):
        yield "the local tree is not clean. No review read the uncommitted changes"
    current = run("git", "rev-parse", "--abbrev-ref", "HEAD")
    if current != branch:
        yield "the current branch is '%s', not the PR head branch '%s'" % (current, branch)
    head = run("git", "rev-parse", "HEAD")
    if head != sha:
        yield "local HEAD %s is not the reviewed SHA" % head


def problems(snap, args):
    if snap["head"] != args.sha:
        yield "the PR head %s is not the reviewed SHA. Review the new head" % snap["head"]
    if not snap["open"]:
        yield "the PR is not open (state: %s)" % snap["state"]
    if snap["draft"]:
        yield "the PR is a draft"
    yield from local_problems(args.sha, snap["branch"])
    if not snap["checks"]:
        if not args.allow_no_ci:
            yield ("no checks are reported for this PR. This is not a pass, because a host can report none "
                   "directly after a push. Use --wait SECONDS, or --allow-no-ci if the repository has no CI")
        return
    for label, kind, value in snap["checks"]:
        if kind == "pending":
            yield "check '%s' is not finished (%s)" % (label, value)
        elif kind == "fail":
            yield "check '%s' did not pass (%s)" % (label, value)
    if all(kind == "skip" for _, kind, _ in snap["checks"]):
        yield "all checks were skipped, so no check passed on this commit"


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("pr")
    parser.add_argument("sha", help="the full SHA that the review read")
    parser.add_argument("--provider", choices=("github", "azure"))
    parser.add_argument("--wait", type=int, default=0, help="seconds to wait for checks (at most 3600)")
    parser.add_argument("--interval", type=float, default=5, help="seconds between reads")
    parser.add_argument("--allow-no-ci", action="store_true", help="the repository has no CI")
    args = parser.parse_args()
    args.sha = args.sha.lower()
    if not re.fullmatch(r"[0-9a-f]{40}|[0-9a-f]{64}", args.sha):
        parser.error("give the full reviewed SHA")
    if not 0 <= args.wait <= 3600 or not 0 <= args.interval <= 60:
        parser.error("--wait is 0 to 3600 and --interval is 0 to 60")
    try:
        provider = detect(args.pr, args.provider)
        snap = read_until_settled(read_github if provider == "github" else read_azure, args)
        found = list(problems(snap, args))
    except CheckError as error:
        print("ERROR: %s" % error)
        return 2
    if args.allow_no_ci:
        print("NO-CI FLAG USED: --allow-no-ci. The host reported %d checks." % len(snap["checks"]))
    for problem in found:
        print("NO: %s" % problem)
    if found:
        return 1
    passed = sum(kind == "pass" for _, kind, _ in snap["checks"])
    print("OK: %s PR %s at %s, %d checks passed" % (provider, args.pr, args.sha, passed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
