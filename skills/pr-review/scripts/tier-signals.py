#!/usr/bin/env python3
"""Print the mechanical auto-tier signals of a change as JSON (see references/auto-tier.md).

Usage:
    tier-signals.py <range>          run `git diff --numstat` for the range in the current repository
    tier-signals.py --diff < FILE    read a unified diff, for example from `gh pr diff`
    tier-signals.py --numstat < FILE read `git diff --numstat` text, with or without -z

The script reports signals only. It does not pick a tier, and it does not decide whether a
change is logic-bearing or changes a public contract.
"""

import argparse
import json
import os
import re
import subprocess
import sys

KEYWORDS = ("auth", "login", "session", "security", "payment", "billing", "crypto", "token",
            "secret", "password", "permission", "acl")
HOT_DIRS = ("migrations", "middleware")

DOC_EXTENSIONS = (".md", ".mdx", ".txt", ".lock", ".snap")
LOCKFILES = ("package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "bun.lockb", "go.sum",
             "go.work.sum", "packages.lock.json", "Package.resolved", ".terraform.lock.hcl")
# Text files that control a build or its dependencies.
BUILD_TEXT = re.compile(r"^(requirements.*\.txt|CMakeLists\.txt)$")
CODE_EXTENSIONS = (".py", ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".mts", ".cts", ".go", ".rb", ".rs",
                   ".java", ".kt", ".cs", ".php", ".swift", ".c", ".cc", ".cpp", ".h", ".sh")
TEST_DIRS = ("test", "tests", "__tests__")
JS = ("js", "jsx", "ts", "tsx", "mjs", "cjs", "mts", "cts")
# Each pattern names the extensions it applies to, so that openapi.spec.yaml or
# pod_spec.go does not count as a test.
TEST_NAMES = tuple(re.compile(pattern) for pattern in (
    r"^test_.+\.py$",
    r"^conftest\.py$",
    r".\.(test|spec|e2e-spec|e2e-test)\.(%s|vue|svelte)$" % "|".join(JS),
    r".[_-](test|spec)\.(%s)$" % "|".join(JS),
    r"._test\.(go|py|rb|exs|dart|c|cc|cpp|rs)$",
    r"._spec\.(rb|lua|cr)$",
    # CamelCase suffixes. The capital letter keeps Contest.java out.
    r".(Test|Tests|TestCase|IT)\.(java|kt|kts|cs|swift|php|scala|groovy)$",
    r".Spec\.(kt|scala|groovy)$",
))

UNDECIDED = (
    "logic_bearing_production: read the production hunks",
    "changed_public_contract: a changed or removed contract is a hot-path hit",
    "config_only: a file counted as production can be configuration only",
)

ESCAPES = {"a": 7, "b": 8, "t": 9, "n": 10, "v": 11, "f": 12, "r": 13, '"': 34, "\\": 92}
QUOTED = r'"(?:[^"\\]|\\.)*"'
HUNK = re.compile(r"@@ -\d+(?:,(\d+))? \+\d+(?:,(\d+))? @@")


class InputError(Exception):
    pass


def unquote(path):
    """Undo the C-style quoting that Git applies to unusual paths."""
    if len(path) < 2 or not (path.startswith('"') and path.endswith('"')):
        return path
    out = bytearray()
    for match in re.finditer(r"\\([0-7]{3})|\\(.)|([^\\]+)", path[1:-1]):
        octal, escape, plain = match.groups()
        if octal:
            out.append(int(octal, 8))
        elif escape:
            out.append(ESCAPES.get(escape, ord(escape[0]) & 0xFF))
        else:
            out += plain.encode("utf-8", "surrogateescape")
    return out.decode("utf-8", "surrogateescape")


def split_rename(field):
    """Return (old, new) from the path field of plain numstat output. old is None without a rename."""
    brace = re.match(r"^(.*)\{(.*) => (.*)\}(.*)$", field)
    if brace:
        prefix, old, new, suffix = brace.groups()
        return tuple((prefix + part + suffix).replace("//", "/").lstrip("/") for part in (old, new))
    pair = re.match(r"^(%s|.+?) => (%s|.+)$" % (QUOTED, QUOTED), field)
    if pair:
        return unquote(pair.group(1)), unquote(pair.group(2))
    return None, unquote(field)


def parse_numstat(text):
    """Return (added, old_path, new_path) entries. added is None for a binary file."""
    nul = "\0" in text
    records = iter(text.split("\0" if nul else "\n"))
    entries = []
    for record in records:
        if not record.strip():
            continue
        parts = record.split("\t", 2)
        if len(parts) != 3 or not all(re.match(r"^(\d+|-)$", count) for count in parts[:2]):
            raise InputError("not a numstat line: %r" % record)
        added = None if parts[0] == "-" else int(parts[0])
        if not nul:
            old, new = split_rename(parts[2].rstrip("\r"))
        elif parts[2]:
            old, new = None, parts[2]
        else:  # -z writes a rename as an empty path, then the old path, then the new path.
            old, new = next(records, ""), next(records, "")
        if not new:
            raise InputError("numstat line without a path: %r" % record)
        entries.append((added, old, new))
    return entries


def from_range(diff_range):
    if diff_range.startswith("-"):
        raise InputError("a diff range cannot start with '-'")
    result = subprocess.run(["git", "diff", "--numstat", "-z", "--find-renames", "--no-relative",
                             "--no-ext-diff", diff_range, "--"], capture_output=True, check=False)
    if result.returncode != 0:
        raise InputError(result.stderr.decode("utf-8", "replace").strip() or "git failed")
    return parse_numstat(result.stdout.decode("utf-8", "surrogateescape"))


def strip_prefix(path):
    """Drop the first folder, such as a/ or b/, as `git apply` does."""
    return path.split("/", 1)[-1]


def marker_path(line):
    """Return the path of a `---` or `+++` line, or None for /dev/null."""
    field = line[4:]
    quoted = re.match(QUOTED, field)
    path = unquote(quoted.group()) if quoted else field.split("\t")[0].rstrip("\r")
    return None if path == "/dev/null" else strip_prefix(path)


def header_path(rest):
    """Return the path of a `diff --git a/P b/P` line. A rename has its own header lines."""
    pair = re.match(r"(%s|.+?) (%s|.+)$" % (QUOTED, QUOTED), rest)
    # An unquoted path can contain spaces, so find the space that gives two equal paths.
    for space in (found.start() for found in re.finditer(" ", rest)):
        old, new = unquote(rest[:space]), unquote(rest[space + 1:])
        if strip_prefix(old) == strip_prefix(new):
            return strip_prefix(new)
    return strip_prefix(unquote(pair.group(2))) if pair else None


def from_diff(data):
    """Count a unified diff without Git, so that no repository is created or changed."""
    if not data.strip():
        return []
    lines = data.decode("utf-8", "surrogateescape").split("\n")
    if lines[-1] == "":
        lines.pop()
    files, current, in_header, index = [], None, False, 0

    def add_file(path=None):
        files.append({"added": 0, "old": None, "new": path})
        return files[-1]

    while index < len(lines):
        line = lines[index]
        index += 1
        if line.startswith("diff --git "):
            current, in_header = add_file(header_path(line[11:].rstrip("\r"))), True
        elif line.startswith(("diff --cc ", "diff --combined ")):
            raise InputError("a combined diff is not supported")
        elif line.startswith("--- ") and index < len(lines) and lines[index].startswith("+++ "):
            if not in_header:
                current, in_header = add_file(), True
            current["new"] = marker_path(lines[index]) or marker_path(line) or current["new"]
            index += 1
        elif in_header and line.startswith(("rename from ", "rename to ", "copy to ")):
            path = unquote(line.split(" ", 2)[2].rstrip("\r"))
            current["old" if line.startswith("rename from ") else "new"] = path
        elif in_header and (line.startswith("GIT binary patch")
                            or line.startswith("Binary files ") and line.rstrip("\r").endswith(" differ")):
            current["added"] = None
        elif HUNK.match(line):
            if current is None:
                raise InputError("a hunk without a file header: %r" % line)
            in_header = False
            # The counts of the header say where the hunk ends, so content can start with +++ or ---.
            old_left, new_left = (int(count or 1) for count in HUNK.match(line).groups())
            while old_left > 0 or new_left > 0:
                if index >= len(lines):
                    raise InputError("the diff ends inside a hunk")
                mark = lines[index][:1]
                index += 1
                if mark == "+":
                    new_left -= 1
                    current["added"] += 1
                elif mark == "-":
                    old_left -= 1
                elif mark in (" ", "", "\r"):
                    old_left, new_left = old_left - 1, new_left - 1
                elif mark != "\\":
                    raise InputError("not a hunk line: %r" % lines[index - 1])
    if not files or not all(entry["new"] for entry in files):
        raise InputError("no file header that names a path was found in the diff")
    return [(entry["added"], entry["old"], entry["new"]) for entry in files]


def is_test(path):
    *folders, name = path.split("/")
    if any(folder in TEST_DIRS or folder.endswith(".Tests") for folder in folders):
        return True
    return any(pattern.search(name) for pattern in TEST_NAMES)


def is_low_risk(path):
    """True for docs, tests, lockfiles, and snapshots."""
    *folders, name = path.split("/")
    if BUILD_TEXT.match(name):
        return False
    return (name.lower().endswith(DOC_EXTENSIONS)
            or (bool(folders) and folders[0] == "docs")
            or name in LOCKFILES
            or (re.match(r"^LICENSE([.-].*)?$", name) is not None and not name.lower().endswith(CODE_EXTENSIONS))
            or is_test(path))


def words(stem):
    """Split a file stem into words at punctuation and camelCase boundaries."""
    spaced = re.sub(r"([a-z0-9])([A-Z])|([A-Z])([A-Z][a-z])", r"\1\3 \2\4", stem)
    return [word.lower() for word in re.split(r"[^A-Za-z0-9]+", spaced) if word]


def hot_rules(path):
    """Return the hot-path rules that the path matches."""
    *folders, name = path.split("/")
    stem = os.path.splitext(name)[0]
    segments = {part.lower() for part in [*folders, name, stem]}
    stem_words = set(words(stem))
    rules = ["keyword:%s" % word for word in KEYWORDS if word in segments or word in stem_words]
    rules += ["glob:*/%s/*" % folder for folder in HOT_DIRS
              if folder in (part.lower() for part in folders)]
    if name.lower().endswith(".sql"):
        rules.append("glob:*.sql")
    return rules


def signals(entries):
    report = {"files": len(entries), "added": 0, "prod_files": 0, "prod_added": 0,
              "low_risk_only": bool(entries), "hot_path_hits": [], "undecided": list(UNDECIDED)}
    for added, old, new in entries:
        paths = [path for path in (old, new) if path]
        report["added"] += added or 0
        # A rename counts as production when either side is production.
        if not all(is_low_risk(path) for path in paths):
            report["low_risk_only"] = False
            report["prod_files"] += 1
            report["prod_added"] += added or 0
        for path in paths:
            report["hot_path_hits"] += [{"path": path, "rule": rule} for rule in hot_rules(path)]
    return report


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("range", nargs="?", help="diff range, such as main...feature or a commit")
    source.add_argument("--diff", action="store_true", help="read a unified diff on stdin")
    source.add_argument("--numstat", action="store_true", help="read numstat text on stdin")
    args = parser.parse_args(argv)
    try:
        if args.diff:
            entries = from_diff(sys.stdin.buffer.read())
        elif args.numstat:
            entries = parse_numstat(sys.stdin.buffer.read().decode("utf-8", "surrogateescape"))
        else:
            entries = from_range(args.range)
    except (InputError, OSError) as error:
        print("error: %s" % error, file=sys.stderr)
        return 2
    print(json.dumps(signals(entries), indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
