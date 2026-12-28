#!/usr/bin/env python3
"""Print the fixed handoff file of the repository that holds a folder.

Usage:
    handoff_path.py [folder]        (default: the current folder)

The output is the absolute path ~/.agent-handoffs/<slug>.md. The script writes nothing and
creates no folder. It starts no program. A reader of the file can apply the same rule:

1. Resolve the folder, then walk up to the first `.git` entry.
2. A `.git` folder is the common folder.
3. A `.git` file has a line `gitdir: <path>`, relative to the folder of the file. When that
   folder has a file `commondir`, its content (relative to that folder) names the common
   folder. Otherwise that folder is the common folder, as for a submodule.
4. The name is the parent folder of a common folder with the name `.git`. Otherwise it is
   the name of the common folder without a final `.git`.
5. The slug is the name, `-`, and the first 8 hex characters of the SHA-256 of the resolved
   absolute path of the common folder, with no final slash or newline.

Exit status 0: the path is on stdout. 1: the folder is outside a Git repository. 2: the
arguments are wrong, or the repository files cannot be read.
"""

import argparse
import hashlib
import os
from pathlib import Path
import sys


class InputError(Exception):
    pass


def read_line(path):
    """Return the content of a small Git file as a path string, without the line ending."""
    with open(path, "rb") as handle:
        return os.fsdecode(handle.read().rstrip(b"\r\n"))


def common_folder(folder):
    """Return the Git common folder for a resolved folder, or None outside a repository."""
    for top in (folder, *folder.parents):
        entry = top / ".git"
        if entry.is_dir():
            return entry.resolve()
        if entry.is_file():
            break
    else:
        return None
    line = read_line(entry)
    if not line.startswith("gitdir: "):
        raise InputError(f"no 'gitdir:' line in {entry}")
    git_folder = (top / line[len("gitdir: "):]).resolve()
    if not git_folder.is_dir():
        raise InputError(f"{entry} names a folder that does not exist: {git_folder}")
    pointer = git_folder / "commondir"
    if not pointer.exists():
        return git_folder
    common = (git_folder / read_line(pointer)).resolve()
    if not common.is_dir():
        raise InputError(f"{pointer} names a folder that does not exist: {common}")
    return common


def handoff_path(common):
    if common.name == ".git":
        name = common.parent.name
    else:
        name = common.name[:-4] if common.name.endswith(".git") else common.name
    digest = hashlib.sha256(os.fsencode(common)).hexdigest()[:8]
    return Path.home() / ".agent-handoffs" / f"{name}-{digest}.md"


def main():
    parser = argparse.ArgumentParser(description="Print the fixed handoff file of a repository.")
    parser.add_argument("folder", nargs="?", default=".")
    args = parser.parse_args()
    try:
        folder = Path(args.folder).resolve()
        if not folder.is_dir():
            raise InputError(f"not a folder: {folder}")
        common = common_folder(folder)
    except (InputError, OSError) as error:
        print(f"handoff_path: {error}", file=sys.stderr)
        return 2
    if common is None:
        print(f"handoff_path: not in a Git repository: {folder}", file=sys.stderr)
        return 1
    # A path need not be UTF-8, so write its bytes.
    sys.stdout.buffer.write(os.fsencode(handoff_path(common)) + b"\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
