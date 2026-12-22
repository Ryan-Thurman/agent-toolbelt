#!/usr/bin/env python3
"""Check the frontmatter of skills and commands without a YAML library.

It rejects the mistakes that make a one-line scalar invalid or cut it short. It is
not a YAML parser. A skill name must also match its folder.
"""

import re
import sys
from pathlib import Path

SKILLS = ("skills/*/SKILL.md", "plugins/*/skills/*/SKILL.md")
COMMANDS = ("commands/*.md", "plugins/*/commands/*.md")
DOUBLE_VALUE = r'"(?:[^"\\]|\\[0abt\tnvfre "/\\N_LPxuU])*"'
DOUBLE = re.compile(DOUBLE_VALUE + r"(\s+#.*)?$")
SINGLE = re.compile(r"'(?:[^']|'')*'(\s+#.*)?$")
BLOCK = re.compile(r"[|>][-+0-9]*(\s+#.*)?$")
KEY = re.compile(r"([A-Za-z0-9_][A-Za-z0-9_.-]*):(?:\s+(.*))?$")
# One item of a one-line flow sequence: a quoted value, or a plain value without flow characters,
# ":", "?", or " #". Some YAML parsers reject ":" and "?" there, so such an item needs quotes.
# A plain item ends on a character that is not a space, so that a broken list fails in linear time.
QUOTED_ITEM = DOUBLE_VALUE + r"|'(?:[^']|'')*'"
PLAIN_ITEM = r"""(?!-[\s,\]])[^\s,\[\]{}#&*!|>'"%@`:?](?:(?:(?!\s#)[^,\[\]{}:?])*[^\s,\[\]{}:?])?"""
ITEM = "(?:%s|%s)" % (QUOTED_ITEM, PLAIN_ITEM)
FLOW = re.compile(r"\[\s*(?:%s\s*(?:,\s*%s\s*)*(?:,\s*)?)?\](\s+#.*)?$" % (ITEM, ITEM))
# Values that a host reads as text.
TEXT_KEYS = ("name", "description")


def plain_problem(value):
    if re.search(r":(\s|$)", value):
        return 'plain value contains ": "; put quotes around it'
    if re.search(r"\s#", value):
        return 'plain value contains " #", which starts a comment; put quotes around it'
    return None


def scalar_problem(value):
    if not value or value.startswith("#"):
        return None
    if value[0] in "\"'":
        pattern = DOUBLE if value[0] == '"' else SINGLE
        return None if pattern.match(value) else "quoted value is not valid YAML"
    if FLOW.match(value):
        return None
    if value[0] in "|>":
        return None if BLOCK.match(value) else "plain value starts with | or >; put quotes around it"
    if value[0] in ",[]{}#&*!%@`" or re.match(r"[-?:](\s|$)", value):
        return f"plain value starts with {value[0]!r}; put quotes around it"
    return plain_problem(value)


def read_frontmatter(lines):
    """Return the top-level values and the problems as (line number, text)."""
    fields, problems = {}, []
    first = ""  # first character of the current top-level value
    for number, line in enumerate(lines, start=2):
        text = line.strip()
        if not text or text.startswith("#"):
            continue
        problem = None
        if line[0] in " \t" or re.match(r"-(\s|$)", line):
            if first in ("|", ">"):
                continue
            if first:
                problem = plain_problem(text) if first not in "\"'" else None
            else:
                item = re.sub(r"^(-\s+)+", "", text)
                nested = KEY.match(item)
                problem = scalar_problem((nested.group(2) or "") if nested else item)
        else:
            match = KEY.match(line.rstrip())
            if match:
                value = (match.group(2) or "").strip()
                fields[match.group(1)] = value
                first = value[:1]
                problem = scalar_problem(value)
                if match.group(1) in TEXT_KEYS and FLOW.match(value):
                    problem = f"{match.group(1)} must be text; put quotes around it"
            else:
                problem = 'line is not "key: value"'
        if problem:
            problems.append((number, problem))
    return fields, problems


def name_problems(name, folder):
    if name[:1] in "\"'":
        name = name[1:-1]
    if name != folder:
        yield f"name {name!r} differs from its folder {folder!r}"
    if not re.fullmatch(r"[a-z0-9-]+", name):
        yield f"name {name!r} must use only lower-case letters, digits, and hyphens"
    if len(name) > 64:
        yield f"name has {len(name)} characters, limit is 64"


def check(path, is_skill):
    lines = path.read_text(encoding="utf-8").split("\n")
    if lines[0].rstrip() != "---":
        return ["frontmatter must start on line 1"] if is_skill else []
    end = next((i for i, line in enumerate(lines[1:], 1) if line.rstrip() == "---"), None)
    if end is None:
        return ["frontmatter has no closing --- line"]
    fields, problems = read_frontmatter(lines[1:end])
    found = [f"line {number}: {text}" for number, text in problems]
    if is_skill:
        found += name_problems(fields.get("name", ""), path.parent.name)
    return found


def main():
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
    status = 0
    for patterns, is_skill in ((SKILLS, True), (COMMANDS, False)):
        for pattern in patterns:
            for path in sorted(root.glob(pattern)):
                for problem in check(path, is_skill):
                    print(f"! {path.relative_to(root)}: {problem}", file=sys.stderr)
                    status = 1
    return status


if __name__ == "__main__":
    sys.exit(main())
