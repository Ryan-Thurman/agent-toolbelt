#!/usr/bin/env python3
"""List the files of a cleanup scope, measure function size, and name the configured linters as JSON.

Usage:
  leads.py [--repo DIR]                                  changed lines of the working diff
  leads.py [--repo DIR] --range REV|A..B|A...B [PATH ...]  changed lines of a diff range
  leads.py [--repo DIR] --diff PATH ...                  working diff, limited to PATH
  leads.py [--repo DIR] PATH ...                         every line of PATH

The thresholds are in the "Lexical leads" list of shared/contracts/references/maintainability-taxonomy.md.
Every lead is unverified. Function size is measured for Python and JS/TS. Other code is in `not_analyzed`.
A simplify-ignore marker counts when its comment starts the line.

The script reads files and runs read-only git commands. It does not run any program
from the target repository. Exit 0 on success and 2 on a usage, path, or git error.
"""

import argparse
import ast
import json
import re
import subprocess
import sys
from pathlib import Path

JS = {".js", ".jsx", ".mjs", ".cjs"}
TS = {".ts", ".tsx", ".mts", ".cts"}
OTHER_CODE = {".go", ".java", ".rs", ".c", ".h", ".cc", ".cpp", ".hpp", ".cs", ".swift", ".kt", ".kts",
              ".scala", ".php", ".sh", ".bash", ".zsh", ".rb", ".pl", ".vue", ".svelte"}
SKIP_DIRS = {"node_modules", "dist", "build", "vendor", "coverage", "generated", "__pycache__",
             ".next", ".git", ".agents", ".atb", ".atb-work"}

# A lead needs more lines or branches than the first value of a pair. The second value makes it high.
LINES, BRANCHES = (80, 140), (12, 18)
BRANCH = re.compile(r"(?<![.\w$])(?:if|for|while|catch|case)(?![\w$])|&&|\|\|")
# Comments, strings, and regex literals can hold braces, so the brace match must not see them.
NOT_CODE = re.compile(
    r"""(?<!:)//[^\n]*|/\*.*?\*/|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`"""
    r"""|(?:(?<=[(,=:\[!&|?{};])|(?<==>)|(?<=return))[ \t]*/(?![/*>])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n\[])+/""",
    re.DOTALL)
IGNORE = re.compile(r"^\s*(?:\{?/\*|//|#|<!--|--|;|%)\s*simplify-ignore-(start|end)\b:?\s*(.*?)\s*(?:\*/\}?|-->)?\s*$")

# Linter name: config file names, and the rules that cover the taxonomy's lexical leads.
LINTERS = {
    "eslint": ([f"eslint.config.{e}" for e in ("js", "mjs", "cjs", "ts", "mts", "cts")]
               + [f".eslintrc{e}" for e in ("", ".js", ".cjs", ".json", ".yml", ".yaml")],
               ["no-console", "no-debugger", "complexity", "max-lines-per-function", "no-warning-comments"]),
    "biome": (["biome.json", "biome.jsonc", ".biome.json", ".biome.jsonc"],
              ["noConsole", "noDebugger", "noExcessiveCognitiveComplexity", "noExplicitAny"]),
    "oxlint": ([".oxlintrc.json", ".oxlintrc.jsonc", "oxlint.config.ts"],
               ["no-console", "no-debugger", "complexity", "max-lines-per-function"]),
    "ruff": (["ruff.toml", ".ruff.toml"], ["T100", "T201", "C901", "PLR0912", "PLR0915", "ERA001", "FIX"]),
    "knip": (["knip.json", "knip.jsonc", ".knip.json", ".knip.jsonc", "knip.js", "knip.ts",
              "knip.config.js", "knip.config.ts"], ["unused files and exports"]),
    "jscpd": ([".jscpd.json"], ["duplicate blocks"]),
    "semgrep": ([".semgrep.yml", ".semgrep.yaml", "semgrep.yml", "semgrep.yaml", ".semgrep"], []),
}
PACKAGE_KEYS = {"eslint": "eslintConfig", "knip": "knip", "jscpd": "jscpd"}


class ScanError(Exception):
    pass


def git(repo, *args):
    # The overrides stop git from running an fsmonitor hook.
    done = subprocess.run(["git", "-C", str(repo), "-c", "core.quotepath=off", "-c", "core.fsmonitor=false", *args],
                          capture_output=True)
    if done.returncode != 0:
        raise ScanError(f"git {' '.join(args)}: {done.stderr.decode(errors='replace').strip()}")
    return done.stdout.decode(errors="replace")


def relative(repo, path):
    try:
        return path.relative_to(repo).as_posix()
    except ValueError:
        return path.as_posix()


def range_end(revision):
    """Return the end revision of a range, or None when the range ends at the working tree."""
    if revision.startswith("-"):
        raise ScanError(f"not a revision: {revision}")
    return (re.split(r"\.\.\.?", revision)[-1] or "HEAD") if ".." in revision else None


def changed_lines(repo, revision, paths):
    """Map each changed file to its changed line numbers (None = the whole file)."""
    diff = git(repo, "diff", "--no-color", "--no-ext-diff", "--no-textconv", "--src-prefix=a/",
               "--dst-prefix=b/", "-U0", "--diff-filter=d", revision, "--", *paths)
    result, current, header = {}, None, False
    for line in diff.split("\n"):
        if line.startswith("diff --git "):
            header, current = True, None
        elif header and line.startswith("+++ "):
            current = line[4:].split("\t")[0].strip('"')[2:]
            result[current] = set()
        elif current and line.startswith("@@ "):
            header = False
            start, count = re.match(r"@@ -\S+ \+(\d+)(?:,(\d+))? @@", line).groups()
            result[current].update(range(int(start), int(start) + int(count or "1")))
    if range_end(revision) is None:
        others = git(repo, "ls-files", "-z", "--others", "--exclude-standard", "--", *paths)
        result.update({name: None for name in others.split("\0") if name})
    return {name: lines for name, lines in result.items() if lines is None or lines}


def named_files(repo, paths, in_git):
    """Return every file of the named paths. A file that is named itself is never skipped for its folder."""
    names = {}
    for path in paths:
        if path.is_dir() and in_git and (path == repo or repo in path.parents):
            listed = git(repo, "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", str(path))
            files = [repo / name for name in listed.split("\0") if name]
        else:
            files = [p for p in path.rglob("*") if p.is_file()] if path.is_dir() else [path]
        for file in files:
            names[relative(repo, file)] = file.relative_to(path).parts[:-1] if path.is_dir() else ()
    return names


def read_target(repo, name, end, named):
    """Return (text, None) or (None, the reason to skip the file)."""
    path = repo / name
    if end is None:
        if path.is_symlink():
            return None, "symbolic link"
        if not named and repo not in path.resolve().parents:
            return None, "resolves outside the repository"
        if not path.is_file():
            return None, "not a regular file"
        data = path.read_bytes()
    else:
        data = git(repo, "cat-file", "blob", f"{end}:{name}").encode()
    if len(data) > 1_000_000 or b"\0" in data[:8192]:
        return None, "binary or larger than 1 MB"
    text = data.decode("utf-8", errors="replace")
    if (re.search(r"(\.min\.(js|css)|\.lock|-lock\.(json|yaml))$", name)
            or (Path(name).suffix in JS | TS and any(len(line) > 1000 for line in text.split("\n")))):
        return None, "lock, minified, or generated file"
    return text, None


def ignore_blocks(name, lines):
    blocks, opened = [], None
    for number, line in enumerate(lines, 1):
        marker = IGNORE.match(line)
        if marker and marker.group(1) == "start" and not opened:
            opened = {"file": name, "start": number, "reason": marker.group(2)}
        elif marker and marker.group(1) == "end" and opened:
            blocks.append({**opened, "end": number})
            opened = None
    return blocks + ([{**opened, "end": len(lines), "unclosed": True}] if opened else [])


def function_name(code, brace, parens, typescript):
    """Return (start index, name) when the brace at `brace` opens a JS/TS function body, else None."""
    offset = max(0, brace - 400)
    head = code[offset:brace].rstrip()
    arrow = head.endswith("=>")
    head = head[:-2].rstrip() if arrow else head
    if typescript and not head.endswith(")"):
        typed = re.search(r"\)\s*:\s*[A-Za-z_$][^;{}()=]*$", head)  # A return type.
        head = head[:typed.start() + 1] if typed else head
    if head.endswith(")"):
        opened = parens.get(offset + len(head) - 1)
    else:
        param = re.search(r"[A-Za-z_$][\w$]*$", head) if arrow else None
        opened = offset + param.start() if param else None
    if opened is None:
        return None
    before = code[max(0, opened - 200):opened]
    assigned = re.search(r"([A-Za-z_$][\w$]*)\s*(?::[^=;{}()]*)?[=:]\s*(?:async\s*)?(?:<[^<>()]*>\s*)?$", before)
    if not arrow:
        word = re.search(r"([A-Za-z_$][\w$]*)\s*(?:<[^<>()]*>)?\s*$", before)
        if not word or word.group(1) in ("if", "for", "while", "switch", "catch", "with", "await"):
            return None
        if word.group(1) not in ("function", "async"):
            return opened, word.group(1)
    return opened, assigned.group(1) if assigned else "(anonymous)"


def js_functions(text, typescript):
    """Return (first line, last line, name, branch lines), or None when the braces do not balance."""
    code = NOT_CODE.sub(lambda found: re.sub(r"[^\n]", " ", found.group()), text)
    branches = [code.count("\n", 0, found.start()) + 1 for found in BRANCH.finditer(code)]
    braces, opened, parens, functions = [], [], {}, []
    for found in re.finditer(r"[{}()]", code):
        index, char = found.start(), found.group()
        if char == "(":
            opened.append(index)
        elif char == ")" and opened:
            parens[index] = opened.pop()
        elif char == "{":
            braces.append(function_name(code, index, parens, typescript))
        elif char == "}":
            if not braces:
                return None
            head = braces.pop()
            if head:
                first, last = code.count("\n", 0, head[0]) + 1, code.count("\n", 0, index) + 1
                functions.append((first, last, head[1], [n for n in branches if first <= n <= last]))
    return None if braces else functions


def python_functions(text):
    """Return (first line, last line, name, branch lines), or None when the file does not parse."""
    try:
        tree = ast.parse(text)
    except (SyntaxError, ValueError, RecursionError):
        return None
    single = (ast.If, ast.For, ast.AsyncFor, ast.While, ast.ExceptHandler, ast.IfExp)
    functions = []
    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            branches = []
            for child in ast.walk(node):
                if isinstance(child, single):
                    branches.append(child.lineno)
                elif type(child).__name__ == "match_case":
                    branches.append(child.pattern.lineno)
                elif isinstance(child, ast.BoolOp):
                    branches += [child.lineno] * (len(child.values) - 1)
                elif isinstance(child, ast.comprehension):
                    branches += [child.target.lineno] * (1 + len(child.ifs))
            functions.append((node.lineno, node.end_lineno, node.name, branches))
    return functions


def size_leads(name, functions, hidden, wanted):
    for first, last, label, branches in functions:
        span = set(range(first, last + 1)) - hidden
        size, count = len(span), sum(1 for n in branches if n not in hidden)
        if (wanted is None or span & wanted) and (size > LINES[0] or count > BRANCHES[0]):
            yield {"status": "unverified lead", "kind": "function-size",
                   "severity": "high" if size > LINES[1] or count > BRANCHES[1] else "normal",
                   "file": name, "line": first, "end_line": last, "function": label,
                   "lines": size, "branches": count}


def detect_linters(repo, names):
    """Look for config files in the root and in each folder above a file in scope."""
    folders = {repo}
    for name in names:
        folders.update(p for p in (repo / name).parents if repo in p.parents)
    found = {}
    for folder in sorted(folders):
        texts = {}
        for manifest in ("package.json", "pyproject.toml"):
            try:
                texts[manifest] = (folder / manifest).read_text(errors="replace")
            except OSError:
                texts[manifest] = ""
        try:
            package = dict(json.loads(texts["package.json"]))
        except (ValueError, TypeError):
            package = {}
        for linter, (configs, _) in LINTERS.items():
            hits = [relative(repo, folder / c) for c in configs if (folder / c).exists()]
            if PACKAGE_KEYS.get(linter) in package:
                hits.append(relative(repo, folder / "package.json") + f"#{PACKAGE_KEYS[linter]}")
            if linter == "ruff" and re.search(r"^\s*\[tool\.ruff\b", texts["pyproject.toml"], re.MULTILINE):
                hits.append(relative(repo, folder / "pyproject.toml") + "#tool.ruff")
            if hits:
                found.setdefault(linter, []).extend(hits)
    return [{"name": name, "configs": hits, "rules_to_check": LINTERS[name][1]} for name, hits in found.items()]


def run(args):
    base = Path(args.repo).resolve()
    try:
        repo, in_git = Path(git(base, "rev-parse", "--show-toplevel").strip()).resolve(), True
    except ScanError:
        if not args.paths or args.range or args.diff:
            raise
        repo, in_git = base, False
    paths = [(base / raw).parent.resolve() / Path(raw).name for raw in args.paths]
    revision = args.range or ("HEAD" if args.diff or not paths else None)
    end, unchanged = None, []
    if revision:
        end = range_end(revision)
        changed = changed_lines(repo, revision, [str(path) for path in paths])
        for raw, path in zip(args.paths, paths):
            prefix = relative(repo, path)
            if not any(prefix == "." or n == prefix or n.startswith(prefix + "/") for n in changed):
                if not path.exists():
                    raise ScanError(f"path not found: {raw}")
                unchanged.append(raw)
        targets = {name: (Path(name).parts[:-1], lines) for name, lines in changed.items()}
    else:
        for raw, path in zip(args.paths, paths):
            if not path.exists():
                raise ScanError(f"path not found: {raw}")
        targets = {name: (parts, None) for name, parts in named_files(repo, paths, in_git).items()}
    named = {relative(repo, path) for path in paths}
    files, skipped, blocks, leads, not_analyzed = [], [], [], [], []
    for name, (folders, wanted) in sorted(targets.items()):
        folder = next((part for part in folders if part in SKIP_DIRS), None)
        text, reason = (None, f"in {folder}/") if folder else read_target(repo, name, end, name in named)
        if reason:
            skipped.append({"path": name, "reason": reason})
            continue
        lines = text.splitlines()
        files.append({"path": name, "changed_lines": "all" if wanted is None else sorted(wanted)})
        found = ignore_blocks(name, lines)
        blocks += found
        hidden = {n for block in found for n in range(block["start"], block["end"] + 1)}
        suffix, shebang = Path(name).suffix.lower(), lines[0] if lines and lines[0].startswith("#!") else ""
        if suffix == ".py" or "python" in shebang:
            functions = python_functions(text)
        elif suffix in JS | TS or "node" in shebang:
            functions = js_functions(text, suffix in TS)
        elif suffix in OTHER_CODE or shebang:
            functions = None
        else:
            continue  # Not code.
        if functions is None:
            not_analyzed.append(name)
        else:
            leads += size_leads(name, functions, hidden, wanted)
    return {
        "scope": {"mode": "changed-lines" if revision else "whole-files", "revision": revision,
                  "paths": args.paths, "paths_without_changes": unchanged},
        "files": files,
        "skipped_files": skipped,
        "ignored_blocks": blocks,
        "leads": sorted(leads, key=lambda lead: (-lead["lines"], lead["file"], lead["line"])),
        "not_analyzed": not_analyzed,
        "linters": detect_linters(repo, [f["path"] for f in files]),
    }


def main(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo", default=".", help="target repository (default: current directory)")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--range", help="diff REV against the working tree, or A..B, or A...B")
    mode.add_argument("--diff", action="store_true", help="limit PATH to the lines of the working diff")
    parser.add_argument("paths", nargs="*", help="files or folders")
    args = parser.parse_args(argv)
    try:
        report = run(args)
    except (ScanError, OSError) as error:
        print(json.dumps({"error": str(error)}))
        return 2
    print(json.dumps(report))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
