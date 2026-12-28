---
name: handoff
description: Write a resumable handoff so a fresh agent or person can continue the work without context loss. Use proactively before a context reset or compaction, when pausing a long task, or when transferring work between sessions, agents, or people — in any workflow.
---

# handoff

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`. Write the full path in each command.

Write a handoff so a fresh agent or a teammate can continue exactly where this session stopped.
A good handoff stops the next session from repeating known work and dead ends.

## Rules

- **Reference, do not duplicate.** Point to existing artifacts (a durable state/plan file, PRDs,
  ADRs, issues, commits, diffs) by path or URL instead of copying their content.
- **Lead with the next action.** The single most important line is a *concrete* next step:
  "add logging at line 47 of auth.js before `jwt.verify()`", not "continue investigating."
- **Capture what has been ruled out**, so the next session does not repeat it.
- **Record the working state.** Name the branch and whether relevant changes are
  committed or still in the working tree. Include exact verification commands
  and outcomes so the next session can tell what evidence is still current.
- **Redact secrets.** No API keys, passwords, tokens, or PII.
- **Quote the user.** Copy at most three quotes of one or two sentences each from the messages of
  the user: the main request, the last correction, and a limit that still holds. Do not reword them.
  If this session started from a handoff, carry over its quotes that still hold. A quote never holds
  a key, a password, or an address of a person. Leave that part out and write "[left out]".
- **Tailor to the next focus.** If told what the next session will do, shape the handoff toward it.
- **Keep it compact**: a few screens, not a transcript. For a long task, a ≤2K-token summary plus
  references is the target.
- **Save it in the right place.** When `phase-context-workflow` owns the handoff,
  save it to that skill's phase handoff path. Otherwise, write a unique file in
  the OS temporary directory (`$TMPDIR`, else `/tmp` on Unix, and `%TEMP%` on
  Windows). Use the host's temporary-file API when available.
- **Write the fixed file too.** Also write the handoff to the one fixed file of the repository,
  `~/.agent-handoffs/<slug>.md`. Run
  `python3 skills/handoff/scripts/handoff_path.py <project folder>` to get its path, and create its
  folder if the folder is missing. The first two lines of this file are `written: <ISO time with zone>`
  (for example from `date -u +%Y-%m-%dT%H:%M:%SZ`) and `commit: <full SHA>` (from
  `git rev-parse --verify 'HEAD^{commit}'`, run in the project folder). Check that this command succeeds
  before writing the fixed file. If HEAD cannot resolve to a commit, such as in a repository with
  no commits, keep the ordinary handoff, do not create or replace the fixed file, and report why
  the fixed copy was not written. Never use a failed command's output as the SHA.
  The same handoff text follows them. A new handoff replaces the file. All worktrees of a repository
  share it, and a session start hook can read it. If the folder is outside a Git repository (exit 1),
  write no fixed file and say so. If the script fails in another way, write no fixed file and report
  its message.

## Steps

For a managed assignment, read `shared/contracts/references/execution.md` before recording its result or next action.
After a consequential failure or a request to preserve lessons, read `shared/contracts/references/execution-lessons.md`.
Include relevant lesson candidates in the handoff or authorized project knowledge.

1. **Locate the live state.** If the lane keeps a durable state file, it is the primary source.
   Reference and summarize it rather than restating everything:
   - Bug-to-Fix -> the bug-investigation file (`status`, Current focus, Eliminated, `next_action`).
   - Phased Delivery or a project-owned delivery workflow -> the implementation plan (Current state,
     status, last completed step, next action).
   - Retrofit -> the retrofit plan (the site table + status).
   - No durable file -> synthesize the state from the session.
2. **Summarize current state**: the quotes of the user, what the task is, what is done, what is in flight, the branch and
   working-tree state, and the single concrete **next action**.
3. **Capture what has been tried and ruled out**, the suspected direction, and the relevant
   files/logs/metrics to check, by reference.
4. **Record verification**: the commands run, their outcomes, and checks still needed. If the
   underlying code changes after a check, mark that result stale.
5. **List suggested next skills/commands** for the next session to invoke, and any blockers.
6. **Save the handoff** and the fixed file by the Rules. Report the ordinary handoff path and
   either the fixed file path or why the fixed copy was not written.

## Resume protocol (for whoever picks it up)

Read the durable state file first (its `status` / Current State), then the handoff's next action and
what has been ruled out. Reconcile the recorded state as `shared/contracts/references/execution.md`
says before you rely on it. Continue from the next action without re-litigating eliminated paths.

Before you continue on a resume or after a compaction, read the quotes of the user again. Read the
original prompts too when they are still available. When the words of the user and the summary
disagree, the words of the user win. Say so in your first answer.

The work is complete when the saved handoff contains each Steps item and you have reported both paths, or why there is no fixed file.
