---
name: doc-drift
description: Find where docs no longer match the code they name, such as renamed symbols, moved paths, removed commands and flags, and changed behavior. Report only. Use after a refactor or before a release. Not for style review (use style-guide-init) or code fixes.
---

# doc-drift

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is relative to the Toolbelt root, `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`.

Find what a doc says that the code no longer does.
A doc is a README, a design document, an `AGENTS.md`, a runbook, or any Markdown that names code.
This skill detects. It edits no doc and no code.

## Mutation policy

Write only the report file. Do not fix a doc, even when the fix is one word.
Offer the fixes as the next step and let the user choose.

## Scope

Ask for the docs if the user gave none. Accept a folder or a list of files.
Process one doc at a time so that the output of a large folder stays readable.

## Steps

1. **Collect the names.** Run `scripts/doc_claims.py --root <repo> <doc>...` from this skill folder.
   It lists the paths, commands, flags, and symbols that each doc names, and checks that each one exists.
   The default output lists only names that are missing or cannot be checked.
   Read `references/code-graph-acceleration.md` when the code-graph tools are in the session and a name needs a graph lookup.
   If Python is not available, read the doc and use `git grep` for each name.
2. **Triage each missing name.** The script gives candidates, not verdicts.
   - Search for a rename: a close name, the same signature, or a `git log -S<name>` hit.
   - Check whether the name is created at install or run time, such as a generated file or an output folder.
     That is not drift. List it in one line under the table.
   - Check whether the doc describes an old state on purpose, such as a changelog or a migration note.
3. **Check the meaning of the names that exist.** A name that exists can still be wrong.
   For each claim about behavior, such as a default value, an option list, a step order, or a return shape,
   read the code that the doc names and compare. Report only a difference that you can show with a line from both sides.
4. **Check the other direction for design docs.** When a doc is a design or a spec, list the feature, field, or step
   that it requires and that the code does not have. Report each as `unimplemented`. A part of the code that no doc covers is not drift.
5. **Write the report** to `.atb-work/doc-drift/<YYYY-MM-DD>-<scope-slug>.md` and show it.
   Ensure `.atb-work/` has a `.gitignore` that contains `*`.
6. **Suggest the cheaper next scan.** When a doc names behavior but no file or symbol, say which link to add.
   Do not add it.

## Report

Show only differences. Do not describe what matches. If a doc has none, write `No drift found` for it.

| Doc and line | Claim | Code evidence | Kind | Suggested fix |
| --- | --- | --- | --- | --- |

`Kind` is `missing` (the name is gone), `renamed` (the name moved, give the new one), `changed` (the behavior differs),
or `unimplemented` (a design doc requires what the code lacks).
`Code evidence` is a `path:line` or the search that found nothing.
Rank rows by how likely a reader is to act on the wrong claim. Commands and defaults rank above prose.
Under the table, list the names that you set aside and why, in one line each.

## Completion

The report file exists and its path is in the reply.
Every row has evidence from the code, not only from the script.
The reply says how many names the script checked and how many rows survived triage.
The reply says that no doc or code file changed.

## Reference map

- `scripts/doc_claims.py`: lists and checks the names that docs mention. Run it with `--help` for options.
- `references/code-graph-acceleration.md`: read it when code-graph graph tools are in the session.
- `references/upstream-attribution.md`: source. No step loads it.
