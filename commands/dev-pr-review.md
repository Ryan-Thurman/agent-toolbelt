---
description: Check an open phase or ticket PR before human review
argument-hint: "<phase-or-ticket-and-diff>"
---

# /dev-pr-review

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`.

Use this command to check an open phase PR before human review.
Use `/dev-phase-review` before the PR is open.
Follow the `phased-delivery` skill review rules for `$ARGUMENTS`. Use `templates/dev-pr-review.md` for the report.
