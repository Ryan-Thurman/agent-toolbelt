#!/usr/bin/env python3
"""Find saved tools in folder libraries and count script uses for the toolsmith skill.

Usage:
    toolsmith.py find WORD [WORD...] [--root DIR]... [--json]
    toolsmith.py record --key KEY --task TASK [--eval REF] [--note TEXT] [--log FILE]
    toolsmith.py mark --key KEY (--saved TOOL | --promoted WHERE) [--log FILE]
    toolsmith.py status [--key KEY] [--days N] [--log FILE] [--json]

find      lists the tools whose manifest (tool.toml) matches every word. Exit 1 when none match.
          Roots: each --root, else the project library (.toolsmith/library at the top of the
          current Git work tree) and the personal library (TOOLSMITH_PERSONAL_LIBRARY, else
          $XDG_DATA_HOME/toolsmith/library, else ~/.local/share/toolsmith/library).
record    appends one use of the script that KEY names. TASK names the ticket, branch, or request.
          REF names the evidence that the output was correct: a test case or a check and its result.
mark      records that KEY is saved as a library tool, or promoted to a rule.
status    prints the verdict for each key: once, save, saved, promote, or promoted.

The log is JSON Lines at --log, else TOOLSMITH_LOG, else
$XDG_STATE_HOME/toolsmith/uses.jsonl (default ~/.local/state/toolsmith/uses.jsonl).
The log must not be inside a Git work tree, because it names tasks.

Promotion rule: at least 3 uses in the last N days (default 30), from at least 2 different
tasks, and each counted use has an eval reference. Uses without --eval do not count.
"""

import argparse
import datetime as dt
import json
import os
import re
import sys
from pathlib import Path

KEY_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
SAVE_USES = 2
PROMOTE_USES = 3
PROMOTE_TASKS = 2
DEFAULT_DAYS = 30


class ToolsmithError(Exception):
    pass


def now():
    override = os.environ.get("TOOLSMITH_NOW")
    if override:
        return parse_time(override)
    return dt.datetime.now(dt.timezone.utc)


def parse_time(text):
    value = dt.datetime.fromisoformat(text.replace("Z", "+00:00"))
    if value.tzinfo is None:
        value = value.replace(tzinfo=dt.timezone.utc)
    return value


def git_top(start):
    for folder in [start, *start.parents]:
        if (folder / ".git").exists():
            return folder
    return None


def default_log():
    if os.environ.get("TOOLSMITH_LOG"):
        return Path(os.environ["TOOLSMITH_LOG"]).expanduser()
    state = os.environ.get("XDG_STATE_HOME") or str(Path.home() / ".local" / "state")
    return Path(state).expanduser() / "toolsmith" / "uses.jsonl"


def log_path(arg):
    path = (Path(arg).expanduser() if arg else default_log()).resolve()
    top = git_top(path.parent)
    if top is not None:
        raise ToolsmithError(f"log {path} is inside the Git work tree {top}. Use a path outside Git.")
    return path


def check_key(key):
    if not KEY_RE.match(key):
        raise ToolsmithError(f"key {key!r} must be lowercase words joined by dashes, for example csv-dedupe")
    return key


def read_log(path):
    if not path.exists():
        return []
    rows = []
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            row = json.loads(line)
        except json.JSONDecodeError as error:
            raise ToolsmithError(f"{path}:{number}: not JSON: {error}") from error
        if not isinstance(row, dict) or "key" not in row or "event" not in row or "time" not in row:
            raise ToolsmithError(f"{path}:{number}: a row needs time, event, and key")
        rows.append(row)
    return rows


def append(path, row):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(row, sort_keys=True) + "\n")


def summarize(rows, key, days, at):
    since = at - dt.timedelta(days=days)
    uses = [r for r in rows if r["key"] == key and r["event"] == "use"]
    recent = [r for r in uses if parse_time(r["time"]) >= since]
    counted = [r for r in recent if r.get("eval")]
    tasks = sorted({r["task"] for r in counted})
    saved = [r["tool"] for r in rows if r["key"] == key and r["event"] == "saved"]
    promoted = [r["where"] for r in rows if r["key"] == key and r["event"] == "promoted"]
    if promoted:
        verdict = "promoted"
    elif not saved:
        verdict = "save" if len(uses) >= SAVE_USES else "once"
    elif len(counted) >= PROMOTE_USES and len(tasks) >= PROMOTE_TASKS:
        verdict = "promote"
    else:
        verdict = "saved"
    return {
        "key": key,
        "verdict": verdict,
        "uses": len(uses),
        "recent_uses": len(recent),
        "uses_with_eval": len(counted),
        "tasks_with_eval": tasks,
        "days": days,
        "tool": saved[-1] if saved else None,
        "promoted_to": promoted[-1] if promoted else None,
    }


def advice(summary):
    verdict = summary["verdict"]
    if verdict == "once":
        return "first use: keep the script until the task ends"
    if verdict == "save":
        return "second use: save the script as a library tool, then run mark --saved"
    if verdict == "saved":
        need_uses = max(PROMOTE_USES - summary["uses_with_eval"], 0)
        need_tasks = max(PROMOTE_TASKS - len(summary["tasks_with_eval"]), 0)
        return f"saved: promotion needs {need_uses} more use(s) with an eval and {need_tasks} more task(s)"
    if verdict == "promote":
        return "promotion rule met: propose a rule line, then run mark --promoted after approval"
    return f"promoted to {summary['promoted_to']}"


def print_summary(summary):
    tasks = ",".join(summary["tasks_with_eval"]) or "-"
    print(
        f"{summary['key']}\t{summary['verdict']}\tuses={summary['uses']}"
        f"\twith_eval_{summary['days']}d={summary['uses_with_eval']}\ttasks={tasks}"
        f"\ttool={summary['tool'] or '-'}\t{advice(summary)}"
    )


def cmd_record(args):
    path = log_path(args.log)
    if not args.task.strip():
        raise ToolsmithError("--task must name the ticket, branch, or request")
    row = {"time": now().isoformat(), "event": "use", "key": check_key(args.key), "task": args.task}
    if args.eval:
        row["eval"] = args.eval
    if args.note:
        row["note"] = args.note
    append(path, row)
    print_summary(summarize(read_log(path), args.key, args.days, now()))
    return 0


def cmd_mark(args):
    path = log_path(args.log)
    key = check_key(args.key)
    rows = read_log(path)
    if args.promoted:
        summary = summarize(rows, key, args.days, now())
        if summary["verdict"] != "promote":
            raise ToolsmithError(f"{key} does not meet the promotion rule: {advice(summary)}")
        row = {"time": now().isoformat(), "event": "promoted", "key": key, "where": args.promoted}
    else:
        if not any(r["key"] == key and r["event"] == "use" for r in rows):
            raise ToolsmithError(f"{key} has no recorded use. Record the uses first.")
        row = {"time": now().isoformat(), "event": "saved", "key": key, "tool": args.saved}
    append(path, row)
    print_summary(summarize(read_log(path), key, args.days, now()))
    return 0


def cmd_status(args):
    path = log_path(args.log)
    rows = read_log(path)
    keys = [check_key(args.key)] if args.key else sorted({r["key"] for r in rows})
    summaries = [summarize(rows, key, args.days, now()) for key in keys]
    if args.json:
        print(json.dumps(summaries, indent=2))
    else:
        if not summaries:
            print(f"no uses recorded in {path}")
        for summary in summaries:
            print_summary(summary)
    return 0


def default_roots():
    roots = []
    top = git_top(Path.cwd().resolve())
    if top is not None:
        roots.append(("project", top / ".toolsmith" / "library"))
    personal = os.environ.get("TOOLSMITH_PERSONAL_LIBRARY")
    if not personal:
        data = os.environ.get("XDG_DATA_HOME") or str(Path.home() / ".local" / "share")
        personal = str(Path(data) / "toolsmith" / "library")
    roots.append(("personal", Path(personal).expanduser()))
    return roots


def load_manifest(path):
    try:
        import tomllib
    except ModuleNotFoundError as error:
        raise ToolsmithError("find needs Python 3.11 or later (tomllib)") from error
    try:
        return tomllib.loads(path.read_text(encoding="utf-8"))
    except (tomllib.TOMLDecodeError, UnicodeDecodeError) as error:
        raise ToolsmithError(f"{path}: not valid TOML: {error}") from error


def manifest_text(manifest):
    parts = [str(manifest.get("name", "")), str(manifest.get("summary", ""))]
    parts += [str(item) for item in manifest.get("use_for", [])]
    for section in ("inputs", "outputs"):
        for item in manifest.get(section, []):
            if isinstance(item, dict):
                parts += [str(item.get("name", "")), str(item.get("description", ""))]
    return " ".join(parts).lower()


def cmd_find(args):
    roots = [("root", Path(r).expanduser()) for r in args.root] if args.root else default_roots()
    words = [w.lower() for w in args.words]
    hits = []
    for scope, root in roots:
        if not root.is_dir():
            continue
        for manifest_path in sorted(root.glob("*/tool.toml")):
            manifest = load_manifest(manifest_path)
            if all(word in manifest_text(manifest) for word in words):
                hits.append({
                    "name": manifest.get("name", manifest_path.parent.name),
                    "summary": manifest.get("summary", ""),
                    "scope": manifest.get("scope", scope),
                    "folder": str(manifest_path.parent),
                    "script": manifest.get("script", ""),
                })
    if args.json:
        print(json.dumps(hits, indent=2))
    else:
        for hit in hits:
            print(f"{hit['name']}\t{hit['scope']}\t{hit['summary']}\t{hit['folder']}")
        if not hits:
            searched = ", ".join(str(root) for _, root in roots)
            print(f"no tool matches all of: {' '.join(args.words)} (searched {searched})", file=sys.stderr)
    return 0 if hits else 1


def parser():
    top = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = top.add_subparsers(dest="command", required=True)

    p = sub.add_parser("find", help="tools whose manifest matches every word")
    p.add_argument("words", nargs="+")
    p.add_argument("--root", action="append", default=[], help="a library folder; repeat")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_find)

    p = sub.add_parser("record", help="record one use of a script")
    p.add_argument("--key", required=True, help="the job the script does, for example csv-dedupe")
    p.add_argument("--task", required=True, help="the ticket, branch, or request")
    p.add_argument("--eval", help="a test case, or a check and its result")
    p.add_argument("--note")
    p.add_argument("--log")
    p.add_argument("--days", type=int, default=DEFAULT_DAYS)
    p.set_defaults(func=cmd_record)

    p = sub.add_parser("mark", help="record a save or a promotion")
    p.add_argument("--key", required=True)
    group = p.add_mutually_exclusive_group(required=True)
    group.add_argument("--saved", metavar="TOOL", help="the library tool name")
    group.add_argument("--promoted", metavar="WHERE", help="the file that holds the rule line")
    p.add_argument("--log")
    p.add_argument("--days", type=int, default=DEFAULT_DAYS)
    p.set_defaults(func=cmd_mark)

    p = sub.add_parser("status", help="verdict for each key")
    p.add_argument("--key")
    p.add_argument("--days", type=int, default=DEFAULT_DAYS)
    p.add_argument("--log")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_status)
    return top


def main(argv=None):
    args = parser().parse_args(argv)
    try:
        return args.func(args)
    except ToolsmithError as error:
        print(f"toolsmith: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
