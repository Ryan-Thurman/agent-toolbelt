"""Copy a folder, zip, or exact Git commit without running package code."""

import os
import re
import stat
import subprocess
import tempfile
import zipfile
import zlib
from pathlib import Path

from vet_package_common import (
    InputError,
    MAX_PACKAGE_BYTES,
    MAX_PACKAGE_FILES,
    clean,
)
from vet_package_run import start, stop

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


def git(git_dir, *args, settings=None):
    command = ["-c", f"core.hooksPath={os.devnull}", f"--git-dir={git_dir}", *args]
    try:
        with start("git", command, git_dir.parent, settings, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                   stderr=subprocess.PIPE) as process:
            try:
                stdout, stderr = process.communicate(timeout=600)
            finally:
                stop(process)
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise InputError(f"git did not run: {exc}") from exc
    if process.returncode != 0:
        raise InputError(f"git {args[0]} failed: {clean(stderr.decode('utf-8', 'replace'), 400)}")
    return stdout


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
    command = [f"--git-dir={git_dir}", "cat-file", "--batch"]
    with tempfile.TemporaryFile() as requests:
        requests.write("".join(f"{oid}\n" for _, _, oid in entries).encode())
        requests.seek(0)
        with start("git", command, git_dir.parent, stdin=requests, stdout=subprocess.PIPE) as process:
            try:
                for path, mode, oid in entries:
                    header = process.stdout.readline().split()
                    if len(header) != 3 or header[0].decode() != oid:
                        raise InputError("git cat-file did not return each file")
                    blob = BlobReader(process.stdout, int(header[2]))
                    package.add(path, blob, mode == "100755")
                    blob.drain()
                    process.stdout.read(1)
            finally:
                stop(process)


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


def source_key(address):
    """The name of a repository address in the approval records, or None.

    It holds no user name and no password. A query or a fragment can hold a token, so it gives no key.
    """
    if "?" in address or "#" in address:
        return None
    url = re.fullmatch(r"(https|ssh)://([^/]*)(/.*)", address, re.DOTALL)
    if url:
        scheme, host, path = url.groups()
        host = host.rsplit("@", 1)[-1]
        return f"{scheme}://{host}{path}" if host and path.strip("/") else None
    short = re.fullmatch(r"[\w.-]+@([\w.-]+:[^-].*)", address, re.DOTALL)
    return short.group(1) if short else None


def shown_source(address):
    """A repository address for people: an https or ssh address without its user name and password."""
    # All up to the last "@" of the host part, because a password can hold "@".
    return re.sub(r"^((?:https|ssh)://)[^/]*@", r"\1", address)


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
        if os.path.isdir(source):
            shown, key = remote, str(Path(remote).resolve())
        else:
            shown, key = shown_source(source), source_key(source)
        return package, {"kind": "git", "source": shown, "commit": commit, "key": key}
    path = Path(source).expanduser()
    if path.is_dir():
        copy_folder(path.resolve(), package)
        return package, {"kind": "folder", "source": str(path.resolve()), "commit": None,
                         "key": str(path.resolve())}
    if path.is_file() and zipfile.is_zipfile(path):
        copy_zip(path, package)
        return package, {"kind": "zip", "source": str(path.resolve()), "commit": None,
                         "key": str(path.resolve())}
    raise InputError("the source must be a folder, a zip file, or a repository with --commit")


