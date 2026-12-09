# Materials folder

Read this file before you collect a bug's inputs (the report, comments, attachments, logs, or repro
output), and before you brief a sub-agent with any of them. The folder keeps the inputs on disk.
A brief gives the path. A brief does not paste the content.

## Location and slug

- Path: `.atb-work/bug-to-fix/<slug>/` at the root of the repository that has the bug.
- Slug: lower case, hyphens only, 3 to 40 characters. Use the ticket key when there is one
  (`proj-1234`). Otherwise use a short symptom name (`login-500-empty-email`).
- Use the same slug as the investigation file (`bug-investigation-<slug>.md`). Reuse the slug when the
  same bug comes back.

## Layout

```
.atb-work/bug-to-fix/<slug>/
  index.md      manifest: one row for each item, and a Missing section
  ticket.md     the report, as received
  comments.md   comments, oldest first, each with author and date
  attachments/  files as received (screenshots, exports)
  logs/         log excerpts, one file for each source
  repro/        repro commands and their output
```

Create `attachments/`, `logs/`, and `repro/` only when they hold an item. `index.md` and `ticket.md` always
exist. `/rca` and `/fix-plan` also write `rca-report.md` and `fix-brief.md` to this folder. Those files are
outputs, not materials.

## Manifest (index.md)

One table row for each item:

| Path | Source | Captured | Redaction | Notes |
|---|---|---|---|---|
| `ticket.md` | Report from the ticket tracker, reporter text | 2026-12-08 | redacted | |
| `logs/01-api.log` | API server log, 14:00 to 14:10 UTC | 2026-12-08 | redacted | request IDs kept |

- **Source:** where the item came from: the ticket ID, the comment author and date, the attachment name
  as given, the command that made the output, or the host and time of a log.
- **Redaction:** `redacted` when you removed secrets and personal data before you wrote the item, or `raw`
  when you copied it unchanged.
- **Missing:** a section at the end of `index.md` that lists each item the reporter did not supply.

Sub-agents read this table first. It is the only list of what exists.

## Capture steps

1. Check that the path is ignored: `git check-ignore -q .atb-work/bug-to-fix/<slug>/index.md`.
   Exit status 0 means ignored. If the path is not ignored, create `.atb-work/.gitignore` with the line `*`,
   as `shared/contracts/references/execution.md` requires. Do not change the repository's `.gitignore`.
2. Write `ticket.md` and `comments.md` first. Then copy attachments and write log excerpts.
3. Add each item's row to `index.md` in the same step as the item, so the manifest never lags.
4. Capture the intake schema from `ticket.md`. Record a missing field as `TBD`.

## Redaction and safety

- Before you write a text item, remove credentials, tokens, cookies, session IDs, connection strings, and
  personal data. Mask the values as `references/rca-strategies.md` describes.
- Attachments and logs can hold secrets or personal data even when their text looks harmless. Copy them with
  `Redaction: raw`. Tell the user before you open one. Do not paste one into the investigation file, a chat
  message, or a brief.
- Sub-agent reports, `rca-report.md`, and `fix-brief.md` must not quote raw attachments or logs.
  Redact the quoted lines first. The folder is ignored, but these outputs reach the pull request body,
  so their content counts as shared.
- The materials folder never goes into a commit, a pull request, an issue, or a comment. Do not quote its
  content in a PR body or a commit message. Run `git status --short` before each commit. If `.atb-work/`
  appears, stop and fix the ignore rule.

## Briefing a sub-agent

Give the absolute path of the folder and the item paths to read. Do not paste content:

```
Materials: <absolute path to .atb-work/bug-to-fix/<slug>/>
Read index.md first. Then read only these items: <paths from index.md for your task>.
Do not copy file content into your report. Quote at most the lines that show the symptom, and redact them.
Write your findings to <path of bug-investigation-<slug>.md>, not to the materials folder.
```

`.atb-work/` belongs to one checkout. If the sub-agent runs in another git worktree, give the path in the
original checkout.

## Keeping and cleanup

The folder survives a context reset. A new session finds it by slug.

- Never delete the folder automatically.
- Offer cleanup after the fix pull request merges. Do not offer it while the status is
  `awaiting_human_verify` or `resolved-unverified`. Wait until QA confirms the fix, or until the
  unrun check runs.
- Before you delete, list what goes and what stays. Delete only after the user confirms.
- Delete: `index.md`, `ticket.md`, `comments.md`, `attachments/`, `logs/`, and `repro/`.
- Keep: every file that is not listed for deletion. The user decides whether to keep `rca-report.md` and
  `fix-brief.md`. Both must be redacted before the user keeps or shares them. The investigation
  file and the knowledge-base entry are outside this folder, so they stay.
- Keep the materials when the user asks to keep them for an audit.
