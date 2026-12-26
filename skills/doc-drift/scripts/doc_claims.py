#!/usr/bin/env python3
"""List what a doc names in the code and check that each name still exists.

Read-only. It finds paths, commands, flags, and symbols in Markdown files and
looks each one up in the repository. A missing name is a drift candidate, not a
verdict: the caller reads the doc and the code to decide.
"""

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path, PurePosixPath

RUNNERS = ("npm", "pnpm", "yarn", "bun", "make", "just", "cargo", "go", "python", "python3", "node", "bash", "sh", "uv")
PATH_EXT = r"(?:py|js|jsx|ts|tsx|mjs|cjs|json|toml|ya?ml|sh|md|rs|go|java|kt|rb|css|html|sql|lock|cfg|ini|mdc)"
PATH_RE = re.compile(r"^(?:\.{0,2}/)?[\w@.\-]+(?:/[\w@.\-*{},]+)+/?$|^[\w@.\-]+\." + PATH_EXT + r"$")
FLAG_RE = re.compile(r"^--?[A-Za-z][\w-]*(?:[= ].*)?$")
SYMBOL_RE = re.compile(r"^[A-Za-z_][\w]*(?:\(\))?$|^[A-Za-z_]\w*(?:[.:]{1,2}[A-Za-z_]\w*)+(?:\(\))?$")
SPAN_RE = re.compile(r"`([^`\n]+)`")
LINK_RE = re.compile(r"\]\(([^)\s#]+)(?:#[^)]*)?\)")
FENCE_RE = re.compile(r"^(```|~~~)\s*([\w-]*)")
COMMON_WORDS = {"true", "false", "null", "none", "yes", "no", "id", "ok", "git", "main", "master", "todo"}
REPORT_LIMIT = 5_000_000
REPORT_KINDS = (("links", "link"), ("anchors", "anchor"), ("commands", "command"))
UNPRINTABLE_RE = re.compile(r"[\x00-\x1f\x7f-\x9f\u2028\u2029\ud800-\udfff]")


def run(args, cwd):
    result = subprocess.run(args, cwd=cwd, capture_output=True, text=True, check=False)
    return result.returncode, result.stdout


def tracked_files(root):
    code, out = run(["git", "ls-files", "-co", "--exclude-standard"], root)
    if code == 0:
        return out.splitlines()
    return [str(p.relative_to(root)) for p in root.rglob("*") if p.is_file() and ".git" not in p.parts]


def extract(text):
    """Yield (line, kind-hint, value) for each candidate name in a Markdown text."""
    in_fence, fence_lang = False, ""
    for number, line in enumerate(text.splitlines(), 1):
        fence = FENCE_RE.match(line.strip())
        if fence:
            in_fence = not in_fence
            fence_lang = fence.group(2).lower() if in_fence else ""
            continue
        if in_fence:
            if fence_lang in ("sh", "bash", "shell", "console", "zsh", ""):
                command = line.strip().lstrip("$ ").strip()
                if command.split(" ")[0] in RUNNERS or command.startswith("./"):
                    yield number, "command", command
            continue
        for span in SPAN_RE.findall(line):
            yield number, "span", span.strip()
        for target in LINK_RE.findall(line):
            if not re.match(r"^[a-z][a-z0-9+.-]*:", target):
                yield number, "path", target


def classify(kind, value):
    if kind in ("command", "path"):
        return kind
    first = value.split(" ")[0]
    if first in RUNNERS or value.startswith("./"):
        return "command"
    if FLAG_RE.match(value):
        return "flag"
    if value.startswith(("origin/", "upstream/", "refs/")):
        return None
    if PATH_RE.match(value):
        return "path"
    if SYMBOL_RE.match(value) and value.lower().rstrip("()") not in COMMON_WORDS and (
        "_" in value or "(" in value or "." in value or ":" in value or re.search(r"[a-z][A-Z]", value)
    ):
        return "symbol"
    return None


def check_path(root, doc_dir, files, value):
    clean = value.rstrip("/")
    if any(ch in clean for ch in "*{},"):
        pattern = clean.lstrip("./")
        hits = [f for f in files if Path(f).match(pattern)]
        return ("found", hits[0]) if hits else ("missing", None)
    for base in (root, doc_dir):
        candidate = (base / clean).resolve()
        try:
            candidate.relative_to(root)
        except ValueError:
            return "unverifiable", "outside the repository"
        if candidate.exists():
            return "found", str(candidate.relative_to(root))
    suffix = "/" + clean.lstrip("./")
    hits = [f for f in files if f.endswith(suffix)]
    return ("found", hits[0]) if hits else ("missing", None)


def build_targets(root, files):
    """Names that a command can run: package scripts, make targets, just recipes."""
    targets = {}
    package = root / "package.json"
    if package.is_file():
        try:
            targets["npm"] = set(json.loads(package.read_text()).get("scripts", {}))
        except (ValueError, OSError):
            targets["npm"] = set()
    for name, kind in (("Makefile", "make"), ("justfile", "just")):
        path = root / name
        if path.is_file():
            pattern = r"^([A-Za-z0-9_.-]+)\s*:" if kind == "make" else r"^([A-Za-z0-9_-]+)[^:\n]*:(?!=)"
            targets[kind] = set(re.findall(pattern, path.read_text(), re.M))
    return targets


def check_command(root, doc_dir, files, targets, value):
    words = value.split()
    runner = words[0]
    if runner in ("npm", "pnpm", "yarn", "bun") and len(words) > 1:
        name = words[2] if words[1] == "run" and len(words) > 2 else words[1]
        builtin = {"install", "i", "ci", "test", "start", "init", "exec", "dlx", "add", "remove", "publish", "pack", "build", "run"}
        scripts = targets.get("npm")
        if scripts is None:
            return "unverifiable", "no package.json"
        if name in scripts or (name in builtin and words[1] != "run"):
            return "found", "package.json"
        return "missing", None
    if runner in ("make", "just") and len(words) > 1 and not words[1].startswith("-"):
        names = targets.get(runner)
        if names is None:
            return "missing", None
        return ("found", runner.capitalize() + "file" if runner == "make" else "justfile") if words[1] in names else ("missing", None)
    for word in words[1:] if runner in RUNNERS else words:
        if "/" in word and not word.startswith("-") and not word.startswith("http"):
            return check_path(root, doc_dir, files, word.strip("\"'"))
    return "unverifiable", "no path or target to check"


def grep(root, doc_paths, pattern, word):
    args = ["git", "grep", "-l", "-I", "-F"]
    if word:
        args.append("-w")
    args += ["-e", pattern, "--", "."] + [":(exclude)" + p for p in doc_paths]
    code, out = run(args, root)
    if code not in (0, 1):
        return None
    hits = out.splitlines()
    return hits[0] if hits else ""


def check_name(root, doc_paths, kind, value):
    if kind == "flag":
        flag = re.split(r"[= ]", value)[0]
        hit = grep(root, doc_paths, flag, False)
    else:
        name = re.split(r"[.:]{1,2}", value.rstrip("()"))[-1]
        if len(name) < 3:
            return "unverifiable", "name too short to search"
        hit = grep(root, doc_paths, name, True)
    if hit is None:
        return "unverifiable", "search failed"
    return ("found", hit) if hit else ("missing", None)


def scan(root, docs):
    root = Path(root).resolve()
    files = tracked_files(root)
    targets = build_targets(root, files)
    doc_rels = []
    for doc in docs:
        path = (root / doc).resolve()
        doc_rels.append(str(path.relative_to(root)))
    rows = []
    for rel in doc_rels:
        path = root / rel
        seen = set()
        for number, hint, value in extract(path.read_text(errors="replace")):
            kind = classify(hint, value)
            if kind is None or (kind, value) in seen:
                continue
            seen.add((kind, value))
            if kind == "path":
                status, where = check_path(root, path.parent, files, value)
            elif kind == "command":
                status, where = check_command(root, path.parent, files, targets, value)
            else:
                status, where = check_name(root, doc_rels, kind, value)
            rows.append({"doc": rel, "line": number, "kind": kind, "name": value, "status": status, "evidence": where})
    return rows


def load_report(name):
    """Return the object of a reference report that holds the finding lists."""
    with open(name, "rb") as handle:
        data = handle.read(REPORT_LIMIT + 1)
    if len(data) > REPORT_LIMIT:
        raise ValueError("the reference report is larger than 5 MB")
    try:
        report = json.loads(data)
    except (ValueError, RecursionError) as error:
        raise ValueError(f"the reference report is not JSON: {error}") from error
    if not isinstance(report, dict):
        raise ValueError("the reference report is not a JSON object")
    return report["refs"] if isinstance(report.get("refs"), dict) else report


def report_rows(refs, docs, rows):
    """Turn report findings for the docs in scope into rows. Report values are text only."""
    lists = refs["new"] if isinstance(refs.get("new"), dict) else refs
    in_scope = {Path(doc).as_posix(): doc for doc in docs}
    # A name that the script found can still be a broken link, so only its open rows count as repeats.
    seen = {(r["doc"], r["line"], r["name"]) for r in rows if r["status"] != "found"}
    added = []
    for key, kind in REPORT_KINDS:
        items = lists.get(key)
        for item in items if isinstance(items, list) else []:
            if not isinstance(item, dict):
                continue
            path, target, reason, line = (item.get(k) for k in ("path", "target", "reason", "line"))
            if not (isinstance(path, str) and path and isinstance(target, str) and target):
                continue
            pure = PurePosixPath(path)
            doc = in_scope.get(pure.as_posix())
            if doc is None or pure.is_absolute() or ".." in pure.parts:
                continue
            line = line if type(line) is int else 0
            name = UNPRINTABLE_RE.sub(" ", target)
            if (doc, line, name) in seen:
                continue
            seen.add((doc, line, name))
            evidence = "report: " + UNPRINTABLE_RE.sub(" ", reason if isinstance(reason, str) else "")
            added.append({"doc": doc, "line": line, "kind": kind, "name": name, "status": "missing", "evidence": evidence})
    return added


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("docs", nargs="+", help="Markdown files, relative to the repository root")
    parser.add_argument("--root", default=".", help="repository root (default: current directory)")
    parser.add_argument("--all", action="store_true", help="also list names that were found")
    parser.add_argument("--json", action="store_true", help="print JSON instead of a table")
    parser.add_argument("--refs-report", metavar="FILE", help="JSON reference report from a project tool (links, anchors, commands)")
    args = parser.parse_args(argv)
    added = []
    try:
        refs = None if args.refs_report is None else load_report(args.refs_report)
        rows = scan(args.root, args.docs)
        if refs is not None:
            root = Path(args.root).resolve()
            docs = [str((root / doc).resolve().relative_to(root)) for doc in args.docs]
            added = report_rows(refs, docs, rows)
    except (OSError, ValueError) as error:
        print("error: " + str(error), file=sys.stderr)
        return 2
    shown = rows if args.all else [r for r in rows if r["status"] != "found"]
    if added:
        shown = sorted(shown + added, key=lambda r: (docs.index(r["doc"]), r["line"]))
    if args.json:
        print(json.dumps(shown, indent=2))
    else:
        print("doc:line | kind | name | status | evidence")
        for r in shown:
            print(f"{r['doc']}:{r['line']} | {r['kind']} | `{r['name']}` | {r['status']} | {r['evidence'] or ''}")
        missing = sum(1 for r in rows if r["status"] == "missing")
        print(f"\n{len(rows)} names checked, {missing} missing, {sum(1 for r in rows if r['status'] == 'unverifiable')} unverifiable.")
        if refs is not None:
            summary = f"{len(added)} reference findings from the report."
            baseline = refs.get("baseline")
            if isinstance(baseline, dict) and type(baseline.get("known")) in (int, float):
                summary += f" {baseline['known']} accepted findings are not listed."
            print(summary)
    return 0


if __name__ == "__main__":
    sys.exit(main())
