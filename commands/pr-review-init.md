---
description: Draft a per-repo .pr-review.md review-priorities config by mining the repo — docs, git burn history, review threads, rejection memory
argument-hint: "[--print] [--refresh]"
---

# /pr-review-init

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`.

Use `/pr-review-init` to draft the target repo's `.pr-review.md` from repo evidence.

**Arguments:** `$ARGUMENTS`

- **`--print`**: print the draft. Do not write `.pr-review.md`.
- **`--refresh`**: a `.pr-review.md` exists. Propose changes as a diff. Do not overwrite it.

Follow the `pr-review` skill's config generator (`skills/pr-review/references/config-init.md`). It also proposes lint rules or repo checks for findings that keep recurring.
