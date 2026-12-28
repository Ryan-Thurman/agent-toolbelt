#!/usr/bin/env python3
"""Report long sentences and paragraphs in Markdown or plain text.

Read-only and standard library only. It reads the named files, or standard input
when there is no file or the file is "-". It reports each sentence of more than
25 words and each paragraph of more than 6 sentences, with the source line on
which it starts.

It skips code blocks, inline code, tables, headings, quotes, link reference
definitions, bare URLs and link targets. The text of a link counts. Each list
item counts as one sentence, including wrapped text and multiple paragraphs.
Nested items count separately. It finds blocks, code spans and links by the
CommonMark rules, with the GFM table, so a table needs its delimiter row. It reads
English only, it has no abbreviation list, and it does not parse HTML, so it reads
an HTML comment as text.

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
# The parts of inline text and of a link. A backslash hides ASCII punctuation.
TOKEN_RE = re.compile(
    r"\\([!-/:-@\[-`{-~]|(?=\n))"  # an escape, or a hard line break
    r"|(`+)"
    r"|(<[a-zA-Z][a-zA-Z0-9+.-]{1,31}:[^<>\x00-\x20]*>)"  # an autolink
    r"|(!?\[)|(\])")
SPACE_RE = re.compile(r"[ \n]*")  # a paragraph holds no empty line
LABEL_RE = re.compile(r"\[((?:\\.|[^\\\[\]])*)\]", re.S)
ANGLE_RE = re.compile(r"<(?:\\.|[^<>\n\\])*>")
TITLE_RE = re.compile(r""""(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\((?:\\.|[^()\\])*\)""", re.S)
LINE_END_RE = re.compile(r" *(?=\n|$)")
URL_RE = re.compile(r"""\bhttps?://[^\s<>]*[^\s<>.,;:!?)\]'"]""", re.I)
SENTENCE_END_RE = re.compile(r"""[.!?]+["'”’)\]*_]*(?=\s|$)""")


def space_end(text, at):
    return SPACE_RE.match(text, at).end()


def destination_end(text, at):
    """Return the end of the link destination at `at`, or None."""
    if text.startswith("<", at):
        angle = ANGLE_RE.match(text, at)
        return angle.end() if angle else None
    depth = 0
    while at < len(text) and text[at] > " ":
        if text[at] == "\\" and text[at + 1:at + 2] > " ":
            at += 1
        elif text[at] == "(":
            depth += 1
        elif text[at] == ")":
            if not depth:
                break
            depth -= 1
        at += 1
    return None if depth else at


def title_end(text, at):
    """Return the end of a title that follows a destination ending at `at`, or None."""
    begin = space_end(text, at)
    title = TITLE_RE.match(text, begin) if begin > at else None
    return title.end() if title else None


def label_key(label):
    return " ".join(label.split()).casefold()


def definition(text):
    """Return (label, end) of the link reference definition at the start, or None."""
    label = LABEL_RE.match(text)
    if not label or not label[1].strip() or not text.startswith(":", label.end()):
        return None
    begin = space_end(text, label.end() + 1)
    end = destination_end(text, begin)
    if end is None or end == begin:
        return None
    # A title with text after it is no title; the definition can end before it.
    for stop in (title_end(text, end), end):
        if stop is not None and (rest := LINE_END_RE.match(text, stop)):
            return label_key(label[1]), rest.end()
    return None


def link_end(text, at, inner, labels):
    """Return where a link ends whose text `inner` closes before `at`, or None."""
    if text.startswith("(", at):
        # What comes first is the destination, also a quote: [a]( "two words") is no link.
        end = destination_end(text, space_end(text, at + 1))
        if end is not None:
            end = space_end(text, title_end(text, end) or end)
            if text.startswith(")", end):
                return end + 1
    # [text][label], [label][] and [label] are links only with a definition.
    label = LABEL_RE.match(text, at)
    name = (label and label[1]) or inner  # "[ ]" names no definition
    if label_key(name) in labels:
        return label.end() if label else at
    return None


def visible(text, labels):
    """Return what a reader sees of one paragraph, with the same number of lines.

    Code, autolinks and link targets go. The text of a link or image stays.
    """
    out, openers = [], []  # an opener: [index in out, text start, is image, active]
    at = 0

    def skip(end):
        nonlocal at
        out.append("\n" * text.count("\n", at, end))
        at = end

    while token := TOKEN_RE.search(text, at):
        out.append(text[at:token.start()])
        escaped, ticks, autolink, opener, _ = token.groups()
        at = token.end()
        if escaped is not None:
            out.append(escaped)
        elif ticks:
            # Code ends at a run of the same length; a backslash does not count there.
            closer = re.compile(f"(?<!`){ticks}(?!`)").search(text, at)
            if closer:
                skip(closer.end())
            else:
                out.append(ticks)
        elif autolink:
            continue
        elif opener:
            openers.append([len(out), at, opener != "[", True])
            out.append(opener)
        else:
            index, begin, image, active = openers.pop() if openers else (0, 0, False, False)
            end = link_end(text, at, text[begin:at - 1], labels) if active else None
            if end is None:
                out.append("]")
                continue
            out[index] = ""
            skip(end)
            if not image:  # a link holds no other link
                for other in openers:
                    other[3] = other[3] and other[2]
    out.append(text[at:])
    return "".join(out)


def cells(row):
    return len(re.split(r"(?<!\\)\|", row.strip().removeprefix("|").removesuffix("|")))


def blocks(text, labels):
    """Return (first line number, text, is_item) for each paragraph and list item.

    The label of each link reference definition goes into the set `labels`.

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
        while para and (found_one := definition(joined := "\n".join(para))):
            label, end = found_one
            labels.add(label)
            used = joined.count("\n", 0, end) + 1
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


def clean(block, labels):
    """Remove what a reader does not see and bare URLs, and keep the number of lines."""
    # An empty line parts the paragraphs of a list item.
    return URL_RE.sub("", "\n\n".join(visible(part, labels) for part in block.split("\n\n")))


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
    labels = set()
    for start, block, is_item in blocks(text, labels):
        cleaned = clean(block, labels)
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
