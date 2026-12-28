#!/usr/bin/env python3
"""Fail when an installed file names a Toolbelt file that the same install does not contain.

The check runs install.sh for each pack alone into a temporary folder. It then reads each
installed Markdown file and resolves the Toolbelt paths in it. install.sh installs the
`# DEPENDS:` packs itself, so the check does not read the manifests.

A path counts as a Toolbelt path only when it names a file in this repository. Other paths
name files of the target project.

The check installs for all harnesses at once. It does not find a path that is missing from
only one harness.

Usage: check-install-refs.py [repository root]
"""

import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

# (source file, target file, reason). Add an entry only when the text is correct in an
# install that does not contain the target. An entry that matches nothing fails the check.
ALLOWLIST = [
    # The router tells the agent to choose only from what is installed.
    *(("commands/workflow-router.md", "workflows/%s-workflow.md" % name,
       "the router chooses only from installed workflows")
      for name in ("delivery-retrospective", "idea-to-release", "incident-follow-up", "production-readiness")),
    # The contract says to use itself alone when the skill is not installed.
    *(("shared/contracts/references/human-readable-output.md", "skills/simple-english/" + name,
       "optional: the text covers an install without the skill")
      for name in ("SKILL.md", "references/rule-catalog.md", "references/strict-vocabulary.md",
                   "references/trope-list.md", "references/tropes.md", "references/use-cases.md",
                   "references/word-swaps.md",
                   "scripts/check_length.py")),
    ("shared/contracts/references/typescript-react-baseline.md", "shared/contracts/scripts/react-rule-scan.py",
     "the scan runs only when the script is installed"),
    # The auto-agent package requires the standard plugin and says so in each place.
    *(("plugins/agent-toolbelt-auto-agent/skills/auto-agent-contract/" + source,
       "skills/pr-review/references/%s.md" % name, "the text says that the standard plugin owns the file")
      for source, names in (
          ("SKILL.md", ("finding-schema", "output-format")),
          ("references/convergence.md", ("output-format", "rejection-memory")),
          ("references/invocation.md", ("finding-schema", "output-format", "targets-and-diff")),
          ("references/merge.md", ("posting",)),
          ("references/unattended.md", ("rejection-memory",)),
      )
      for name in names),
    ("skills/failure-scenario-design/references/scenario-design.md",
     "skills/reliability-review/references/capacity-and-data.md", "optional: when reliability-review is installed"),
    *(("skills/phase-gate/" + source, "skills/phased-delivery/references/review-rules.md",
       "optional: when phased-delivery is installed")
      for source in ("SKILL.md", "references/merge.md")),
    ("skills/shape-up/SKILL.md", "skills/system-design/references/decision-records.md",
     "optional: when that skill is available"),
    *(("skills/pr-review/facets/%s.md" % facet, "skills/%s/references/rule-routing.md" % skill,
       "optional: the scan reports a specialist that is not installed as missing")
      for facet, skill in (("maintainability", "vercel-composition-patterns"),
                           ("performance", "vercel-react-best-practices"))),
    ("skills/pr-review/references/ready-check.md", "skills/system-design/references/change-to-artifact.md",
     "optional: when system-design is installed"),
    *(("skills/pr-review/references/role-review.md", "skills/%s/SKILL.md" % skill,
       "optional: when the matching skill is installed")
      for skill in ("product-outcome-review", "security-audit", "ship-it", "test-case-design")),
    # "Generated from ..." headers tell maintainers where to edit. No agent runs these scripts.
    *(("skills/%s/references/rule-routing.md" % skill, "scripts/build-react-rule-routing.py",
       "generated-file header")
      for skill in ("vercel-composition-patterns", "vercel-react-best-practices", "vercel-react-native-skills")),
    *(("workflows/%s-workflow.md" % name, "scripts/build-workflow-stages.js", "generated-file header")
      for name in ("feature-refinement", "incident-follow-up", "product-learning", "production-readiness",
                   "risk-based-testing", "system-design", "tech-debt")),
]

SHARED_FOLDERS = ("skills", "shared", "templates", "workflows")
SKILL_FOLDERS = ("references", "scripts", "bin", "facets", "checklists", "rules")
EXTENSIONS = "md|mdc|py|sh|bash|js|cjs|mjs|json|yaml|yml"
# Generated files and the repository file that each one comes from.
GENERATED = {
    "AGENTS.md": "templates/agent-toolbelt-instructions.md",
    "CLAUDE.md": "templates/agent-toolbelt-instructions.md",
    ".cursor/rules/agent-toolbelt-router.mdc": "templates/cursor-rules-agent-toolbelt-router.mdc",
}
TOKEN = re.compile(
    r"(?<![\w$}{./<>*-])"
    r"(?:\$\{CLAUDE_PLUGIN_ROOT\}/)?"
    r"(?P<path>(?:\.\.?/)*(?:\.agents/)?"
    r"(?:" + "|".join(SHARED_FOLDERS + SKILL_FOLDERS + ("commands",)) + r")/"
    r"(?:[\w.-]+/)*[\w.-]+\.(?:" + EXTENSIONS + r"))"
    r"(?![\w/<{*-])"
)


def source_name(installed):
    """Return the repository path that an installed path comes from."""
    if installed in GENERATED:
        return GENERATED[installed]
    for prefix in (".claude/commands/", ".cursor/commands/"):
        if installed.startswith(prefix):
            return "commands/" + installed[len(prefix):]
    return installed.removeprefix(".agents/")


def locate(root, path):
    """Return the repository file that `path` names, in the root or in a plugin folder, or None."""
    if path.startswith(".."):
        return None
    for folder in [root, *sorted(root.glob("plugins/*"))]:
        if (folder / path).is_file():
            return (folder / path).relative_to(root).as_posix()
    return None


def bases(name, line, skills):
    """Return the folders that a relative path in the file `name` can start from."""
    parts = name.split("/")
    found = [os.path.dirname(name), ""]
    if parts[0] == "skills" and len(parts) > 2:
        found.append("skills/" + parts[1])
    if parts[:2] == ["shared", "contracts"]:
        found.append("shared/contracts")
    if parts[0] == "commands":
        found.append("skills/" + Path(name).stem)
    # "`skills/x/SKILL.md` and its `references/y.md`" names a file of skill x.
    found += ["skills/" + skill for skill in re.findall(r"skills/([\w-]+)", line) if skill in skills]
    # A command or a workflow names the skill that it runs, then uses that skill's paths.
    if parts[0] in ("commands", "workflows"):
        found += ["skills/" + skill for skill in sorted(skills) if "`%s`" % skill in line]
    return found


def scan(root, target, skills):
    """Yield (source file, target file, line number) for each missing file."""
    for file in sorted(target.rglob("*")):
        if file.suffix not in (".md", ".mdc") or not file.is_file():
            continue
        installed = file.relative_to(target).as_posix()
        name = source_name(installed)
        for number, line in enumerate(file.read_text(encoding="utf-8").splitlines(), 1):
            for match in TOKEN.finditer(line):
                written = match.group("path")
                plain = written.replace(".agents/", "", 1)
                folders = bases(name, line, skills)
                # The installed tree has the shared folders under .agents/.
                candidates = [os.path.join(os.path.dirname(installed), written), written]
                for folder in folders:
                    joined = os.path.normpath(os.path.join(folder, plain))
                    if folder.split("/")[0] in SHARED_FOLDERS:
                        candidates.append(os.path.join(".agents", joined))
                if any(os.path.isfile(os.path.join(target, path)) for path in candidates):
                    continue
                for folder in folders:
                    wanted = locate(root, os.path.normpath(os.path.join(folder, plain)))
                    if wanted:
                        yield locate(root, name) or name, wanted, number
                        break


def install(root, pack, work):
    """Install one pack into an empty folder under `work` and return that folder."""
    target = work / pack
    target.mkdir()
    result = subprocess.run(
        ["bash", str(root / "install.sh"), "--harness", "all", pack, str(target)],
        capture_output=True, text=True, env={**os.environ, "TMPDIR": str(work)},
    )
    if result.returncode != 0:
        raise RuntimeError("install.sh failed for %s:\n%s%s" % (pack, result.stdout, result.stderr))
    return target


def check(root, allowlist):
    """Return (error lines, pack count) for the repository at `root`."""
    root = Path(root).resolve()
    packs = sorted(path.stem for path in (root / "install").glob("*.sh") if path.stem != "lib")
    skills = {path.parent.name for path in (root / "skills").glob("*/SKILL.md")}
    missing = {}  # (source file, target file) -> (line numbers, packs)
    with tempfile.TemporaryDirectory(prefix="toolbelt-refs-") as folder:
        work = Path(folder)

        def run(pack):
            return pack, set(scan(root, install(root, pack, work), skills))

        with ThreadPoolExecutor(max_workers=min(8, os.cpu_count() or 1)) as pool:
            for pack, found in pool.map(run, packs):
                for source, wanted, number in found:
                    numbers, users = missing.setdefault((source, wanted), (set(), set()))
                    numbers.add(number)
                    users.add(pack)

    errors = []
    allowed = {(source, wanted) for source, wanted, _ in allowlist}
    for (source, wanted), (numbers, users) in sorted(missing.items()):
        if (source, wanted) in allowed:
            continue
        lines = ",".join(str(number) for number in sorted(numbers))
        errors.append("%s:%s names %s, which these packs do not install: %s"
                      % (source, lines, wanted, ", ".join(sorted(users))))
    for source, wanted, _ in allowlist:
        if (source, wanted) not in missing:
            errors.append("stale allowlist entry: %s -> %s. Remove it from ALLOWLIST." % (source, wanted))
    return errors, len(packs)


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
    errors, count = check(root, ALLOWLIST)
    for error in errors:
        print(error, file=sys.stderr)
    if errors:
        print("install references: %d error(s)" % len(errors), file=sys.stderr)
        return 1
    print("install references ok: %d packs" % count)
    return 0


if __name__ == "__main__":
    sys.exit(main())
