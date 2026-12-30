"""Keep what the owner approved, and compare a new scan with it. No file here starts a program.

A record is only as good as the agent that writes it: this code cannot know who ran `approve`.
"""

import hashlib
import json
import os
import tempfile
from collections import Counter
from pathlib import Path

from vet_package_common import InputError, SCHEMA, clean, code, folder_hash
from vet_package_fetch import git

RECORD_SCHEMA = 1
VERDICT_SCHEMA = 1
APPROVED = ("APPROVE", "CAUTION")
SHOWN_LIMIT = 4096
NO_RECORD = "No approval record for this source. Nothing was compared."


def state_folder():
    """The folder of the records. It is outside Git work trees and metadata directories."""
    # Config can redirect worktrees through includes as well as core.worktree. Refuse
    # its whole environment namespace rather than parse only some forms or pass it to isolated Git.
    if any(name == "GIT_CONFIG" or name.startswith("GIT_CONFIG_") for name in os.environ):
        raise InputError("Git configuration overrides are not supported when checking the state folder. "
                         "Unset GIT_CONFIG and GIT_CONFIG_* before approve or update.")
    state = os.environ.get("XDG_STATE_HOME")
    try:
        base = Path(state).expanduser() if state else Path.home() / ".local" / "state"
        folder = (base / "vet-package").resolve()
    except (OSError, RuntimeError) as exc:
        raise InputError(f"cannot find the state folder: {exc}") from exc
    def exclude(root):
        if folder == root or root in folder.parents:
            raise InputError(f"the state folder {folder} is inside the Git work tree or repository {root}. "
                             "Set XDG_STATE_HOME to a folder outside Git.")

    try:
        for parent in (folder, *folder.parents):
            metadata = (parent / "HEAD").is_file() and (
                ((parent / "objects").is_dir() and (parent / "refs").is_dir())
                or (parent / "commondir").is_file())
            if os.path.lexists(parent / ".git") or metadata:
                exclude(parent)
        for name in ("GIT_WORK_TREE", "GIT_DIR", "GIT_COMMON_DIR"):
            if os.environ.get(name):
                exclude(Path(os.environ[name]).resolve())
        if os.environ.get("GIT_DIR"):
            git_dir = Path(os.environ["GIT_DIR"]).resolve()
            settings = {name: os.environ[name] for name in ("GIT_WORK_TREE", "GIT_COMMON_DIR")
                        if os.environ.get(name)}
            # Let Git parse core.worktree and includes instead of maintaining a second config parser.
            if git(git_dir, "rev-parse", "--is-bare-repository", settings=settings).strip() == b"false":
                root = git(git_dir, "rev-parse", "--show-toplevel", settings=settings)
                exclude(Path(os.fsdecode(root[:-1])).resolve())
    except (OSError, RuntimeError) as exc:
        raise InputError(f"cannot check the state folder: {exc}") from exc
    return folder


def record_path(folder, key):
    return folder / (hashlib.sha256(key.encode("utf-8", "surrogatepass")).hexdigest() + ".json")


# ---- Approve ------------------------------------------------------------------


def read_object(path, name):
    """Return (bytes, JSON object)."""
    try:
        data = Path(path).read_bytes()
        value = json.loads(data.decode("utf-8"))
    except (OSError, ValueError, RecursionError) as exc:
        raise InputError(f"cannot read {name}: {exc}") from exc
    if not isinstance(value, dict):
        raise InputError(f"{name} must be a JSON object")
    return data, value


def has_schema(value, schema):
    # `true` and 1.0 are equal to 1 in Python, but they are another schema.
    return type(value.get("schema")) is int and value["schema"] == schema


def is_text(value):
    return isinstance(value, str)


def is_text_or_none(value):
    return value is None or isinstance(value, str)


def is_reason(value):
    return isinstance(value, str) and any(sign.isalnum() for sign in value)


def is_files(value):
    return isinstance(value, dict) and all(
        isinstance(row, list) and len(row) == 2 and is_text(row[0]) and isinstance(row[1], bool)
        for row in value.values())


def checked_scan(path):
    data, scan = read_object(path, "scan.json")
    source, findings, scanner = scan.get("source"), scan.get("findings"), scan.get("scanner")
    if not (has_schema(scan, SCHEMA) and is_files(scan.get("files")) and is_text(scan.get("folder_hash"))
            and isinstance(source, dict) and is_text_or_none(source.get("key")) and "key" in source
            and "commit" in source and is_text_or_none(source["commit"])
            and isinstance(scanner, dict) and "version" in scanner and is_text_or_none(scanner["version"])
            and isinstance(findings, list) and all(is_finding(f) and is_reason(f.get("id")) for f in findings)
            and len({f["id"] for f in findings}) == len(findings)):
        raise InputError("scan.json has not the data that a record needs. Run scan again.")
    if scan["folder_hash"] != folder_hash(scan["files"]):
        raise InputError("the folder hash of scan.json does not fit its files. Run scan again.")
    if not source["key"]:
        raise InputError("this source address cannot be recorded, for example because it has '?' or '#'")
    return data, scan


def checked_verdict(scan_path, scan_bytes):
    path = Path(scan_path).parent / "verdict.json"
    if not path.exists():
        raise InputError("there is no verdict.json next to scan.json. Run report first.")
    _, verdict = read_object(path, "verdict.json")
    judgments = verdict.get("judgments")
    if not (has_schema(verdict, VERDICT_SCHEMA) and isinstance(judgments, dict)
            and all(isinstance(j, dict) and is_text_or_none(j.get("judgment")) for j in judgments.values())):
        raise InputError("verdict.json has another format. Run report first.")
    if verdict.get("scan_sha256") != hashlib.sha256(scan_bytes).hexdigest():
        raise InputError("verdict.json is not for this scan.json. Run report first.")
    if verdict.get("verdict") not in APPROVED:
        raise InputError(f"the verdict is {clean(verdict.get('verdict'))}. Only APPROVE or CAUTION can be recorded.")
    if not is_text(verdict.get("reason")):
        raise InputError("verdict.json has no reason. Run report first.")
    return verdict


def approve(scan_path, reasons_path):
    """Write the record of one source. Return the lines to print."""
    folder = state_folder()
    scan_bytes, scan = checked_scan(scan_path)
    verdict = checked_verdict(scan_path, scan_bytes)
    reasons = read_object(reasons_path, "reasons.json")[1] if reasons_path else {}
    unknown = sorted(set(reasons) - {f["id"] for f in scan["findings"]})
    if unknown:
        raise InputError(f"reasons.json names unknown ids: {clean(', '.join(unknown))}")
    entries, missing = [], []
    for finding in scan["findings"]:
        judged = verdict["judgments"].get(finding["id"], {})
        reason = reasons.get(finding["id"], judged.get("reason") if judged.get("judgment") == "false" else None)
        if not is_reason(reason):
            missing.append(finding["id"])
        entries.append({**{name: finding[name] for name in
                           ("key", "fingerprint", "file", "line", "severity", "category", "pattern")},
                        "judgment": judged.get("judgment"), "reason": reason})
    if missing:
        raise InputError(f"no reason for {', '.join(missing)}. Give one for each in reasons.json.")
    source = scan["source"]
    record = {
        "schema": RECORD_SCHEMA,
        "source": source["key"],
        "commit": source["commit"],
        "folder_hash": scan["folder_hash"],
        "scanner_version": scan["scanner"]["version"],
        "verdict": verdict["verdict"],
        "reason": verdict["reason"],
        "files": scan["files"],
        "findings": entries,
    }
    problem = record_problem(record, source["key"])
    if problem:
        raise InputError(problem)
    path = record_path(folder, source["key"])
    old, problem = load(path, source["key"])
    write(path, record)
    lines = [f"approved: {clean(source['key'], SHOWN_LIMIT)}",
             f"commit: {clean(source['commit'] or 'none')}",
             f"folder hash: {scan['folder_hash']}",
             f"verdict: {verdict['verdict']}",
             f"findings: {len(entries)}",
             f"record: {path}"]
    if old:
        lines.append("replaced the record of " + (f"commit {clean(old['commit'])}" if old["commit"]
                                                   else f"folder hash {old['folder_hash']}"))
    elif problem:
        lines.append("replaced a record that could not be read")
    return lines


def write(path, record):
    """Put the record in place in one step, so that no reader sees a part of it."""
    temporary = None
    try:
        path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, suffix=".tmp",
                                         delete=False) as handle:
            temporary = handle.name
            handle.write(json.dumps(record, indent=2) + "\n")
        os.replace(temporary, path)
    except OSError as exc:
        if temporary and os.path.exists(temporary):
            os.unlink(temporary)
        raise InputError(f"cannot write the record {path}: {exc}") from exc


# ---- Update -------------------------------------------------------------------


def is_finding(entry):
    return (isinstance(entry, dict) and "line" in entry
            and (entry["line"] is None or type(entry["line"]) is int and entry["line"] >= 0)
            and all(name in entry and is_text_or_none(entry[name]) for name in ("key", "fingerprint"))
            and all(is_text(entry.get(name)) for name in ("file", "severity", "category", "pattern")))


def is_entry(entry):
    return (is_finding(entry) and "judgment" in entry and is_text_or_none(entry["judgment"])
            and is_text(entry.get("reason")))


def load(path, key):
    """Return (record, None), (None, None) when there is no record, or (None, why it cannot be read)."""
    try:
        record = json.loads(path.read_bytes().decode("utf-8"))
    except FileNotFoundError:
        return None, None
    except (OSError, ValueError, RecursionError) as exc:
        return None, f"the record cannot be read: {exc}"
    problem = record_problem(record, key)
    return (None, problem) if problem else (record, None)


def record_problem(record, key):
    """One contract for records before replacement and after reading."""
    if not isinstance(record, dict):
        return "the record is not a JSON object"
    if not has_schema(record, RECORD_SCHEMA):
        return "the record has another schema"
    if not is_text(record.get("source")) or record["source"] != key:
        return "the record is for another source"
    if not ("commit" in record and is_text_or_none(record["commit"])
            and "scanner_version" in record and is_text_or_none(record["scanner_version"])
            and record.get("verdict") in APPROVED and is_text(record.get("reason"))
            and is_text(record.get("folder_hash")) and is_files(record.get("files"))
            and isinstance(record.get("findings"), list) and all(map(is_entry, record["findings"]))):
        return "the record has a missing field or a wrong type"
    if record["folder_hash"] != folder_hash(record["files"]):
        return "the folder hash of the record does not fit its files"
    return None


def incomplete_causes(scan):
    """Why the scan is not complete. An empty list is the only sign of a complete scan."""
    causes = []
    if scan["scanner"]["installed"] is not True:
        causes.append("no scanner ran")
    if not scan["parts"]:
        causes.append("the package has no part to scan")
    elif any(part["status"] != "scanned" for part in scan["parts"]):
        causes.append("a part was not scanned in full")
    if scan["not_scanned"]:
        causes.append(f"not-scanned rows: {len(scan['not_scanned'])}")
    return causes


def new_findings(findings, entries):
    """Return (groups with more findings than the record covers, count of covered findings)."""
    approved = Counter(entry["key"] for entry in entries if entry["key"])
    groups = {}
    for number, finding in enumerate(findings):
        # A finding without a key is a group of its own, and nothing covers it.
        groups.setdefault(finding["key"] or number, []).append(finding)
    new, matched = [], []
    for key, group in groups.items():
        covered = min(len(group), approved[key])
        matched += group[:covered]
        if covered < len(group):
            new.append((group, covered))
    return new, matched


def shown(value):
    return code(value, SHOWN_LIMIT)


def finding_lines(group, covered):
    # All lines of the group: nothing says which of the equal findings is the new one.
    first = group[0]
    places = ", ".join(shown(f["line"]) for f in group)
    count = f" ({len(group)} equal findings, the record covers {covered})" if len(group) > 1 else ""
    return [f"- {first['id']} {shown(first['severity'])} {shown(first['pattern'])} at {shown(first['file'])}, "
            f"line {places}{count}", f"  - Scanner: {shown(first['message'])}"]


def not_scanned_lines(scan):
    if not scan["not_scanned"]:
        return []
    lines = ["", "## Not scanned", ""]
    for row in scan["not_scanned"]:
        lines.append(f"- {shown(row['path'])}: " + "; ".join(shown(r) for r in row["reasons"]))
        lines += [f"  - {shown(name)}" for name in row.get("files", [])]
    return lines


def compare(scan, scan_path):
    """Compare a new scan with the record of its source. Return (text, exit code)."""
    source = scan["source"]
    head = ["# Update check", "", f"Source: {shown(source['source'])}",
            f"Scan: {shown(scan_path)}", f"Package copy: {shown(scan['package_dir'])}"]
    key, record, problem = source["key"], None, None
    if key:
        record, problem = load(record_path(state_folder(), key), key)
    else:
        problem = "this source address has no record name, for example because it has '?' or '#'"
    if record is None:
        result = f"Result: not compared. {shown(problem)}" if problem else NO_RECORD
        return "\n".join(head + ["", result] + not_scanned_lines(scan) + [""]), 1

    version, approved_version = scan["scanner"]["version"], record["scanner_version"]
    head += [f"Approved: commit {shown(record['commit'] or 'none')}, folder hash {shown(record['folder_hash'])}, "
             f"verdict {record['verdict']}",
             f"New: commit {shown(source['commit'] or 'none')}, folder hash {shown(scan['folder_hash'])}", ""]
    if version is None or approved_version is None or version != approved_version:
        head.append(f"Scanner version: approved {shown(approved_version or 'unknown')}, "
                    f"now {shown(version or 'unknown')}. Findings can differ between versions.")

    before, after = record["files"], scan["files"]
    added = sorted(set(after) - set(before))
    removed = sorted(set(before) - set(after))
    changed = sorted(name for name in set(before) & set(after) if before[name] != after[name])
    new, matched = new_findings(scan["findings"], record["findings"])
    count = sum(len(group) - covered for group, covered in new)
    causes = incomplete_causes(scan)
    counts = (f"New findings: {count}. Added files: {len(added)}, changed: {len(changed)}, "
              f"removed: {len(removed)}.")
    if causes:
        result = [f"Result: not compared. The scan is not complete: {'; '.join(causes)}.",
                  f"The list of new findings is not complete. {counts}"]
    elif count or added or changed or removed:
        result = [f"Result: compared. {counts}"]
    else:
        result = ["Result: nothing new. The scan is complete, no finding is new, and no file differs."]
    lines = head + result + [f"Matched findings, not shown: {len(matched)}."]
    if added or changed or removed:
        # The rows of a finding hold a cut path, so cut the changed paths in the same way.
        cut = {clean(name, 300) for name in changed}
        in_changed = sum(f["in_package"] and clean(f["file"], 300) in cut for f in matched)
        lines.append(f"Matched findings in changed files: {in_changed}. A match compares the path, the category, "
                     "the pattern and the matched text, not the lines around it.")
    lines += not_scanned_lines(scan) + ["", "## New findings", ""]
    for group, covered in new:
        lines += finding_lines(group, covered)
    if not new:
        lines.append("None in the scanned parts." if causes else "None.")
    for title, names in (("Added files", added), ("Changed files", changed), ("Removed files", removed)):
        lines += ["", f"## {title}", ""] + ([f"- {shown(name)}" for name in names] or ["None."])
    lines.append("")
    return "\n".join(lines), 1 if causes else 0
