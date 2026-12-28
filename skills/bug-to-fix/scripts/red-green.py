#!/usr/bin/env python3
"""Show that the tests of a fix fail on the base code and pass with the fix.

  red-green.py --base REV --test PATH [--test PATH] --expect REGEX
               [--head REV] [--link DIR] [--timeout SECONDS] -- COMMAND [ARG...]

Both runs happen in temporary Git worktrees. Without --head, the head is a
snapshot of the working tree, with untracked files that Git does not ignore.
--test names a test file or folder that is copied from the head onto the base.
--link names a folder, such as node_modules, to link into both worktrees.
--test and --link are relative to the repository root.
--expect is a regular expression that the failing base output must match.

Exit 0 (fix-proven): red on the base, then green on the head.
Exit 1 (check-test): not proven. The reason is printed.
Exit 2 (fix-setup): the script could not run the check.
The last line of the output is "NEXT: <code>", with the code of the exit status.
--help and a killed run print no code.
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


GIT_TIMEOUT = 600  # seconds for one git command
NEXT = {0: "fix-proven", 1: "check-test", 2: "fix-setup"}  # by exit status


class SetupError(Exception):
    """The check could not run."""


def communicate(process, timeout):
    """Wait for a process that leads its group. Stop the whole group if the wait ends early."""
    try:
        return process.communicate(timeout=timeout)
    except BaseException:
        os.killpg(process.pid, signal.SIGKILL)
        process.communicate()
        raise


def git(cwd, *args):
    process = subprocess.Popen(["git", "-C", str(cwd), "-c", "core.hooksPath=/dev/null", *args],
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, start_new_session=True)
    try:
        output, errors = communicate(process, GIT_TIMEOUT)
    except subprocess.TimeoutExpired:
        raise SetupError("git %s did not finish in %d seconds" % (args[0], GIT_TIMEOUT))
    if process.returncode:
        raise SetupError("git %s failed: %s" % (args[0], errors.strip()))
    return output.strip()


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


def inside(tree, relative):
    """Return tree/relative. Refuse a path that leaves the tree."""
    path = Path(relative)
    if path.is_absolute() or ".." in path.parts or not path.parts:
        raise SetupError("give a path inside the repository: %s" % relative)
    destination = tree / path
    # A symlink in the tree must not send a copy or a link outside it.
    if tree.resolve() not in (destination.parent.resolve(), *destination.parent.resolve().parents):
        raise SetupError("%s goes through a link that leaves the worktree" % relative)
    return destination


def overlay(source, target, relative):
    destination = inside(target, relative)
    origin = source / relative
    if not origin.exists():
        raise SetupError("no test file or folder %s at the head" % relative)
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
        output, _ = communicate(process, timeout)
    except subprocess.TimeoutExpired:
        return None, "the test command did not finish in %d seconds" % timeout
    return process.returncode, output


def not_proven(reason, output=""):
    print("NOT PROVEN: %s" % reason)
    if output:
        print(output[-1500:])
    return 1


def remove_worktrees(root, trees):
    """Remove the worktrees of this run, also when one is locked or its folder is gone."""
    # A second signal must not stop the cleanup.
    for number in (signal.SIGTERM, signal.SIGHUP, signal.SIGINT):
        signal.signal(number, signal.SIG_IGN)
    for tree in trees:
        shutil.rmtree(tree, ignore_errors=True)
        try:
            if "worktree %s\n" % tree in git(root, "worktree", "list", "--porcelain") + "\n":
                git(root, "worktree", "remove", "--force", "--force", str(tree))
        except SetupError as error:
            print("WARNING: the worktree %s stays. %s" % (tree, error), file=sys.stderr)


def check(args, command, root, prefix, folder):
    base = git(root, "rev-parse", "--verify", args.base + "^{commit}")
    head = git(root, "rev-parse", "--verify", args.head + "^{commit}") if args.head else snapshot(root, folder)
    if git(root, "rev-parse", base + "^{tree}") == git(root, "rev-parse", head + "^{tree}"):
        return not_proven("base and head are the same tree, so there is no fix to test")
    for relative in args.link:
        inside(root, relative)
        if not (root / relative).exists():
            raise SetupError("no file or folder %s to link" % relative)
    base_tree, head_tree = folder / "base", folder / "head"
    try:
        for tree, revision in ((base_tree, base), (head_tree, head)):
            git(root, "worktree", "add", "--quiet", "--detach", str(tree), revision)
        for relative in args.test:
            overlay(head_tree, base_tree, relative)
        for relative in args.link:
            for tree in (base_tree, head_tree):
                destination = inside(tree, relative)
                destination.parent.mkdir(parents=True, exist_ok=True)
                os.symlink(root / relative, destination)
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
        remove_worktrees(root, (base_tree, head_tree))


class Parser(argparse.ArgumentParser):
    def error(self, message):
        try:
            super().error(message)  # prints the usage text, then exits 2
        finally:
            print("NEXT: " + NEXT[2])


def main(argv):
    parser = Parser(description=__doc__.splitlines()[0], usage="%(prog)s [options] -- COMMAND")
    parser.add_argument("--base", required=True, help="revision without the fix")
    parser.add_argument("--test", action="append", required=True, help="test file or folder from the fix, relative to the repository root")
    parser.add_argument("--expect", required=True, help="regular expression for the base failure")
    parser.add_argument("--head", help="revision with the fix (default: the working tree)")
    parser.add_argument("--link", action="append", default=[], help="folder to link, such as node_modules, relative to the repository root")
    parser.add_argument("--timeout", type=int, default=600, help="seconds for each test run")
    cut = argv.index("--") if "--" in argv else len(argv)
    args, command = parser.parse_args(argv[:cut]), argv[cut + 1:]
    if not command:
        parser.error("put the test command after --")
    if not args.expect.strip():
        parser.error("--expect cannot be empty")
    # SIGTERM and SIGHUP must still remove the worktrees. An ignored SIGHUP (nohup) stays ignored.
    for number in (signal.SIGTERM, signal.SIGHUP):
        if signal.getsignal(number) != signal.SIG_IGN:
            signal.signal(number, lambda *_: sys.exit(2))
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
    code = main(sys.argv[1:])
    print("NEXT: " + NEXT[code])
    sys.exit(code)
