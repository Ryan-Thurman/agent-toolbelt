#!/usr/bin/env python3
"""Print the recorded verdict of a head commit (references/posting.md).

  review-verdict.py --head <sha> --authors <login[,login]> < reviews.json

It reads the review list of the host API from standard input. That is one JSON
array, or more than one array one after the other. It prints one line. Exit
status 0 means green, which is a recorded approval of this head commit. Exit
status 1 means red from the record. Exit status 2 means a usage error or bad
input. It reads only its arguments and standard input.
"""
import argparse
import json
import re
import sys

PREFIX = "pr-review:head="
# \Z, not $: the marker must be the last text of the body.
MARKER = re.compile(r"<!--[ \t]*pr-review:head=([0-9a-f]+)[ \t]+tier=([a-z]+)"
                    r"(?:[ \t]+verdict=([a-z-]+))?[ \t]*-->\Z")
TIERS = ("light", "standard", "deep")
VERDICTS = ("approve", "request-changes", "needs-discussion")


def report(reason, head=None, review=None, tier=None):
    colour = "green" if reason == "approve" else "red"
    print("review-verdict: %s reason=%s head=%s review=%s tier=%s" % (
        colour, reason, head or "none", "none" if review is None else review, tier or "none"))
    if colour == "green":
        return 0
    return 2 if reason == "bad-input" else 1


class Parser(argparse.ArgumentParser):
    def error(self, message):
        print("usage error: %s" % message, file=sys.stderr)
        sys.exit(report("bad-input"))


def read_reviews(data):
    """Return all items of the arrays in data. Raise ValueError for any other input."""
    text = data.decode("utf-8").strip()
    if not text:
        raise ValueError("the input is empty")
    decoder = json.JSONDecoder()
    reviews, position = [], 0
    while position < len(text):
        value, position = decoder.raw_decode(text, position)
        if not isinstance(value, list) or not all(isinstance(item, dict) for item in value):
            raise ValueError("the input is not an array of objects")
        reviews.extend(value)
        # raw_decode does not skip the white space before the next value.
        while position < len(text) and text[position].isspace():
            position += 1
    return reviews


def is_candidate(review, authors):
    user, body = review.get("user"), review.get("body")
    return (isinstance(user, dict) and user.get("login") in authors
            and review.get("state") != "PENDING"
            and isinstance(body, str) and PREFIX in body)


def decide(reviews, head, authors):
    """Return (reason, review id, tier). Only the newest review of the head counts."""
    candidates = [r for r in reviews if is_candidate(r, authors)]
    if not candidates:
        return "no-record", None, None
    for_head = [r for r in candidates if r.get("commit_id") == head or PREFIX + head in r["body"]]
    if not for_head:
        return "other-commit", None, None
    # A review that cannot be ordered could be the newest one, so it decides.
    if not all(isinstance(r.get("submitted_at"), str) and type(r.get("id")) is int for r in for_head):
        return "broken-record", None, None
    newest = max(for_head, key=lambda r: (r["submitted_at"], r["id"]))
    body = newest["body"].rstrip()
    marker = MARKER.search(body)
    sha, tier, verdict = marker.groups() if marker else (None, None, None)
    tier = tier if tier in TIERS else None
    valid = (newest.get("commit_id") == head and body.count(PREFIX) == 1
             and sha == head and tier is not None and verdict in VERDICTS)
    return (verdict if valid else "broken-record"), newest["id"], tier


def main(argv):
    parser = Parser(prog="review-verdict.py", add_help=False, allow_abbrev=False)
    parser.add_argument("--head", required=True)
    parser.add_argument("--authors", required=True)
    args = parser.parse_args(argv)
    if not re.fullmatch(r"[0-9a-f]{40}|[0-9a-f]{64}", args.head):
        parser.error("--head must be a full commit SHA in lower case")
    authors = [name.strip() for name in args.authors.split(",") if name.strip()]
    if not authors:
        parser.error("--authors must name at least one login")
    try:
        reviews = read_reviews(sys.stdin.buffer.read())
    except (ValueError, RecursionError) as error:
        print("bad input: %s" % error, file=sys.stderr)
        return report("bad-input", args.head)
    reason, review, tier = decide(reviews, args.head, authors)
    return report(reason, args.head, review, tier)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
