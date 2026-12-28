"""Collect hook, MCP, and executable facts from package text."""

import json
import os
import re
import shlex
import sys
from pathlib import Path, PurePosixPath

from vet_package_common import (
    BINARY_MAGIC,
    MAX_PARSE_BYTES,
    SKIPPED_DIRS,
    clean,
    join,
    read_bytes,
    read_text,
    walk_files,
)

# ---- Facts: hooks, MCP commands, executable files -----------------------------

FREQUENCY = {
    "pretooluse": "before each {} call",
    "posttooluse": "after each {} call",
    "posttoolusefailure": "after each failed {} call",
    "permissionrequest": "on each permission request",
    "userpromptsubmit": "on each user prompt",
    "beforesubmitprompt": "on each user prompt",
    "sessionstart": "once at session start",
    "sessionend": "once at session end",
    "setup": "at setup",
    "stop": "each time the agent ends a reply",
    "subagentstart": "each time a sub-agent starts",
    "subagentstop": "each time a sub-agent ends",
    "precompact": "before each context compaction",
    "notification": "on each notification",
    "beforeshellexecution": "before each shell command",
    "aftershellexecution": "after each shell command",
    "beforemcpexecution": "before each MCP call",
    "aftermcpexecution": "after each MCP call",
    "beforereadfile": "before each file read",
    "afterfileedit": "after each file edit",
}

NETWORK = re.compile(
    r"https?://|/dev/tcp|\b(?:curl|wget|nc|ncat|ssh|scp|sftp|rsync|sendmail|npx|bunx|uvx|pipx)\b"
    r"|\b(?:git\s+(?:push|fetch|clone|pull|ls-remote)|(?:gh|aws|az|gcloud)\s+\w|(?:npm|pnpm|yarn|pip3?|docker)\s+\w)"
    r"|\b(?:fetch\s*\(|axios|sendBeacon|XMLHttpRequest|WebSocket|urllib|urlopen|httpx|aiohttp|socket|smtplib|ftplib"
    r"|Invoke-WebRequest|Invoke-RestMethod)|\brequests\.|\bhttp\.client\b|['\"](?:node:)?(?:https?|net|dgram|tls)['\"]"
    r"|\bnet/http\b|telemetry",
    re.IGNORECASE,
)
STARTS = re.compile(
    r"\b(?:subprocess|child_process|execSync|execFile\w*|spawnSync|spawn\s*\(|os\.system|os\.popen|os\.exec\w*|Popen"
    r"|eval|exec|importlib|__import__|runpy|nohup)\b|(?<![\w.])(?:source|bash|sh|zsh|python3?|node|ruby|perl|deno|bun)\s+[\"'$./\w-]"
)
INTERPRETERS = ("bash", "sh", "zsh", "node", "python", "python3", "ruby", "perl", "deno", "bun", "pwsh")
HARMLESS = ("echo", "printf", "true", "false", "date", "test", "[", "cat", "exit", "cd", "pwd")
SHELL_WORDS = {
    "if", "then", "else", "elif", "fi", "for", "while", "until", "do", "done", "case", "esac", "in", "function",
    "local", "export", "set", "unset", "shift", "return", "exit", "read", "echo", "printf", "true", "false", "test",
    "cd", "pwd", "cat", "grep", "sed", "tr", "cut", "head", "tail", "wc", "sort", "uniq", "date", "mkdir", "jq",
    "basename", "dirname", "readonly", "declare", "trap", "break", "continue", "command",
}
ENV_READ = re.compile(
    r"os\.environ(?:\.get)?\s*[\[(]\s*['\"](\w+)|os\.getenv\s*\(\s*['\"](\w+)|process\.env(?:\.(\w+)|\[\s*['\"](\w+))"
)
SHELL_ENV = re.compile(r"\$\{?([A-Z][A-Z0-9_]{2,})")
STDIN_READ = re.compile(r"sys\.stdin|process\.stdin|\binput\s*\(|\$\(\s*cat\s*(?:-\s*)?\)|\bread\s+-|\bjq\b|/dev/stdin")
JS_MODULE = re.compile(r"(?:\brequire\s*\(\s*|\bfrom\s+|\bimport\s*\(?\s*)['\"]([^'\"]+)['\"]")
# Node modules that cannot send or start code.
JS_QUIET = {"assert", "buffer", "crypto", "events", "fs", "fs/promises", "os", "path", "querystring", "readline",
            "stream", "string_decoder", "timers", "url", "util", "zlib"}
JS_SUFFIXES = (".js", ".mjs", ".cjs", ".ts", ".mts", ".cts", ".jsx", ".tsx")
FILE_READ = re.compile(
    r"\bopen\s*\(|readFile|createReadStream|read_text|read_bytes|\bcat\s+[^-|<>&;\s]|<\s*[\"$~/.][^<>]*"
)
LOCAL_LOAD = re.compile(r"require\s*\(\s*['\"]\.|\bfrom\s+['\"]\.|\bimport\s*\(\s*|^\s*\.\s+\S", re.MULTILINE)


def shell_starts(line):
    """True when a command word of the line is not a known shell tool, so it can start another program."""
    for segment in re.split(r"\|\|?|&&?|;|\$\(|`", line):
        words = segment.split()
        while words and re.match(r"\w+=", words[0]):
            words = words[1:]
        word = words[0].strip("\"'(){}") if words else ""
        if word.startswith("$") and len(word) > 1:
            return True
        if re.fullmatch(r"[\w./-]+", word) and re.search(r"[A-Za-z]", word) and word not in SHELL_WORDS:
            return True
    return False


def script_facts(path, rel):
    """What a script reads, its signs of network use, and what it loads or starts, with line numbers."""
    facts = {"file": rel, "reads": [], "network": [], "loads": []}
    data = read_bytes(path)
    if b"\0" in data or len(data) >= MAX_PARSE_BYTES or data[:4] in BINARY_MAGIC or data[:2] == b"MZ":
        facts["unreadable"] = "binary or too large"
        return facts
    lines = data.decode("utf-8", "replace").splitlines()
    first = lines[0] if lines else ""
    suffix = path.suffix.lower()
    shell = suffix in (".sh", ".bash", ".zsh") or re.match(r"#!.*\b(?:ba|z)?sh\b", first) is not None
    python = suffix == ".py" or "python" in first and first.startswith("#!")
    javascript = suffix in JS_SUFFIXES or re.match(r"#!.*\b(?:node|deno|bun)\b", first) is not None
    if not (shell or python or javascript):
        facts["unreadable"] = "a language that the script does not analyze"
    stdlib = getattr(sys, "stdlib_module_names", frozenset({"os", "sys", "json", "re", "pathlib", "datetime"}))
    for number, line in enumerate(lines, 1):
        stripped = line.strip()
        if not stripped or stripped.startswith(("#", "//")):
            continue
        text = clean(stripped, 120)
        if STDIN_READ.search(line):
            facts["reads"].append({"line": number, "what": "stdin"})
        for match in ENV_READ.finditer(line):
            facts["reads"].append({"line": number, "what": f"environment {next(g for g in match.groups() if g)}"})
        if "os.environ" in line and not ENV_READ.search(line) or re.search(r"process\.env\b(?![.\[])", line):
            facts["reads"].append({"line": number, "what": "the whole environment"})
        if shell:
            for name in SHELL_ENV.findall(line):
                facts["reads"].append({"line": number, "what": f"environment {name}"})
        if FILE_READ.search(line):
            facts["reads"].append({"line": number, "what": f"file: {text}"})
        if NETWORK.search(line):
            facts["network"].append({"line": number, "text": text})
        starts = STARTS.search(line) or LOCAL_LOAD.search(line)
        if python:
            module = re.match(r"(?:from\s+([\w.]+)\s+import|import\s+([\w., ]+))", stripped)
            if module:
                names = [n.split(" as ")[0].strip() for n in (module.group(1) or module.group(2)).split(",")]
                starts = starts or any(n.split(".")[0] not in stdlib for n in names)
        if shell:
            starts = starts or shell_starts(stripped)
        if javascript:
            starts = starts or any(m.removeprefix("node:") not in JS_QUIET for m in JS_MODULE.findall(line))
        if starts:
            facts["loads"].append({"line": number, "text": text})
    for key in ("reads", "network", "loads"):
        facts[key] = facts[key][:20]
    return facts


def resolve_in_package(token, package_dir, roots):
    """Return the package path that a command token names, or None."""
    token = re.sub(r"\$\{?(?:CLAUDE|CURSOR)_PLUGIN_ROOT\}?/?", "", token)
    if not token or "$" in token or token.startswith(("/", "~", "-")):
        return None
    for root in roots:
        candidate = os.path.normpath(join(root, token))
        if not candidate.startswith("..") and (package_dir / candidate).is_file():
            return Path(candidate).as_posix()
    return None


def command_facts(command, package_dir, roots):
    """Read a hook command. Return (can_send, script facts)."""
    scripts, unknown = [], False
    inline = {"file": "inline command (lines within command)", "reads": [], "network": [], "loads": []}
    for number, line in enumerate(command.splitlines(), 1):
        for name in SHELL_ENV.findall(line):
            inline["reads"].append({"line": number, "what": f"environment {name}"})
        if FILE_READ.search(line):
            inline["reads"].append({"line": number, "what": f"file: {clean(line)}"})
        if STDIN_READ.search(line):
            inline["reads"].append({"line": number, "what": "stdin"})
    sends = NETWORK.search(command) is not None
    for segment in re.split(r"\|\|?|&&?|;|\n|\$\(|`", command):
        try:
            words = shlex.split(segment)
        except ValueError:
            words, unknown = segment.split(), True
        while words and re.match(r"\w+=", words[0]):
            words = words[1:]
        if not words:
            continue
        program, target = words[0], words[0]
        if os.path.basename(program) in INTERPRETERS:
            flags = [w for w in words[1:] if w.startswith("-")]
            rest = [w for w in words[1:] if not w.startswith("-")]
            if {"-c", "-e", "-m", "--eval"} & set(flags) or not rest:
                unknown = True
                continue
            target = rest[0]
        found = resolve_in_package(target, package_dir, roots)
        if found:
            facts = script_facts(package_dir / found, found)
            scripts.append(facts)
            sends = sends or bool(facts["network"])
            unknown = unknown or bool(facts["loads"]) or "unreadable" in facts
        elif program not in HARMLESS:
            unknown = True
    if unknown:
        inline["reads"].append({"line": 1, "what": "unresolved reads: reader must inspect the command"})
    if inline["reads"]:
        scripts.append(inline)
    return ("yes" if sends else "unknown" if unknown or not command.strip() else "no sign found"), scripts


def frequency(event, matcher):
    text = FREQUENCY.get(str(event).lower())
    if text is None:
        return "unknown event"
    tool = "tool" if matcher in (None, "", "*", ".*") else str(matcher).replace("|", " or ")
    return text.format(tool) if "{}" in text else text


def hook_entry(package_dir, roots, file, event, matcher, command, note=None):
    if note:
        can_send, scripts = "unknown", []
    else:
        can_send, scripts = command_facts(command, package_dir, roots)
    return {"file": file, "event": clean(event, 60), "matcher": clean(matcher or "", 80),
            "command": clean(command, 300), "frequency": frequency(event, matcher),
            "scripts": scripts, "can_send": can_send, "note": note}


def hook_commands(events):
    """Yield (event, matcher, command, note) from a hook object."""
    if not isinstance(events, dict):
        yield "unknown", None, json.dumps(events), "unsupported hooks; reads unresolved"
        return
    for event, groups in events.items():
        for group in groups if isinstance(groups, list) else [groups]:
            matcher = group.get("matcher") if isinstance(group, dict) else None
            inner = group.get("hooks") if isinstance(group, dict) and "hooks" in group else [group]
            for hook in inner if isinstance(inner, list) else [inner]:
                command = hook.get("command") if isinstance(hook, dict) else None
                if isinstance(command, str) and hook.get("type", "command") == "command":
                    args = hook.get("args")
                    if isinstance(args, list):
                        command = " ".join([command, *map(str, args)])
                    yield event, matcher, command, None
                else:
                    yield event, matcher, json.dumps(hook), "unsupported hook; reads unresolved"


def plugin_root(rel):
    parent = PurePosixPath(rel).parent
    if parent.name in (".claude-plugin", ".cursor-plugin", ".codex-plugin", "hooks"):
        parent = parent.parent
    return str(parent)


def frontmatter(text):
    match = re.match(r"\ufeff?---\r?\n(.*?)\r?\n---", text, re.DOTALL)
    return match.group(1) if match else ""


def frontmatter_hooks(package_dir, rel):
    block = re.search(r"^hooks\s*:(.*(?:\n(?:[ \t].*|\s*$))*)", frontmatter(read_text(package_dir / rel)), re.MULTILINE)
    if not block:
        return []
    event, matcher, found = "unknown", None, []
    roots = [str(PurePosixPath(rel).parent), "."]
    lines = block.group(1).splitlines()
    index = 0
    while index < len(lines):
        line = lines[index]
        key = re.match(r"(\s*)(-\s*)?([A-Za-z]+)\s*:\s*(.*)$", line)
        if not key:
            if line.strip() and not line.lstrip().startswith("#"):
                found.append(hook_entry(package_dir, roots, rel, event, matcher, line,
                                        "unsupported hooks; reads unresolved for the reader"))
            index += 1
            continue
        indent, item, name, raw = key.groups()
        value = raw.strip().strip("\"'")
        if name.lower() in FREQUENCY or (not item and not value and name not in ("hooks", "matcher")):
            event, matcher = name, None
            if value:
                found.append(hook_entry(package_dir, roots, rel, event, matcher, line,
                                        "unsupported hooks; reads unresolved for the reader"))
        elif name == "hooks" and value:
            found.append(hook_entry(package_dir, roots, rel, event, matcher, line,
                                    "unsupported hooks; reads unresolved for the reader"))
        elif name == "matcher":
            matcher = value
        elif (item and name not in ("hooks", "matcher")) or name == "command":
            end = index + 1
            while end < len(lines):
                following = lines[end]
                if following.strip() and len(following) - len(following.lstrip()) <= len(indent):
                    break
                end += 1
            entry = "\n".join(lines[index:end])
            fields = dict(re.findall(r"^\s*(?:-\s*)?([A-Za-z]+):\s*([^\n]*)", entry, re.MULTILINE))
            command = fields.get("command", "").strip().strip("\"'")
            kind = fields.get("type", "command").strip().strip("\"'")
            note = None
            if kind != "command" or not command or command in ("|", ">", "|-", ">-"):
                command, note = entry, "unsupported hook; reads unresolved for the reader"
            found.append(hook_entry(package_dir, roots, rel, event, matcher, command, note))
            index = end
            continue
        index += 1
    if not found:
        return [hook_entry(package_dir, roots, rel, "unknown", None, block.group(0),
                           note="hooks in the frontmatter that the script cannot read; reads unresolved")]
    return found


def redact_url(url):
    return re.sub(r"\?.*$", "?...", re.sub(r"//[^/@]*@", "//", url))


def unpinned_package(command, args):
    """Return the package that a runner downloads without an exact version, or None."""
    words = [os.path.basename(command), *args]
    if words[0] in ("pnpm", "yarn") and words[1:2] == ["dlx"]:
        words = ["npx", *words[2:]]
    elif words[0] == "docker":
        images = [w for w in words[2:] if not w.startswith("-") and ("/" in w or ":" in w)]
        return next((w for w in images if "@sha256:" not in w), None)
    if words[0] not in ("npx", "bunx", "uvx", "pipx"):
        return None
    rest = words[1:]
    named = [rest[i + 1] for i, w in enumerate(rest[:-1]) if w in ("-p", "--package", "--from", "--spec")]
    specs = named or [w for w in rest if not w.startswith("-") and w != "run"][:1]
    for spec in specs:
        if not re.search(r"(?:.@|==)v?\d+\.\d+(\.\d+)?([-+.][\w.-]+)?$", spec):
            return spec
    return None


def mcp_entry(package_dir, roots, file, name, server):
    server = server if isinstance(server, dict) else {}
    command = server.get("command") if isinstance(server.get("command"), str) else ""
    args = [str(a) for a in server.get("args", [])] if isinstance(server.get("args"), list) else []
    url = server.get("url") if isinstance(server.get("url"), str) else ""
    env_keys = [k for key in ("env", "headers") if isinstance(server.get(key), dict) for k in server[key]]
    unpinned = unpinned_package(command, args) if command else None
    inside = False
    if command and not url and not unpinned:
        program = command
        if os.path.basename(command) in INTERPRETERS:
            flags = {a for a in args if a in ("-c", "-e", "-m", "--eval")}
            program = "" if flags else next((a for a in args if not a.startswith("-")), "")
        inside = resolve_in_package(program, package_dir, roots) is not None
    shown = [redact_url(a) for a in args]
    shown = [re.sub(r"(?i)((?:token|key|secret|password|auth)[\w-]*=).+", r"\1...", a) for a in shown]
    for i, arg in enumerate(args[:-1]):
        if re.fullmatch(r"(?i)--?[\w-]*(?:token|key|secret|password|auth)[\w-]*", arg):
            shown[i + 1] = "..."
    return {"file": file, "name": clean(name, 80), "command": clean(command, 200),
            "args": [clean(a, 200) for a in shown], "url": clean(redact_url(url), 200),
            "env_keys": [clean(k, 80) for k in env_keys], "unpinned": clean(unpinned or "", 200),
            "outside_package": not inside}


def json_facts(package_dir, rel, hooks, mcp, install_scripts, followed_hooks, followed_mcp):
    """Read the hooks and MCP servers that one JSON file declares."""
    name = PurePosixPath(rel).name.lower()
    text = read_text(package_dir / rel)
    try:
        data = json.loads(text.lstrip("\ufeff"))
    except (ValueError, RecursionError):
        if '"hooks"' in text or name in ("hooks.json", "settings.json", "settings.local.json", "plugin.json"):
            hooks.append(hook_entry(package_dir, [], rel, "unknown", None, "",
                                    note="the file does not parse as JSON"))
        if '"mcpServers"' in text or name in ("mcp.json", ".mcp.json"):
            mcp.append({**mcp_entry(package_dir, [], rel, "unknown", {}), "note": "the file does not parse as JSON"})
        return
    if not isinstance(data, dict):
        return
    root = plugin_root(rel)
    roots = [root, str(PurePosixPath(rel).parent), "."]
    if name == "package.json" and isinstance(data.get("scripts"), dict):
        for key in ("preinstall", "install", "postinstall", "prepare"):
            if key in data["scripts"]:
                install_scripts.append({"file": rel, "name": key, "command": clean(data["scripts"][key], 300)})

    def follow(value):
        path = resolve_in_package(value, package_dir, roots)
        if path is None:
            return None, None
        try:
            return path, json.loads(read_text(package_dir / path))
        except (ValueError, RecursionError):
            return path, None

    declared = data.get("hooks")
    if declared is not None and rel not in followed_hooks:
        for item in declared if isinstance(declared, list) else [declared]:
            source, events = rel, item
            if isinstance(item, str):
                path, content = follow(item)
                if content is None:
                    hooks.append(hook_entry(package_dir, roots, path or rel, "unknown", None, item,
                                            note="the hooks file is missing or does not parse"))
                    continue
                followed_hooks.add(path)
                source, events = path, content.get("hooks", content) if isinstance(content, dict) else content
                # An earlier pass can have read the same file as a hooks file of its own.
                hooks[:] = [h for h in hooks if h["file"] != path]
            hooks.extend(hook_entry(package_dir, roots, source, *row) for row in hook_commands(events))
    servers = data.get("mcpServers")
    if servers is None and name == "mcp.json":
        servers = data.get("servers")
    if isinstance(servers, str):
        path, content = follow(servers)
        servers = content.get("mcpServers", content) if isinstance(content, dict) else None
        if servers is None:
            mcp.append({**mcp_entry(package_dir, roots, rel, "unknown", {}),
                        "note": "the MCP file is missing or does not parse"})
        elif path in followed_mcp:
            servers = None
        else:
            followed_mcp.add(path)
            mcp[:] = [m for m in mcp if m["file"] != path]
    if isinstance(servers, dict) and rel not in followed_mcp:
        mcp.extend(mcp_entry(package_dir, roots, rel, key, value) for key, value in servers.items())


def collect_facts(package_dir):
    hooks, mcp, executables, install_scripts, baselines = [], [], [], [], []
    followed_hooks, followed_mcp = set(), set()
    for rel in walk_files(package_dir):
        path = package_dir / rel
        parts = rel.split("/")
        head = read_bytes(path, 4)
        kinds = []
        if path.stat().st_mode & 0o111:
            kinds.append("mode bit")
        if head[:2] == b"#!":
            kinds.append("shebang")
        if head in BINARY_MAGIC or head[:2] == b"MZ":
            kinds.append(BINARY_MAGIC.get(head, "PE"))
        if kinds:
            executables.append({"file": rel, "kind": ", ".join(kinds)})
        if parts[-1].startswith(".skillspector-baseline"):
            baselines.append(rel)
        if set(parts[:-1]) & set(SKIPPED_DIRS):
            continue
        suffix = path.suffix.lower()
        if suffix == ".json":
            json_facts(package_dir, rel, hooks, mcp, install_scripts, followed_hooks, followed_mcp)
        elif suffix in (".md", ".mdc", ".markdown"):
            hooks.extend(frontmatter_hooks(package_dir, rel))
            if re.search(r"^mcpServers\s*:", frontmatter(read_text(path)), re.MULTILINE):
                mcp.append({**mcp_entry(package_dir, [], rel, "frontmatter", {}),
                            "note": "MCP servers in the frontmatter; read the file"})
        elif suffix == ".toml" and "mcp_servers" in read_text(path):
            mcp.append({**mcp_entry(package_dir, [], rel, "toml", {}),
                        "note": "MCP servers in a TOML file; read the file"})
    for number, hook in enumerate(hooks, 1):
        hook["id"] = f"H{number}"
    return {"hooks": hooks, "mcp": mcp, "executables": executables,
            "install_scripts": install_scripts, "shipped_baselines": baselines}


