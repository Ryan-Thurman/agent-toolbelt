#!/usr/bin/env python3
"""Helper for an experiment loop: branch guard, metric run, keep/discard, log.

Derived from autoresearch_helper.py in Factory-AI/factory-plugins
(https://github.com/Factory-AI/factory-plugins, plugins/autoresearch, MIT License,
Copyright Factory). The JSONL log and the MAD confidence score follow that helper.
The branch guard, the metric runner, the noise band, the guard metrics, and the revert
command are new.

Standard library only. The loop never leaves its own branch:
`preflight` and `revert` refuse a protected branch, a dirty tree, or a commit that
is not a descendant of the commit where the session started.

Usage:
    experiment_loop.py preflight
    experiment_loop.py init --log FILE --name NAME --metric-name NAME [--direction lower|higher] [--unit U]
                             [--guard NAME:lower|higher ...] [--max-failures N]
    experiment_loop.py baseline --log FILE [--runs N] [--timeout S] -- COMMAND [ARG...]
    experiment_loop.py measure --metric-name NAME [--guard NAME ...] [--runs N] [--timeout S] -- COMMAND [ARG...]
    experiment_loop.py evaluate --log FILE --metric VALUE [--guard NAME=VALUE ...]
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
import uuid
from decimal import Context, Decimal, Inexact, setcontext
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
    config, rows, band = None, [], None
    if Path(path).exists():
        for line in Path(path).read_text().splitlines():
            if not line.strip():
                continue
            try:
                entry = json.loads(line, parse_float=Decimal, parse_constant=Decimal)
            except ValueError:
                continue
            if entry.get("type") == "config":
                config = entry
            elif entry.get("type") == "band":
                band = entry
            else:
                rows.append(entry)
    return config, rows, band


def require_config(path):
    config, rows, band = read_log(path)
    if config is None:
        raise SystemExit("error: no config in " + path + ". Run init first.")
    return config, rows, band


def number(text):
    """A metric keeps all digits of its text, from the METRIC line through the log to the decision."""
    try:
        return Decimal(text)
    except ArithmeticError:
        raise ValueError(text) from None


def dump(value, **options):
    """JSON text. A Decimal becomes a number with all its digits."""
    mark = uuid.uuid4().hex
    text = json.dumps(value, default=lambda item: f"{mark}{item}{mark}", **options)
    return re.sub(f'"{mark}(.*?){mark}"', r"\1", text)


def spread_of(values):
    return max(values) - min(values)


def plain(value):
    """All digits, with no trailing zeros. No exponent, because argparse reads "-1e-07" as an option."""
    value = Decimal(value)
    if not value.is_finite():
        return str(value)
    value = value.normalize()
    return f"{value:f}" if abs(value.adjusted()) < 400 else str(value)


def better(value, other, direction):
    return value < other if direction == "lower" else value > other


def change(value, base, digits=None):
    """The change in percent, for information only, or None for a base of 0."""
    if not float(base):
        return None
    percent = (float(value) - float(base)) / float(base) * 100
    return percent if digits is None else round(percent, digits)


def best_kept(rows, direction):
    kept = [r["metric"] for r in rows if r["status"] == "keep"]
    if not kept:
        return None
    return min(kept) if direction == "lower" else max(kept)


def confidence(rows, direction):
    """Best improvement over the baseline, divided by the median absolute deviation."""
    values = [float(r["metric"]) for r in rows if r["status"] in ("keep", "discard")]
    if len(values) < 3 or not rows:
        return None
    median = statistics.median(values)
    mad = statistics.median(abs(v - median) for v in values)
    best = best_kept(rows, direction)
    if mad == 0 or best is None or best == rows[0]["metric"]:
        return None
    return round(abs(float(best) - float(rows[0]["metric"])) / mad, 2)


def label(score):
    return "likely real" if score >= 2 else "marginal" if score >= 1 else "within noise"


def failures_in_a_row(rows):
    count = 0
    for row in reversed(rows):
        if row["status"] == "keep":
            break
        count += 1
    return count


def stop_reached(config, rows):
    limit = config.get("maxFailures")
    return limit is not None and failures_in_a_row(rows) >= limit


def new_row(rows, direction, commit, metric, status, description, note=None):
    entry = {"run": len(rows) + 1, "commit": commit, "metric": metric, "status": status,
             "description": description, "timestamp": int(time.time()), "note": note}
    entry["confidence"] = confidence(rows + [entry], direction)
    return entry


def run_metric(args, names):
    """Run the metric command args.runs times. Return {name: values}, or None after a crash."""
    command = args.metric_command[1:] if args.metric_command[:1] == ["--"] else args.metric_command
    if not command:
        raise SystemExit("error: give the metric command after --")
    patterns = {name: re.compile(METRIC_LINE.format(name=re.escape(name)), re.M) for name in names}
    values = {name: [] for name in patterns}
    for _ in range(args.runs):
        try:
            result = subprocess.run(command, capture_output=True, text=True, timeout=args.timeout, check=False)
        except subprocess.TimeoutExpired:
            print(f"crash: timed out after {args.timeout}s", file=sys.stderr)
            return None
        if result.returncode:
            print("crash: command exited " + str(result.returncode) + "\n" + (result.stderr or result.stdout)[-800:], file=sys.stderr)
            return None
        for name, pattern in patterns.items():
            found = pattern.findall(result.stdout)
            if not found:
                print(f"crash: no 'METRIC {name}=<number>' line in the output", file=sys.stderr)
                return None
            values[name].append(number(found[-1]))
    return values


def cmd_preflight(_):
    branch = guard_branch()
    guard_clean()
    print(f"ok: on '{branch}' at {git('rev-parse', '--short', 'HEAD')} with a clean working tree")


def cmd_init(args):
    branch = guard_branch()
    guard_clean()
    config = {"type": "config", "name": args.name, "metricName": args.metric_name, "unit": args.unit,
              "direction": args.direction, "branch": branch, "startCommit": git("rev-parse", "HEAD")}
    guards = []
    for spec in args.guard:
        name, _, direction = spec.rpartition(":")
        if not name or direction not in ("lower", "higher"):
            raise SystemExit(f"error: --guard '{spec}' must be NAME:lower or NAME:higher")
        if name == args.metric_name or any(g["name"] == name for g in guards):
            raise SystemExit(f"error: guard '{name}' repeats the metric or another guard")
        guards.append({"name": name, "direction": direction})
    if args.max_failures < 1:
        raise SystemExit("error: --max-failures must be at least 1")
    config.update(guards=guards, maxFailures=args.max_failures)
    path = Path(args.log)
    if path.exists():
        raise SystemExit("error: " + args.log + " exists. Resume with status, or choose a new session name.")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(config) + "\n")
    print(f"initialized '{args.name}': {args.metric_name}, {args.direction} is better, start {config['startCommit'][:7]}")


def cmd_baseline(args):
    config, rows, band = require_config(args.log)
    guard_branch()
    guard_clean()
    if git("rev-parse", "HEAD") != config["startCommit"]:
        raise SystemExit("refused: HEAD is not the start commit of the session. The baseline needs the unchanged code.")
    if rows or band:
        raise SystemExit("refused: the log already has a round or a noise band. Choose a new session name.")
    if args.runs < 3:
        raise SystemExit("error: --runs must be at least 3")
    metric = config["metricName"]
    guards = [g["name"] for g in config.get("guards", [])]
    values = run_metric(args, [metric, *guards])
    if values is None:
        return 2
    stats = {name: {"values": series, "median": statistics.median(series), "band": spread_of(series)}
             for name, series in values.items()}
    main_stats = stats[metric]
    entry = {"type": "band", **main_stats, "guards": {name: stats[name] for name in guards}}
    row = new_row(rows, config["direction"], git("rev-parse", "--short=7", "HEAD"),
                  main_stats["median"], "keep", "baseline")
    with open(args.log, "a") as handle:
        handle.write(dump(entry) + "\n" + dump(row) + "\n")
    print(f"baseline: {metric}={plain(main_stats['median'])}, noise band {plain(main_stats['band'])} from {args.runs} runs")
    for name in guards:
        print(f"  guard {name}={plain(stats[name]['median'])}, noise band {plain(stats[name]['band'])}")


def cmd_measure(args):
    values = run_metric(args, [args.metric_name, *args.guard])
    if values is None:
        return 2
    series = values[args.metric_name]
    print(plain(statistics.median(series)))
    for name in args.guard:
        print(f"{name}={plain(statistics.median(values[name]))}")
    if args.runs > 1:
        print(f"runs: {', '.join(map(plain, series))}", file=sys.stderr)
    return 0


def guard_values(config, specs):
    """Parse NAME=VALUE pairs. Each stored guard needs exactly one."""
    names = [g["name"] for g in config.get("guards", [])]
    found = {}
    for spec in specs:
        name, _, text = spec.rpartition("=")
        if name not in names:
            raise SystemExit(f"error: --guard '{spec}' does not name a guard of this session")
        if name in found:
            raise SystemExit(f"error: guard '{name}' is given more than one time")
        try:
            found[name] = number(text)
        except ValueError:
            found[name] = Decimal("NaN")
        if not found[name].is_finite():
            raise SystemExit(f"error: guard '{name}' needs a finite number")
    missing = [name for name in names if name not in found]
    if missing:
        raise SystemExit("error: give --guard NAME=VALUE for: " + ", ".join(missing))
    return found


def worse_guards(config, band, found):
    """One text for each guard that is worse than its baseline by more than its band."""
    reasons = []
    for guard in config.get("guards", []):
        name = guard["name"]
        stored = band["guards"][name]
        loss = found[name] - stored["median"] if guard["direction"] == "lower" else stored["median"] - found[name]
        if loss > stored["band"]:
            reasons.append(f"guard {name} got worse: {plain(found[name])} vs baseline {plain(stored['median'])}, "
                           f"noise band {plain(stored['band'])}")
    return reasons


def cmd_evaluate(args):
    config, rows, band = require_config(args.log)
    found = guard_values(config, args.guard)
    if config.get("guards") and not band:
        raise SystemExit("error: the guards have no baseline values. Run baseline first.")
    direction = config["direction"]
    best = best_kept(rows, direction)
    base = best if best is not None else (rows[0]["metric"] if rows else None)
    if not band:
        print("note: this log has no noise band, so any gain counts")
    if base is None:
        print("DECISION: keep (no baseline yet; this run is the baseline)")
        return
    improved = not args.metric.is_nan() and better(args.metric, base, direction)
    decision = "keep" if improved else "discard"
    if band:
        if not args.metric.is_finite():
            raise SystemExit("error: --metric needs a finite number")
        gain = base - args.metric if direction == "lower" else args.metric - base
        reasons = worse_guards(config, band, found)
        if reasons:
            decision = "discard (" + "; ".join(reasons) + ")"
        elif improved and gain <= band["band"]:
            decision = "discard (inside the noise band)"
    delta = float(args.metric - base)
    percent = change(args.metric, base)
    print("DECISION: " + decision)
    print(f"  metric {plain(args.metric)} vs {'best kept' if best is not None else 'baseline'} {plain(base)} "
          f"({delta:+.4g}, {'n/a' if percent is None else f'{percent:+.1f}%'}); {direction} is better")
    if band:
        print(f"  noise band {plain(band['band'])}; a gain must be larger")
    score = confidence(rows + [{"metric": args.metric, "status": "keep"}], direction)
    if score is not None:
        print(f"  confidence {score}x ({label(score)})" + (", information only" if band else ""))
        if not band and improved and score < 1:
            print("  warning: the gain is within noise. Run the experiment again before you keep it.")


def cmd_log(args):
    config, rows, _ = require_config(args.log)
    note = None
    if args.note:
        try:
            note = json.loads(args.note)
        except ValueError:
            raise SystemExit("error: --note must be a JSON object")
    commit = args.commit or git("rev-parse", "--short=7", "HEAD")
    entry = new_row(rows, config["direction"], commit, args.metric, args.status, args.description, note)
    with open(args.log, "a") as handle:
        handle.write(dump(entry) + "\n")
    print(f"logged #{entry['run']}: {args.status}, {config['metricName']}={plain(args.metric)}"
          + (f", confidence {entry['confidence']}x ({label(entry['confidence'])})" if entry["confidence"] is not None else ""))
    if stop_reached(config, rows + [entry]):
        print(f"STOP: {failures_in_a_row(rows + [entry])} failures in a row")


def cmd_revert(args):
    config, _, _ = require_config(args.log)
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
    config, rows, _ = require_config(args.log)
    direction = config["direction"]
    score = confidence(rows, direction)
    best = best_kept(rows, direction)
    base = rows[0]["metric"] if rows else None
    print(dump({
        "name": config["name"], "branch": config["branch"], "startCommit": config["startCommit"][:7],
        "metric": config["metricName"], "direction": direction, "runs": len(rows),
        "kept": sum(r["status"] == "keep" for r in rows), "baseline": base, "bestKept": best,
        "changePercent": change(best, base, 2) if best is not None else None,
        "confidence": score,
        "failuresInARow": failures_in_a_row(rows), "stop": stop_reached(config, rows),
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
    p.add_argument("--guard", action="append", default=[], metavar="NAME:lower|higher")
    p.add_argument("--max-failures", type=int, default=5)
    p = sub.add_parser("baseline")
    p.add_argument("--log", required=True)
    p.add_argument("--runs", type=int, default=5)
    p.add_argument("--timeout", type=int, default=600)
    p.add_argument("metric_command", nargs=argparse.REMAINDER)
    p = sub.add_parser("measure")
    p.add_argument("--metric-name", required=True)
    p.add_argument("--guard", action="append", default=[], metavar="NAME")
    p.add_argument("--runs", type=int, default=1)
    p.add_argument("--timeout", type=int, default=600)
    p.add_argument("metric_command", nargs=argparse.REMAINDER)
    p = sub.add_parser("evaluate")
    p.add_argument("--log", required=True)
    p.add_argument("--metric", required=True, type=number)
    p.add_argument("--guard", action="append", default=[], metavar="NAME=VALUE")
    p = sub.add_parser("log")
    p.add_argument("--log", required=True)
    p.add_argument("--metric", required=True, type=number)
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
    handler = {"preflight": cmd_preflight, "init": cmd_init, "baseline": cmd_baseline, "measure": cmd_measure, "evaluate": cmd_evaluate,
               "log": cmd_log, "revert": cmd_revert, "status": cmd_status}[args.action]
    # An operation that would round a metric is an error, so no decision rests on a rounded number.
    exact = Context(prec=2000)
    exact.traps[Inexact] = True
    setcontext(exact)
    try:
        return handler(args) or 0
    except ArithmeticError:
        raise SystemExit("error: the metric values cannot be compared exactly (not a number, or too many digits)")


if __name__ == "__main__":
    sys.exit(main())
