#!/usr/bin/env python3
"""Helper for an experiment loop: branch guard, metric run, keep/discard, log.

Derived from autoresearch_helper.py in Factory-AI/factory-plugins
(https://github.com/Factory-AI/factory-plugins, plugins/autoresearch, MIT License,
Copyright Factory). The JSONL log and the MAD confidence score follow that helper.
The branch guard, the metric runner, and the revert command are new.

Standard library only. The loop never leaves its own branch:
`preflight` and `revert` refuse a protected branch, a dirty tree, or a commit that
is not a descendant of the commit where the session started.

Usage:
    experiment_loop.py preflight
    experiment_loop.py init --log FILE --name NAME --metric-name NAME [--direction lower|higher] [--unit U]
    experiment_loop.py measure --metric-name NAME [--runs N] [--timeout S] -- COMMAND [ARG...]
    experiment_loop.py evaluate --log FILE --metric VALUE
    experiment_loop.py log --log FILE --metric VALUE --status keep|discard|crash|checks_failed --description TEXT [--commit SHA] [--note JSON]
    experiment_loop.py revert --log FILE --to SHA
    experiment_loop.py status --log FILE
"""

import argparse
import json
import re
import statistics
import subprocess
import sys
import time
from pathlib import Path

PROTECTED = {"main", "master", "trunk", "develop", "dev", "production", "prod", "release"}
PREFIX = "experiment/"
STATUSES = ("keep", "discard", "crash", "checks_failed")
METRIC_LINE = r"^METRIC\s+{name}=(-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)\s*$"


def git(*args, check=True):
    result = subprocess.run(["git", *args], capture_output=True, text=True, check=False)
    if check and result.returncode:
        raise SystemExit("error: git " + " ".join(args) + ": " + result.stderr.strip())
    return result.stdout.strip() if result.returncode == 0 else None


def default_branch():
    ref = git("symbolic-ref", "--short", "refs/remotes/origin/HEAD", check=False)
    return ref.split("/", 1)[1] if ref and "/" in ref else None


def guard_branch():
    """Return the current branch name, or exit if the loop must not run on it."""
    branch = git("symbolic-ref", "--short", "-q", "HEAD", check=False)
    if not branch:
        raise SystemExit("refused: HEAD is detached. Create a branch named " + PREFIX + "<goal> first.")
    protected = PROTECTED | {default_branch() or ""}
    if branch.split("/")[0] in protected or branch in protected:
        raise SystemExit(f"refused: '{branch}' is a protected branch. The loop never runs on it.")
    if not branch.startswith(PREFIX):
        raise SystemExit(f"refused: branch '{branch}' does not start with '{PREFIX}'. Create a dedicated experiment branch.")
    return branch


def guard_clean():
    if git("status", "--porcelain", "--untracked-files=normal"):
        raise SystemExit("refused: the working tree has uncommitted changes. Commit or stash them first.")


def read_log(path):
    config, rows = None, []
    if Path(path).exists():
        for line in Path(path).read_text().splitlines():
            if not line.strip():
                continue
            try:
                entry = json.loads(line)
            except ValueError:
                continue
            if entry.get("type") == "config":
                config = entry
            else:
                rows.append(entry)
    return config, rows


def require_config(path):
    config, rows = read_log(path)
    if config is None:
        raise SystemExit("error: no config in " + path + ". Run init first.")
    return config, rows


def better(value, other, direction):
    return value < other if direction == "lower" else value > other


def best_kept(rows, direction):
    kept = [r["metric"] for r in rows if r["status"] == "keep"]
    if not kept:
        return None
    return min(kept) if direction == "lower" else max(kept)


def confidence(rows, direction):
    """Best improvement over the baseline, divided by the median absolute deviation."""
    values = [r["metric"] for r in rows if r["status"] in ("keep", "discard")]
    if len(values) < 3 or not rows:
        return None
    median = statistics.median(values)
    mad = statistics.median(abs(v - median) for v in values)
    best = best_kept(rows, direction)
    if mad == 0 or best is None or best == rows[0]["metric"]:
        return None
    return round(abs(best - rows[0]["metric"]) / mad, 2)


def label(score):
    return "likely real" if score >= 2 else "marginal" if score >= 1 else "within noise"


def cmd_preflight(_):
    branch = guard_branch()
    guard_clean()
    print(f"ok: on '{branch}' at {git('rev-parse', '--short', 'HEAD')} with a clean working tree")


def cmd_init(args):
    branch = guard_branch()
    guard_clean()
    config = {"type": "config", "name": args.name, "metricName": args.metric_name, "unit": args.unit,
              "direction": args.direction, "branch": branch, "startCommit": git("rev-parse", "HEAD")}
    path = Path(args.log)
    if path.exists():
        raise SystemExit("error: " + args.log + " exists. Resume with status, or choose a new session name.")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(config) + "\n")
    print(f"initialized '{args.name}': {args.metric_name}, {args.direction} is better, start {config['startCommit'][:7]}")


def cmd_measure(args):
    command = args.metric_command[1:] if args.metric_command[:1] == ["--"] else args.metric_command
    if not command:
        raise SystemExit("error: give the metric command after --")
    pattern = re.compile(METRIC_LINE.format(name=re.escape(args.metric_name)), re.M)
    values = []
    for _ in range(args.runs):
        try:
            result = subprocess.run(command, capture_output=True, text=True, timeout=args.timeout, check=False)
        except subprocess.TimeoutExpired:
            print(f"crash: timed out after {args.timeout}s", file=sys.stderr)
            return 2
        if result.returncode:
            print("crash: command exited " + str(result.returncode) + "\n" + (result.stderr or result.stdout)[-800:], file=sys.stderr)
            return 2
        found = pattern.findall(result.stdout)
        if not found:
            print(f"crash: no 'METRIC {args.metric_name}=<number>' line in the output", file=sys.stderr)
            return 2
        values.append(float(found[-1]))
    value = statistics.median(values)
    print(f"{value:g}")
    if args.runs > 1:
        print(f"runs: {', '.join(f'{v:g}' for v in values)}", file=sys.stderr)
    return 0


def cmd_evaluate(args):
    config, rows = require_config(args.log)
    direction = config["direction"]
    best = best_kept(rows, direction)
    base = best if best is not None else (rows[0]["metric"] if rows else None)
    if base is None:
        print("DECISION: keep (no baseline yet; this run is the baseline)")
        return
    improved = better(args.metric, base, direction)
    delta = args.metric - base
    pct = f"{delta / base * 100:+.1f}%" if base else "n/a"
    print("DECISION: " + ("keep" if improved else "discard"))
    print(f"  metric {args.metric:g} vs {'best kept' if best is not None else 'baseline'} {base:g} ({delta:+.4g}, {pct}); {direction} is better")
    score = confidence(rows + [{"metric": args.metric, "status": "keep"}], direction)
    if score is not None:
        print(f"  confidence {score}x ({label(score)})")
        if improved and score < 1:
            print("  warning: the gain is within noise. Run the experiment again before you keep it.")


def cmd_log(args):
    config, rows = require_config(args.log)
    note = None
    if args.note:
        try:
            note = json.loads(args.note)
        except ValueError:
            raise SystemExit("error: --note must be a JSON object")
    commit = args.commit or git("rev-parse", "--short=7", "HEAD")
    entry = {"run": len(rows) + 1, "commit": commit, "metric": args.metric, "status": args.status,
             "description": args.description, "timestamp": int(time.time()), "note": note}
    entry["confidence"] = confidence(rows + [entry], config["direction"])
    with open(args.log, "a") as handle:
        handle.write(json.dumps(entry) + "\n")
    print(f"logged #{entry['run']}: {args.status}, {config['metricName']}={args.metric:g}"
          + (f", confidence {entry['confidence']}x ({label(entry['confidence'])})" if entry["confidence"] is not None else ""))


def cmd_revert(args):
    config, _ = require_config(args.log)
    guard_branch()
    if git("symbolic-ref", "--short", "HEAD") != config["branch"]:
        raise SystemExit("refused: HEAD is not on the session branch '" + config["branch"] + "'")
    target = git("rev-parse", "--verify", args.to + "^{commit}")
    ancestors = subprocess.run(["git", "merge-base", "--is-ancestor", config["startCommit"], target], check=False).returncode == 0
    on_branch = subprocess.run(["git", "merge-base", "--is-ancestor", target, "HEAD"], check=False).returncode == 0
    if not (ancestors and on_branch):
        raise SystemExit("refused: --to must be a commit between the session start and HEAD")
    git("reset", "--hard", target)
    git("clean", "-fd")
    print("reverted to " + target[:7])


def cmd_status(args):
    config, rows = require_config(args.log)
    direction = config["direction"]
    score = confidence(rows, direction)
    best = best_kept(rows, direction)
    base = rows[0]["metric"] if rows else None
    print(json.dumps({
        "name": config["name"], "branch": config["branch"], "startCommit": config["startCommit"][:7],
        "metric": config["metricName"], "direction": direction, "runs": len(rows),
        "kept": sum(r["status"] == "keep" for r in rows), "baseline": base, "bestKept": best,
        "changePercent": round((best - base) / base * 100, 2) if best is not None and base else None,
        "confidence": score,
    }, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="action", required=True)
    sub.add_parser("preflight")
    p = sub.add_parser("init")
    p.add_argument("--log", required=True)
    p.add_argument("--name", required=True)
    p.add_argument("--metric-name", required=True)
    p.add_argument("--unit", default="")
    p.add_argument("--direction", choices=["lower", "higher"], default="lower")
    p = sub.add_parser("measure")
    p.add_argument("--metric-name", required=True)
    p.add_argument("--runs", type=int, default=1)
    p.add_argument("--timeout", type=int, default=600)
    p.add_argument("metric_command", nargs=argparse.REMAINDER)
    p = sub.add_parser("evaluate")
    p.add_argument("--log", required=True)
    p.add_argument("--metric", required=True, type=float)
    p = sub.add_parser("log")
    p.add_argument("--log", required=True)
    p.add_argument("--metric", required=True, type=float)
    p.add_argument("--status", required=True, choices=STATUSES)
    p.add_argument("--description", required=True)
    p.add_argument("--commit")
    p.add_argument("--note")
    p = sub.add_parser("revert")
    p.add_argument("--log", required=True)
    p.add_argument("--to", required=True)
    p = sub.add_parser("status")
    p.add_argument("--log", required=True)
    args = parser.parse_args()
    handler = {"preflight": cmd_preflight, "init": cmd_init, "measure": cmd_measure, "evaluate": cmd_evaluate,
               "log": cmd_log, "revert": cmd_revert, "status": cmd_status}[args.action]
    return handler(args) or 0


if __name__ == "__main__":
    sys.exit(main())
