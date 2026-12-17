#!/usr/bin/env python3
"""Record checks during a coding session and build a session evidence packet.

The packet holds mechanical facts only, so an independent reviewer can read it
in place of the implementer's own summary:

- which checks ran, their exit codes, and whether each ran on the reviewed tree
  or went stale because files changed after the run;
- which claimed checks ran, passed, went stale, or never ran;
- which files the session wrote compared with the files in the PR diff;
- which evidence sources are present, partial, missing, or inconclusive.

Usage:
  evidence-packet.py record [--log PATH] -- <command> [args...]
  evidence-packet.py build --base REF --head REF [--log PATH] [--claims PATH]
                           [--written PATH] [--format json|markdown] [--out PATH]

`record` runs the command with its normal output, appends one JSON line to the
log, and exits with the command's exit code. It stores the Git tree of the
working tree as it was when the command started (tracked and untracked files,
ignored files excluded). `build` compares each recorded tree with the head
commit's tree. The same inputs always give the same packet: it has no build
time and sorts every list.
"""

import argparse
import datetime
import json
import os
import shlex
import subprocess
import sys
import tempfile
from pathlib import Path

SCHEMA = "atb-session-evidence/1"
DEFAULT_LOG = ".atb-work/evidence/checks.jsonl"
SCRATCH_DIR = ".atb-work"


def git(repo, *args, env=None, check=True):
    result = subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True, env=env, check=False)
    if check and result.returncode != 0:
        raise SystemExit(f"evidence-packet: git {' '.join(args)} failed: {result.stderr.strip()}")
    return result


def repo_root(start):
    result = git(start, "rev-parse", "--show-toplevel", check=False)
    if result.returncode != 0:
        raise SystemExit("evidence-packet: run this inside a Git repository or pass --repo")
    return Path(result.stdout.strip())


def lines(text):
    return sorted({line for line in text.splitlines() if line})


def excluded_paths(repo, log_path):
    paths = [SCRATCH_DIR]
    try:
        rel = log_path.resolve().relative_to(repo.resolve()).as_posix()
    except ValueError:
        rel = None
    if rel and not rel.startswith(SCRATCH_DIR + "/"):
        paths.append(rel)
    return paths


def worktree_tree(repo, log_path):
    """Return the Git tree id of the working tree without touching the real index."""
    with tempfile.TemporaryDirectory(prefix="atb-evidence-") as temp:
        env = dict(os.environ, GIT_INDEX_FILE=str(Path(temp) / "index"))
        if git(repo, "rev-parse", "--verify", "-q", "HEAD", check=False).returncode == 0:
            git(repo, "read-tree", "HEAD", env=env)
        pathspec = ["."] + [f":(exclude){path}" for path in excluded_paths(repo, log_path)]
        git(repo, "add", "-A", "--", *pathspec, env=env)
        return git(repo, "write-tree", env=env).stdout.strip()


def now():
    return datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def command_text(argv):
    return shlex.join(argv)


def normalize(command):
    return " ".join(command.split())


def record(args):
    repo = repo_root(Path(args.repo or "."))
    log_path = Path(args.log) if args.log else repo / DEFAULT_LOG
    if not log_path.is_absolute():
        log_path = repo / log_path
    argv = args.command[1:] if args.command[:1] == ["--"] else args.command
    if not argv:
        raise SystemExit("evidence-packet: record needs a command after --")

    head = git(repo, "rev-parse", "--verify", "-q", "HEAD", check=False).stdout.strip() or None
    tree = worktree_tree(repo, log_path)
    started = now()
    try:
        exit_code = subprocess.run(argv, check=False).returncode
    except FileNotFoundError:
        print(f"evidence-packet: command not found: {argv[0]}", file=sys.stderr)
        exit_code = 127
    except PermissionError:
        print(f"evidence-packet: command is not executable: {argv[0]}", file=sys.stderr)
        exit_code = 126
    tree_after = worktree_tree(repo, log_path)

    entry = {
        "command": command_text(argv),
        "exit_code": exit_code,
        "finished_at": now(),
        "head_commit": head,
        "started_at": started,
        "tree": tree,
    }
    if tree_after != tree:
        entry["tree_after"] = tree_after
    log_path.parent.mkdir(parents=True, exist_ok=True)
    scratch_ignore = repo / SCRATCH_DIR / ".gitignore"
    if (repo / SCRATCH_DIR).is_dir() and not scratch_ignore.exists():
        scratch_ignore.write_text("*\n", encoding="utf-8")
    with log_path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(entry, sort_keys=True) + "\n")
    return exit_code


def read_log(log_path):
    entries, invalid = [], 0
    if not log_path.is_file():
        return None, 0
    for line in log_path.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        try:
            entry = json.loads(line)
        except json.JSONDecodeError:
            invalid += 1
            continue
        if not isinstance(entry, dict) or not isinstance(entry.get("command"), str) \
                or not isinstance(entry.get("exit_code"), int) or not isinstance(entry.get("tree"), str):
            invalid += 1
            continue
        entries.append(entry)
    return entries, invalid


def read_list(path):
    if path is None:
        return None
    items = []
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            items.append(line)
    return items


def changed_since(repo, tree, head_tree):
    result = git(repo, "diff", "--name-only", tree, head_tree, check=False)
    if result.returncode != 0:
        return None
    return lines(result.stdout)


def check_facts(repo, entries, head_tree):
    latest, runs = {}, {}
    for entry in entries:
        key = normalize(entry["command"])
        latest[key] = entry
        runs[key] = runs.get(key, 0) + 1
    checks = []
    for key in sorted(latest):
        entry = latest[key]
        fact = {
            "command": entry["command"],
            "exit_code": entry["exit_code"],
            "result": "passed" if entry["exit_code"] == 0 else "failed",
            "runs": runs[key],
            "started_at": entry.get("started_at"),
            "tree": entry["tree"],
        }
        if entry["tree"] == head_tree:
            fact["freshness"] = "current"
        else:
            changed = changed_since(repo, entry["tree"], head_tree)
            if changed is None:
                fact["freshness"] = "unknown"
            else:
                fact["freshness"] = "stale"
                fact["changed_since_run"] = changed
        if "tree_after" in entry:
            fact["changed_working_tree"] = True
        checks.append(fact)
    return checks


def claim_facts(claims, checks):
    by_command = {normalize(check["command"]): check for check in checks}
    facts = []
    for claim in sorted(set(claims)):
        check = by_command.get(normalize(claim))
        if check is None:
            status = "not-run"
        elif check["freshness"] != "current":
            status = "stale" if check["result"] == "passed" else "stale-failed"
        else:
            status = "current-pass" if check["result"] == "passed" else "current-fail"
        facts.append({"claim": claim, "status": status})
    return facts


def build(args):
    repo = repo_root(Path(args.repo or "."))
    log_path = Path(args.log) if args.log else repo / DEFAULT_LOG
    if not log_path.is_absolute():
        log_path = repo / log_path

    head = git(repo, "rev-parse", "--verify", f"{args.head}^{{commit}}").stdout.strip()
    base = git(repo, "rev-parse", "--verify", f"{args.base}^{{commit}}").stdout.strip()
    head_tree = git(repo, "rev-parse", f"{head}^{{tree}}").stdout.strip()
    merge_base = git(repo, "merge-base", base, head).stdout.strip()
    pr_files = lines(git(repo, "diff", "--name-only", merge_base, head).stdout)

    gaps = []
    entries, invalid = read_log(log_path)
    if entries is None:
        entries = []
        gaps.append({"source": "check-log", "state": "missing", "detail": "no check log; no recorded checks"})
    checks = check_facts(repo, entries, head_tree)
    if entries or invalid:
        current = [c for c in checks if c["freshness"] == "current"]
        if invalid:
            gaps.append({"source": "check-log", "state": "partial", "detail": f"{invalid} unreadable log line(s) skipped"})
        if not current:
            gaps.append({"source": "check-log", "state": "partial", "detail": "no recorded check ran on the head tree"})
        if not invalid and current:
            gaps.append({"source": "check-log", "state": "present", "detail": f"{len(checks)} command(s), {len(current)} current"})
    elif log_path.is_file():
        gaps.append({"source": "check-log", "state": "missing", "detail": "check log is empty"})

    claims = read_list(args.claims)
    if claims is None:
        gaps.append({"source": "claims", "state": "missing", "detail": "no claims file; claims not compared"})
        claim_list = None
    else:
        claim_list = claim_facts(claims, checks)
        gaps.append({"source": "claims", "state": "present", "detail": f"{len(claim_list)} claim(s)"})

    written = read_list(args.written)
    files = {"pr_files": pr_files}
    if written is None:
        gaps.append({"source": "written-files", "state": "missing", "detail": "no written-files list; write set not compared"})
    else:
        written_set, pr_set = set(written), set(pr_files)
        files["written_not_in_pr"] = sorted(written_set - pr_set)
        files["in_pr_not_written"] = sorted(pr_set - written_set)
        gaps.append({"source": "written-files", "state": "present", "detail": f"{len(written_set)} path(s)"})

    checked_out = git(repo, "rev-parse", "--verify", "-q", "HEAD", check=False).stdout.strip()
    if checked_out == head:
        status = git(repo, "status", "--porcelain=v1", "-z", "--untracked-files=all", "--", ".",
                     *[f":(exclude){p}" for p in excluded_paths(repo, log_path)]).stdout
        files["uncommitted"] = porcelain_paths(status)
        gaps.append({"source": "working-tree", "state": "present", "detail": "head is checked out"})
    else:
        gaps.append({"source": "working-tree", "state": "inconclusive",
                     "detail": "head is not checked out; uncommitted files not listed"})

    packet = {
        "schema": SCHEMA,
        "revision": {"base": base, "head": head, "head_tree": head_tree, "merge_base": merge_base},
        "checks": checks,
        "files": files,
        "capture_gaps": sorted(gaps, key=lambda g: (g["source"], g["state"], g["detail"])),
    }
    if claim_list is not None:
        packet["claims"] = claim_list
    return packet


def porcelain_paths(status):
    """Return the paths in `git status --porcelain=v1 -z` output; a rename keeps both paths."""
    fields, paths, index = status.split("\0"), set(), 0
    while index < len(fields):
        field = fields[index]
        index += 1
        if len(field) < 4:
            continue
        paths.add(field[3:])
        if field[0] in "RC":
            if index < len(fields) and fields[index]:
                paths.add(fields[index])
            index += 1
    return sorted(paths)


def cell(value):
    return str(value).replace("|", "\\|").replace("\n", " ")


def render_markdown(packet):
    rev = packet["revision"]
    out = ["# Session evidence packet", "",
           f"Schema: `{packet['schema']}`. Mechanical facts only. A check is evidence only when it is passed and current.", "",
           f"- Base: `{rev['base']}`", f"- Head: `{rev['head']}`", f"- Head tree: `{rev['head_tree']}`",
           f"- Merge base: `{rev['merge_base']}`", "", "## Checks", ""]
    if packet["checks"]:
        out += ["| Command | Exit | Result | Freshness | Runs | Changed since run |", "|---|---|---|---|---|---|"]
        for c in packet["checks"]:
            changed = ", ".join(c.get("changed_since_run", [])) or "-"
            out.append(f"| `{cell(c['command'])}` | {c['exit_code']} | {c['result']} | {c['freshness']} | {c['runs']} | {cell(changed)} |")
    else:
        out.append("No recorded checks.")
    if "claims" in packet:
        out += ["", "## Claims compared with runs", "", "| Claim | Status |", "|---|---|"]
        out += [f"| `{cell(c['claim'])}` | {c['status']} |" for c in packet["claims"]]
    files = packet["files"]
    out += ["", "## Files", ""]
    for key, label in (("pr_files", "PR files"), ("written_not_in_pr", "Written but not in the PR"),
                       ("in_pr_not_written", "In the PR but not written in this session"),
                       ("uncommitted", "Uncommitted in the working tree")):
        if key in files:
            out.append(f"- {label} ({len(files[key])}): " + (", ".join(f"`{p}`" for p in files[key]) or "none"))
    out += ["", "## Capture gaps", "", "| Source | State | Detail |", "|---|---|---|"]
    out += [f"| {g['source']} | {g['state']} | {cell(g['detail'])} |" for g in packet["capture_gaps"]]
    return "\n".join(out) + "\n"


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="action", required=True)

    rec = sub.add_parser("record", help="run a check and append its result to the check log")
    rec.add_argument("--repo", help="repository folder (default: current folder)")
    rec.add_argument("--log", help=f"check log path (default: <repo>/{DEFAULT_LOG})")
    rec.add_argument("command", nargs=argparse.REMAINDER, help="-- then the command to run")

    bld = sub.add_parser("build", help="build the evidence packet for base..head")
    bld.add_argument("--repo", help="repository folder (default: current folder)")
    bld.add_argument("--log", help=f"check log path (default: <repo>/{DEFAULT_LOG})")
    bld.add_argument("--base", required=True, help="base branch or commit of the PR")
    bld.add_argument("--head", required=True, help="head commit under review")
    bld.add_argument("--claims", help="file with one claimed check command per line")
    bld.add_argument("--written", help="file with one repo-relative path the session wrote per line")
    bld.add_argument("--format", choices=("json", "markdown"), default="json")
    bld.add_argument("--out", help="write the packet to this file (default: standard output)")

    args = parser.parse_args(argv)
    if args.action == "record":
        return record(args)
    packet = build(args)
    text = json.dumps(packet, indent=2, sort_keys=True) + "\n" if args.format == "json" else render_markdown(packet)
    if args.out:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text(text, encoding="utf-8")
    else:
        sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
