"""Start Git or the scanner. No other file of the skill starts a program."""

import os
import shutil
import signal
import subprocess


def start(name, arguments, work, settings=None, **options):
    """Start a program by its full path, in its own process group.

    The program gets the values below and `settings`, and no value of the caller's environment.
    `work` is the work folder of the run.
    """
    found = shutil.which(name)
    if found is None:
        raise FileNotFoundError(2, "the program is not found or cannot be executed", name)
    env = {
        "PATH": "/usr/bin:/bin:/usr/sbin:/sbin",
        "HOME": str(work),
        "TMPDIR": str(work),
        "LANG": "C.UTF-8",
        "GIT_CONFIG_GLOBAL": os.devnull,
        "GIT_CONFIG_NOSYSTEM": "1",
        "GIT_TERMINAL_PROMPT": "0",
        "GIT_ALLOW_PROTOCOL": "https:ssh:file",
        "GIT_SSH_COMMAND": "ssh -oBatchMode=yes",
        **(settings or {}),
    }
    return subprocess.Popen([os.path.abspath(found), *arguments], env=env, start_new_session=True, **options)


def stop(process):
    """Stop the program and all that it started."""
    try:
        os.killpg(process.pid, signal.SIGKILL)
    except (ProcessLookupError, PermissionError):
        pass
