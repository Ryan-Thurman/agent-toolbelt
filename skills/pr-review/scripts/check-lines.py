#!/usr/bin/env python3
"""Sort review findings by the changed lines of a diff (see references/fan-out.md section 3).

Usage:
    check-lines.py <raw-diff> <findings.json> <repo-root>

The findings file holds a findings array, or an object with `findings`. The output is one JSON
object with three lists, and each finding is in exactly one of them:

    kept      the findings, unchanged
    outside   {"finding": ..., "reason": "outside the diff"}
    flagged   {"finding": ..., "reason": ...} for the critic to decide

A changed line is an added line, or the new-side line next to a removed block. Exit status 2
means that the input cannot be read, so no finding was sorted.
"""

import argparse
import json
import os
import re
import sys

ESCAPES = {"a": 7, "b": 8, "t": 9, "n": 10, "v": 11, "f": 12, "r": 13, '"': 34, "\\": 92}
QUOTED = r'"(?:[^"\\]|\\.)*"'
HUNK = re.compile(r"@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@")

OUTSIDE = "outside the diff"
NO_LINES = "no usable file or line numbers"
NOT_THERE = "existingCode is not at the cited lines"
NO_TEXT = "the text of the cited lines is not available"


class InputError(Exception):
    pass


# The path helpers below are copies from tier-signals.py. Its file name has a hyphen, so an
# import of it needs dynamic loading.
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


def read_hunk(lines, index, header, entry):
    """Record the lines of one hunk in the entry and return the index after the hunk."""
    old_left, start, new_left = header.groups()
    old_left, start, new_left = int(old_left or 1), int(start), int(new_left or 1)
    if start or new_left:
        entry["has_new_side"] = True
    # A hunk without new-side lines names the line before the removed block.
    new_no = start if new_left else start + 1
    # The counts of the header say where the hunk ends, so content can start with +++ or ---.
    while old_left > 0 or new_left > 0:
        if index >= len(lines):
            raise InputError("the diff ends inside a hunk")
        mark, text = lines[index][:1], lines[index][1:]
        index += 1
        if mark == "+":
            new_left -= 1
            entry["changed"].add(new_no)
        elif mark == "-":
            old_left -= 1
            entry["changed"].update((new_no - 1, new_no))
            continue
        elif mark in (" ", "", "\r"):
            old_left, new_left = old_left - 1, new_left - 1
        elif mark == "\\":
            continue
        else:
            raise InputError("not a hunk line: %r" % lines[index - 1])
        entry["text"][new_no] = text
        new_no += 1
    return index


def parse_diff(data):
    """Return {path: entry} for each file of the diff. Both paths of a rename share one entry."""
    lines = data.decode("utf-8", "surrogateescape").split("\n")
    if lines[-1] == "":
        lines.pop()
    files, current, in_header, index = [], None, False, 0

    def add_file(path=None):
        files.append({"old": None, "new": path, "text": {}, "changed": set(), "has_new_side": False})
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
            old, new = marker_path(line), marker_path(lines[index])
            current["new"] = new or old or current["new"]
            index += 1
        elif in_header and line.startswith(("rename from ", "rename to ", "copy to ")):
            path = unquote(line.split(" ", 2)[2].rstrip("\r"))
            current["old" if line.startswith("rename from ") else "new"] = path
        elif line.startswith("@@"):
            header = HUNK.match(line)
            if current is None or not header:
                raise InputError("a hunk without a file header, or a broken hunk header: %r" % line)
            in_header = False
            index = read_hunk(lines, index, header, current)
    if not files or not all(entry["new"] for entry in files):
        raise InputError("no file header that names a path was found in the diff")
    paths = {entry["new"]: entry for entry in files}
    for entry in files:
        if entry["old"]:
            paths.setdefault(entry["old"], entry)
    return paths


def collapse(text):
    return " ".join(text.split())


def file_lines(root, path):
    """Return the lines of a file inside the repository root, or an empty list."""
    real_root = os.path.realpath(root)
    try:
        real = os.path.realpath(os.path.join(real_root, path))
        if os.path.commonpath([real_root, real]) != real_root or not os.path.isfile(real):
            return []
        with open(real, "rb") as handle:
            lines = handle.read().decode("utf-8", "surrogateescape").split("\n")
    except (OSError, ValueError):
        return []
    if lines[-1] == "":
        lines.pop()
    return lines


def quote_problem(quote, start, end, entry, root, path):
    """Return why the quote is not confirmed at the lines, or None when it is there."""
    end = max(end, start + len(quote.strip("\n").split("\n")) - 1)
    shown = entry["text"] if entry else {}
    found, on_disk, complete = [], None, True
    for number in range(start, end + 1):
        # The diff comes first, because the checkout can be on another commit.
        if number in shown:
            found.append(shown[number])
            continue
        if on_disk is None:
            on_disk = file_lines(root, path)
        if number > len(on_disk):
            complete = False
            break
        found.append(on_disk[number - 1])
    if collapse(quote) in collapse("\n".join(found)):
        return None
    return NOT_THERE if complete else NO_TEXT


def line_number(value):
    return type(value) is int and value > 0


def classify(finding, paths, root):
    """Return (list name, reason) for one finding."""
    if not isinstance(finding, dict):
        return "flagged", NO_LINES
    path, start = finding.get("file"), finding.get("lineStart")
    end = finding.get("lineEnd")
    end = start if end is None else end
    if not (isinstance(path, str) and path and line_number(start) and line_number(end) and end >= start):
        return "flagged", NO_LINES
    if os.path.isabs(path):
        inside = os.path.relpath(os.path.realpath(path), os.path.realpath(root))
        path = path if inside.startswith("..") else inside
    while path.startswith("./"):
        path = path[2:]
    entry = paths.get(path)
    # A deleted, emptied, renamed-only, mode-only, or binary file has no lines to compare.
    if entry and not entry["has_new_side"]:
        return "kept", None
    quote = finding.get("existingCode")
    if isinstance(quote, str) and quote.strip():
        # After a rename, the file is on disk under its new path.
        problem = quote_problem(quote, start, end, entry, root, entry["new"] if entry else path)
        if problem:
            return "flagged", problem
    if entry and any(start <= number <= end for number in entry["changed"]):
        return "kept", None
    return "outside", OUTSIDE


def sort_findings(findings, paths, root):
    report = {"kept": [], "outside": [], "flagged": []}
    for finding in findings:
        name, reason = classify(finding, paths, root)
        report[name].append(finding if name == "kept" else {"finding": finding, "reason": reason})
    return report


def read_inputs(diff_file, findings_file, root):
    with open(diff_file, "rb") as handle:
        data = handle.read()
    if not data.strip():
        raise InputError("the diff is empty")
    with open(findings_file, "rb") as handle:
        findings = json.loads(handle.read().decode("utf-8", "surrogateescape"))
    if isinstance(findings, dict):
        findings = findings.get("findings")
    if not isinstance(findings, list):
        raise InputError("the findings file holds no findings array")
    if not os.path.isdir(root):
        raise InputError("the repository root is not a folder: %s" % root)
    return parse_diff(data), findings


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("diff", help="the raw unified diff")
    parser.add_argument("findings", help="the findings JSON")
    parser.add_argument("root", help="the repository root")
    args = parser.parse_args(argv)
    try:
        paths, findings = read_inputs(args.diff, args.findings, args.root)
    except (InputError, OSError, ValueError) as error:
        print("error: %s" % error, file=sys.stderr)
        return 2
    json.dump(sort_findings(findings, paths, args.root), sys.stdout, indent=2)
    print()
    return 0


if __name__ == "__main__":
    sys.exit(main())
