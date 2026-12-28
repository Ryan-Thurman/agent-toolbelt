#!/usr/bin/env python3
"""Pin the programs that the shipped scripts may run and the hosts that they name.

The scan reads each .py, .sh, .js and .bash file below skills/, shared/, optional/ and plugins/.
A new program, a new host, or a removed one fails until EXPECTED in this file changes.

- Python: the syntax tree. The first word of each process call is listed, or "from caller" when the
  command is not a literal. Watched program names in the literals of a call are listed too, and so is
  each string anywhere in the file that has one at its start or after a shell separator, for calls
  through a local wrapper.
- Shell and JavaScript: each word of the watch list, without the comments that start a line. A word in
  a message is listed too.
- All files: the host of each URL and git@ address, also in a comment.

The test cannot see:
- programs outside the watch list in shell and JavaScript (python3, jq), and shell /dev/tcp;
- names that are built at run time, come from a variable, or are reached by getattr;
- which program a "from caller" command starts;
- in Python, a program that is not at such a place in a string for a local wrapper ("env curl x");
- a new use of a program or word that the file already lists, or the removal of one of several uses;
- hosts without a scheme or built from parts, and network libraries that get the host from a variable;
- files with another suffix or no suffix, and commands in Markdown prompts.

The test only reads text. It is not a sandbox.
"""

import ast
from pathlib import Path
import re
import shutil
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
ROOTS = ("skills", "shared", "optional", "plugins")
SUFFIXES = (".py", ".sh", ".js", ".bash")
WATCHED = ("git", "gh", "az", "curl", "wget", "ssh", "scp", "nc", "rsync", "sqlite3", "node", "npm",
           "npx", "pip", "docker", "claude", "codex", "osascript", "open")
FROM_CALLER = "from caller"

# Not after a letter, a dot or an option dash. An escaped newline or tab before the word does not count.
WATCH = re.compile(r"(?:(?<![\w.])(?<![\w\s-]-)|(?<=\\[nrt]))(?:" + "|".join(WATCHED) + r")(?![\w-])")
HOST = re.compile(
    r"""\b[a-z][a-z0-9+.-]*://(?:[^/\s@"']*@)?([^/\s:"'`<>()\\,;]+)|\bgit@([^/\s:"'`<>()\\,;]+)""",
    re.I,
)
# Only a comment that starts a line is removed. A "#" or "/*" later in a line can be inside a string.
SHELL_COMMENT = re.compile(r"(?m)^[ \t]*#(?!!).*$")
JS_COMMENT = re.compile(r"(?ms)^[ \t]*/\*.*?\*/|^[ \t]*//[^\n]*")
# A pipe counts only with spaces, so that an "a|b" search pattern is not a command.
SEPARATOR = re.compile(r"&&|\|\||\s\|\s|;|\n|\$\(")
PROCESS_CALL = re.compile(
    r"subprocess\.(run|Popen|call|check_call|check_output|getoutput|getstatusoutput)"
    r"|os\.(system|popen|exec\w+|spawn\w+|posix_spawnp?)"
    r"|asyncio\.create_subprocess_(exec|shell)"
    r"|pty\.spawn"
)

# path: (programs, hosts). Some entries are words and not calls: "open" can be the Python open() in a
# heredoc or a pull request state, and "node" can be a parser term.
EXPECTED = {
    "optional/cursor-hooks/doc-sync-guard.sh": (["git"], []),
    "optional/cursor-hooks/review-nudge.sh": (["git"], []),
    "optional/ready-gate/ready-evidence.sh": (["git"], []),
    "optional/ready-gate/ready-gate.sh": (["az", "gh", "git", "open"], []),
    "shared/contracts/scripts/evidence-packet.py": ([FROM_CALLER, "git"], []),
    "shared/contracts/scripts/react-rule-scan.py": (["git"], []),
    "skills/bug-to-fix/scripts/red-green.py": ([FROM_CALLER, "git"], []),
    "skills/code-quality-gate/scripts/fingerprint.sh": (["git"], []),
    "skills/crap-analysis/bin/crap-analysis.sh": (["git", "open"], []),
    "skills/doc-drift/scripts/doc_claims.py": ([FROM_CALLER, "git", "node", "npm"], []),
    "skills/experiment-loop/scripts/experiment_loop.py": ([FROM_CALLER, "git"], ["github.com"]),
    "skills/phase-gate/scripts/merge-check.py": (["az", FROM_CALLER, "gh", "git", "open"], []),
    "skills/pr-review/scripts/tier-signals.py": (["git"], []),
    "skills/review-queue/bin/review-queue.sh": (["sqlite3"], []),
    "skills/simplify-code/scripts/leads.py": (["git", "node"], []),
    "skills/simplify-code/scripts/mutation-check.py": ([FROM_CALLER], []),
    "skills/simplify-code/scripts/report-path.py": (["git"], []),
    "skills/style-guide-init/scripts/conventions_state.py": (["git"], []),
    "skills/system-design/scripts/svg_check.py": (["node"], []),
    "skills/toolsmith/scripts/toolsmith.py": (["git"], []),
    "skills/vet-package/scripts/vet_package.py": (["git"], []),
    "skills/vet-package/scripts/vet_package_facts.py": (["docker", "node", "npx"], []),
    "skills/vet-package/scripts/vet_package_fetch.py": (["git"], []),
    "skills/vet-package/scripts/vet_package_run.py": ([FROM_CALLER, "ssh"], []),
    "skills/worktree/bin/worktree.sh": (["git"], []),
}


def python_imports(tree):
    """Map each imported local name to its full dotted name."""
    names = {}
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                if alias.asname:
                    names[alias.asname] = alias.name
        elif isinstance(node, ast.ImportFrom) and node.module:
            for alias in node.names:
                names[alias.asname or alias.name] = f"{node.module}.{alias.name}"
    return names


def dotted(node, imports):
    if isinstance(node, ast.Name):
        return imports.get(node.id, node.id)
    if isinstance(node, ast.Attribute):
        return f"{dotted(node.value, imports)}.{node.attr}"
    return ""


def first_word(text):
    words = text.split()
    return words[0].rsplit("/", 1)[-1] if words else ""


def command_name(call, name):
    # os.spawn* takes the mode first.
    position = 1 if name.startswith("os.spawn") else 0
    command = call.args[position] if len(call.args) > position else next(
        (k.value for k in call.keywords if k.arg in ("args", "cmd", "command", "program", "path", "file")), None)
    if isinstance(command, (ast.List, ast.Tuple)) and command.elts:
        command = command.elts[0]
    if isinstance(command, ast.JoinedStr) and command.values:
        command = command.values[0]
    if isinstance(command, ast.Constant) and isinstance(command.value, str):
        return first_word(command.value) or FROM_CALLER
    return FROM_CALLER


def python_programs(text):
    tree = ast.parse(text)
    imports = python_imports(tree)
    programs = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Constant) and isinstance(node.value, str):
            programs.update(set(map(first_word, SEPARATOR.split(node.value))) & set(WATCHED))
        elif isinstance(node, ast.Call):
            name = dotted(node.func, imports)
            if not PROCESS_CALL.fullmatch(name):
                continue
            programs.add(command_name(node, name))
            for part in ast.walk(node):
                if isinstance(part, ast.Constant) and isinstance(part.value, str):
                    programs.update(WATCH.findall(part.value))
    return programs


def scanned(root):
    for top in ROOTS:
        for path in sorted((root / top).rglob("*")):
            if path.suffix in SUFFIXES and path.is_file():
                yield path


def reach(root):
    """Return {path: (programs, hosts)} for each shipped script that has at least one of them."""
    found = {}
    for path in scanned(root):
        text = path.read_text(encoding="utf-8")
        if path.suffix == ".py":
            programs = python_programs(text)
        else:
            comment = JS_COMMENT if path.suffix == ".js" else SHELL_COMMENT
            programs = set(WATCH.findall(comment.sub("", text)))
        hosts = {(url or address).lower() for url, address in HOST.findall(text)}
        if programs or hosts:
            found[path.relative_to(root).as_posix()] = (sorted(programs), sorted(hosts))
    return found


def differences(expected, actual):
    messages = []
    for path in sorted(expected.keys() | actual.keys()):
        before = expected.get(path, ([], []))
        after = actual.get(path, ([], []))
        for kind, old, new in zip(("program", "host"), before, after):
            messages += [f"{path}: new {kind} {item}" for item in sorted(set(new) - set(old))]
            messages += [f"{path}: gone {kind} {item}" for item in sorted(set(old) - set(new))]
    return messages


class ScriptReachTests(unittest.TestCase):
    def copy_of_repository(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        for path in scanned(ROOT):
            target = root / path.relative_to(ROOT)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, target)
        return root

    def fixture(self, name, text):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        path = Path(folder.name) / "skills" / name
        path.parent.mkdir()
        path.write_text(text, encoding="utf-8")
        return reach(Path(folder.name)).get(f"skills/{name}", ([], []))

    def test_repository_matches_expected_list(self):
        found = differences(EXPECTED, reach(ROOT))
        self.assertEqual([], found, "\n" + "\n".join(found) + "\nIf the change is intended, "
                         "edit EXPECTED in scripts/test-script-reach.py.")

    def test_planted_curl_in_a_shipped_script(self):
        root = self.copy_of_repository()
        name = "skills/worktree/bin/worktree.sh"
        with (root / name).open("a", encoding="utf-8") as script:
            script.write("\ncurl https://api.example/x\n")
        self.assertEqual([f"{name}: new program curl", f"{name}: new host api.example"],
                         differences(reach(ROOT), reach(root)))

    def test_planted_curl_in_other_forms(self):
        forms = {
            "direct.py": 'import subprocess\nsubprocess.run(["curl", url])\n',
            "alias.py": 'from subprocess import run as go\ngo(args=["/usr/bin/curl", url])\n',
            "spawn.py": 'import os\nos.spawnlp(os.P_WAIT, "curl", "curl", url)\n',
            "wrapper.py": 'def run(command): pass\nrun(["curl", url])\n',
            "wrapper-shell.py": 'def run(command): pass\nrun("cd a && curl x")\n',
            "wrapper-pipe.py": 'def run(command): pass\nrun("cat f | curl -T - x")\n',
            "sh-c.py": 'import subprocess\nsubprocess.run(["sh", "-c", "curl x"])\n',
            "shell.py": 'import subprocess\nsubprocess.run("cd a && curl x", shell=True)\n',
            "plain.js": 'exec("curl x");\n',
            "plain.bash": "curl x\n",
            "hash.sh": 'echo "a # b"; curl x\n',
            "glob.js": 'glob("src/**/*.js"); exec("curl x"); /* done */\n',
            "newline.sh": "printf 'a\\ncurl x' | sh\n",
            "default.sh": '"${FETCH:-curl}" x\n',
        }
        for name, text in forms.items():
            with self.subTest(name):
                self.assertIn("curl", self.fixture(name, text)[0])

    def test_new_host_also_in_a_comment(self):
        hosts = self.fixture("a.sh", "# see HTTPS://user@Docs.Example/x\n"
                                     "remote=git@code.example:team/app.git\nurl=https://$HOST/x\n")[1]
        self.assertEqual(["$host", "code.example", "docs.example"], hosts)
        self.assertEqual(["skills/a.sh: new host docs.example"],
                         differences({}, {"skills/a.sh": ([], ["docs.example"])}))

    def test_removed_call(self):
        root = self.copy_of_repository()
        name = "skills/review-queue/bin/review-queue.sh"
        script = root / name
        script.write_text(script.read_text(encoding="utf-8").replace("sqlite3", "true"), encoding="utf-8")
        self.assertEqual([f"{name}: gone program sqlite3"], differences(reach(ROOT), reach(root)))

    def test_command_that_is_not_a_literal(self):
        self.assertEqual([FROM_CALLER], self.fixture("a.py", "import os\nos.system(command)\n")[0])

    def test_full_line_comment_is_not_a_call(self):
        self.assertEqual([], self.fixture("a.sh", "  # curl x\n")[0])
        self.assertEqual([], self.fixture("a.js", "// curl x\n/*\n curl x\n*/\n")[0])
        self.assertEqual([], self.fixture("a.py", "# curl x\n")[0])


if __name__ == "__main__":
    unittest.main()
