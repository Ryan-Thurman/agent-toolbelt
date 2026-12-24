---
description: Review a supplied artifact from a selected product, engineering, design, QA, security, or release perspective
argument-hint: "<role> <artifact-or-diff>"
---

# /role-review

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`.

Review the supplied artifact through one requested role's concerns.
Supported roles are product, engineering, design, QA, security, and release.

**Arguments:** `$ARGUMENTS`

Follow the `pr-review` skill (`skills/pr-review/SKILL.md`) and its `references/role-review.md`.
