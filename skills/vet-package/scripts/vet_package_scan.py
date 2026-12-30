"""Split package files and collect bounded static scan results."""

import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path, PurePosixPath

from vet_package_common import (
    ARCHIVE_SUFFIXES,
    BINARY_MAGIC,
    FETCH_PATTERN,
    INSTRUCTION_SUFFIXES,
    MAX_REPORT_BYTES,
    SCANNER_VERSION,
    SKIPPED_DIRS,
    SPLIT_PATTERN,
    VERSION_TIMEOUT,
    clean,
    join,
    read_bytes,
    read_text,
    under,
    walk_files,
)
from vet_package_run import start, stop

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


def run_to_end(scanner, arguments, log, work, timeout, cwd, settings=None):
    """Run the scanner with its output in `log`. Return the exit code. Stop all that it started."""
    process = start(scanner, arguments, work, settings, cwd=cwd, stdin=subprocess.DEVNULL, stdout=log,
                    stderr=subprocess.STDOUT)
    try:
        return process.wait(timeout=timeout)
    finally:
        stop(process)
        process.wait()


def scanner_version(scanner, cwd, work):
    """The version that the scanner reports, or None when it cannot be read."""
    with tempfile.TemporaryFile() as log:
        try:
            returncode = run_to_end(scanner, ["--version"], log, work, VERSION_TIMEOUT, cwd)
        except (OSError, subprocess.TimeoutExpired):
            return None
        log.seek(0)
        text = clean(log.read(2000).decode("utf-8", "replace"), 2000)
    found = re.search(r"SkillSpector\s+v?(\d+\.\d+\.\d+[\w.+-]*)", text, re.IGNORECASE)
    return found.group(1) if returncode == 0 and found else None


def run_scanner(scanner, part_dir, report_path, transitive, timeout, cwd, work, settings):
    """Run the scanner on one part. Return (report, None) or (None, reason)."""
    command = ["scan", str(part_dir), "--no-llm", "--fail-on-incomplete",
               "--format", "json", "--output", str(report_path)]
    if transitive:
        command.append("--transitive")
    with tempfile.TemporaryFile() as log:
        try:
            returncode = run_to_end(scanner, command, log, work, timeout, cwd, settings)
        except OSError as exc:
            return None, f"the scanner did not start: {exc.strerror}"
        except subprocess.TimeoutExpired:
            return None, f"time limit: no result after {timeout} seconds"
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
    # findings_of leaves such an entry out, so the scan must not count as complete.
    if not all(isinstance(issue, dict) for issue in report["issues"]):
        gaps.append((None, "the scanner report has an issue that cannot be read"))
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


PROVENANCE = ("source_url", "source_identity", "source_digest", "transitive_depth")
POSITION = ("start_line", "end_line", "start_column", "end_column")


def digest(text):
    return hashlib.sha256(text.encode("utf-8", "surrogatepass")).hexdigest()


def has_text(value):
    return isinstance(value, str) and bool(value.strip())


def fingerprint(issue):
    """A short fingerprint of the matched text, which does not depend on the line, or None."""
    match = issue.get("match_fingerprint")
    if has_text(match):
        return match[:16] if re.fullmatch(r"[0-9a-f]{16,}", match) else digest(match)[:16]
    finding = issue.get("finding")
    return digest(finding)[:16] if has_text(finding) else None


def place_path(issue, place, part):
    """Return (effective path, in package, known identity) using the same provenance for every caller."""
    file = place.get("file")
    provenance = [place.get(k) if place.get(k) is not None else issue.get(k) for k in PROVENANCE]
    valid = all(value is None or (type(value) is int and value >= 0 if name == "transitive_depth"
                                 else has_text(value)) for name, value in zip(PROVENANCE, provenance))
    downloaded = any(value is not None for value in provenance[:3]) or provenance[3] not in (None, 0)
    local = valid and has_text(file) and file in part["files"] and not downloaded
    if local:
        return join(part["base"], file), True, True
    url, identity, source_digest, depth = provenance
    path = ["external", part["name"], url, identity, file]
    # Keep existing URL identities, but never collapse sources with different extra provenance.
    if source_digest is not None or depth is not None:
        path += [source_digest, depth]
    return path, False, valid and has_text(file) and (has_text(url) or has_text(identity))


def position(place):
    """All that the scanner says about the position, as text: 1, 1.0 and true stay different."""
    return json.dumps([place.get(name) for name in POSITION])


def places_of(issue, part):
    """Return (place, usable) for each place of an issue. A place that cannot be read has no identity."""
    location = issue.get("location") if isinstance(issue.get("location"), dict) else {}
    occurrences = issue.get("occurrences")
    if occurrences is not None and not isinstance(occurrences, list):
        return [(location, False)]
    places = [(o, True) if isinstance(o, dict) else (location, False) for o in occurrences or []]
    path, _, known = place_path(issue, location, part)
    line = location.get("start_line")
    covered = known and type(line) is int and line > 0 and any(
        usable and place_path(issue, place, part)[2] and place_path(issue, place, part)[0] == path
        and position(place) == position(location)
        for place, usable in places)
    if not places or location and not covered:
        places.append((location, True))
    return places


def findings_of(report, part):
    """One row for each place of each issue. Equal rows stay, because a record counts them."""
    found = []
    for issue in report["issues"]:
        if not isinstance(issue, dict):
            continue
        category, pattern, match = issue.get("category"), issue.get("pattern"), fingerprint(issue)
        for place, usable in places_of(issue, part):
            file = place.get("file")
            path, local, known = place_path(issue, place, part)
            key = None
            # A place without a file name has no path that could be equal to an approved one.
            if usable and known and match and has_text(category) and has_text(pattern):
                # The raw values, not the shown ones: those are cut, so two findings could become equal.
                key = digest(json.dumps([path, category, pattern, match]))
            found.append({
                "part": part["name"],
                "severity": str(issue.get("severity", "")).upper(),
                "rule": clean(issue.get("id", ""), 40),
                "category": clean(issue.get("category", ""), 80),
                "pattern": clean(issue.get("pattern", ""), 120),
                "file": path if local else clean(file or "", 300),
                "in_package": local,
                "line": place.get("start_line"),
                "message": clean(issue.get("finding") or issue.get("explanation") or "", 300),
                "possible_split_result": part["split"] and issue.get("pattern") == SPLIT_PATTERN,
                "fingerprint": match,
                "key": key,
            })
    return found


def scan_parts(parts, package_dir, work, out, scanner, timeout, fetches, settings):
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
                                         transitive, timeout, out, work, settings)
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


