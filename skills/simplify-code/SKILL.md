---
name: simplify-code
description: "Apply behavior-preserving cleanup on opt-in: delete dead code, inline thin wrappers, reuse helpers, and fix small inefficiencies. Use after feature work, before PR, when asked to simplify code, or to scan an area for structural smells (detect-only). For verdicts use pr-review."
---

# simplify-code

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`. Write the full path in each command.

Propose high-conviction, behavior-preserving cleanup and apply it on opt-in.
Prefer small deletions to ambitious rewrites. `pr-review` finds problems and applies nothing.

## Mutation policy

Default: report-only.
Edit files only when the user explicitly asks to apply selected cleanup.
Never change behavior or edit tests to make cleanup pass.

## Core principles

- **Make the case: `rootIssue → consequence → benefit`.** Every candidate states the underlying
  flaw, what it leads to if left alone, and the concrete win of fixing it. If you cannot name a
  real, non-trivial consequence, do not flag it. "Shorter" or "cleaner" alone is not a consequence.
- **Behavior-preserving.** Keep the same output, errors, side-effects, and ordering.
  The apply rules are in `references/apply-discipline.md`.
- **Fewer, higher-conviction.** A short list of defensible deletions beats a flood of style nits.
- **Use the shared vocabulary.** Load `shared/contracts/references/maintainability-taxonomy.md` for
  smell families, `/simplify-code` axes, the risk and action vocabulary, thin-wrapper rules, and detection cues.
  Load `shared/contracts/references/anti-slop-naming.md` for concrete misleading-name,
  narration-comment, and speculative-abstraction cues. Never turn generic-name cues into regex bans.
- **Hunt silent failures.** In `/code-smell` mode, when the scan covers the errors family, read
  `references/silent-failure-hunt.md` before you detect. Skip it in other scans.
- **Review type design.** In `/code-smell` mode, when the scan covers the state family and the scope has
  domain types, read `references/type-design-review.md` before you detect. Skip it in other scans.
- **Run the React rule scan** in `shared/contracts/references/typescript-react-baseline.md`.
  Require concrete impact before you apply a performance cleanup.
- **Respect fences and boundaries.** Skip blocks between `simplify-ignore-start: <reason>` and
  `simplify-ignore-end` comments, in any comment syntax. Take care with error handling,
  security logic, migration files, and dynamic callers.

## Reports and hand-off

When the user names no path, both modes write the report to `.atb-work/simplify-code/<scope-slug>.md`, and print the path.
Get the path from `python3 skills/simplify-code/scripts/report-path.py --repo <target> <scope>`. Give the named path,
range, or PR as `<scope>`, or no scope for the working diff. The script creates the folder and the ignore file.
Without Python 3, read `shared/contracts/references/execution.md#Durable report location`.
`/code-smell` puts its `safe` rows in a table in that report, with the finding `id` of each row.
`/simplify-code` reads that table when the user names the report, and it applies only the rows that the user selects.

## Mode routing

- **`/simplify-code`**: diff- or feature-scoped cleanup. Report, let the user select, then apply.
  This is the default mode after feature work.
- **`/code-smell`**: detect-only scan of a path or area, not bound to a diff. Rank smells by
  `severity × confidence`. Do not edit files. Hand the `safe` subset to `/simplify-code`.
  With `--architecture`, report no-code deepening candidates from the taxonomy's architecture mode.

## Flow

1. **Scope** the target. Use the named path, area, or focus. With none, use the working diff. Use `previous` for `git diff HEAD~1..HEAD`.
   When the named file has no diff, the scope is the whole file. In `/code-smell` mode, scan the whole file.
   In `/simplify-code` mode, report that the file has no diff, and flag nothing in untouched code unless the user names a focus.
2. **Collect leads** with `python3 skills/simplify-code/scripts/leads.py --repo <target>` plus the scope: nothing for the
   working diff, `--range <range>`, `--diff <path>` for `/simplify-code`, or `<path>` for whole files. It measures
   only function size. Without Python 3, use git and read. Prefer a configured linter's result for its rules,
   and suggest a rule that is off when its lead repeats.
3. **Detect** candidates using `shared/contracts/references/maintainability-taxonomy.md`. For reuse
   candidates, search the codebase for the existing helper first and quote the symbol you will use.
   Use the anti-slop contract only where the consequence is concrete.
   Flag legacy or untouched code only when the current change touches it.
4. **Make the case** for each candidate (rootIssue -> consequence -> benefit).
   Give it a `risk` and an `action` from the taxonomy. Drop anything without a real consequence.
5. **Report** the findings as a table, with no prose dump. Return an empty list if nothing survives.
   - `/simplify-code` fields: `id, category, file, lines, rootIssue, consequence, benefit, risk, action`.
   - `/code-smell` fields: `id, category, severity, confidence, file, lines, smell, evidence, impact, risk,
     recommendation, action`. Mark the findings that are `safe` to route to `/simplify-code`.
   - Put each defect or security lead outside the scope in an `Out of scope` section. Name the lead and its file.
     Do not fix it in this cleanup. Hand a confirmed defect to `bug-to-fix`, and a confirmed security lead to `security-audit`.
   - When a cleanup keeps a known defect, name its ID in the report, and state that the cleanup keeps its behavior.
   - `--architecture` fields: use the taxonomy's architecture report shape.
   Stop here for `/code-smell`.
6. **Apply on opt-in** (`/simplify-code`). Before you edit, read `references/apply-discipline.md`.

## Completion

The report lists each surviving finding with its risk and action.
After apply, the relevant tests pass, except for recorded, unchanged baseline failures allowed by
`shared/contracts/references/test-count-check.md`. New failures block completion; list existing failures
in the report. The cleanup stays separate from feature or fix changes.
After apply, the report also has the test count line from `shared/contracts/references/test-count-check.md`.
