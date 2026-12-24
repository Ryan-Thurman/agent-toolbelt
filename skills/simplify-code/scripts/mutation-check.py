#!/usr/bin/env python3
"""Show that a test fails when the lines that it protects are gone, and passes again after the restore.

  mutation-check.py --file PATH --lines N[-M] --expect REGEX [--replace TEXT]
                    [--timeout SECONDS] -- COMMAND [ARG...]

The script runs COMMAND in the current folder at most three times:
1. Baseline: COMMAND must pass on the file as it is.
2. Mutation: the script removes lines N to M of PATH, or replaces them with the one line
   TEXT, and runs COMMAND. COMMAND must fail, and its output must match REGEX.
   Then the script writes the original bytes back and compares them.
3. Rerun: COMMAND must pass again.
TEXT replaces all the lines, so give its indentation too.

The script never runs a shell. It writes PATH only for the mutated run, and it restores
the file on exit, on SIGINT, on SIGTERM, and on SIGHUP. Before the mutation, it prints the
path of a backup copy on stderr. If the script is killed, copy the backup back by hand.
If PATH changes during the baseline run, the script does not mutate it and exits 2.
If another program changes PATH during the mutated run, the script does not overwrite it
and names the backup.

Exit 0: the mutation was caught. Exit 1: not proven. The reason is printed.
Exit 2: the script could not run the check, or could not restore the file.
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


def run_tests(command, timeout):
    """Return (exit code, output), or (None, reason) after a timeout."""
    try:
        process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                   text=True, errors="replace", start_new_session=True)
    except OSError as error:
        raise SetupError("cannot run %s: %s" % (command[0], error))
    try:
        output, _ = communicate(process, timeout)
    except subprocess.TimeoutExpired:
        return None, "the test command did not finish in %d seconds" % timeout
    return process.returncode, output


def line_range(text):
    found = re.fullmatch(r"(\d+)(?:-(\d+))?", text)
    if not found:
        raise SetupError("give --lines as N or N-M, for example 12 or 12-15: %s" % text)
    first, last = int(found.group(1)), int(found.group(2) or found.group(1))
    if first < 1 or last < first:
        raise SetupError("--lines must start at 1 or higher and must not end before it starts: %s" % text)
    return first, last


def mutate(original, first, last, replace):
    """Return the bytes of the file with lines first..last removed or replaced."""
    lines = original.splitlines(keepends=True)
    if last > len(lines):
        raise SetupError("the file has %d lines, so --lines cannot end at %d" % (len(lines), last))
    removed = lines[first - 1:last]
    if replace is None:
        middle = []
    else:
        ending = re.search(rb"\r?\n$", removed[-1])
        middle = [replace.encode() + (ending.group() if ending else b"")]
    return b"".join(lines[:first - 1] + middle + lines[last:])


def not_proven(reason, output=""):
    print("NOT PROVEN: %s" % reason)
    if output:
        print(output[-1500:])
    return 1


def restore(path, original, mutated, backup):
    """Write the original bytes back. Return an error message, or None."""
    # A second signal must not stop the restore.
    numbers = (signal.SIGTERM, signal.SIGHUP, signal.SIGINT)
    handlers = [signal.signal(number, signal.SIG_IGN) for number in numbers]
    try:
        if path.read_bytes() != mutated:
            return "%s changed during the mutated run, so the script did not overwrite it. " \
                   "The original is in %s" % (path, backup)
        path.write_bytes(original)
        if path.read_bytes() != original:
            return "%s is not equal to the original after the restore. The original is in %s" % (path, backup)
    except OSError as error:
        return "cannot restore %s: %s. The original is in %s" % (path, error, backup)
    finally:
        for number, handler in zip(numbers, handlers):
            signal.signal(number, handler)
    shutil.rmtree(backup.parent, ignore_errors=True)
    return None


def unchanged(path, original):
    """Return True when path is still a regular file with the original bytes."""
    try:
        return not path.is_symlink() and path.is_file() and path.read_bytes() == original
    except OSError:
        return False


def check(args, command, path):
    first, last = line_range(args.lines)
    original = path.read_bytes()
    mutated = mutate(original, first, last, args.replace)
    if mutated == original:
        raise SetupError("the mutation does not change the file")
    where = "lines %d-%d" % (first, last) if last > first else "line %d" % first
    action = "removed" if args.replace is None else "replaced"

    code, output = run_tests(command, args.timeout)
    if code is None:
        return not_proven("before the mutation, " + output)
    print("baseline: exit %d" % code)
    if code:
        return not_proven("the tests fail before the mutation", output)

    # The backup stays when the restore fails or the script is killed.
    backup = Path(tempfile.mkdtemp(prefix="mutation-check-")).resolve() / path.name
    backup.write_bytes(original)
    print("backup: %s" % backup, file=sys.stderr, flush=True)
    # The baseline run, an editor, or a formatter can change the file. Keep their edits.
    if not unchanged(path, original):
        shutil.rmtree(backup.parent, ignore_errors=True)
        raise SetupError("%s changed during the baseline run, so the script did not mutate it. "
                         "Run the check again on the new contents" % path)
    problem = None
    try:
        path.write_bytes(mutated)
        code, output = run_tests(command, args.timeout)
    finally:
        problem = restore(path, original, mutated, backup)
        if problem:
            print("ERROR: %s" % problem, flush=True)
    if problem:
        return 2
    print("restored: byte-equal")
    if code is None:
        return not_proven("with %s %s, %s" % (where, action, output))
    print("mutated (%s %s): exit %d" % (where, action, code))
    if code == 0:
        return not_proven("the tests pass with %s %s, so no test protects these lines" % (where, action))
    match = None
    for match in re.finditer(args.expect, output):
        pass  # The last match is often the error message itself.
    if not match:
        return not_proven("the mutated run failed, but its output does not match --expect. It failed for "
                          "another reason, for example a syntax error or an import error", output)
    evidence = output[output.rfind("\n", 0, match.start()) + 1:].split("\n", 1)[0].strip()

    code, rerun = run_tests(command, args.timeout)
    if code is None:
        return not_proven("after the restore, " + rerun)
    print("rerun: exit %d" % code)
    if code:
        return not_proven("the tests fail after the restore. They can be flaky or depend on the order", rerun)
    print("CAUGHT: %s" % evidence)
    return 0


def main(argv):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0], usage="%(prog)s [options] -- COMMAND")
    parser.add_argument("--file", required=True, help="the file to mutate, relative to the current folder")
    parser.add_argument("--lines", required=True, help="the protected lines, N or N-M, counted from 1")
    parser.add_argument("--expect", required=True, help="regular expression for the failure of the mutated run")
    parser.add_argument("--replace", help="text in place of the lines (default: remove them)")
    parser.add_argument("--timeout", type=int, default=600, help="seconds for each test run")
    cut = argv.index("--") if "--" in argv else len(argv)
    args, command = parser.parse_args(argv[:cut]), argv[cut + 1:]
    if not command:
        parser.error("put the test command after --")
    if not args.expect.strip():
        parser.error("--expect cannot be empty")
    if args.replace is not None and re.search(r"[\r\n]", args.replace):
        parser.error("--replace must be one line")
    # SIGTERM and SIGHUP must still restore the file. An ignored SIGHUP (nohup) stays ignored.
    for number in (signal.SIGTERM, signal.SIGHUP):
        if signal.getsignal(number) != signal.SIG_IGN:
            signal.signal(number, lambda *_: sys.exit(2))
    try:
        re.compile(args.expect)
        path = Path(args.file)
        if path.is_symlink() or not path.is_file():
            raise SetupError("give a regular file, not a link or a folder: %s" % args.file)
        return check(args, command, path)
    except (SetupError, OSError, re.error) as error:
        print("ERROR: %s" % error)
        return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
