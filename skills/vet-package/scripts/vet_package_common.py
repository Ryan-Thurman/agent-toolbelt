"""Shared limits and text helpers for package vetting."""

import hashlib
import json
import os
import re
import unicodedata
from pathlib import Path


SCHEMA = 1
SCANNER_VERSION = "2.14.0"
PART_TIMEOUT = 240
VERSION_TIMEOUT = 60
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


def package_files(root):
    """Return {relative path: [sha256, executable]} for each file of the package copy."""
    files = {}
    for rel in walk_files(root):
        digest, path = hashlib.sha256(), Path(root, rel)
        with open(path, "rb") as handle:
            for block in iter(lambda: handle.read(1 << 16), b""):
                digest.update(block)
        files[rel] = [digest.hexdigest(), bool(path.stat().st_mode & 0o111)]
    return files


def folder_hash(files):
    return hashlib.sha256(json.dumps(files, sort_keys=True).encode("ascii")).hexdigest()


def under(path, base):
    return base in ("", ".") or path == base or path.startswith(base + "/")


def join(base, path):
    return path if base in ("", ".") else f"{base}/{path}"


