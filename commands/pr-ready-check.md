---
description: Assess whether a change has the evidence needed to open a pull request
argument-hint: "<task-branch-or-diff>"
---

# /pr-ready-check

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`.

Assess the current change against the target project's PR requirements.
This is a readiness check. Use `/pr-review` for code findings.

**Arguments:** `$ARGUMENTS`

Follow the `pr-review` skill (`skills/pr-review/SKILL.md`) and its `references/ready-check.md`.
