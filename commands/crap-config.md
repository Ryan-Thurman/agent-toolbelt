---
description: Set up CRAP analysis for this repo — wizard that hydrates .crap-analysis.json with analysis, coverage, verify commands, output paths, and threshold. Use before the first /do-crap-analysis run.
argument-hint: "[edit]"
---

# /crap-config

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`.

Use `/crap-config` to write or edit `.crap-analysis.json` for this repo before the first `/do-crap-analysis` run.

**Arguments:** `$ARGUMENTS`

Follow the `crap-analysis` skill (`skills/crap-analysis/SKILL.md`) for `/crap-config`.
