#!/usr/bin/env python3
"""Pin the programs that the shipped scripts may run and the hosts that they name.

The scan reads each .py, .sh, .js and .bash file below skills/, shared/, optional/ and plugins/.
A new program, a new host, or a removed one fails until EXPECTED in this file changes.

- Python: the syntax tree. The first word of each argument of a process call that can name the program is
  listed. When it is not a plain literal, "from caller" and the first word of each string in it are listed.
  Watched program names in the literals of a call are listed too, and so is each string anywhere in the
  file that has one at its start or after a shell separator, for calls through a local wrapper.
- Shell and JavaScript: each word of the watch list, also in a string, a template, a regex or a heredoc.
  Two small lexers remove the comments first: in JavaScript "//" and "/* */", in shell a "#" at the start
  of a word outside quotes, "${...}", arithmetic and heredoc bodies. A "-->" line of JavaScript is a comment too.
  A "#!" line is not removed. Its words are listed with the line.
- Where a lexer cannot know what is a comment, it removes none from that place on. Each watched word there is
  listed with its line and the number of equal lines, and never as the word alone. So a comment there cannot
  hide a call. This applies to open quotes, brackets or heredocs and:
  in JavaScript, a "/" after "}", "++", "--", a word of UNSURE_WORDS, the string of an import or a name at
  the end of a line, "<!--", and JSX; in shell, "$[", "$((" that does not end with "))", a "(" after one of
  "?*+@!", a "'" in a "${...}" inside double quotes, and a backtick command with a backslash or a heredoc
  (only that command).
- All files: the host of each URL and git@ address, also in a comment.

The test cannot see:
- programs outside the watch list in shell and JavaScript (python3, jq), and shell /dev/tcp;
- names that are built at run time, come from a variable, or are reached by getattr;
- which program a "from caller" command starts;
- in Python, a program that is not at such a place in a string for a local wrapper ("env curl x");
- a new use of a program or word that the file already lists, or the removal of one of several uses;
- hosts without a scheme or built from parts, and network libraries that get the host from a variable;
- files with another suffix or no suffix, and commands in Markdown prompts.

The lexers are not full parsers. Text that no parser accepts can lose a word without a notice.
The test only reads text. It is not a sandbox.
"""

import ast
from collections import Counter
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
# The parameters of the functions in PROCESS_CALL that can name the program.
COMMAND_KEYWORDS = ("args", "argv", "cmd", "command", "executable", "file", "path", "program")

# Not after a letter, a dot or an option dash. An escaped newline or tab before the word does not count.
WATCH = re.compile(r"(?:(?<![\w.])(?<![\w\s-]-)|(?<=\\[nrt]))(?:" + "|".join(WATCHED) + r")(?![\w-])")
URL_AUTHORITY = re.compile(
    r"""\b[a-z][a-z0-9+.-]*://(?:[a-z0-9._~%!$&'()*+,;=:-]+@)?[^/\s?#"'`<>()\\,;]+""",
    re.I,
)
GIT_HOST = re.compile(r"""\bgit@(\[[^\]\s]+\]|[^/\s:"'`<>()\\,;]+)""")

JS_TOKEN = re.compile(r"""
    (?P<space>[\s\ufeff]+)
  | (?P<comment>//[^\n\r\u2028\u2029]*|/\*(?s:.*?)\*/)
  | (?P<string>"(?:\\\r\n|\\(?s:.)|[^"\\\n\r])*"|'(?:\\\r\n|\\(?s:.)|[^'\\\n\r])*')
  | (?P<number>\.?\d(?:[\w.]|(?<=[eE])[+-])*)
  | (?P<word>\#?(?:\\u\{[0-9a-fA-F]+\}|\\u[0-9a-fA-F]{4}|[^\s\ufeff!-\#%-/:-@\[-^`{-~])+)
  | (?P<mark><!--|\.\.\.|\?\.(?!\d)|\+\+|--|<<=?|<=|=>|[^"'\\/])
""", re.X)
JS_REGEX = re.compile(r"""/(?![*/])(?:\\[^\n\r\u2028\u2029]|\[(?:\\[^\n\r\u2028\u2029]|[^\]\\\n\r\u2028\u2029])*\]
                      |[^/\\\[\n\r\u2028\u2029])+/[\w$]*""", re.X)
JS_TEMPLATE = re.compile(r"(?:\\(?s:.)|\$(?!\{)|[^`\\$])*(`|\$\{)")
LINE_END = re.compile(r"[\n\r\u2028\u2029]")
# A "/" after one of these words starts a regex.
REGEX_WORDS = frozenset(("return throw case delete void typeof new in instanceof else do default extends "
                         "debugger break continue export").split())
# After these a "/" can be a regex or a division.
UNSURE_WORDS = frozenset("of yield await let async static get set".split())

SHELL_META = " \t\n;|&()<>"
SHELL_KEYWORD = re.compile(r"(?:case|esac|then|do|else|elif|if|while|until|time|!|\{|\[\[|\]\])(?=[ \t\n;|&()<>]|$)")
HEREDOC = re.compile(r"""<<(-?)[ \t]*((?:\\.|'[^'\n]*'|"[^"\\\n]*"|[^ \t\n;|&()<>\\'"`$])+)(?=[ \t\n;|&()<>]|$)""")
BACKTICKS = re.compile(r"`((?:\\(?s:.)|[^`\\])*)`")
SINGLE = re.compile(r"'[^']*'")
ANSI = re.compile(r"\$'(?:\\(?s:.)|[^'\\])*'")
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
    "skills/system-design/scripts/open_decisions.py": (["open"], []),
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


def started(node):
    """The programs that a command can start. Only a plain literal, or a list or tuple that starts with one,
    is known. Everything else adds "from caller" and the first word of each string in it, so that no
    literal can change without a notice."""
    first = node.elts[0] if isinstance(node, (ast.List, ast.Tuple)) and node.elts else node
    if literal(first) is not None:
        return {first_word(literal(first)) or FROM_CALLER}
    if first is not node and not isinstance(first, ast.Starred):
        node = first                           # the other elements are arguments
    words = {first_word(literal(part)) for part in ast.walk(node) if literal(part) is not None}
    return words - {""} | {FROM_CALLER}


def command_names(call, name):
    """Read each argument that can name the program, whichever of them wins at run time."""
    # os.spawn* takes the mode first. The third argument of a subprocess call is "executable".
    first = 1 if name.startswith("os.spawn") else 0
    commands = call.args[first:first + 1] + (call.args[2:3] if name.startswith("subprocess.") else [])
    if any(isinstance(part, ast.Starred) for part in call.args[:3]):
        commands = call.args                   # the positions are not known
    commands = commands + [k.value for k in call.keywords if k.arg is None or k.arg in COMMAND_KEYWORDS]
    commands = [part for part in commands if not (isinstance(part, ast.Constant) and part.value is None)]
    return set().union(*map(started, commands)) or {FROM_CALLER}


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
            programs.update(command_names(node, name))
            for part in ast.walk(node):
                programs.update(WATCH.findall(literal(part) or ""))
    return programs


def scanned(root):
    for top in ROOTS:
        for path in sorted((root / top).rglob("*")):
            if path.suffix in SUFFIXES and path.is_file():
                yield path


class Unclear(Exception):
    """From here a lexer cannot tell what is a comment."""


def javascript_comments(text):
    """Return the spans of the comments, and the span in which they cannot be told apart from code."""
    comments, opened = [], []             # opened: (bracket, position, a regex can follow its end)
    position, slash = 0, "regex"          # what a "/" here is: "regex", "division" or "unsure"
    second, last, new_line = "", "", True
    named = False                         # the last token is a name
    if text.startswith(("#!", "\ufeff#!")):
        position = len(text.splitlines()[0])
    try:
        while position < len(text):
            character = text[position]
            template = character == "`"
            if character == "}" and opened and opened[-1][0] == "${":
                opened.pop()
                template = True
            if template:
                part = JS_TEMPLATE.match(text, position + 1)
                if not part:
                    raise Unclear
                if part[1] == "${":
                    opened.append(("${", position, False))
                slash = "regex" if part[1] == "${" else "division"
                position, second, last, new_line, named = part.end(), last, "`", False, False
                continue
            token = JS_TOKEN.match(text, position)
            if character == "/" and not (token and token.lastgroup == "comment"):
                # "var a" can end at the end of a line, so that the "/" starts a regex.
                if text.startswith("/*", position) or slash == "unsure" or named and new_line:
                    raise Unclear
                if slash == "regex":
                    token = JS_REGEX.match(text, position)
                    if not token:
                        raise Unclear
                    position, slash, second, last = token.end(), "division", last, "/re/"
                else:
                    position, slash, second, last = position + 1, "regex", last, "/"
                new_line = named = False
                continue
            if not token:
                raise Unclear
            kind, value = token.lastgroup, token[0]
            if kind in ("space", "comment"):
                if kind == "comment":
                    comments.append(token.span())
                new_line = new_line or bool(LINE_END.search(value))
                position = token.end()
                continue
            if new_line and text.startswith("-->", position):
                # A comment in a script. In a module it is a syntax error, because "--" cannot stand before ">".
                end = LINE_END.search(text, position)
                comments.append((position, end.start() if end else len(text)))
                position = comments[-1][1]
                continue
            if kind == "string":
                slash = "unsure" if last in ("from", "import") else "division"
            elif kind == "number":
                slash = "division"
            elif kind == "word":
                if last in (".", "?.") or value.startswith("#"):
                    value, slash = "." + value, "division"
                elif last in ("break", "continue") and not new_line:
                    slash = "regex"                              # a label
                else:
                    slash = ("regex" if value in REGEX_WORDS else
                             "unsure" if value in UNSURE_WORDS else "division")
            else:
                if value == "<!--" or value == "<" and slash != "division":      # or JSX
                    raise Unclear
                if value in ("(", "[", "{"):
                    control = value == "(" and (last in ("if", "while", "for", "with")
                                                or (second, last) == ("for", "await"))
                    opened.append((value, position, control))
                    slash = "regex"
                elif value in (")", "]", "}"):
                    if not opened or opened[-1][0] != {")": "(", "]": "[", "}": "{"}[value]:
                        raise Unclear
                    control = opened.pop()[2]
                    slash = "unsure" if value == "}" else "regex" if control else "division"
                else:
                    slash = "unsure" if value in ("++", "--") else "regex"
            position, second, last, new_line, named = token.end(), last, value, False, kind == "word"
        if opened:
            raise Unclear
    except (Unclear, RecursionError):
        start = opened[0][1] if opened else position
        return [span for span in comments if span[0] < start], [(start, len(text))]
    return comments, []


class Shell:
    """Find the comments of a shell text. Each method takes a position and returns the one behind its part."""

    def __init__(self, text):
        self.text, self.comments, self.unclear = text, [], []
        self.stop = 0           # where the outermost open part starts

    def scan(self):
        try:
            self.command(0, nested=False)
        except (Unclear, RecursionError):
            self.comments = [span for span in self.comments if span[0] < self.stop]
            self.unclear.append((self.stop, len(self.text)))
        return self.comments, self.unclear

    def command(self, i, nested=True):
        """Commands, to the end of the text or, when nested, to the ")" that closes them."""
        text = self.text
        parens, heredocs = [], []          # parens: (position, what is open: "(", "array" or "case")
        start, first, test = True, True, False     # at the start of a word, of a command; inside [[ ]]
        while i < len(text):
            if not nested:
                self.stop = parens[0][0] if parens else i
            character, keyword = text[i], start and SHELL_KEYWORD.match(text, i)
            if keyword:
                word = keyword[0]
                if word == "]]":
                    test = False
                elif first and word == "case":
                    parens.append((i, "case"))
                elif first and word == "esac":
                    if not parens or parens.pop()[1] != "case":
                        raise Unclear
                elif first:
                    test = word == "[["
                first = first and word not in ("case", "esac", "[[", "]]")
                i, start = keyword.end(), False
            elif character == "#" and start:
                end = text.find("\n", i)
                end = len(text) if end < 0 else end
                if i or not text.startswith("#!"):
                    self.comments.append((i, end))
                i = end
            elif character == "\\":
                if text[i + 1:i + 2] != "\n":              # a continued line changes nothing
                    start = first = False
                i += 2
            elif character == "\n":
                i = self.bodies(i + 1, heredocs, nested)
                start = first = True
            elif character in " \t":
                i, start = i + 1, True
            elif character in ";|&":
                i, start, first = i + 1, True, True
            elif text.startswith("<<<", i):
                i, start, first = i + 3, True, False
            elif text.startswith("<<", i):
                found = HEREDOC.match(text, i)
                if not found:
                    raise Unclear
                delimiter = re.sub(r"""\\(.)|['"]""", r"\1", found[2])
                heredocs.append((delimiter, bool(found[1]), delimiter != found[2]))
                i, start, first = found.end(), False, False
            elif text.startswith(("<(", ">("), i):
                i, start, first = self.command(i + 2), False, False
            elif character in "<>":
                i, start, first = i + 1, True, False
            elif character == "(":
                if i and text[i - 1] in "?*+@!":           # a pattern of extglob
                    raise Unclear
                if start and text.startswith("((", i):
                    i, first = self.arithmetic(i + 2), False
                else:
                    kind = "array" if text[i - 1:i] == "=" else "("
                    parens.append((i, kind))
                    i, start, first = i + 1, True, kind == "("
            elif character == ")":
                if parens:                                 # in a "case" it ends a pattern
                    start = parens[-1][1] == "case" or parens.pop()[1] == "("
                elif nested and not heredocs:
                    return i + 1
                else:
                    raise Unclear
                i, first = i + 1, True
            elif test and text.startswith("=~", i):
                i, start = self.pattern(i + 2), False
            else:
                end = self.quoted(i)
                if heredocs and "\n" in text[i:end]:
                    if character in "$`<>":                # a heredoc that waits, and lines of an inner command
                        raise Unclear
                i, start, first = end, False, False
        if parens and not nested:
            self.stop = parens[0][0]
        if nested or parens or heredocs:
            raise Unclear
        return i

    def quoted(self, i):
        """One character, or the quoted or expanded part that starts here."""
        character = self.text[i]
        if character == "\\":
            return i + 2
        if character == "'":
            return self.match(SINGLE, i).end()
        if character == '"':
            return self.double(i + 1)
        if ANSI.match(self.text, i):
            return ANSI.match(self.text, i).end()
        return self.expansion(i, False)

    def match(self, pattern, i):
        found = pattern.match(self.text, i)
        if not found:
            raise Unclear
        return found

    def expansion(self, i, in_quotes):
        text = self.text
        if text[i] == "`":
            return self.backticks(i)
        if text.startswith("$((", i):
            return self.arithmetic(i + 3)
        if text.startswith("$(", i):
            return self.command(i + 2)
        if text.startswith("${", i):
            return self.parameter(i + 2, in_quotes)
        if text.startswith("$[", i):
            raise Unclear
        return i + 2 if text[i] == "$" and re.match(r"[#$?!@*0-9-]", text[i + 1:i + 2]) else i + 1

    def double(self, i):
        while i < len(self.text):
            if self.text[i] == '"':
                return i + 1
            i = i + 2 if self.text[i] == "\\" else self.expansion(i, True)
        raise Unclear

    def parameter(self, i, in_quotes):
        if self.text[i:i + 1] in ("", " ", "\t", "\n", "|"):
            raise Unclear
        while i < len(self.text):
            if self.text[i] == "}":
                return i + 1
            if in_quotes and (self.text[i] == "'" or self.text.startswith("$'", i)):
                raise Unclear
            i = self.quoted(i)
        raise Unclear

    def arithmetic(self, i):
        depth = 0
        while i < len(self.text):
            if self.text[i] == "(":
                depth += 1
            elif self.text[i] == ")":
                if not depth:
                    if self.text.startswith("))", i):
                        return i + 2
                    raise Unclear
                depth -= 1
            i = self.quoted(i)
        raise Unclear

    def pattern(self, i):
        """The regex behind "=~", where "#" is no comment."""
        while self.text[i:i + 1] in (" ", "\t"):
            i += 1
        depth = 0
        while i < len(self.text) and (depth or self.text[i] not in " \t\n"):
            depth += {"(": 1, ")": -1}.get(self.text[i], 0)
            i = self.quoted(i)
        return i

    def backticks(self, i):
        found = self.match(BACKTICKS, i)
        inner = Shell(found[1])
        if "\\" in found[1] or "<<" in found[1]:
            self.unclear.append(found.span(1))
        else:
            for spans, target in zip(inner.scan(), (self.comments, self.unclear)):
                target.extend((found.start(1) + a, found.start(1) + b) for a, b in spans)
        return found.end()

    def bodies(self, i, heredocs, nested):
        """Pass the bodies of the heredocs of the line before. Their text is code."""
        text = self.text
        for delimiter, tabs, quoted in heredocs:
            while True:
                if i >= len(text):
                    raise Unclear
                line = ""
                while i < len(text):
                    end = text.find("\n", i)
                    end = len(text) if end < 0 else end
                    line, i = line + text[i:end], end + 1
                    if quoted or (len(line) - len(line.rstrip("\\"))) % 2 == 0:
                        break
                    line = line[:-1]
                line = line.lstrip("\t") if tabs else line
                if line == delimiter:
                    break
                if nested and line.startswith(delimiter) and line[len(delimiter):].lstrip(" \t").startswith(")"):
                    raise Unclear
        heredocs.clear()
        return i


def text_programs(text, javascript=False):
    """The watched words of a shell or JavaScript text, without its comments."""
    comments, unclear = javascript_comments(text) if javascript else Shell(text).scan()
    first = re.match(r"\ufeff?#![^\n\r\u2028\u2029]*" if javascript else r"#![^\n]*", text)
    if first:                             # it starts a program, and must not hide a call of the same program
        unclear.append(first.span())
    code = list(text)
    for start, end in comments:
        code[start:end] = " " * (end - start)
    code = "".join(code)
    programs, lines = set(), Counter()
    for word in WATCH.finditer(code):
        if any(start <= word.start() < stop for start, stop in unclear):
            line = text[text.rfind("\n", 0, word.start()) + 1:].split("\n", 1)[0].strip()
            lines[f"{word[0]} in the line: {line}"] += 1
        else:
            programs.add(word[0])
    return programs | {entry if count == 1 else f"{entry} ({count} times)" for entry, count in lines.items()}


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
        text = path.read_bytes().decode("utf-8")     # a "\r" stays: it is no line end for a shell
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
            'const ratio = {} / 2;\n/*\n curl x\n*/\n',
            'const element = <div/>;\n/*\n curl x\n*/\n',
            '--> curl x\n',
            '<!-- curl x\n',
            'const ratio = {} / 2;\n--> curl x\n',
            'const element = <div/>;\n--> curl x\n',
        ):
            with self.subTest(source=source):
                before = self.fixture("a.js", source)
                after = self.fixture("a.js", source + ' exec("curl x");')
                added = differences({"skills/a.js": before}, {"skills/a.js": after})
                self.assertTrue(any("new program curl" in line for line in added), added)
                self.assertTrue(differences({"skills/a.js": after}, {"skills/a.js": before}))

    def test_planted_curl_behind_a_hash_that_is_no_comment(self):
        for source in ("cat <<E\nit's\nE\necho ' # a'", 'echo " # b"', "awk '\n# a' f",
                       'x="\n a # b"', "echo a\\\n#b", "echo $()# b", "echo ${x #}",
                       "echo \\ #';\n# a'"):
            with self.subTest(source=source):
                before = self.fixture("a.sh", source + "\n")
                after = self.fixture("a.sh", source + "; curl x\n")
                self.assertEqual(1, len(differences({"skills/a.sh": before}, {"skills/a.sh": after})))
                self.assertIn("curl", " ".join(after[0]))

    def test_a_comment_in_an_unclear_part_hides_no_equal_call(self):
        for name, source, call in (
            ("a.sh", "x=$[1] # curl x\n", "curl x\n"), ("a.sh", "x=$[1] # a\ncat <<E\ncurl x\nE\n", "curl x\n"),
            ("a.js", "const ratio = {} / 2;\n/*\n f(`curl`);\n*/\n", "f(`curl`);\n"),
            ("a.js", "#!/usr/bin/env curl\n", "f(`curl`);\n"), ("a.sh", "#!/usr/bin/env curl\n", "curl x\n"),
        ):
            with self.subTest(source=source):
                before, after = self.fixture(name, source), self.fixture(name, source + call)
                self.assertTrue(differences({name: before}, {name: after}))
                self.assertTrue(differences({name: after}, {name: before}))

    def test_changed_command_outside_the_watch_list(self):
        for call in ('subprocess.run(["{}"])', 'subprocess.Popen(args="{} x")', 'subprocess.getoutput(cmd="{} x")',
                     'subprocess.run(["a"], executable="/bin/{}")', 'os.system(command="{} x")', 'os.popen(cmd="{} x")',
                     'os.execvp(args=["a"], file="{}")', 'os.spawnv(mode=0, args=["a"], path="/bin/{}")',
                     'os.posix_spawn(argv=["a"], path="/bin/{}", env=e)', 'pty.spawn(argv=["{}"])', 'pty.spawn("{}")',
                     'asyncio.create_subprocess_exec(program="{}")', 'asyncio.create_subprocess_shell(cmd="{} x")',
                     'subprocess.run(["{}"], executable=None)', 'subprocess.run(["{}"], executable="b")',
                     'subprocess.Popen(["a"], -1, "/bin/{}")', 'subprocess.Popen(["{}"], -1, None)',
                     'subprocess.run(["{}"] + rest)', 'subprocess.run(prefix + ["{}"])',
                     'subprocess.run([*prefix, "{}"])',
                     'subprocess.run(["a"] if x else ["{}"])', 'subprocess.run([tool or "{}"])',
                     'subprocess.run([f"/bin/{{x}}/{}"])', 'subprocess.run(shlex.split("{} x"))',
                     'subprocess.run(*[["{}"]])', 'subprocess.run(**dict(args=["{}"]))',
                     'subprocess.run((c := ["{}"]))',
                     'subprocess.run(["a"] * count + ["{}"])', 'subprocess.run(["a" + "{}"])',
                     'subprocess.run(["%s" % "{}"])', 'subprocess.run(["a", "b"][x:] or ["{}"])',
                     'asyncio.create_subprocess_exec("a", executable="{}")', 'os.spawnv(0, "{}", ["a"])'):
            with self.subTest(call=call):
                before, after = (self.fixture("a.py", "import asyncio, os, pty, subprocess\n" + call.format(name))
                                 for name in ("one", "two"))
                self.assertEqual(["skills/a.py: new program two", "skills/a.py: gone program one"],
                                 differences({"skills/a.py": before}, {"skills/a.py": after}))

    def test_a_command_that_is_not_a_plain_literal_is_marked(self):
        for command in ('["git" + suffix]', '["git"] + rest', '["git"] * count', '["git"] if x else ["git"]',
                        '["git"] or rest', '[f"git{x}"]', '["git{}".format(x)]', '[*["git"]]', '("git" "%s" % x)'):
            with self.subTest(command=command):
                self.assertIn(FROM_CALLER, self.fixture("a.py", f"import subprocess\nsubprocess.run({command})\n")[0])
        for command in ('["git", *rest]', '("git", x)', '"git x"', 'b"git"', '["/usr/bin/git"]'):
            with self.subTest(command=command):
                self.assertEqual(["git"], self.fixture("a.py", f"import subprocess\nsubprocess.run({command})\n")[0])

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

    def assert_comment_and_call(self, name, source):
        """The source names curl only in a comment: a planted call and a removed call both show."""
        call = 'exec("curl x");' if name.endswith(".js") else "curl x"
        without, with_call = self.fixture(name, source), self.fixture(name, f"{source}\n{call}\n")
        self.assertNotIn("curl", " ".join(without[0]))
        self.assertIn("curl", with_call[0])
        self.assertTrue(differences({name: without}, {name: with_call}))
        self.assertTrue(differences({name: with_call}, {name: without}))

    def test_real_comments_are_not_calls(self):
        for name, source in (
            ("a.sh", ": # curl x\n"), ("a.sh", "  # curl x\n"), ("a.sh", 'x="a" # curl\n'),
            ("a.bash", "echo 'a' # curl\n"), ("a.sh", "echo \\\\ # curl\n"),
            ("a.sh", "echo 'a\nb' c\n# curl 'x'\n"), ("a.sh", "x=$(ls # curl )\n)\n"), ("a.sh", "x=`ls # curl`\n"),
            ("a.sh", "((x=16#ff)) # curl\n"), ("a.sh", "cat <<A <<-'B' # curl\na\nA\n\tb\n\tB\n# curl\n"),
            ("a.sh", "[[ $x =~ ^(#|a)$ ]] # curl\n"), ("a.sh", "x=$(case $y in a) ls ;; esac) # curl\n"),
            ("a.sh", "(case $y in a) ls ;; b|c) ls ;; esac) # curl\n"),
            ("a.sh", "cat <<< 'x' # curl\n"),
            ("a.js", "// curl x\n"), ("a.js", "/* curl x */\n"), ("a.js", "/*\n curl x\n*/\n"),
            ("a.js", "const x = 1; // curl x\n"), ("a.js", "const r = f() / 2; // curl x\n"),
            ("a.js", 'const s = "a"; // curl\n'), ("a.js", "f(a, /* curl */ b);\n"),
            ("a.js", "const t = `a ${ {b: `c`}.b } //`;\n// curl x\n"),
            ("a.js", "--> curl x\n"), ("a.js", "f()\n  /* a */ --> curl x\nf();\n"),
            ("a.js", "if (a) /[//]/.test(v); // curl\n"), ("a.js", "for await (const a of b) /x/.test(a); // curl\n"),
        ):
            with self.subTest(source=source):
                self.assert_comment_and_call(name, source)

    def test_text_that_runs_is_not_a_comment(self):
        for name, source in (
            ("a.sh", "cat <<EOF\n# $(curl x)\nEOF\n"), ("a.sh", "echo ${x:-\n# $(curl x)\n}\n"),
            ("a.sh", 'cat <<EOF\n"\nEOF\necho "\n# $(curl x)\n"\n'), ("a.sh", 'echo "$(echo case) # $(curl x)"\n'),
            ("a.sh", "echo a\r# $(curl x)\n"), ("a.sh", "#!/usr/bin/env curl\n"),
            ("a.js", 'export default /[//]/; exec("curl x");'), ("a.js", 'debugger\n/[//]/.test(v); exec("curl x");'),
            ("a.js", 'const p = /"/; exec("curl x"); // "'), ("a.js", 'a: for (;;) break a\n/[//]/; exec("curl x");'),
            ("a.js", 'import a from "b"\n/[//]/; exec("curl x");'), ("a.js", 'x = <a>//{exec("curl x")}</a>;'),
            ("a.js", 'x = a <!-- /*\nexec("curl x"); // */'),
            ("a.js", 'let a\n/[//]/.test(v); exec("curl x");'), ("a.js", 'var a, b\n/[//]/.test(v); exec("curl x");'),
        ):
            with self.subTest(source=source):
                self.assertIn("curl", " ".join(self.fixture(name, source)[0]))
                removed = self.fixture(name, source.replace("curl", "true"))
                self.assertTrue(differences({name: self.fixture(name, source)}, {name: removed}))

    def test_a_word_in_an_unclear_part_is_listed_with_its_line(self):
        for name, line in (("a.sh", 'echo "x # curl'), ("a.bash", "x=$[1] # curl"), ("a.js", "x = {} / 2; // curl"),
                           ("a.sh", "x=`a \\$b # curl`")):
            with self.subTest(line=line):
                self.assertEqual([f"curl in the line: {line}"], self.fixture(name, f"  {line}\n")[0])
        self.assertEqual([], self.fixture("a.py", "# curl x\n")[0])


if __name__ == "__main__":
    unittest.main()
