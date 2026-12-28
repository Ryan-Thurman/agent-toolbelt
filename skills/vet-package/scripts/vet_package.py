#!/usr/bin/env python3
"""Check an outside skill, plugin, or package before you install it. No package code runs.

  vet_package.py scan SOURCE [--commit SHA] --out DIR
  vet_package.py report --scan scan.json [--review review.json] --verdict V --reason TEXT --out report.md

`scan` takes a repository with a full commit, a folder, or a zip. It copies the package into a
new temporary folder, runs SkillSpector on each part, and writes scan.json and report.md.
`report` joins a source review with the scan and applies the verdict limits.
references/review-format.md gives the review format.

Exit codes: 0 report written (also when a part was not scanned), 2 bad input or a failed fetch.
Python 3.9 or later, standard library only.
"""

import argparse
import json
import os
import re
import shlex
import shutil
import signal
import stat
import subprocess
import sys
import tempfile
import unicodedata
import zipfile
import zlib
from pathlib import Path, PurePosixPath

SCHEMA = 1
SCANNER_VERSION = "2.14.0"
PART_TIMEOUT = 240
# The scanner does not read a file above this size.
MAX_FILE_BYTES = 1_000_000
# A part above one of these limits is split by its first folder level.
PART_MAX_BYTES = 2_000_000
PART_MAX_FILES = 500
MAX_PACKAGE_FILES = 50_000
MAX_PACKAGE_BYTES = 500_000_000
MAX_REPORT_BYTES = 50_000_000
MAX_PARSE_BYTES = 2_000_000
TEXT_LIMIT = 200

# The scanner does not read these folders and archive types.
SKIPPED_DIRS = ("node_modules", ".venv", "venv", ".tox", "__pycache__", ".pytest_cache")
ARCHIVE_SUFFIXES = (".tar", ".tgz", ".tar.gz", ".tar.bz2", ".tar.xz", ".tbz2", ".txz")
BINARY_MAGIC = {
    b"\x7fELF": "ELF",
    b"\xfe\xed\xfa\xce": "Mach-O",
    b"\xfe\xed\xfa\xcf": "Mach-O",
    b"\xce\xfa\xed\xfe": "Mach-O",
    b"\xcf\xfa\xed\xfe": "Mach-O",
    b"\xca\xfe\xba\xbe": "Mach-O or Java class",
}
INSTRUCTION_SUFFIXES = ("", ".md", ".mdc", ".markdown", ".txt")
FETCH_PATTERN = re.compile(
    r"\b(?:fetch|read|load|follow|download|retrieve)\b", re.IGNORECASE
)
SPLIT_PATTERN = "Incomplete referenced artifact analysis"
HIGH = ("HIGH", "CRITICAL")
VERDICTS = ("APPROVE", "CAUTION", "REJECT")
SENDS = ("yes", "no sign found", "unknown")
ENV_ALLOWED = ("PATH", "HOME", "TMPDIR", "LANG", "SKILLSPECTOR_OSV_DB_PATH")


class InputError(Exception):
    """Bad input or a failed fetch."""


# ---- Small helpers ------------------------------------------------------------


def clean(value, limit=TEXT_LIMIT):
    """Package text is hostile: remove control and surrogate characters and cut it."""
    text = "".join(
        " " if ch in "\t\r\n" else (ch if unicodedata.category(ch)[0] != "C" else f"\\x{ord(ch):02x}")
        for ch in str(value)[: limit + 1]
    )
    return text[:limit] + "..." if len(text) > limit else text


def code(value, limit=TEXT_LIMIT):
    """A Markdown code span, so that package text cannot format or link anything."""
    return "`" + (clean(value, limit).replace("`", "'") or " ") + "`"


def read_bytes(path, limit=MAX_PARSE_BYTES):
    with open(path, "rb") as handle:
        return handle.read(limit)


def read_text(path, limit=MAX_PARSE_BYTES):
    return read_bytes(path, limit).decode("utf-8", errors="replace")


def walk_files(root):
    """Yield the relative POSIX path of each file. The package copy holds no symlinks."""
    for folder, dirs, files in os.walk(root):
        dirs.sort()
        for name in sorted(files):
            yield Path(folder, name).relative_to(root).as_posix()


def under(path, base):
    return base in ("", ".") or path == base or path.startswith(base + "/")


def join(base, path):
    return path if base in ("", ".") else f"{base}/{path}"


# ---- The package copy ---------------------------------------------------------


class Package:
    """Writes the package copy and keeps the list of what could not be copied."""

    def __init__(self, root):
        self.root = root
        self.files = 0
        self.bytes = 0
        self.skipped = []  # (path, reason)

    def skip(self, path, reason):
        self.skipped.append((path, reason))

    def add(self, rel, source, executable):
        """Copy one file object into the copy. Never follows a link and never overwrites."""
        parts = rel.split("/")
        if any(p in ("", ".", "..") or p.lower() == ".git" for p in parts) or "\0" in rel:
            self.skip(rel, "refused: unsafe path")
            return
        self.files += 1
        if self.files > MAX_PACKAGE_FILES:
            raise InputError(f"the package has more than {MAX_PACKAGE_FILES} files")
        target = self.root.joinpath(*parts)
        try:
            target.parent.mkdir(parents=True, exist_ok=True)
            with open(target, "xb") as out:
                while True:
                    block = source.read(1 << 16)
                    if not block:
                        break
                    self.bytes += len(block)
                    if self.bytes > MAX_PACKAGE_BYTES:
                        raise InputError(f"the package is larger than {MAX_PACKAGE_BYTES} bytes")
                    out.write(block)
        except FileExistsError:
            self.skip(rel, "not copied: the name collides with another file on this system")
            return
        except (NotADirectoryError, IsADirectoryError, OSError) as exc:
            self.skip(rel, f"not copied: {exc.strerror or exc}")
            return
        if executable:
            target.chmod(0o755)


def copy_folder(source, package):
    for folder, dirs, files in os.walk(source, onerror=lambda exc: package.skip(
            os.path.relpath(exc.filename, source), "not copied: the folder cannot be read")):
        dirs.sort()
        for name in list(dirs):
            path = Path(folder, name)
            rel = path.relative_to(source).as_posix()
            if path.is_symlink():
                package.skip(rel, f"symlink to {os.readlink(path)}, not followed")
                dirs.remove(name)
            elif name.lower() == ".git":
                package.skip(rel, "Git metadata folder, not copied")
                dirs.remove(name)
            elif path.resolve() == package.root.parent:
                dirs.remove(name)
        for name in sorted(files):
            path = Path(folder, name)
            rel = path.relative_to(source).as_posix()
            try:
                info = path.lstat()
                if stat.S_ISLNK(info.st_mode):
                    package.skip(rel, f"symlink to {os.readlink(path)}, not followed")
                elif name.lower() == ".git":
                    package.skip(rel, "Git metadata file, not copied")
                elif not stat.S_ISREG(info.st_mode):
                    package.skip(rel, "not a regular file")
                else:
                    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW), "rb") as handle:
                        package.add(rel, handle, bool(info.st_mode & 0o111))
            except PermissionError:
                package.skip(rel, "not copied: the file cannot be read")


def copy_zip(source, package):
    try:
        with zipfile.ZipFile(source) as archive:
            members = archive.infolist()
            if len(members) > MAX_PACKAGE_FILES:
                raise InputError(f"the zip has more than {MAX_PACKAGE_FILES} members")
            if sum(member.file_size for member in members) > MAX_PACKAGE_BYTES:
                raise InputError(f"the zip unpacks to more than {MAX_PACKAGE_BYTES} bytes")
            for member in members:
                name = member.filename
                if name.startswith("/") or "\\" in name or re.match(r"[A-Za-z]:", name) or ".." in name.split("/"):
                    raise InputError(f"the zip has an unsafe member path: {clean(name)}")
            for member in members:
                if member.is_dir():
                    continue
                name = "/".join(p for p in member.filename.split("/") if p not in ("", "."))
                mode = member.external_attr >> 16
                if member.flag_bits & 0x1:
                    package.skip(name, "refused: encrypted zip member")
                elif stat.S_ISLNK(mode):
                    package.skip(name, "symlink in the zip, not followed")
                elif any(p.lower() == ".git" for p in name.split("/")):
                    package.skip(name, "Git metadata, not copied")
                else:
                    try:
                        with archive.open(member) as handle:
                            package.add(name, handle, bool(mode & 0o111))
                    except (NotImplementedError, zipfile.BadZipFile, RuntimeError, zlib.error) as exc:
                        package.skip(name, f"not copied: {exc}")
    except zipfile.BadZipFile as exc:
        raise InputError(f"not a readable zip file: {exc}") from exc


def check_git_source(source):
    """Allow https, ssh, and a local path. Return the value that git gets."""
    if source.startswith("-") or "::" in source:
        raise InputError("refused repository source")
    if os.path.isdir(source):
        return os.path.abspath(source)
    if re.match(r"(https|ssh)://[^-]", source) or re.match(r"[\w.-]+@[\w.-]+:[^-]", source):
        return source
    raise InputError("a repository must be an https address, an ssh address, or a local folder")


def git_env():
    """Pass only runtime paths, locale, and the SSH agent socket to Git."""
    allowed = ("PATH", "HOME", "TMPDIR", "LANG", "SSH_AUTH_SOCK")
    env = {key: os.environ[key] for key in allowed if key in os.environ}
    env.update(
        GIT_CONFIG_GLOBAL=os.devnull,
        GIT_CONFIG_NOSYSTEM="1",
        GIT_TERMINAL_PROMPT="0",
        GIT_ALLOW_PROTOCOL="https:ssh:file",
        GIT_SSH_COMMAND="ssh -oBatchMode=yes",
    )
    return env


def git(git_dir, *args, data=None):
    command = ["git", "-c", f"core.hooksPath={os.devnull}", f"--git-dir={git_dir}", *args]
    try:
        result = subprocess.run(command, input=data, capture_output=True, env=git_env(), check=False, timeout=600)
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise InputError(f"git did not run: {exc}") from exc
    if result.returncode != 0:
        raise InputError(f"git {args[0]} failed: {clean(result.stderr.decode('utf-8', 'replace'), 400)}")
    return result.stdout


def copy_commit(source, commit, git_dir, package):
    """Copy the files of one commit from the object database.

    There is no checkout, so no hook, filter, line-end rule, or export-ignore line changes the files.
    """
    git(git_dir, "init", "--quiet", "--bare", "--template=")
    git(git_dir, "fetch", "--quiet", "--depth", "1", "--no-tags", "--no-recurse-submodules", "--", source, commit)
    head = git(git_dir, "rev-parse", "FETCH_HEAD^{commit}").decode().strip()
    if head != commit:
        raise InputError(f"the fetched commit is {head}, not {commit}")
    entries = []
    for row in git(git_dir, "ls-tree", "-r", "-z", "--full-tree", commit).split(b"\0"):
        if not row:
            continue
        meta, raw_path = row.split(b"\t", 1)
        mode, kind, oid = meta.decode().split()
        path = os.fsdecode(raw_path)
        if kind == "commit":
            package.skip(path, f"submodule at commit {oid}, not fetched")
        elif mode == "120000":
            package.skip(path, "symlink, not followed")
        else:
            entries.append((path, mode, oid))
    command = ["git", f"--git-dir={git_dir}", "cat-file", "--batch"]
    with tempfile.TemporaryFile() as requests:
        requests.write("".join(f"{oid}\n" for _, _, oid in entries).encode())
        requests.seek(0)
        with subprocess.Popen(command, stdin=requests, stdout=subprocess.PIPE, env=git_env()) as process:
            for path, mode, oid in entries:
                header = process.stdout.readline().split()
                if len(header) != 3 or header[0].decode() != oid:
                    process.kill()
                    raise InputError("git cat-file did not return each file")
                blob = BlobReader(process.stdout, int(header[2]))
                package.add(path, blob, mode == "100755")
                blob.drain()
                process.stdout.read(1)


class BlobReader:
    def __init__(self, stream, size):
        self.stream, self.left = stream, size

    def read(self, count):
        block = self.stream.read(min(count, self.left)) if self.left else b""
        self.left -= len(block)
        return block

    def drain(self):
        while self.read(1 << 16):
            pass


def fetch_package(args, work):
    """Copy the source into work/package. Return (Package, source record)."""
    package_dir = work / "package"
    package_dir.mkdir()
    package = Package(package_dir)
    source = args.source
    if source.startswith("-"):
        raise InputError("a source cannot start with '-'")
    if args.commit is not None:
        commit = args.commit
        if not re.fullmatch(r"[0-9a-f]{40}", commit):
            raise InputError("--commit must be a full 40-character commit, not a branch or a tag")
        remote = check_git_source(source)
        copy_commit(remote, commit, work / "git", package)
        return package, {"kind": "git", "source": re.sub(r"//[^/@]*@", "//", source), "commit": commit}
    path = Path(source).expanduser()
    if path.is_dir():
        copy_folder(path.resolve(), package)
        return package, {"kind": "folder", "source": str(path.resolve()), "commit": None}
    if path.is_file() and zipfile.is_zipfile(path):
        copy_zip(path, package)
        return package, {"kind": "zip", "source": str(path.resolve()), "commit": None}
    raise InputError("the source must be a folder, a zip file, or a repository with --commit")


# ---- Parts and the scanner ----------------------------------------------------


def classify_files(package_dir, max_file_bytes):
    """Return (files to scan with sizes, rows for files that the scanner does not read)."""
    scan_files, rows, skipped_dirs = {}, [], {}
    for rel in walk_files(package_dir):
        size = package_dir.joinpath(rel).stat().st_size
        parts = rel.split("/")
        folder = next((i for i, name in enumerate(parts[:-1]) if name in SKIPPED_DIRS), None)
        if folder is not None:
            entry = skipped_dirs.setdefault("/".join(parts[: folder + 1]), [0, 0])
            entry[0] += 1
            entry[1] += size
            continue
        if rel.lower().endswith(ARCHIVE_SUFFIXES):
            rows.append((rel, f"archive, the scanner does not read it ({size} bytes)"))
            continue
        head = read_bytes(package_dir / rel, 4)
        magic = BINARY_MAGIC.get(head) or ("PE" if head[:2] == b"MZ" else None)
        if magic:
            rows.append((rel, f"{magic} binary file, the code cannot be read as text ({size} bytes)"))
        if size > max_file_bytes:
            rows.append((rel, f"left out: {size} bytes is above the file limit of {max_file_bytes}"))
            continue
        scan_files[rel] = size
    for folder, (count, size) in skipped_dirs.items():
        rows.append((folder, f"the scanner does not read this folder ({count} files, {size} bytes)"))
    return scan_files, rows


def split_parts(files, part_max_bytes, part_max_files):
    """Each outermost folder with a SKILL.md is one part. All other files are the package root part."""
    skill_dirs = sorted(
        {str(PurePosixPath(rel).parent) for rel in files if PurePosixPath(rel).name.lower() == "skill.md"},
        key=lambda d: (d != ".", d.count("/"), d),
    )
    roots = []
    for folder in skill_dirs:
        if not any(under(folder, root) for root in roots):
            roots.append(folder)
    groups = {root: [] for root in roots}
    for rel in files:
        owner = next((root for root in roots if under(rel, root)), ".")
        groups.setdefault(owner, []).append(rel)
    parts = []
    for base, members in sorted(groups.items()):
        relative = [rel if base == "." else rel[len(base) + 1:] for rel in members]
        # Skill folders are apart from the root part, so links from the root to them break.
        cut = base == "." and len(groups) > 1
        large = len(members) > part_max_files or sum(files[m] for m in members) > part_max_bytes
        folders = sorted({r.split("/")[0] for r in relative if "/" in r})
        if large and folders:
            for first in [None, *folders]:
                chosen = [r for r in relative if (r.split("/")[0] if "/" in r else None) == first]
                if chosen:
                    name = base if first is None else join(base, first)
                    parts.append({"name": name, "base": base, "files": chosen, "split": True})
        else:
            parts.append({"name": base, "base": base, "files": relative, "split": cut})
    return parts


def fetch_instructions(package_dir, files):
    found = []
    for rel in files:
        if PurePosixPath(rel).suffix.lower() not in INSTRUCTION_SUFFIXES:
            continue
        text = read_text(package_dir / rel)
        # Wrapped links and reference definitions need document context. Include
        # all URLs conservatively when the document contains an instruction verb.
        if not FETCH_PATTERN.search(text):
            continue
        for number, line in enumerate(text.splitlines(), 1):
            for match in re.finditer(r"https?://[^\s<>\"'`)\]]+", line):
                found.append({"file": rel, "line": number, "url": match.group(0)})
    return found


def kill_group(process):
    try:
        os.killpg(process.pid, signal.SIGKILL)
    except (ProcessLookupError, PermissionError):
        pass


def run_scanner(scanner, part_dir, report_path, transitive, timeout, cwd):
    """Run the scanner on one part. Return (report, None) or (None, reason)."""
    command = [scanner, "scan", str(part_dir), "--no-llm", "--fail-on-incomplete",
               "--format", "json", "--output", str(report_path)]
    if transitive:
        command.append("--transitive")
    env = {k: os.environ[k] for k in ENV_ALLOWED if k in os.environ}
    with tempfile.TemporaryFile() as log:
        try:
            process = subprocess.Popen(command, cwd=cwd, env=env, stdin=subprocess.DEVNULL, stdout=log,
                                       stderr=subprocess.STDOUT, start_new_session=True)
        except OSError as exc:
            return None, f"the scanner did not start: {exc.strerror}"
        try:
            returncode = process.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            return None, f"time limit: no result after {timeout} seconds"
        finally:
            kill_group(process)
            process.wait()
        log.seek(max(0, log.seek(0, os.SEEK_END) - 300))
        tail = clean(log.read().decode("utf-8", "replace").strip(), 300)
    if returncode not in (0, 1):
        return None, f"the scanner failed with exit code {returncode}: {tail}"
    try:
        report = json.loads(read_bytes(report_path, MAX_REPORT_BYTES).decode("utf-8"))
    except (OSError, ValueError):
        return None, f"the scanner wrote no valid JSON report (exit code {returncode})"
    if not (isinstance(report, dict) and isinstance(report.get("issues"), list)
            and isinstance(report.get("components"), list)
            and isinstance(report.get("analysis_completeness"), dict)):
        return None, "the scanner report does not have the expected shape"
    return report, None


def coverage_gaps(report, part_files):
    """Return (path or None, reason) for all that the report says, or shows, was not analyzed."""
    completeness = report["analysis_completeness"]
    listed = {c.get("path") for c in report["components"] if isinstance(c, dict)}
    gaps = [(rel, "the scanner did not list this file") for rel in part_files if rel not in listed]
    named = bool(gaps)
    for key in ("ledger_exceptions", "scope_exclusions"):
        for row in completeness.get(key) or []:
            if not isinstance(row, dict):
                continue
            path = row.get("path")
            path = path if isinstance(path, str) and path not in ("", ".") and row.get("scope") != "rule_set" else None
            reason = f"scanner: {row.get('reason_code', 'exception')}: {row.get('message', '')}"
            gaps.append((path, clean(reason, 300)))
            named = named or path is not None
    if completeness.get("execution_successful") is not True:
        gaps.append((None, "the scanner did not complete the scan"))
    elif completeness.get("is_complete") is not True and not named:
        gaps.append((None, "the scanner reports partial analysis and names no file"))
    return gaps


def findings_of(report, part):
    found = []
    for issue in report["issues"]:
        if not isinstance(issue, dict):
            continue
        location = issue.get("location") if isinstance(issue.get("location"), dict) else {}
        file = location.get("file")
        local = file in part["files"]
        found.append({
            "part": part["name"],
            "severity": str(issue.get("severity", "")).upper(),
            "rule": clean(issue.get("id", ""), 40),
            "category": clean(issue.get("category", ""), 80),
            "pattern": clean(issue.get("pattern", ""), 120),
            "file": join(part["base"], file) if local else clean(file or "", 300),
            "in_package": local,
            "line": location.get("start_line"),
            "message": clean(issue.get("finding") or issue.get("explanation") or "", 300),
            "possible_split_result": part["split"] and issue.get("pattern") == SPLIT_PATTERN,
        })
    return found


def scan_parts(parts, package_dir, work, out, scanner, timeout, fetches):
    results, findings, gaps = [], [], []
    for number, part in enumerate(parts, 1):
        # The scanner sees the folder name of a skill, as an install does.
        folder_name = "package" if part["base"] == "." else PurePosixPath(part["base"]).name
        part_dir = work / "parts" / str(number) / "scan" / folder_name
        for rel in part["files"]:
            target = part_dir / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(package_dir / join(part["base"], rel), target)
        members = {join(part["base"], rel) for rel in part["files"]}
        transitive = any(f["file"] in members for f in fetches)
        record = {"id": f"P{number}", "part": part["name"], "files": len(part["files"]),
                  "split": part["split"], "transitive": transitive, "score": None}
        print(f"part {number}/{len(parts)}: {clean(part['name'])}", file=sys.stderr)
        if scanner is None:
            report, reason = None, f"SkillSpector is not installed (version {SCANNER_VERSION})"
        else:
            report, reason = run_scanner(scanner, part_dir, work / "parts" / str(number) / "report.json",
                                         transitive, timeout, out)
        if report is None:
            record.update(status="not scanned", reason=reason)
            gaps.append((part["name"], f"part not scanned: {reason}", sorted(members)))
        else:
            risk = report.get("risk_assessment")
            record.update(status="scanned", score=risk.get("score") if isinstance(risk, dict) else None)
            findings.extend(findings_of(report, part))
            for path, why in coverage_gaps(report, part["files"]):
                if path is None:
                    gaps.append((part["name"], why, sorted(members)))
                    record["status"] = "partly scanned"
                else:
                    gaps.append((join(part["base"], path), why, None))
                    record["status"] = "partly scanned"
        results.append(record)
    return results, findings, gaps


def not_scanned_rows(gaps):
    """One row for each path, with all its reasons."""
    rows = {}
    for path, reason, files in gaps:
        key = (path, files is not None)
        row = rows.setdefault(key, {"path": path, "reasons": []})
        if files is not None:
            row["files"] = sorted(set(row.get("files", [])) | set(files))
        if reason not in row["reasons"]:
            row["reasons"].append(reason)
    ordered = sorted(rows.values(), key=lambda r: (r["path"], "files" in r))
    return [{"id": f"N{i}", **row} for i, row in enumerate(ordered, 1)]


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


# ---- Review and verdict -------------------------------------------------------


def load_review(path):
    """Read review.json and check its shape."""
    try:
        review = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise InputError(f"cannot read the review: {exc}") from exc
    if not isinstance(review, dict):
        raise InputError("the review must be a JSON object")
    if not isinstance(review.get("reader_limited"), bool):
        raise InputError("the review needs reader_limited: true or false")
    for key in ("findings", "manual_reads", "hooks", "observations"):
        rows = review.setdefault(key, [])
        if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
            raise InputError(f"review {key} must be a list of objects")
    for row in review["findings"]:
        if row.get("verdict") not in ("true", "false", "unclear"):
            raise InputError('each finding judgment needs verdict "true", "false", or "unclear"')
    for row in review["hooks"]:
        if row.get("can_send") not in SENDS:
            raise InputError(f"each hook judgment needs can_send, one of {', '.join(SENDS)}")
    for row in review["manual_reads"]:
        if not isinstance(row.get("read_all"), bool):
            raise InputError("each manual read needs read_all: true or false")
        for key in ("network", "program_starts", "deletes"):
            seen = row.setdefault(key, [])
            if not isinstance(seen, list) or not all(isinstance(r, dict) for r in seen):
                raise InputError(f"manual read {key} must be a list of objects")
    return review


def valid_line(package_dir, row):
    """True when the cited file and line exist in the package copy."""
    file, line = row.get("file"), row.get("line")
    if not isinstance(file, str) or not isinstance(line, int) or isinstance(line, bool) or line < 1:
        return False
    normal = os.path.normpath(file)
    if os.path.isabs(normal) or normal.startswith("..") or "\0" in normal:
        return False
    path = package_dir / normal
    if not path.is_file():
        return False
    with open(path, "rb") as handle:
        return any(number == line for number, _ in enumerate(handle, 1))


def join_review(scan, review):
    """Apply a review to the scan: each judgment with a bad location counts as unclear."""
    package_dir = Path(scan["package_dir"])
    if not package_dir.is_dir():
        raise InputError(f"the package copy is gone ({package_dir}). Run scan again.")
    for key, rows in (("findings", scan["findings"]), ("hooks", scan["facts"]["hooks"]),
                      ("manual_reads", scan["not_scanned"])):
        known = {row["id"] for row in rows}
        unknown = [str(r.get("id")) for r in review[key] if r.get("id") not in known]
        if unknown:
            raise InputError(f"review {key} names unknown ids: {clean(', '.join(unknown))}")
    judged = {}
    for row in review["findings"]:
        finding = next(f for f in scan["findings"] if f["id"] == row["id"])
        cited = dict(row)
        # A judgment must cite the file of its finding.
        if not valid_line(package_dir, row) or finding["in_package"] and row["file"] != finding["file"]:
            cited.update(verdict="unclear", invalid=True)
        elif not finding["in_package"] and row["verdict"] == "false":
            cited.update(verdict="unclear", invalid=True)
        judged[row["id"]] = cited
    hooks = {}
    for row in review["hooks"]:
        hooks[row["id"]] = {**row, "invalid": not valid_line(package_dir, row)}
    reads = {row["id"]: row for row in review["manual_reads"]}
    observations = [r for r in review["observations"] if valid_line(package_dir, r)]
    for row in reads.values():
        for key in ("network", "program_starts", "deletes"):
            observations += [r for r in row[key] if valid_line(package_dir, r)]
    return judged, hooks, reads, observations


def hook_send(hook, judgment):
    """The script result and the reader result together. A 'yes' from either one stays."""
    if judgment and judgment["can_send"] == "yes":
        return "yes"
    if hook["can_send"] == "yes" or hook["note"]:
        return hook["can_send"]
    if judgment and not judgment["invalid"]:
        return judgment["can_send"]
    return "unknown" if judgment else hook["can_send"]


def approve_blockers(scan, review, judged, hooks, reads):
    causes = []
    if review is None:
        causes.append("no reader checked the source")
    elif not review["reader_limited"]:
        causes.append("the reader was not limited to read and search tools")
    if not any(part["files"] for part in scan["parts"]) and not scan["not_scanned"]:
        causes.append("the package has no files")
    for row in scan["not_scanned"]:
        if not reads.get(row["id"], {}).get("read_all"):
            causes.append(f"{row['id']} was neither scanned nor read in full: {code(row['path'])}")
    for finding in scan["findings"]:
        if finding["severity"] in HIGH and judged.get(finding["id"], {}).get("verdict") != "false":
            causes.append(f"{finding['id']} {finding['severity']} is not judged false with a valid line: "
                          f"{code(finding['file'])}")
    for hook in scan["facts"]["hooks"]:
        send = hook_send(hook, hooks.get(hook["id"]))
        if send != "no sign found":
            causes.append(f"hook {hook['id']} can send: {send} ({code(hook['file'])})")
    for server in scan["facts"]["mcp"]:
        if server["outside_package"]:
            causes.append(f"MCP server {code(server['name'])} starts code that is outside the package")
    return causes


# ---- Report -------------------------------------------------------------------


def render(scan, review=None, verdict=None, reason=None, causes=(), joined=None):
    judged, hook_reviews, reads, observations = joined or ({}, {}, {}, [])
    source, facts = scan["source"], scan["facts"]
    lines = ["# Package check", "", f"Source: {code(source['source'], 500)} ({source['kind']})"]
    if source["commit"]:
        lines.append(f"Commit: `{source['commit']}`")
    lines += ["", "## Verdict", ""]
    if verdict is None:
        lines.append("No verdict yet. A source review must come first.")
    else:
        lines.append(f"**{verdict}**")
        lines += ["", f"Reason: {code(reason, 1000)}"]
        if causes:
            lines += ["", "APPROVE is not possible because:", ""] + [f"- {cause}" for cause in causes]

    lines += ["", "## Hooks", ""]
    if not facts["hooks"]:
        lines.append("None found.")
    for hook in facts["hooks"]:
        judgment = hook_reviews.get(hook["id"])
        lines.append(f"- {hook['id']} {code(hook['event'])}, {code(hook['frequency'])}, "
                     f"matcher {code(hook['matcher'] or 'none')}, in {code(hook['file'])}")
        lines.append(f"  - Command: {code(hook['command'], 300)}")
        if hook["note"]:
            lines.append(f"  - Note: {hook['note']}")
        lines.append(f"  - Can send: **{hook_send(hook, judgment)}** (script: {hook['can_send']})")
        if judgment:
            lines.append(f"  - Reader: {judgment['can_send']} at {code(judgment.get('file'))}:"
                         f"{code(judgment.get('line'))}{' (invalid location)' if judgment['invalid'] else ''}. "
                         f"{code(judgment.get('reason', ''), 300)}")
        if not hook["scripts"]:
            lines.append("  - Script: none found in the package")
        for script in hook["scripts"]:
            lines.append(f"  - Script: {code(script['file'])}"
                         + (f" ({script['unreadable']})" if "unreadable" in script else ""))
            for label, key, field in (("Reads", "reads", "what"), ("Network signs", "network", "text"),
                                      ("Loads or starts", "loads", "text")):
                if script[key]:
                    rows = "; ".join(f"line {r['line']}: {code(r[field], 100)}" for r in script[key][:8])
                    lines.append(f"    - {label}: {rows}")

    lines += ["", "## MCP commands", ""]
    if not facts["mcp"]:
        lines.append("None found.")
    for server in facts["mcp"]:
        command = " ".join([server["command"], *server["args"]]).strip() or server["url"] or "unknown"
        flags = []
        if server["unpinned"]:
            flags.append(f"**unpinned** {code(server['unpinned'])}")
        if server["outside_package"]:
            flags.append("starts code outside the package")
        if server.get("note"):
            flags.append(server["note"])
        lines.append(f"- {code(server['name'])} in {code(server['file'])}: {code(command, 400)}")
        if server["url"] and server["command"]:
            lines.append(f"  - URL: {code(server['url'])}")
        if server["env_keys"]:
            lines.append(f"  - Environment and header names: {', '.join(code(k) for k in server['env_keys'])}")
        if flags:
            lines.append(f"  - {'; '.join(flags)}")

    lines += ["", "## Executable files", ""]
    lines += [f"- {code(e['file'])} ({e['kind']})" for e in facts["executables"][:100]] or ["None found."]
    if len(facts["executables"]) > 100:
        lines.append(f"- {len(facts['executables']) - 100} more files are in scan.json.")
    if facts["install_scripts"]:
        lines += ["", "Install scripts in package.json:", ""]
        lines += [f"- {code(s['file'])} {s['name']}: {code(s['command'], 300)}" for s in facts["install_scripts"]]
    if facts["shipped_baselines"]:
        lines += ["", "The package ships a scanner baseline, which was not used: "
                  + ", ".join(code(b) for b in facts["shipped_baselines"])]

    lines += ["", "## URLs that the package tells the agent to fetch", ""]
    lines += [f"- {code(f['url'], 300)} at {code(f['file'])}:{f['line']}" for f in scan["fetch_urls"]] or ["None found."]

    lines += ["", "## Not scanned", ""]
    if not scan["not_scanned"]:
        lines.append("The scanner reports no gap.")
    for row in scan["not_scanned"]:
        read = reads.get(row["id"])
        state = "not read" if not read else "read in full" if read["read_all"] else "read in part"
        files = f" ({len(row['files'])} files)" if "files" in row else ""
        lines.append(f"- {row['id']} {code(row['path'])}{files}: {state}. "
                     + "; ".join(code(r, 300) for r in row["reasons"]))
        if read:
            if read.get("note"):
                lines.append(f"  - Reader note: {code(read['note'], 400)}")
            for key in ("network", "program_starts", "deletes"):
                for seen in read[key]:
                    lines.append(f"  - {key.replace('_', ' ')}: {code(seen.get('file'))}:{code(seen.get('line'))} "
                                 f"{code(seen.get('note', ''), 200)}")

    if review and review["observations"]:
        lines += ["", "## Reader observations", ""]
        lines += [f"- {code(o.get('file'))}:{code(o.get('line'))} {code(o.get('note', ''), 300)}"
                  for o in review["observations"]]

    lines += ["", "## Findings", ""]
    shown = [f for f in scan["findings"] if f["severity"] in HIGH or f["id"] in judged]
    other = len(scan["findings"]) - len(shown)
    if not shown:
        lines.append("No HIGH or CRITICAL finding.")
    for finding in shown:
        row = judged.get(finding["id"])
        state = "not judged" if not row else {"true": "true", "false": "false", "unclear": "unclear"}[row["verdict"]]
        split = " (possible result of the split)" if finding["possible_split_result"] else ""
        lines.append(f"- {finding['id']} {code(finding['severity'])} {code(finding['pattern'])} at "
                     f"{code(finding['file'])}:{code(finding['line'])}: **{state}**{split}")
        lines.append(f"  - Scanner: {code(finding['message'], 300)}")
        if row:
            bad = " (the cited location is invalid)" if row.get("invalid") else ""
            lines.append(f"  - Reader: {code(row.get('file'))}:{code(row.get('line'))}{bad} "
                         f"{code(row.get('reason', ''), 300)}")
    if other:
        lines += ["", f"{other} findings of lower severity are in scan.json."]
    scores = [p["score"] for p in scan["parts"] if isinstance(p["score"], (int, float))]
    lines += ["", f"Highest scanner score of a part: {max(scores) if scores else 'none'}. "
              "No verdict rule uses the score."]

    look = [f["file"] for f in scan["findings"] if f["id"] in judged and judged[f["id"]]["verdict"] != "false"]
    look += [f["file"] for f in scan["findings"] if f["severity"] in HIGH and f["id"] not in judged]
    look += [s["file"] for h in facts["hooks"] for s in h["scripts"]] + [h["file"] for h in facts["hooks"]]
    look += [m["file"] for m in facts["mcp"]] + [str(o.get("file")) for o in observations]
    look += [r["path"] for r in scan["not_scanned"] if not reads.get(r["id"], {}).get("read_all")]
    lines += ["", "## Files to look at", ""]
    lines += [f"- {code(path)}" for path in list(dict.fromkeys(look))[:60]] or ["None."]

    lines += [
        "", "## Limits", "",
        "- No package code ran.",
        "- The code that `npx`, `uvx`, or a Docker image downloads was not read.",
        "- The scanner sends dependency names to `api.osv.dev`, also with `--no-llm`.",
        "- Hook facts come from text matching. They can miss network use that code builds at run time.",
        "- A clean result is not proof that the package is safe.",
        "",
    ]
    return "\n".join(lines)


def write_text(path, text):
    Path(path).write_text(text, encoding="utf-8", errors="backslashreplace")


# ---- Commands -----------------------------------------------------------------


def command_scan(args):
    out = Path(args.out)
    if out.exists() and (not out.is_dir() or any(out.iterdir())):
        raise InputError("--out must be a new or empty folder")
    scanner = None
    if args.scanner or shutil.which("skillspector"):
        scanner = os.path.abspath(args.scanner or shutil.which("skillspector"))
        if not os.path.isfile(scanner):
            scanner = None
    work = Path(tempfile.mkdtemp(prefix="vet-package-")).resolve()
    try:
        package, source = fetch_package(args, work)
        out.mkdir(parents=True, exist_ok=True)
        out = out.resolve()
        files, unread = classify_files(package.root, args.max_file_bytes)
        parts = split_parts(files, args.part_max_bytes, args.part_max_files)
        fetches = fetch_instructions(package.root, files)
        facts = collect_facts(package.root)
        results, findings, gaps = scan_parts(parts, package.root, work, out, scanner, args.part_timeout, fetches)
    except BaseException:
        shutil.rmtree(work, ignore_errors=True)
        raise
    shutil.rmtree(work / "parts", ignore_errors=True)
    shutil.rmtree(work / "git", ignore_errors=True)
    gaps += [(path, reason, None) for path, reason in package.skipped + unread]
    order = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}
    findings.sort(key=lambda f: (order.get(f["severity"], 4), f["file"], str(f["line"])))
    scan = {
        "schema": SCHEMA,
        "source": source,
        "package_dir": str(package.root),
        "parts": results,
        "facts": facts,
        "fetch_urls": fetches,
        "not_scanned": not_scanned_rows(gaps),
        "findings": [{"id": f"F{i}", **f} for i, f in enumerate(findings, 1)],
    }
    (out / "scan.json").write_text(json.dumps(scan, indent=2) + "\n", encoding="utf-8")
    write_text(out / "report.md", render(scan))
    print(f"package copy: {package.root}")
    print(f"scan: {out / 'scan.json'}")
    print(f"report: {out / 'report.md'}")
    print(f"parts: {len(results)}, not scanned rows: {len(scan['not_scanned'])}, findings: {len(findings)}, "
          f"hooks: {len(facts['hooks'])}, MCP servers: {len(facts['mcp'])}")


def command_report(args):
    try:
        scan = json.loads(Path(args.scan).read_text(encoding="utf-8"))
        if scan.get("schema") != SCHEMA:
            raise InputError(f"scan.json schema must be {SCHEMA}")
    except (OSError, ValueError, AttributeError) as exc:
        raise InputError(f"cannot read scan.json: {exc}") from exc
    review = load_review(args.review) if args.review else None
    joined = join_review(scan, review) if review else ({}, {}, {}, [])
    judged, hooks, reads, observations = joined
    causes = approve_blockers(scan, review, judged, hooks, reads)
    verdict = args.verdict
    if verdict == "REJECT" and not observations and not any(j["verdict"] == "true" for j in judged.values()):
        raise InputError("REJECT needs a finding judged true or a reader observation with a valid file and line. "
                         "A scanner score or an unjudged finding is not enough.")
    if verdict == "APPROVE" and causes:
        verdict = "CAUTION"
    write_text(args.out, render(scan, review, verdict, args.reason, causes, joined))
    print(f"verdict: {verdict}" + (f" (APPROVE lowered, {len(causes)} causes)" if verdict != args.verdict else ""))
    print(f"report: {args.out}")


def main(argv=None):
    parser = argparse.ArgumentParser(description="Check an outside package before you install it.")
    commands = parser.add_subparsers(dest="command", required=True)
    scan = commands.add_parser("scan", help="copy and scan a package")
    scan.add_argument("source", help="a repository (with --commit), a folder, or a zip file")
    scan.add_argument("--commit", help="the full 40-character commit of a repository")
    scan.add_argument("--out", required=True, help="a new or empty folder for scan.json and report.md")
    scan.add_argument("--part-timeout", type=int, default=PART_TIMEOUT, help="seconds for each part")
    scan.add_argument("--max-file-bytes", type=int, default=MAX_FILE_BYTES)
    scan.add_argument("--part-max-bytes", type=int, default=PART_MAX_BYTES)
    scan.add_argument("--part-max-files", type=int, default=PART_MAX_FILES)
    scan.add_argument("--scanner", help="path of the skillspector program (default: from PATH)")
    scan.set_defaults(run=command_scan)
    report = commands.add_parser("report", help="join a review and apply the verdict limits")
    report.add_argument("--scan", required=True)
    report.add_argument("--review", help="review.json; without it APPROVE is not possible")
    report.add_argument("--verdict", required=True, choices=VERDICTS)
    report.add_argument("--reason", required=True)
    report.add_argument("--out", required=True)
    report.set_defaults(run=command_report)
    args = parser.parse_args(argv)
    try:
        args.run(args)
    except InputError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
