# Output format: verdict derivation & report layout

## Verdict (host-derived, not model-asserted)

Compute the verdict mechanically from the findings. Never let the model "decide" a fuzzy verdict:

- `APPROVE`: zero blockers, no approval-blocking open questions, and no required
  review scope gaps (should-fix / nits can remain).
- `REQUEST CHANGES`: one or more blockers.
- `NEEDS DISCUSSION`: no blockers, but an approval-blocking question or an incomplete required
  review scope.

An **approval-blocking question** is an open question that the author must answer before approval.
The critic or dual-judge marks a question as approval-blocking and names the fact that settles it. A
question from a finding below confidence 0.5 is not approval-blocking unless the critic marks it. It
stays in the Questions section, and it does not change APPROVE to NEEDS DISCUSSION.

Invariant: **blockers > 0 -> REQUEST CHANGES**, **blockers = 0 + an approval-blocking question or
scope gap -> NEEDS DISCUSSION**, and **blockers = 0 + neither -> APPROVE**.
Do not emit composite verdicts such as "approve with blockers".
Do not use `NEEDS DISCUSSION` as a softer name for `REQUEST CHANGES`.
Put nuance in finding buckets and questions.

## Posting threshold

Apply this after severity calibration (`review-rubric.md` -> severity floors) on every tier.
Hide `nit`s when a higher finding exists, unless the user asked for nits or passed `--show-nits`.
Keep `should-fix` and `nit` findings in their own sections in an approved report.

## Review coverage and limits

Account for the requested scope separately from the finding counts. Record
files actually inspected, deliberate exclusions, budget-withheld files still
unread, unavailable content, and selected facets or critic/judge stages that
failed or returned unusable results. A valid empty findings array means that
stage completed, but missing output does not. A slice made available on demand is
covered only if it was actually inspected. "Lines read" gives the count for each
file. A file with 0 lines read is not an inspected file.

Continue useful review of the available scope after a failure. A missing selected
facet, failed required verification, or unreviewed in-scope file is an
approval-blocking gap: retain `REQUEST CHANGES` when blockers exist, otherwise
use `NEEDS DISCUSSION` until the gap is resolved or the user explicitly narrows
the requested scope. Deliberate exclusions and optional tooling failures do not
block approval when equivalent review evidence covers the agreed scope.

When the React rule scan ran, add `React rules: N listed · N applied · N not applicable`
to the coverage line. Name any missing specialist that the scan reported.

When `--evidence` supplies a session evidence packet, read it with the reviewer rules in
`shared/contracts/references/evidence-packet.md`. First confirm that its `revision.head` is the
frozen review head. If it is not, treat the whole packet as stale. Add
`Evidence: N current passes · N stale or failed · N unverified claims · N capture gaps` to the
coverage line. A check is test evidence in the "Acceptance coverage" table only when the packet
shows it `passed` and `current`.

Include a compact coverage/limits line in every report and posting summary.
Name unresolved gaps and the next check that closes them. When coverage
is incomplete and no findings remain, say "No issues found in the inspected
scope" and list the gaps. Checks not run are unverified. Do not invent passing
test results or treat every unavailable optional test as a review blocker.

## Acceptance coverage

Render this table when intent supplies checkable acceptance criteria, at every tier.
The orchestrator owns it. Keep it separate from the facet findings arrays.

```markdown
### 📋 Acceptance coverage (N criteria · source: <intent path, URL, or "PR body">)
| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | <clause, quoted or closely paraphrased> | Verified | <file:line, test name, or observation at the frozen revision> |
| 2 | <clause> | Failed | <file:line and the observed difference> |
| 3 | <clause> | Not verified | <the missing evidence and the check that would close it> |
```

- Give each clause one row. Use only `Verified`, `Failed`, or `Not verified`.
- Use evidence from the frozen review revision.
- Source or symbol presence alone does not prove runtime behavior. Use `Not verified` in that case.
- A `Failed` clause also needs a spec-alignment finding with its own bucket.
- When no intent is available, omit the table and state "No acceptance criteria supplied" in the coverage line.
- When a change alters a screen and the PR has no before and after pictures, name the gap
  in the coverage line, also when this table is omitted. This gap does not change the verdict.

## Lines read

Render this table in every report, at every tier, with one row for each changed file. The light tier
fills it from its own single pass.

```markdown
### 📖 Lines read (3 files)
| File | Read | In file |
|---|---|---|
| src/auth/session.ts | 180 | 412 |
| src/legacy/old.ts | n/a | n/a |
| src/jobs/sync.ts | 0 | 95 |
```

- `Read` is the highest count that a facet reported (`finding-schema.md` -> "Facet output"). It is the
  statement of the reviewer, not a measured value.
- Write `n/a` in both columns for a deleted or binary file, or a file with no text lines to review.
- Write `not reported` in `Read` when no facet gave a count. Do not call that file checked. This value
  alone is not a gap.
- A file with 0 lines read gets no finding. Never call it checked or inspected. An in-scope file with
  0 lines read is an approval-blocking gap by the rule in "Review coverage and limits", so name it in
  the coverage line. A deliberate exclusion stays an exclusion and does not block.

## Markdown report layout

```markdown
## PR Review: <target>  ·  tier: <light|standard|deep>  ·  **<VERDICT>**
Head: <full commit SHA of the reviewed revision>

<one-paragraph summary: what the change does, main files, overall read>

_coverage: <inspected scope · gaps and the next check, or "complete">_

### 📋 Acceptance coverage (N)          # only when intent supplies criteria; table above

### 🚫 Blockers (N)
- **<file>:<line>**: <title>
  <rootIssue> -> <consequence>. <benefit>.
  ```suggestion
  <improvedCode>          # only if present
  ```

### 🔧 Should-fix (N)
- **<file>:<line>**: <title>. <rootIssue> -> <consequence>.

### 💡 Suggestions / nits (N)        # omit section if suppressed
- **<file>:<line>**: <title>.

### ❓ Questions (N)                  # low-confidence items needing author input
- **<file>:<line>**: <question>

### 🧭 Re-entry notes (N)             # context for the next person; not graded, never affects verdict
- **<file>:<line>**: <invariant / non-obvious coupling / gotcha / follow-up TODO>

### ✅ What's working well
- <brief, genuine positives, kept short>

### 📖 Lines read (N files)          # table above
| File | Read | In file |
|---|---|---|
| <path> | <count> | <count> |

_review-focus: <none | facet list and/or focus-note summary; focus is priority context only, not a filter>_
```

Rules:
- Order sections by severity. Within a section, sort by severity then file.
- If clean and the requested review scope is complete: render `**APPROVE**` with
  "No issues found in the changed lines." and skip empty sections. Keep the "Lines read" table.
- Lead the summary with *what the change does*, then the overall read. Put context before criticism.
- Keep "What's working well" short and real. Do not pad.
- With `--benchmark`, append the token-usage footer from `benchmarking.md`. Never post that footer.
- Save the report to `.atb-work/pr-review/<slug>.md` when the user names no path. Use the slug of the
  materials folder (`targets-and-diff.md` -> "Acquire intent"). The folder
  and the ignore file follow `shared/contracts/references/execution.md` (Durable report location).
  Print the saved path in the result.

## Audit footers

Add each footer line only when its source changed the run.

Previously-rejected tag. Render a finding that the rejection memory matched (`rejection-memory.md`)
with its tag inline. It is already downranked one bucket:

```markdown
- **<file>:<line>**: <title>  ⟲ previously rejected (2×, last 2026-05-30)
_memory: 2 findings downranked (previously rejected) · store: .git/pr-review-rejections.jsonl_
```

Candidate ledger. Add this line at standard and deep tier when the line check, the critic, or the
judges dropped or merged any candidate (`dropped-recheck.md`). Each dropped candidate needs its
counter-evidence in the working record. Give the number of drops that were outside the diff. If the
recheck did not run, write `recheck: not run`. Do not write it when all drops came from the line check:

```markdown
_candidates: 14 raised · 9 kept · 3 merged · 2 dropped, 1 outside the diff (1 restored by recheck, 1 restored by audit)_
```

At deep tier, the counts are final after the drop audit (`deep-tier.md` section 4). A restored
candidate is a kept finding. The parentheses show how many restores came from each step, and they
are a subset of the kept count. The example above has 2 restores.

Drop audit. Add this block at deep tier when the audit in `deep-tier.md` section 4 examined at least
one candidate. If no candidate was audited, omit the block. If the audit failed, write
`drop audit: not run` in the coverage line. Otherwise, list each audited candidate on one line.
Record the outcome and its evidence. For a suppression, name the matching repo-config rule.
For a merge, name the kept target and the evidence that the findings match.

```markdown
_drop audit: 4 audited · 3 upheld · 1 restored_
- **<file>:<line>**: <title>. Upheld: <counter-evidence with file:line>.
- **<file>:<line>**: <title>. Restored: <why the counter-evidence failed>.
```

Repo config. Add this line when `.pr-review.md` (`repo-config.md`) forced facets, matched a risk area, re-rated, or suppressed findings.
Name the file that the config came from. When the risk-area list came from another file, name that file in the risk-area segment, for example `risk areas (AGENTS.md): Data export`:

```markdown
_repo-config: .pr-review.md · forced: performance, security · risk areas: Data export · 1 re-rated (hot-path -> blocker) · 2 suppressed (do-not-flag)_
```

Leave out each segment that has nothing to report, for example `_repo-config: .pr-review.md · risk areas: Data export_`.

## No-config nudge

When the target repo has **no** `.pr-review.md` *and* this run hit a situation the config exists to
solve, add exactly one footer line pointing at the generator. Qualifying situations (any one):

- the rejection memory downranked a finding: recurring noise a `## Do not flag` entry settles.
- a finding needed severity debate or matched a class visible in the repo's revert/hotfix history:
  a `## Severity overrides` pin.
- the user forced `--tier=light` on production logic: a `## Minimum tier` floor.
- a facet had to guess domain or scale assumptions to grade a finding: a `## Context` paragraph.

```markdown
_no .pr-review.md in this repo. These priorities could be pinned; draft one with /pr-review-init (config-init.md; starter: templates/pr-review.md)_
```

One line, at most once per run, never on a clean quiet review. An unconditional nudge is exactly
the recurring noise this tool teaches repos to suppress.

## Inline-comment mode (`--comment`)

Print this report locally as the source of truth. Then post through `posting.md`.
