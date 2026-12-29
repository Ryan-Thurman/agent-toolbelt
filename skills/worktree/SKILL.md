---
name: worktree
description: Create, list, and remove isolated git worktrees for multi-agent shared repo directories. Use when several sessions need separate branches, or when a task wants an isolated checkout without disturbing the main tree.
allowed-tools:
  - Bash(git worktree list *)
---

# worktree

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`. Write the full path in each command.

A git checkout has one HEAD. When agents share a checkout, one `git checkout` or `git switch`
moves the branch under every other agent. Give each task its own worktree: a separate directory
on its own branch that shares the repo's object store. This skill manages checkouts only. Do the
task's work inside the worktree as normal.

## When to use it

- **Use it** when several independent agents or sessions share one directory of repos, or when
  you want an isolated checkout that leaves the main tree's branch unchanged. The worktree must
  outlive a single tool call.
- **Use the harness instead** for parallel fan-out inside one `Workflow` run. Pass
  `isolation: 'worktree'` to those `agent()` calls. The harness creates and removes each worktree.
- **Skip it** when you are the only agent in the directory and a normal branch is enough.

## Current worktrees

This is the output of `git worktree list` at the time the skill loaded, at most 20 lines. If you
see a command and not its output, run it yourself. An empty list means that the current folder is
not in a Git repository.

!`git worktree list 2>/dev/null | head -n 20 || true`

## Claim, work, hand back

Run the shipped CLI (bash + `git` only):

```bash
bash skills/worktree/bin/worktree.sh <op> …
```

1. **Claim.** Run `new <repo> --task <what-you-are-doing>` before you start work in a shared
   directory. Omit the branch so the CLI picks a collision-safe `agent/<task>-<n>` name.
2. **Work there only.** `cd` into the printed `worktree:` path. Edit, commit, and push from inside
   it. Do not run `git checkout` for another branch in the shared main tree. Create a worktree instead.
3. **Hand back.** When the branch merges or the task stops, run `rm <branch> --delete-branch`.
   Remove a worktree that has no changes. Use `list --all` to find stale worktrees and `prune`
   after manual deletions.

Never add `--force` to `rm` by yourself. When `rm` refuses, show the user the files or changes
that it names, and add `--force` only if the user approves their loss. `--force` with
`--delete-branch` also deletes an unmerged branch.

The work is complete when the task's worktree is removed, or its path and branch are reported for
the next owner.

Read `references/cli.md` when you need an argument, a flag, exit behavior, the directory layout,
or the repo and branch resolution rules.
