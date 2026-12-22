#!/usr/bin/env python3
"""Show that the tests of a fix fail on the base code and pass with the fix.

  red-green.py --base REV --test PATH [--test PATH] --expect REGEX
               [--head REV] [--link DIR] [--timeout SECONDS] -- COMMAND [ARG...]

Both runs happen in temporary Git worktrees. Without --head, the head is a
snapshot of the working tree, with untracked files that Git does not ignore.
--test names a test file or folder that is copied from the head onto the base.
--expect is a regular expression that the failing base output must match.

Exit 0: red on the base, then green on the head.
Exit 1: not proven. The reason is printed.
Exit 2: the script could not run the check.
"""
import argparse
import os
from pathlib import Path
import re
import shutil
import signal
import subprocess
import sys
import tempfile

# An inherited GIT_DIR would point git at another repository. Git names the variables that do that.
for name in subprocess.run(["git", "rev-parse", "--local-env-vars"], capture_output=True, text=True).stdout.split():
    os.unsetenv(name)


class SetupError(Exception):
    """The check could not run."""


def git(cwd, *args):
    done = subprocess.run(["git", "-C", str(cwd), "-c", "core.hooksPath=/dev/null", *args],
                          capture_output=True, text=True)
    if done.returncode:
        raise SetupError("git %s failed: %s" % (args[0], done.stderr.strip()))
    return done.stdout.strip()


def snapshot(root, folder):
    """Commit the working tree through a temporary index. No ref, index, or file changes."""
    os.putenv("GIT_INDEX_FILE", str(folder / "index"))
    try:
        git(root, "read-tree", "HEAD")
        git(root, "add", "-A")
        tree = git(root, "write-tree")
        return git(root, "-c", "user.name=red-green", "-c", "user.email=red-green@example.invalid",
                   "commit-tree", tree, "-p", "HEAD", "-m", "red-green snapshot")
    finally:
        os.unsetenv("GIT_INDEX_FILE")


def overlay(source, target, relative):
    path = Path(relative)
    if path.is_absolute() or ".." in path.parts or not path.parts:
        raise SetupError("give a path inside the repository: %s" % relative)
    origin, destination = source / path, target / path
    if not origin.exists():
        raise SetupError("no test file or folder %s at the head" % relative)
    # A symlink in the base must not send the copy outside the temporary worktree.
    if target.resolve() not in destination.parent.resolve().parents and destination.parent.resolve() != target.resolve():
        raise SetupError("%s goes through a link that leaves the worktree" % relative)
    if destination.is_symlink() or destination.is_file():
        destination.unlink()
    elif destination.is_dir():
        shutil.rmtree(destination)
    destination.parent.mkdir(parents=True, exist_ok=True)
    if origin.is_dir():
        shutil.copytree(origin, destination, symlinks=True)
    else:
        shutil.copy2(origin, destination, follow_symlinks=False)


def run_tests(command, folder, timeout):
    if not folder.is_dir():
        return None, "the folder %s does not exist at this revision" % folder.name
    try:
        process = subprocess.Popen(command, cwd=folder, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                   text=True, errors="replace", start_new_session=True)
    except OSError as error:
        raise SetupError("cannot run %s: %s" % (command[0], error))
    try:
        output, _ = process.communicate(timeout=timeout)
    except BaseException as error:
        os.killpg(process.pid, signal.SIGKILL)
        process.communicate()
        if isinstance(error, subprocess.TimeoutExpired):
            return None, "the test command did not finish in %d seconds" % timeout
        raise
    return process.returncode, output


def not_proven(reason, output=""):
    print("NOT PROVEN: %s" % reason)
    if output:
        print(output[-1500:])
    return 1


def check(args, command, root, prefix, folder):
    base = git(root, "rev-parse", "--verify", args.base + "^{commit}")
    head = git(root, "rev-parse", "--verify", args.head + "^{commit}") if args.head else snapshot(root, folder)
    trees = {"base": (folder / "base", base), "head": (folder / "head", head)}
    try:
        for tree, revision in trees.values():
            git(root, "worktree", "add", "--quiet", "--detach", str(tree), revision)
        base_tree, head_tree = trees["base"][0], trees["head"][0]
        for relative in args.test:
            overlay(head_tree, base_tree, relative)
        for relative in args.link:
            for tree in (base_tree, head_tree):
                (tree / relative).parent.mkdir(parents=True, exist_ok=True)
                os.symlink(root / relative, tree / relative)
        red, red_output = run_tests(command, base_tree / prefix, args.timeout)
        if red is None:
            return not_proven("on the base, " + red_output)
        print("base %s: exit %d" % (base[:12], red))
        if red == 0:
            return not_proven("the tests pass on the base, without the fix")
        if not re.search(args.expect, red_output):
            return not_proven("the base run failed, but its output does not match --expect. It failed for "
                              "another reason, for example an import error or a missing dependency", red_output)
        green, green_output = run_tests(command, head_tree / prefix, args.timeout)
        if green is None:
            return not_proven("on the head, " + green_output)
        print("head %s: exit %d" % (args.head or "(working tree)", green))
        if green:
            return not_proven("the tests fail with the fix", green_output)
        print("RED then GREEN")
        return 0
    finally:
        for tree, _ in trees.values():
            if tree.exists():
                subprocess.run(["git", "-C", str(root), "worktree", "remove", "--force", str(tree)],
                               capture_output=True)


def main(argv):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0], usage="%(prog)s [options] -- COMMAND")
    parser.add_argument("--base", required=True, help="revision without the fix")
    parser.add_argument("--test", action="append", required=True, help="test file or folder from the fix")
    parser.add_argument("--expect", required=True, help="regular expression for the base failure")
    parser.add_argument("--head", help="revision with the fix (default: the working tree)")
    parser.add_argument("--link", action="append", default=[], help="folder to link, such as node_modules")
    parser.add_argument("--timeout", type=int, default=600, help="seconds for each test run")
    cut = argv.index("--") if "--" in argv else len(argv)
    args, command = parser.parse_args(argv[:cut]), argv[cut + 1:]
    if not command:
        parser.error("put the test command after --")
    if not args.expect.strip():
        parser.error("--expect cannot be empty")
    # SIGTERM must still remove the worktrees.
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(2))
    try:
        re.compile(args.expect)
        root = Path(git(Path.cwd(), "rev-parse", "--show-toplevel"))
        prefix = git(Path.cwd(), "rev-parse", "--show-prefix")
        with tempfile.TemporaryDirectory(prefix="red-green-") as temporary:
            return check(args, command, root, prefix, Path(temporary).resolve())
    except (SetupError, OSError, re.error) as error:
        print("ERROR: %s" % error)
        return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
