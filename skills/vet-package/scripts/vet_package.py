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
import shutil
import sys
import tempfile
from pathlib import Path

from vet_package_common import (
    InputError,
    MAX_FILE_BYTES,
    PART_MAX_BYTES,
    PART_MAX_FILES,
    PART_TIMEOUT,
    SCHEMA,
    VERDICTS,
)
from vet_package_fetch import (
    fetch_package,
)
from vet_package_scan import (
    classify_files,
    fetch_instructions,
    not_scanned_rows,
    scan_parts,
    split_parts,
)
from vet_package_facts import (
    collect_facts,
)
from vet_package_report import (
    approve_blockers,
    join_review,
    load_review,
    render,
    write_text,
)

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
