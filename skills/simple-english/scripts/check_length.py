#!/usr/bin/env python3
"""Report long sentences and paragraphs in Markdown or plain text.

Read-only and standard library only. It reads the named files, or standard input
when there is no file or the file is "-". It reports each sentence of more than
25 words and each paragraph of more than 6 sentences, with the source line on
which it starts.

It skips code blocks, inline code, tables, headings, quotes, link reference
definitions, bare URLs and link targets. The text of a link counts. Each list
item is a block of its own. It reads English only, it has no abbreviation list,
and it does not parse HTML, so it reads an HTML comment as text.

Exit status: 0 when the input was read, also with findings. 1 with --strict and a
finding. 2 for a usage error or input that cannot be read.
"""

import argparse
import re
import sys

MAX_WORDS = 25
MAX_SENTENCES = 6

FENCE_RE = re.compile(r"(`{3,}|~{3,})(.*)")
ITEM_RE = re.compile(r"((?:[-*+]|\d{1,9}[.)])(?:[ \t]+|$))(\[[ xX]\][ \t]+)?")
HEADING_RE = re.compile(r"#{1,6}(\s|$)")
# A line of "=" or "-" under paragraph text makes that text a heading.
UNDERLINE_RE = re.compile(r"(=+|-+)$")
RULE_RE = re.compile(r"([-*_])(\s*\1){2,}$")
SEPARATOR_RE = re.compile(r"(?=.*\|)\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$")
REFERENCE_RE = re.compile(r"\[[^\]]+\]:\s*\S")

CODE_SPAN_RE = re.compile(r"(?<!`)(`+)(?!`)(.+?)(?<!`)\1(?!`)", re.S)
# The target can hold one level of brackets, as in a Wikipedia address.
TARGET = r"\((?:[^()]|\([^()]*\))*\)"
LINK_RE = re.compile(r"!?\[((?:[^\[\]]|\[[^\[\]]*\])*)\](?:" + TARGET + r"|\[[^\]]*\])")
URL_RE = re.compile(r"<[a-z][a-z0-9+.-]*:[^<>\s]*>|\bhttps?://[^\s<>]*[^\s<>.,;:!?)\]'\"]", re.I)
SENTENCE_END_RE = re.compile(r"""[.!?]+["'”’)\]*_]*(?=\s|$)""")


def blocks(text):
    """Return (first line number, text) for each paragraph and list item."""
    found, current = [], []
    start = 0
    fence, fence_column = "", 0
    items = []  # content column of each open list item
    blank = True
    quote = table = code = False

    def flush():
        if current:
            found.append((start, "\n".join(current)))
            current.clear()

    for number, raw in enumerate(text.split("\n"), 1):
        line = raw.expandtabs(4).rstrip()
        body = line.lstrip()
        indent = len(line) - len(body)
        match = FENCE_RE.match(body)
        if fence:
            # A line indented 4 more than the opening fence is code, not the closing fence.
            if (match and indent < fence_column + 4 and match.group(1).startswith(fence)
                    and not match.group(2).strip()):
                fence, blank = "", True
            continue
        if not body:
            flush()
            blank, quote, table = True, False, False
            continue
        after_blank, blank = blank, False
        # Indented code starts after a blank line or a heading, never inside a paragraph.
        base = next((column for column in reversed(items) if column <= indent), 0)
        if indent >= base + 4 and (code or (after_blank and not current)):
            code = True
            blank = True
            continue
        code = False
        item = None if RULE_RE.match(body) else ITEM_RE.match(body)
        if after_blank or item:
            while items and indent < items[-1]:
                items.pop()
        if item:
            flush()
            quote = table = False
            marker = item.group(1)
            # More than 4 spaces after the marker start code inside the item.
            width = len(marker) if len(marker) - len(marker.rstrip()) <= 4 else len(marker.rstrip()) + 1
            items.append(indent + width)
            if len(marker) > width:
                blank = code = True
                continue
            body = body[item.end():]
            indent += width
            match = FENCE_RE.match(body)
        # A backtick in the info text means an inline code span, not a fence.
        if match and not (match.group(1)[0] == "`" and "`" in match.group(2)):
            flush()
            fence, fence_column = match.group(1), indent
            quote = table = False
            continue
        if body.startswith(">"):
            flush()
            quote = True
            continue
        if HEADING_RE.match(body):
            flush()
            quote = table = False
            blank = True
            continue
        if table:
            continue
        if SEPARATOR_RE.match(body) and ("|" in body) and current and "|" in current[-1]:
            current.pop()
            flush()
            table = True
            continue
        if UNDERLINE_RE.match(body) and current:
            current.clear()
            blank = True
            continue
        if RULE_RE.match(body) or body.startswith("|"):
            flush()
            quote = False
            table = body.startswith("|")
            blank = not table
            continue
        if quote:
            continue  # lazy continuation of the quote
        if not current and REFERENCE_RE.match(body):
            continue
        if not current:
            start = number
        current.append(body)
    flush()
    return found


def clean(block):
    """Remove code, link targets and URLs, and keep the number of lines."""
    def keep_lines(match, text=""):
        return text + "\n" * (match.group(0).count("\n") - text.count("\n"))

    block = CODE_SPAN_RE.sub(keep_lines, block)
    block = LINK_RE.sub(lambda match: keep_lines(match, match.group(1)), block)
    return URL_RE.sub("", block)


def sentences(block):
    """Yield (line offset, words) for each sentence of a cleaned block."""
    begin = 0
    ends = [match.end() for match in SENTENCE_END_RE.finditer(block)] + [len(block)]
    for end in ends:
        part = block[begin:end]
        words = [word for word in part.split() if any(char.isalnum() for char in word)]
        if words:
            yield block.count("\n", 0, begin + len(part) - len(part.lstrip())), words
        begin = end


def report(name, text):
    """Return one line for each finding in the text of one input."""
    findings = []
    for start, block in blocks(text):
        found = list(sentences(clean(block)))
        if len(found) > MAX_SENTENCES:
            findings.append((start, f"paragraph has {len(found)} sentences (limit {MAX_SENTENCES})"))
        for offset, words in found:
            if len(words) > MAX_WORDS:
                findings.append((start + offset, f"sentence has {len(words)} words "
                                 f"(limit {MAX_WORDS}): {' '.join(words[:8])}..."))
    return [f"{name}:{number}: {message}" for number, message in findings]


def read(path):
    if path == "-":
        return "<stdin>", sys.stdin.buffer.read().decode("utf-8-sig")
    with open(path, encoding="utf-8-sig") as handle:
        return path, handle.read()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("files", nargs="*", metavar="FILE", help="default: standard input")
    parser.add_argument("--strict", action="store_true", help="exit 1 on a finding")
    args = parser.parse_args(argv)
    total, failed = 0, False
    for path in args.files or ["-"]:
        try:
            name, text = read(path)
        except (OSError, UnicodeDecodeError) as error:
            print(f"error: cannot read {path}: {error}", file=sys.stderr)
            failed = True
            continue
        findings = report(name, text)
        total += len(findings)
        for finding in findings:
            print(finding)
    print(f"summary: {total} findings")
    if failed:
        return 2
    return 1 if args.strict and total else 0


if __name__ == "__main__":
    sys.exit(main())
