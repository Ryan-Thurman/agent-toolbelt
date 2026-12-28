#!/usr/bin/env python3
"""Pin the programs that the shipped scripts may run and the hosts that they name.

The scan reads each .py, .sh, .js and .bash file below skills/, shared/, optional/ and plugins/.
A new program, a new host, or a removed one fails until EXPECTED in this file changes.

- Python: the syntax tree. The first word of each process call is listed, or "from caller" when the
  command is not a literal. Watched program names in the literals of a call are listed too, and so is
  each string anywhere in the file that has one at its start or after a shell separator, for calls
  through a local wrapper.
- Shell and JavaScript: each word of the watch list, line by line, also in a message. A comment is left
  out only where it is certain. In shell, the line does not start inside a quote, and before the "#"
  stands no quote, backtick, backslash or "${", and no ")" next to it. In JavaScript, the file has no
  template and no block comment, and no character of the line can start or end a string, a regex or
  JSX. Behind any other comment mark the text can be code, as in `x = /[//]/; exec("curl x")`, so a
  watched word there is listed with its line. The lines of a JavaScript block comment are listed like
  code.
- All files: the host of each URL and git@ address, also in a comment.

The test cannot see:
- programs outside the watch list in shell and JavaScript (python3, jq), and shell /dev/tcp;
- names that are built at run time, come from a variable, or are reached by getattr;
- which program a "from caller" command starts;
- in Python, a program that is not at such a place in a string for a local wrapper ("env curl x");
- a new use of a program or word that the file already lists, or the removal of one of several uses;
- in shell, code behind a "#" in a heredoc ("# $(curl x)"), in a "${...}" or a backtick command over
  several lines, or in a string that starts after a heredoc with an odd number of quotes;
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
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
ROOTS = ("skills", "shared", "optional", "plugins")
SUFFIXES = (".py", ".sh", ".js", ".bash")
WATCHED = ("git", "gh", "az", "curl", "wget", "ssh", "scp", "nc", "rsync", "sqlite3", "node", "npm",
           "npx", "pip", "docker", "claude", "codex", "osascript", "open")
FROM_CALLER = "from caller"

# Not after a letter, a dot or an option dash. An escaped newline or tab before the word does not count.
WATCH = re.compile(r"(?:(?<![\w.])(?<![\w\s-]-)|(?<=\\[nrt]))(?:" + "|".join(WATCHED) + r")(?![\w-])")
URL_AUTHORITY = re.compile(
    r"""\b[a-z][a-z0-9+.-]*://(?:[a-z0-9._~%!$&'()*+,;=:-]+@)?[^/\s?#"'`<>()\\,;]+""",
    re.I,
)
GIT_HOST = re.compile(r"""\bgit@(\[[^\]\s]+\]|[^/\s:"'`<>()\\,;]+)""")
SHELL_MARK = re.compile(r"(?:^|(?<=[\s;|&()<>]))#")
SHELL_UNCLEAR = re.compile(r"""["'`\\]|\$\{|\)\Z""")
JS_UNCLEAR = re.compile(r"""["'{}<>\\]|^(?!\s*//).*/.*//""")      # the second part: a slash before the "//"
JS_UNCLEAR_FILE = re.compile(r"`|/\*")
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
    "optional/cursor-hooks/doc-sync-guard.sh": (
        ["git", 'git in the line: input="$(cat)"   # full hook JSON (includes the git command being run)'], []),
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


def literal(node):
    """The text of a string or byte string in the syntax tree, or None."""
    if not isinstance(node, ast.Constant) or not isinstance(node.value, (str, bytes)):
        return None
    return node.value if isinstance(node.value, str) else node.value.decode("latin-1")


def command_name(call, name):
    # os.spawn* takes the mode first.
    position = 1 if name.startswith("os.spawn") else 0
    command = call.args[position] if len(call.args) > position else next(
        (k.value for k in call.keywords if k.arg in ("args", "cmd", "command", "program", "path", "file")), None)
    if isinstance(command, (ast.List, ast.Tuple)) and command.elts:
        command = command.elts[0]
    return first_word(literal(command) or "") or FROM_CALLER


def python_programs(text):
    tree = ast.parse(text)
    imports = python_imports(tree)
    programs = set()
    for node in ast.walk(tree):
        if literal(node) is not None:
            programs.update(set(map(first_word, SEPARATOR.split(literal(node)))) & set(WATCHED))
        elif isinstance(node, ast.Call):
            name = dotted(node.func, imports)
            if not PROCESS_CALL.fullmatch(name):
                continue
            programs.add(command_name(node, name))
            for part in ast.walk(node):
                programs.update(WATCH.findall(literal(part) or ""))
    return programs


def scanned(root):
    for top in ROOTS:
        for path in sorted((root / top).rglob("*")):
            if path.suffix in SUFFIXES and path.is_file():
                yield path


def shell_lines(text):
    """Yield (line, inside): inside is true when the line starts in an open quote or continues the line before."""
    quote, continued = None, False
    for line in text.splitlines():
        yield line, bool(quote) or continued
        continued = line.endswith("\\")
        i = 0
        while i < len(line):
            if line[i] == "\\" and quote != "'":
                i += 3 if line[i + 2:i + 3] == "#" else 2       # a "#" after an escaped space is no comment
                continue
            if quote:
                quote = None if line[i] == quote else quote
            elif line[i] in "\"'":
                quote = line[i]
            elif SHELL_MARK.match(line, i):
                break
            i += 1


def text_programs(text, javascript=False):
    """The watched words of a shell or JavaScript text. No text is dropped unless it is certainly a comment."""
    programs = set()
    no_comment_is_certain = javascript and JS_UNCLEAR_FILE.search(text)
    for line, inside in ((line, False) for line in text.splitlines()) if javascript else shell_lines(text):
        mark = (re.search("//", line) if javascript else SHELL_MARK.search(line)) if not inside else None
        code, rest = (line[:mark.start()], line[mark.start():]) if mark else (line, "")
        programs.update(WATCH.findall(code))
        if no_comment_is_certain or (JS_UNCLEAR.search(line) if javascript else SHELL_UNCLEAR.search(code)):
            programs.update(f"{word} in the line: {line.strip()}" for word in WATCH.findall(rest))
    return programs


def hosts_in(text):
    hosts = {host.strip("[]").lower() for host in GIT_HOST.findall(text)}
    for authority in URL_AUTHORITY.findall(text):
        host = urlsplit(authority).hostname
        if host:
            hosts.add(host.lower())
    return hosts


def reach(root):
    """Return {path: (programs, hosts)} for each shipped script that has at least one of them."""
    found = {}
    for path in scanned(root):
        text = path.read_text(encoding="utf-8")
        if path.suffix == ".py":
            programs = python_programs(text)
        else:
            programs = text_programs(text, path.suffix == ".js")
        hosts = hosts_in(text)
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

    def test_planted_and_removed_curl_beside_unclear_javascript(self):
        """A slash can start a regex, a division or a comment, and a quote can stand in each of them."""
        for source in (
            'const pattern = /[//]/;',
            'const pattern = /"/; const url = "https://example.com";',
            r'const pattern = /[\]"/]/;',
            r'const pattern = /a\/"\\b/g;',
            'function match(x) { return /[//]/.test(x); }',
            'if (ready) /[//]/.test(value);',
            'export default /[//]/;',
            'debugger\n/[//]/.test(value);',
            'const ratio = f() / 2; // curl x\n',
            'const nested = `${`//`}`;',
            "const tag = <p>it's //</p>;",
            'const open = `\n/*\n`;',
            'const open = `\n// a`;',
            'const open = `\n// ${',
            'const open = `\na // b`;',
            '/*\n// */',
            '/*\n*//[/]/;',
            'exec(`\n  git clone https://a.example/b &&',
            'const text = "a\\\n cd a//b; \\\n";',
            'const tag = <p>\n// </p>;',
        ):
            with self.subTest(source=source):
                before = self.fixture("a.js", source)
                after = self.fixture("a.js", source + ' exec("curl x");')
                added = differences({"skills/a.js": before}, {"skills/a.js": after})
                self.assertTrue(added and all("new program curl" in line for line in added), added)
                self.assertTrue(differences({"skills/a.js": after}, {"skills/a.js": before}))

    def test_planted_curl_beside_an_unclear_shell_comment(self):
        for source in ("cat <<E\nit's\nE\necho ' # a'", 'echo " # b"', "echo \\\\ # b", "awk '\n# a' f",
                       'x="\n a # b"', "echo a\\\n#b", "echo $()# b", "echo ${x #}",
                       "echo \\ #';\n# a'"):
            with self.subTest(source=source):
                before = self.fixture("a.sh", source + "\n")
                after = self.fixture("a.sh", source + "; curl x\n")
                self.assertEqual(1, len(differences({"skills/a.sh": before}, {"skills/a.sh": after})))
                self.assertIn("curl", " ".join(after[0]))

    def test_byte_string_commands(self):
        for call in ('subprocess.run([b"{}"])', 'subprocess.run(b"/usr/bin/{} x", shell=True)', 'os.system(b"{} x")',
                     'run([b"{}"])', 'run(b"cd a && {} x")', 'subprocess.run([b"sh", b"-c", b"{} x"])'):
            with self.subTest(call=call):
                before, after = (self.fixture("a.py", "import os, subprocess\n" + call.format(name) + "\n")
                                 for name in ("git", "curl"))
                self.assertEqual(["skills/a.py: new program curl", "skills/a.py: gone program git"],
                                 differences({"skills/a.py": before}, {"skills/a.py": after}))

    def test_changed_git_ipv6_and_url_userinfo_destinations(self):
        for template, old, new in (
            ('git@[{host}]:team/repo.git', '2001:db8::1', '2001:db8::2'),
            ('https://user;name@{host}/x', 'one.example', 'two.example'),
            ('https://user,name@{host}/x', 'one.example', 'two.example'),
        ):
            with self.subTest(template=template):
                before = self.fixture("a.sh", template.format(host=old))
                after = self.fixture("a.sh", template.format(host=new))
                self.assertEqual([old], before[1])
                self.assertEqual([new], after[1])
                self.assertEqual([f"skills/a.sh: new host {new}", f"skills/a.sh: gone host {old}"],
                                 differences({"skills/a.sh": before}, {"skills/a.sh": after}))

    def test_removed_call(self):
        root = self.copy_of_repository()
        name = "skills/review-queue/bin/review-queue.sh"
        script = root / name
        script.write_text(script.read_text(encoding="utf-8").replace("sqlite3", "true"), encoding="utf-8")
        self.assertEqual([f"{name}: gone program sqlite3"], differences(reach(ROOT), reach(root)))

    def test_command_that_is_not_a_literal(self):
        self.assertEqual([FROM_CALLER], self.fixture("a.py", "import os\nos.system(command)\n")[0])

    def test_interpolated_commands_are_from_caller(self):
        for command in ('[f"git{suffix}"]', 'f"git {arguments}"', '[f"git {arguments}"]'):
            with self.subTest(command=command):
                before = self.fixture("a.py", 'import subprocess\nsubprocess.run(["git"])\n')
                after = self.fixture("a.py", f'import subprocess\nsubprocess.run({command})\n')
                self.assertIn(FROM_CALLER, after[0])
                self.assertIn("skills/a.py: new program from caller",
                              differences({"skills/a.py": before}, {"skills/a.py": after}))

    def test_url_authorities(self):
        for url, host in (
            ("https://[2001:db8::1]/x", "2001:db8::1"),
            ("https://user:pass@[2001:db8::2]:443/x", "2001:db8::2"),
            ("https://example.com?key=value", "example.com"),
            ("https://example.com#section", "example.com"),
            ("https://example.com?user=@other.example", "example.com"),
            ("https://example.com#user=@other.example", "example.com"),
            ("https://user:pass@Example.com:443", "example.com"),
        ):
            with self.subTest(url=url):
                self.assertEqual([host], self.fixture("a.sh", f'url="{url}"\n')[1])

    def test_changed_ipv6_destination(self):
        before = self.fixture("a.sh", 'url="https://[2001:db8::1]/x"\n')
        after = self.fixture("a.sh", 'url="https://[2001:db8::2]/x"\n')
        self.assertEqual(["skills/a.sh: new host 2001:db8::2", "skills/a.sh: gone host 2001:db8::1"],
                         differences({"skills/a.sh": before}, {"skills/a.sh": after}))

    def test_certain_comments_are_not_calls(self):
        for name, comment in (("a.sh", ": # curl x\n"), ("a.js", "const x = 1; // curl x\n")):
            with self.subTest(comment=comment):
                after = self.fixture(name, comment)
                before = self.fixture(name, 'curl x\n' + comment)
                self.assertEqual([], after[0])
                self.assertEqual([f"skills/{name}: gone program curl"],
                                 differences({f"skills/{name}": before}, {f"skills/{name}": after}))

    def test_a_word_behind_an_unclear_mark_is_listed_with_its_line(self):
        for name, line in (("a.sh", 'echo " # curl"'), ("a.bash", "echo 'a' # curl"), ("a.js", 'const x = "// curl";')):
            with self.subTest(line=line):
                self.assertEqual([f"curl in the line: {line}"], self.fixture(name, f"  {line}\n")[0])

    def test_full_line_comment_is_not_a_call(self):
        self.assertEqual([], self.fixture("a.sh", "  # curl x\n")[0])
        self.assertEqual([], self.fixture("a.sh", "echo 'a\nb' c\n# curl 'x'\n")[0])
        self.assertEqual([], self.fixture("a.js", "  // curl x\n")[0])
        self.assertEqual(["curl"], self.fixture("a.js", "/*\n curl x\n*/\n")[0])     # as the header says
        self.assertEqual([], self.fixture("a.py", "# curl x\n")[0])


if __name__ == "__main__":
    unittest.main()
