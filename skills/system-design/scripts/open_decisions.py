#!/usr/bin/env python3
"""List the open questions and the endpoints with no access decision in a design file.

Read-only and standard library only. It reads one Markdown design file and finds
its tables by their columns, so the section headings can differ:

  open question table  a column that starts with "Question", and "Status"
  endpoint table       "Endpoint" and "Who may use it"

It lists each question whose Status is not `decided`, and each endpoint whose
access cell is empty, "-", "?", or "TBD". It ignores tables in fenced code blocks.
A table that it does not find is reported as unknown, never as "nothing open".

Exit status: 0 when the file was read, also with open items or a missing table,
because the script reports and is not a gate. 2 for a usage error or a file that
cannot be read.
"""

import argparse
import re
import sys
from pathlib import Path

ACCESS = "who may use it"
NO_ACCESS = {"", "-", "?", "tbd"}
FENCE_RE = re.compile(r"(`{3,}|~{3,})(.*)")
PIPE_RE = re.compile(r"(?<!\\)\|")
SEPARATOR_RE = re.compile(r":?-+:?")


def cells(line):
    """Return the cells of a table row, or None when the line is not one."""
    parts = PIPE_RE.split(line.strip())
    if len(parts) < 2:
        return None
    if not parts[0]:
        parts = parts[1:]
    if parts and not parts[-1]:
        parts = parts[:-1]
    return [part.strip() for part in parts]


def normalize(cell):
    return re.sub(r"[`*_]", "", cell).strip().lower()


def unfenced_lines(text):
    """Yield (number, line), with each line of a fenced code block left blank."""
    fence = ""
    for number, line in enumerate(text.split("\n"), 1):
        match = FENCE_RE.match(line.strip())
        if fence:
            if match and match.group(1).startswith(fence) and not match.group(2).strip():
                fence = ""
            yield number, ""
        elif match:
            fence = match.group(1)
            yield number, ""
        else:
            yield number, line


def tables(text):
    """Yield (header names, rows) for each table. A row is (line number, {name: cell})."""
    lines = list(unfenced_lines(text))
    index = 0
    while index + 1 < len(lines):
        header = cells(lines[index][1])
        separator = cells(lines[index + 1][1])
        if not (header and separator and all(SEPARATOR_RE.fullmatch(c) for c in separator)):
            index += 1
            continue
        names = [normalize(c) for c in header]
        rows = []
        index += 2
        while index < len(lines):
            number, line = lines[index]
            row = cells(line)
            if row is None:
                break
            if any(row):
                row += [""] * (len(names) - len(row))
                rows.append((number, dict(zip(names, row))))
            index += 1
        yield names, rows


def report(text):
    """Return the report lines for the text of one design file."""
    questions, endpoints = [], []
    has_questions = has_endpoints = False
    for names, rows in tables(text):
        question = next((n for n in names if n.startswith("question")), None)
        if question and "status" in names:
            has_questions = True
            questions += [(number, row, question) for number, row in rows]
        if "endpoint" in names and ACCESS in names:
            has_endpoints = True
            endpoints += rows

    out, counts = [], []
    if has_questions:
        still_open = [q for q in questions if normalize(q[1]["status"]) != "decided"]
        for number, row, question in still_open:
            out.append(f"line {number}: open question {row.get('id') or '(no ID)'}: "
                       f"{row[question] or '(no text)'} | Affects: {row.get('affects') or '(empty)'} "
                       f"| Default: {row.get('default') or '(empty)'}")
        counts.append(f"{len(still_open)} open of {len(questions)} questions")
    else:
        out.append("open question table: not found, so open questions are unknown "
                   "(it needs a Question column and a Status column)")
        counts.append("open questions not found")
    if has_endpoints:
        no_access = [e for e in endpoints if normalize(e[1][ACCESS]) in NO_ACCESS]
        for number, row in no_access:
            out.append(f"line {number}: endpoint with no access: {row['endpoint'] or '(no name)'}")
        counts.append(f"{len(no_access)} of {len(endpoints)} endpoints with no access")
    else:
        out.append("endpoint table: not found, so endpoint access is unknown "
                   "(it needs the columns Endpoint and Who may use it)")
        counts.append("endpoints not found")
    out.append("summary: " + ", ".join(counts))
    return out


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("design_file", type=Path)
    args = parser.parse_args(argv)
    try:
        text = args.design_file.read_text(encoding="utf-8-sig")
    except (OSError, UnicodeDecodeError) as error:
        print(f"error: cannot read {args.design_file}: {error}", file=sys.stderr)
        return 2
    print("\n".join(report(text)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
