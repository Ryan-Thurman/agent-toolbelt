#!/usr/bin/env python3
"""Make the default report path of simplify-code and print it.

  report-path.py [--repo DIR] [SCOPE]

The path is `.atb-work/simplify-code/<scope-slug>.md` in the root of the repository.
SCOPE is the reviewed target, such as a path, a range, a PR number, or a ticket key.
Without SCOPE, the slug is the current branch, or `head-<short SHA>` on a detached HEAD.
The slug is in lower case, with a hyphen for each run of other characters, and at most 80 characters.
The same SCOPE always gives the same path.

The script creates the folder, and it makes sure that `.atb-work/.gitignore` has the line `*`.
It does not create or change the report. It refuses a link in place of these folders or of the ignore file.
It runs read-only git commands with the hooks and the fsmonitor program turned off.
Exit 0: the absolute path is on stdout. Exit 2: an error is on stdout.
"""
import argparse
import os
from pathlib import Path
import re
import subprocess
import sys

SKILL = "simplify-code"


class PathError(Exception):
    pass


def git(repo, *args):
    done = subprocess.run(["git", "-C", str(repo), "-c", "core.fsmonitor=false", "-c", f"core.hooksPath={os.devnull}",
                           *args], capture_output=True, text=True)
    return done.stdout.strip() if done.returncode == 0 else None


def slug(text):
    value = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:80].strip("-")
    if not value:
        raise PathError(f"the scope has no letters or digits: {text!r}")
    return value


def default_scope(repo):
    branch = git(repo, "symbolic-ref", "--quiet", "--short", "HEAD")
    if branch:
        return branch
    head = git(repo, "rev-parse", "--short", "HEAD")
    if head:
        return f"head-{head}"
    raise PathError("give a SCOPE: the folder has no branch and no commit")


def folder(path):
    if path.is_symlink() or (path.exists() and not path.is_dir()):
        raise PathError(f"{path} must be a folder, not a link or a file")
    path.mkdir(exist_ok=True)


def ignore_all(work):
    ignore = work / ".gitignore"
    if ignore.is_symlink() or (ignore.exists() and not ignore.is_file()):
        raise PathError(f"{ignore} must be a regular file, not a link or a folder")
    text = ignore.read_text() if ignore.exists() else ""
    if "*" not in (line.strip() for line in text.splitlines()):
        with ignore.open("a") as handle:
            handle.write(("\n" if text and not text.endswith("\n") else "") + "*\n")


def main(argv):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--repo", default=".", help="the target repository (default: the current folder)")
    parser.add_argument("scope", nargs="?", help="the reviewed target (default: the current branch)")
    args = parser.parse_args(argv)
    try:
        base = Path(args.repo).resolve()
        if not base.is_dir():
            raise PathError(f"not a folder: {args.repo}")
        top = git(base, "rev-parse", "--show-toplevel")
        root = Path(top).resolve() if top else base
        name = slug(args.scope if args.scope is not None else default_scope(root))
        work = root / ".atb-work"
        folder(work)
        ignore_all(work)
        folder(work / SKILL)
    except (PathError, OSError) as error:
        print(f"ERROR: {error}")
        return 2
    print(work / SKILL / f"{name}.md")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
