---
description: Apply behavior-preserving CRAP refactor for a target — reads the refactor brief, edits source/tests, runs verify once, and re-reviews the report. Apply on opt-in only after /do-crap-analysis flagged REFACTOR.
argument-hint: "<target>"
---

# /crap-refactor

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`.

Use `/crap-refactor` to apply a behavior-preserving CRAP refactor after `/do-crap-analysis` reports **REFACTOR** and the user confirms.

**Arguments:** `$ARGUMENTS`

Follow the `crap-analysis` skill (`skills/crap-analysis/SKILL.md`) for `/crap-refactor`.
