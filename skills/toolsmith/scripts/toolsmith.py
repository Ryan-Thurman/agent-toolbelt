#!/usr/bin/env python3
"""Find saved tools in folder libraries and count script uses for the toolsmith skill.

Usage:
    toolsmith.py find WORD [WORD...] [--root DIR]... [--json]
    toolsmith.py record --key KEY --task TASK [--eval REF] [--note TEXT] [--project DIR] [--log FILE]
    toolsmith.py mark --key KEY (--saved TOOL --scope SCOPE [--move] | --promoted WHERE) [--project DIR] [--log FILE]
    toolsmith.py status [--key KEY] [--project DIR] [--log FILE] [--json]

find      lists the tools whose manifest (tool.toml) matches every word. Exit 1 when none match.
          Roots: each --root, else the project library (.toolsmith/library at the top of the
          current Git work tree) and the personal library (TOOLSMITH_PERSONAL_LIBRARY, else
          $XDG_DATA_HOME/toolsmith/library, else ~/.local/share/toolsmith/library).
record    appends one use of the script that KEY names. TASK names the ticket, branch, or request.
          REF names the evidence that the output was correct: a test case or a check and its result.
mark      records that KEY is saved as a library tool in SCOPE (project or personal),
          or that the tool is promoted to a rule. With --move, it also retires the tool of
          the other scope that applies here: a project tool of this repository for
          --scope personal, or the personal tool for --scope project. The tool keeps its uses.
status    prints the verdict for each key: once, save, saved, promote, or promoted.

Each row names the repository of the use: the origin remote of the Git repository that holds
--project (default: the current folder), else the path of its Git folder. A use belongs to the tool
that applied there at that time: the project tool of the repository, else the personal tool. The
first save of a key also takes the earlier uses that belong to no tool. A task is a task name in one
repository. A save with another tool name replaces the tool of that scope and starts with no uses.
A move keeps the uses. A replacement or a moved tool starts without a promotion.

The log is JSON Lines at --log, else TOOLSMITH_LOG, else
$XDG_STATE_HOME/toolsmith/uses.jsonl (default ~/.local/state/toolsmith/uses.jsonl).
The log must not be inside a Git work tree, because it names tasks.

Promotion rule: at least 3 uses from now minus 30 days through now, from at least 2 different
tasks, and each counted use has an eval reference. Uses without --eval do not count.
The window is fixed. Uses with a time after now do not count.
"""

import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys
from pathlib import Path

KEY_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
REMOTE_RE = re.compile(r"^(?:[a-z][a-z0-9+.-]*://)?(?:[^@/]+@)?([^/:]+)(?::\d+)?[:/](.+)$", re.IGNORECASE)
SCOPES = ("project", "personal")
SAVE_USES = 2
PROMOTE_USES = 3
PROMOTE_TASKS = 2
PROMOTE_DAYS = 30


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


def run_git(folder, *args):
    try:
        result = subprocess.run(
            ["git", "-C", str(folder), *args], capture_output=True, text=True, check=False, timeout=10,
        )
    except (OSError, subprocess.SubprocessError):
        return None
    if result.returncode != 0:
        return None
    return result.stdout.strip() or None


def normalize_remote(url):
    """Give one name to the HTTPS and SSH forms of a remote, without credentials."""
    text = url.strip().rstrip("/")
    match = REMOTE_RE.match(text)
    if match:
        text = f"{match.group(1).lower()}/{match.group(2).strip('/')}"
    return text[:-4] if text.endswith(".git") else text


def repo_identity(top):
    """Name a repository the same way in each clone and worktree: its origin remote, else its Git folder."""
    shown = run_git(top, "rev-parse", "--show-toplevel")
    if shown and Path(shown).resolve() == top.resolve():
        remote = run_git(top, "config", "--get", "remote.origin.url")
        if remote:
            return normalize_remote(remote)
        common = run_git(top, "rev-parse", "--path-format=absolute", "--git-common-dir")
        if common:
            folder = Path(common).resolve()
            return str(folder.parent if folder.name == ".git" else folder)
    return str(top.resolve())


def context_repo(project):
    start = Path(project).expanduser() if project else Path.cwd()
    top = git_top(start.resolve())
    return repo_identity(top) if top is not None else None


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


def row_scope(row):
    return row.get("scope", "personal")


def save_slot(row):
    """Name the tool slot of a row: a project tool of one repository, or the personal tool."""
    scope = row_scope(row)
    return (scope, row.get("repo")) if scope == "project" else (scope, None)


def tool_here(active, repo):
    """Give the tool that applies in REPO: its project tool, else the personal tool."""
    if repo is not None and ("project", repo) in active:
        return active[("project", repo)]
    return active.get(("personal", None))


def replay(rows):
    """Read the rows of one key in log order. Give the tools that apply now, and the uses of no tool.

    Each tool has its save row, its promotion if any, and its own uses. A use belongs to the tool
    that applied in its repository at that time. The first save takes the uses that no tool has yet,
    because they led to the tool. A save of the same tool name again changes nothing. A save of
    another name replaces the tool and starts with no uses. A move keeps the uses of the tool.
    """
    active, loose = {}, []
    for row in rows:
        event, slot = row["event"], save_slot(row)
        current = active.get(slot)
        if event == "use":
            entry = tool_here(active, row.get("repo"))
            (entry["uses"] if entry else loose).append(row)
        elif event == "promoted":
            if current and current["save"].get("tool") == row.get("tool"):
                current["promoted"] = row
        elif event == "saved":
            source = None
            if "moved_from" in row:
                source = active.pop(save_slot({**row, "scope": row["moved_from"]}), None)
            if source is None and current and current["save"].get("tool") == row.get("tool"):
                continue
            def fits(use, slot=slot):
                return slot[0] == "personal" or use.get("repo") == slot[1]
            taken = [u for u in loose if fits(u)]
            loose = [u for u in loose if not fits(u)]
            uses = (source["uses"] if source else []) + taken
            active[slot] = {"save": row, "promoted": None, "uses": uses}
    return active, loose


def summarize(rows, key, repo, at):
    """Give the verdict for KEY as seen from REPO (None outside a Git repository).

    A project tool of REPO wins. Else the personal tool of KEY applies. A tool counts its own uses.
    A key with no tool here counts the uses that belong to no tool.
    """
    active, loose = replay([r for r in rows if r["key"] == key])
    entry = tool_here(active, repo)
    uses = entry["uses"] if entry else loose
    # Uses that ask for a wider scope: of a project tool elsewhere, or of a script that no tool holds.
    others = [u for slot, tool in active.items() if slot[0] == "project" and tool is not entry for u in tool["uses"]]
    others += loose if entry else []
    save = entry["save"] if entry else None
    scope = row_scope(save) if save else None
    promoted = entry["promoted"] if entry else None

    since = at - dt.timedelta(days=PROMOTE_DAYS)
    recent = [r for r in uses if since <= parse_time(r["time"]) <= at]
    counted = [r for r in recent if r.get("eval")]
    tasks = sorted({(r.get("repo") or "", r["task"]) for r in counted})
    if promoted:
        verdict = "promoted"
    elif save is None:
        verdict = "save" if len(uses) >= SAVE_USES else "once"
    elif len(counted) >= PROMOTE_USES and len(tasks) >= PROMOTE_TASKS:
        verdict = "promote"
    else:
        verdict = "saved"
    return {
        "key": key,
        "verdict": verdict,
        "scope": scope,
        "repo": repo,
        "tool": save["tool"] if save else None,
        "uses": len(uses),
        "use_repos": sorted({r.get("repo") or "" for r in uses}),
        "other_repos": sorted({r.get("repo") or "" for r in others} - {repo or ""}),
        "window_days": PROMOTE_DAYS,
        "window_start": since.isoformat(),
        "window_end": at.isoformat(),
        "uses_in_window": len(recent),
        "uses_with_eval": len(counted),
        "tasks_with_eval": [{"repo": r or None, "task": t} for r, t in tasks],
        "promoted_to": promoted["where"] if promoted else None,
    }


def advice(summary):
    verdict = summary["verdict"]
    if verdict == "once" and summary["uses"] == 0:
        return "no use counts here: the uses of this key belong to a project tool of another repository"
    if verdict == "once":
        return "first use: keep the script until the task ends"
    if verdict == "save":
        if len(summary["use_repos"]) > 1:
            return (f"second use, from {len(summary['use_repos'])} repositories: save the script as a personal tool, "
                    "then run mark --saved TOOL --scope personal")
        return "second use: save the script as a library tool, then run mark --saved TOOL --scope SCOPE"
    if verdict == "saved":
        need_uses = max(PROMOTE_USES - summary["uses_with_eval"], 0)
        need_tasks = max(PROMOTE_TASKS - len(summary["tasks_with_eval"]), 0)
        text = (f"saved ({summary['scope']}): promotion needs {need_uses} more use(s) with an eval "
                f"and {need_tasks} more task(s) in {PROMOTE_DAYS} days")
        if summary["scope"] == "project" and summary["other_repos"]:
            text += (f"; other repositories also use this key ({len(summary['other_repos'])}): propose the personal scope, "
                     "then run mark --saved TOOL --scope personal --move")
        return text
    if verdict == "promote":
        return "promotion rule met: propose a rule line, then run mark --promoted after approval"
    return f"promoted to {summary['promoted_to']}"


def task_label(item, repo):
    if item["repo"] == repo:
        return item["task"]
    return f"{item['task']}@{item['repo'] or '(no repository)'}"


def print_summary(summary):
    tasks = ",".join(task_label(item, summary["repo"]) for item in summary["tasks_with_eval"]) or "-"
    print(
        f"{summary['key']}\t{summary['verdict']}\tscope={summary['scope'] or '-'}\tuses={summary['uses']}"
        f"\twith_eval_{PROMOTE_DAYS}d={summary['uses_with_eval']}\ttasks={tasks}"
        f"\ttool={summary['tool'] or '-'}\t{advice(summary)}"
    )


def cmd_record(args):
    path = log_path(args.log)
    key = check_key(args.key)
    if not args.task.strip():
        raise ToolsmithError("--task must name the ticket, branch, or request")
    repo = context_repo(args.project)
    at = now()
    row = {"time": at.isoformat(), "event": "use", "key": key, "task": args.task, "repo": repo}
    if args.eval:
        row["eval"] = args.eval
    if args.note:
        row["note"] = args.note
    append(path, row)
    print_summary(summarize(read_log(path), key, repo, at))
    return 0


def warn(text):
    print(f"toolsmith: {text}", file=sys.stderr)


def old_rule_note(entry):
    """Say that the rule line of a tool that leaves its slot no longer applies."""
    if entry["promoted"]:
        warn(f"the rule line in {entry['promoted']['where']} points to {entry['save'].get('tool')} in the "
             f"{row_scope(entry['save'])} scope, which no longer applies: change or remove that line. "
             "The new tool starts without a promotion.")


def cmd_mark(args):
    path = log_path(args.log)
    key = check_key(args.key)
    repo = context_repo(args.project)
    at = now()
    rows = read_log(path)
    summary = summarize(rows, key, repo, at)
    if args.promoted:
        if args.scope or args.move:
            raise ToolsmithError("--scope and --move go with --saved. A promotion uses the scope of the saved tool.")
        if summary["verdict"] != "promote":
            raise ToolsmithError(f"{key} does not meet the promotion rule: {advice(summary)}")
        row = {"time": at.isoformat(), "event": "promoted", "key": key, "where": args.promoted,
               "scope": summary["scope"], "tool": summary["tool"]}
        if summary["scope"] == "project":
            row["repo"] = repo
    else:
        if not args.scope:
            raise ToolsmithError("--saved needs --scope project or --scope personal")
        if args.scope == "project" and repo is None:
            raise ToolsmithError("a project tool needs a Git repository. Run from the project, or give --project DIR.")
        if summary["tool"] is None and summary["uses"] == 0:
            raise ToolsmithError(f"{key} has no recorded use. Record the uses first.")
        active, _ = replay([r for r in rows if r["key"] == key])
        row = {"time": at.isoformat(), "event": "saved", "key": key, "tool": args.saved, "scope": args.scope, "repo": repo}
        other = "personal" if args.scope == "project" else "project"
        current = active.get(save_slot(row))
        source = active.get(save_slot({**row, "scope": other}))
        if args.move:
            if source is None:
                what = "a project tool of this repository" if other == "project" else "a personal tool"
                raise ToolsmithError(f"--move needs {what} for {key}. Nothing to move.")
            if source["save"].get("tool") != args.saved:
                raise ToolsmithError(f"a move keeps the tool name: {source['save'].get('tool')}. To save another tool, "
                                     "leave out --move.")
            row["moved_from"] = other
            old_rule_note(source)
            if current:
                warn(f"the move replaces the {args.scope} tool {current['save'].get('tool')} of {key}. "
                     "The uses of that tool do not count for the moved tool.")
        elif source and args.scope == "personal":
            warn(f"the project tool {source['save'].get('tool')} of {key} still applies in this repository. "
                 "To move it to the personal scope, add --move.")
        if current and (args.move or current["save"].get("tool") != args.saved):
            old_rule_note(current)
    append(path, row)
    print_summary(summarize(read_log(path), key, repo, at))
    return 0


def cmd_status(args):
    path = log_path(args.log)
    rows = read_log(path)
    repo = context_repo(args.project)
    keys = [check_key(args.key)] if args.key else sorted({r["key"] for r in rows})
    at = now()
    summaries = [summarize(rows, key, repo, at) for key in keys]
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
    p.add_argument("--project", metavar="DIR", help="a folder of the project repository; default: the current folder")
    p.add_argument("--log")
    p.set_defaults(func=cmd_record)

    p = sub.add_parser("mark", help="record a save or a promotion")
    p.add_argument("--key", required=True)
    group = p.add_mutually_exclusive_group(required=True)
    group.add_argument("--saved", metavar="TOOL", help="the library tool name")
    group.add_argument("--promoted", metavar="WHERE", help="the file that holds the rule line")
    p.add_argument("--scope", choices=SCOPES, help="with --saved: the library that holds the tool")
    p.add_argument("--move", action="store_true",
                   help="with --saved: retire the tool of the other scope that applies here; the tool keeps its uses")
    p.add_argument("--project", metavar="DIR", help="a folder of the project repository; default: the current folder")
    p.add_argument("--log")
    p.set_defaults(func=cmd_mark)

    p = sub.add_parser("status", help="verdict for each key")
    p.add_argument("--key")
    p.add_argument("--project", metavar="DIR", help="a folder of the project repository; default: the current folder")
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
