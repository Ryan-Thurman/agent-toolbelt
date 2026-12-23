#!/usr/bin/env python3
"""Print the fingerprint of a review finding (references/rejection-memory.md).

  fingerprint.py <facet> <path> < root-issue.txt

It reads the root issue from standard input, so quotes and backticks need no
shell escapes. It prints 12 hexadecimal characters.
"""
import hashlib
import re
import sys


def normalize(text):
    text = text.lower()
    text = re.sub(r"`[^`]*`|'[^']*'|\"[^\"]*\"", "q", text)
    text = re.sub(r"0x[0-9a-f]+", "h", text)
    text = re.sub(r"\d+", "n", text)
    return re.sub(r"\s+", " ", text).strip()


def fingerprint(facet, path, root_issue):
    key = "%s|%s|%s" % (facet, path, normalize(root_issue))
    return hashlib.sha256(key.encode("utf-8")).hexdigest()[:12]


def main(argv):
    if len(argv) != 2 or not all(argv):
        print("usage: fingerprint.py <facet> <path> < root-issue.txt", file=sys.stderr)
        return 2
    root_issue = sys.stdin.buffer.read().decode("utf-8", "replace")
    if not root_issue.strip():
        print("error: the root issue on standard input is empty", file=sys.stderr)
        return 2
    print(fingerprint(argv[0], argv[1], root_issue))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
