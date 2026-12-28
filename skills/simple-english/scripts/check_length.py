#!/usr/bin/env python3
"""Report long sentences and paragraphs in Markdown or plain text.

Read-only and standard library only. It reads the named files, or standard input
when there is no file or the file is "-". It reports each sentence of more than
25 words and each paragraph of more than 6 sentences, with the source line on
which it starts.

It skips code blocks, inline code, tables, headings, quotes, link reference
definitions, bare URLs and link targets. The text of a link counts. Each list
item counts as one sentence, including wrapped text and multiple paragraphs.
Nested items count separately. It finds blocks by the CommonMark rules, with the
GFM table, so a table needs its delimiter row. It reads English only, it has no
abbreviation list, and it does not parse HTML, so it reads an HTML comment as text.

Exit status: 0 when the input was read, also with findings. 1 with --strict and a
finding. 2 for a usage error or input that cannot be read.
"""

import argparse
import re
import sys

MAX_WORDS = 25
MAX_SENTENCES = 6

# Block starts, matched after the indentation. Tabs are spaces by then.
FENCE_RE = re.compile(r"(?:(`{3,})(?!.*`)|(~{3,}))")
HEADING_RE = re.compile(r"#{1,6}(\s|$)")
# A line of "=" or "-" under paragraph text makes that text a heading.
UNDERLINE_RE = re.compile(r"(=+|-+)$")
RULE_RE = re.compile(r"([-*_])( *\1){2,}$")
ITEM_RE = re.compile(r"([-*+]|(\d{1,9})[.)])( +|$)")
TASK_RE = re.compile(r"\[[ xX]\] +")
# The row under a table header.
DELIMITER_RE = re.compile(r"\|? *:?-+:? *(\| *:?-+:? *)*\|?$")
# A link reference definition: label, target and title, on one or more lines.
REFERENCE_RE = re.compile(
    r"""\[(?=\s*[^\s\]])(?:\\.|[^\\\[\]])+\]: *\n?(?:<(?:\\.|[^<>\n\\])*>|(?!<)(?:\\\S|\([^\s()]*\)|[^\s()\\])+)"""
    r"""(?:(?: +| *\n)(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\((?:\\.|[^()\\])*\)))?"""
    r""" *(?=\n|$)""")

# A code span stays in one paragraph, so it holds no empty line.
CODE_SPAN_RE = re.compile(r"(?<!`)(`+)(?!`)((?:(?!\n\n).)+?)(?<!`)\1(?!`)", re.S)
# The target can hold one level of brackets, as in a Wikipedia address.
TARGET = r"\((?:[^()]|\([^()]*\))*\)"
LINK_RE = re.compile(r"!?\[((?:[^\[\]]|\[[^\[\]]*\])*)\](?:" + TARGET + r"|\[[^\]]*\])")
URL_RE = re.compile(r"<[a-z][a-z0-9+.-]*:[^<>\s]*>|\bhttps?://[^\s<>]*[^\s<>.,;:!?)\]'\"]", re.I)
SENTENCE_END_RE = re.compile(r"""[.!?]+["'”’)\]*_]*(?=\s|$)""")


def cells(row):
    return len(re.split(r"(?<!\\)\|", row.strip().removeprefix("|").removesuffix("|")))


def blocks(text):
    """Return (first line number, text, is_item) for each paragraph and list item.

    This is the block step of CommonMark, with the GFM table. A line first
    continues the open containers, then starts new blocks, then adds text.
    """
    found = []
    # Open containers: None is a quote. A list item is
    # [content column, has content, index of its entry in found].
    boxes = []
    matched = 0  # how many of them the current line continues
    para, start = [], 0  # the lines of the open paragraph
    deep = False  # its last line is indented 4 or more
    leaf = ""  # another open block: a fence marker or "table"

    def drop_references():
        nonlocal start
        while match := REFERENCE_RE.match("\n".join(para)):
            used = match[0].count("\n") + 1
            del para[:used]
            start += used

    def close():
        drop_references()
        if para and None not in boxes:  # quoted text is not reported
            content = "\n".join(para)
            item = boxes[-1] if boxes else None
            if item and item[2] is not None:  # a later paragraph of the item
                first, previous, _ = found[item[2]]
                gap = start - first - previous.count("\n")
                found[item[2]] = (first, previous + "\n" * gap + content, True)
            else:
                if item:
                    item[2] = len(found)
                found.append((start, content, bool(item)))
        para.clear()

    def enter():
        """End what the line does not continue, before a new block."""
        nonlocal leaf
        close()
        del boxes[matched:]
        if boxes and boxes[-1]:
            boxes[-1][1] = True
        leaf = ""

    for number, raw in enumerate(text.split("\n"), 1):
        line = raw.expandtabs(4).rstrip()
        matched = 0
        for box in boxes:
            body = line.lstrip(" ")
            indent = len(line) - len(body)
            if box is None and indent < 4 and body.startswith(">"):
                line = body[1:].removeprefix(" ")
            elif box and indent >= box[0]:
                line = line[box[0]:]
            elif not (box and box[1] and not body):  # a blank line keeps a filled item
                break
            matched += 1

        body = line.lstrip(" ")
        indent = len(line) - len(body)
        if matched < len(boxes):
            leaf = ""  # only a paragraph goes on without its containers
        elif leaf and leaf != "table":
            end = body.rstrip(leaf[0])
            if indent < 4 and body.startswith(leaf) and not end:
                leaf = ""
            continue

        while True:  # new blocks; containers can hold more on the same line
            body = line.lstrip(" ")
            indent = len(line) - len(body)
            inside = bool(para) and matched == len(boxes)
            if indent >= 4:
                if not para:
                    enter()  # indented code, one line at a time
                    break
            elif body.startswith(">"):
                enter()
                boxes.append(None)
                matched += 1
                line = body[1:].removeprefix(" ")
                continue
            elif fence := FENCE_RE.match(body):
                enter()
                leaf = fence[0]
                break
            elif HEADING_RE.match(body):
                enter()
                break
            else:
                if inside and UNDERLINE_RE.match(body):
                    drop_references()
                    if para:  # a heading
                        para.clear()
                        break
                if RULE_RE.match(body):
                    enter()
                    break
                item = ITEM_RE.match(body)
                # Inside a paragraph, a list needs text and starts with 1.
                if item and not (inside and (item.end() == len(body) or int(item[2] or 1) != 1)):
                    enter()
                    # More than 4 spaces after the marker start code in the item.
                    spaces = len(item[3]) if 0 < len(item[3]) <= 4 else 1
                    used = len(item[1]) + spaces
                    boxes.append([indent + used, False, None])
                    matched += 1
                    line = body[used:]
                    continue
            # No new block: the line is blank or text.
            if not body:
                close()
                del boxes[matched:]
                leaf = ""
            elif (inside and not deep and indent < 4 and "|" in body and DELIMITER_RE.match(body)
                  and cells(para[-1]) == cells(body)):
                para.pop()
                close()
                leaf = "table"
            elif para:
                para.append(body)  # the same paragraph, also a lazy line
                deep = indent >= 4
            elif leaf != "table":
                first_in_item = matched and boxes[matched - 1] and not boxes[matched - 1][1]
                enter()
                start, deep = number, False
                task = TASK_RE.match(body) if first_in_item else None
                para.append(body[task.end():] if task else body)
            break
    close()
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
    for start, block, is_item in blocks(text):
        cleaned = clean(block)
        if is_item:
            words = [word for word in cleaned.split() if any(char.isalnum() for char in word)]
            offset = cleaned.count("\n", 0, len(cleaned) - len(cleaned.lstrip()))
            found = [(offset, words)] if words else []
        else:
            found = list(sentences(cleaned))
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
