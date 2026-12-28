#!/usr/bin/env python3
"""Scan the shipped prompts with NVIDIA SkillSpector in static mode and compare with a baseline.

The check runs `skillspector scan <folder> --no-llm` from the repository root for
`skills`, `commands`, and `shared`. The `skills` scan is recursive. The other two
folders hold no SKILL.md, so each of them is one scan. No LLM provider or API key
is used. Each finding becomes an entry with a
repo-relative path, a rule (category and pattern), and a fingerprint of the
matched text. Line numbers are not part of the identity, so moving code does not
create a finding. The check fails if a finding is absent from the committed
baseline, `scripts/skill-security-baseline.json`, or a result is missing. Each
folder has a time limit. A folder whose scan does not finish or fails is "not
scanned", and then the check does not compare or write the baseline.
It reports partial analysis and findings that disappear.

Usage:
  check-skill-security.py                    compare the scan with the baseline
  check-skill-security.py --update-baseline  rewrite the baseline from the scan

Exit codes: 0 pass or skipped, 1 new findings, 2 usage, setup, or scan error.
SkillSpector is skipped when it is not on PATH, with a message. Set
ATB_REQUIRE_SKILL_SECURITY=1 to fail instead (CI does this).
"""

import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from collections import Counter
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
BASELINE = Path(__file__).resolve().with_name("skill-security-baseline.json")
SKILL_ROOT = "skills"
FLAT_ROOTS = ("commands", "shared")
SCAN_ROOTS = (SKILL_ROOT, *FLAT_ROOTS)
# For each folder.
SCAN_TIMEOUT_SECONDS = 600
SCANNER_VERSION = "2.14.0"
# Above the default of 32, so every skill is scanned. The scan reports omitted skills.
MAX_SKILLS = 1000
BASELINE_SCHEMA = 1
REQUIRE_ENV = "ATB_REQUIRE_SKILL_SECURITY"


def fingerprint(issue: dict) -> str:
    """Return a short fingerprint of the matched text, which does not depend on the line."""
    match = issue.get("match_fingerprint")
    if match:
        return match[:16]
    return hashlib.sha256((issue.get("finding") or "").encode("utf-8")).hexdigest()[:16]


def finding_entries(report: dict, scan_root: str = SKILL_ROOT) -> list[dict]:
    """Turn a SkillSpector JSON report into repo-relative finding entries."""
    entries = []
    for skill in report.get("skills", []):
        skill_dir = PurePosixPath(scan_root, skill["path"])
        for issue in skill.get("issues", []):
            occurrences = issue.get("occurrences") or [issue.get("location") or {}]
            for occurrence in occurrences:
                file_rel = occurrence.get("file") or "SKILL.md"
                entries.append(
                    {
                        "path": (skill_dir / file_rel).as_posix(),
                        "category": issue.get("category", ""),
                        "pattern": issue.get("pattern", ""),
                        "severity": issue.get("severity", ""),
                        "fingerprint": fingerprint(issue),
                        "summary": (issue.get("finding") or "")[:160],
                    }
                )
    return entries


def identity(entry: dict) -> tuple[str, str, str, str]:
    return (entry["path"], entry["category"], entry["pattern"], entry["fingerprint"])


def compare(current: list[dict], baseline: list[dict]) -> tuple[list[dict], list[dict]]:
    """Return (new, removed). Each baseline entry matches at most one current entry."""
    current_counts = Counter(identity(e) for e in current)
    baseline_counts = Counter(identity(e) for e in baseline)
    new = []
    for entry in current:
        key = identity(entry)
        if baseline_counts[key] > 0:
            baseline_counts[key] -= 1
        else:
            new.append(entry)
    removed = []
    for entry in baseline:
        key = identity(entry)
        if current_counts[key] > 0:
            current_counts[key] -= 1
        else:
            removed.append(entry)
    return new, removed


def validate_baseline(data: dict) -> list[dict]:
    """Check the baseline shape and return its findings. Raise ValueError when invalid."""
    if data.get("schema") != BASELINE_SCHEMA:
        raise ValueError(f"baseline schema must be {BASELINE_SCHEMA}")
    findings = data.get("findings")
    if not isinstance(findings, list):
        raise ValueError("baseline findings must be a list")
    for entry in findings:
        path = entry.get("path", "")
        pure = PurePosixPath(path)
        if not path or pure.is_absolute() or ".." in pure.parts or "\\" in path:
            raise ValueError(f"baseline path must be repo-relative: {path!r}")
    return findings


def load_baseline(path: Path = BASELINE) -> dict:
    data = json.loads(path.read_text(encoding="utf-8"))
    validate_baseline(data)
    return data


def write_baseline(entries: list[dict], path: Path = BASELINE) -> None:
    findings = sorted(entries, key=lambda e: (e["path"], e["category"], e["pattern"], e["fingerprint"]))
    data = {
        "schema": BASELINE_SCHEMA,
        "scanner": {
            "name": "skillspector",
            "version": SCANNER_VERSION,
            "mode": "static (--no-llm)",
        },
        "scan_roots": list(SCAN_ROOTS),
        "findings": findings,
    }
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def installed_version(binary: str) -> str:
    result = subprocess.run([binary, "--version"], capture_output=True, text=True, check=False)
    match = re.search(r"(\d+\.\d+\.\d+)", result.stdout + result.stderr)
    return match.group(1) if match else "unknown"


def validate_scan_report(report: dict, expected_paths: set[str]) -> list[str]:
    """Check skill coverage and return the names of partially inspected skills."""
    if not isinstance(report, dict):
        raise ValueError("skillspector did not return a recursive scan report")
    completeness = report.get("analysis_completeness")
    if not isinstance(completeness, dict) or completeness.get("execution_successful") is not True:
        raise ValueError("skillspector did not complete the scan")
    for key in ("skills_omitted", "skills_output_omitted"):
        if report.get(key) != 0:
            raise ValueError(f"skillspector returned {key}={report.get(key)!r}")
    skills = report.get("skills")
    if not isinstance(skills, list) or not skills:
        raise ValueError("skillspector returned no skill results")
    paths = []
    partial = []
    for skill in skills:
        if not isinstance(skill, dict) or not isinstance(skill.get("path"), str):
            raise ValueError("skillspector returned a result without a skill path")
        path = skill["path"]
        if not isinstance(skill.get("issues"), list):
            raise ValueError(f"skillspector returned no findings list for {path}")
        detail = skill.get("analysis_completeness")
        if not isinstance(detail, dict) or detail.get("execution_successful") is not True:
            raise ValueError(f"skillspector did not complete the scan for {path}")
        paths.append(path)
        if detail.get("is_complete") is not True:
            partial.append(path)
    if len(paths) != len(set(paths)) or set(paths) != expected_paths:
        raise ValueError("skillspector results do not match the repository's skill directories")
    return sorted(partial)


def validate_flat_report(report: dict, expected_files: set[str]) -> bool:
    """Check file coverage of a one-folder report. Return True when the analysis is partial."""
    if not isinstance(report, dict):
        raise ValueError("skillspector did not return a scan report")
    completeness = report.get("analysis_completeness")
    if not isinstance(completeness, dict) or completeness.get("execution_successful") is not True:
        raise ValueError("skillspector did not complete the scan")
    if completeness.get("entirely_uninspected_files") != 0:
        raise ValueError("skillspector did not inspect all files")
    if not isinstance(report.get("issues"), list):
        raise ValueError("skillspector returned no findings list")
    components = report.get("components")
    if not isinstance(components, list):
        raise ValueError("skillspector returned no file list")
    missing = expected_files - {c.get("path") for c in components if isinstance(c, dict)}
    if not expected_files or missing:
        raise ValueError(f"skillspector results do not include each file: {sorted(missing)[:5]}")
    return completeness.get("is_complete") is not True


def run_scan(binary: str, scan_root: str, out_path: Path) -> dict:
    command = [binary, "scan", scan_root]
    if scan_root == SKILL_ROOT:
        command += ["--recursive", "--max-skills", str(MAX_SKILLS)]
    command += ["--no-llm", "--format", "json", "--output", str(out_path)]
    try:
        result = subprocess.run(
            command, cwd=ROOT, capture_output=True, text=True, check=False,
            timeout=SCAN_TIMEOUT_SECONDS,
        )
    except subprocess.TimeoutExpired as exc:
        raise RuntimeError(f"no result after {SCAN_TIMEOUT_SECONDS} s") from exc
    # Exit 1 means the risk score is above SkillSpector's threshold. This check decides
    # on the baseline comparison, so 1 is acceptable here. Any other code is an error.
    if result.returncode not in (0, 1):
        sys.stderr.write(result.stdout + result.stderr)
        raise RuntimeError(f"skillspector scan failed with exit code {result.returncode}")
    return json.loads(out_path.read_text(encoding="utf-8"))


def scan_folder(binary: str, scan_root: str, out_path: Path) -> tuple[list[dict], list[str]]:
    """Scan one folder. Return its finding entries and the names with partial analysis."""
    report = run_scan(binary, scan_root, out_path)
    scan_dir = ROOT / scan_root
    if scan_root == SKILL_ROOT:
        expected_paths = {
            path.parent.relative_to(scan_dir).as_posix()
            for path in scan_dir.rglob("SKILL.md")
        }
        partial = validate_scan_report(report, expected_paths)
        return finding_entries(report), [f"{scan_root}/{name}" for name in partial]
    expected_files = {
        path.relative_to(scan_dir).as_posix()
        for path in scan_dir.rglob("*")
        if path.is_file() and path.name != ".DS_Store" and "__pycache__" not in path.parts
    }
    is_partial = validate_flat_report(report, expected_files)
    wrapped = {"skills": [{"path": ".", "issues": report["issues"]}]}
    return finding_entries(wrapped, scan_root), [f"{scan_root}/"] if is_partial else []


def main(argv: list[str]) -> int:
    if argv not in ([], ["--update-baseline"]):
        print("usage: check-skill-security.py [--update-baseline]", file=sys.stderr)
        return 2
    update = bool(argv)

    binary = shutil.which("skillspector")
    require = os.environ.get(REQUIRE_ENV) == "1"
    if binary is None:
        message = (
            f"skillspector is not installed. Install skillspector=={SCANNER_VERSION} "
            "to run the static skill security scan"
        )
        if require or update:
            print(f"error: {message}", file=sys.stderr)
            return 2
        print(f"skip: {message}")
        return 0

    version = installed_version(binary)
    if version != SCANNER_VERSION:
        message = f"skillspector {version} is installed. The baseline is for {SCANNER_VERSION}."
        if require or update:
            print(f"error: {message}", file=sys.stderr)
            return 2
        print(f"warning: {message}", file=sys.stderr)

    current, partial, failed = [], [], False
    with tempfile.TemporaryDirectory(prefix="skill-security-") as tmp:
        for scan_root in SCAN_ROOTS:
            try:
                entries, names = scan_folder(binary, scan_root, Path(tmp) / f"{scan_root}.json")
            except (OSError, RuntimeError, ValueError) as exc:
                print(f"error: {scan_root}/: not scanned ({exc})", file=sys.stderr)
                failed = True
                continue
            current += entries
            partial += names
    if failed:
        return 2

    if partial:
        print(f"warning: SkillSpector reported partial analysis for {', '.join(partial)}.", file=sys.stderr)

    if update:
        write_baseline(current)
        print(f"wrote {len(current)} finding(s) to {BASELINE.relative_to(ROOT)}")
        return 0

    try:
        baseline = load_baseline()["findings"]
    except (OSError, ValueError) as exc:
        print(f"error: cannot read baseline: {exc}", file=sys.stderr)
        return 2
    new, removed = compare(current, baseline)
    print(
        f"skill security scan: {len(current)} finding(s), {len(baseline)} in baseline, "
        f"{len(new)} new, {len(removed)} no longer reported"
    )
    if removed:
        print("note: run --update-baseline to drop findings that are gone.")
    if not new:
        return 0
    print("new findings (not in the baseline):", file=sys.stderr)
    for entry in new:
        print(
            f"  {entry['severity']} {entry['path']}: {entry['category']} / {entry['pattern']}"
            f" -- {entry['summary']}",
            file=sys.stderr,
        )
    print(
        "Fix the finding. To accept it, get the owner's approval first. Then run "
        "--update-baseline and commit the baseline change.",
        file=sys.stderr,
    )
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
