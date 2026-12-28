"""Validate source reviews and render reports with verdict limits."""

import json
import os
from pathlib import Path

from vet_package_common import (
    HIGH,
    InputError,
    SCANNER_VERSION,
    SENDS,
    clean,
    code,
)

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
        causes.append("the reader had more than read and search tools")
    if not any(part["files"] for part in scan["parts"]) and not scan["not_scanned"]:
        causes.append("the package has no files")
    elif all(part["status"] == "not scanned" for part in scan["parts"]):
        reasons = list(dict.fromkeys(part["reason"] for part in scan["parts"]))[:3]
        why = "; ".join(code(r) for r in reasons) or "the package has no file that the scanner reads"
        causes.append(f"the scanner gave no report for any part, so nothing was scanned: {why}")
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


def scanner_line(scanner):
    if not scanner["installed"]:
        return "Scanner: SkillSpector is not installed."
    if scanner["version"] is None:
        return f"Scanner: SkillSpector, version unknown. This skill expects {SCANNER_VERSION}."
    line = f"Scanner: SkillSpector {code(scanner['version'])}"
    if scanner["version"] == SCANNER_VERSION:
        return line
    return f"{line}. This skill expects {SCANNER_VERSION}."


def render(scan, review=None, verdict=None, reason=None, causes=(), joined=None):
    judged, hook_reviews, reads, observations = joined or ({}, {}, {}, [])
    source, facts = scan["source"], scan["facts"]
    lines = ["# Package check", "", f"Source: {code(source['source'], 500)} ({source['kind']})"]
    if source["commit"]:
        lines.append(f"Commit: `{source['commit']}`")
    # A scan.json of an earlier version of the script has no scanner key.
    if "scanner" in scan:
        lines += ["", scanner_line(scan["scanner"])]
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


