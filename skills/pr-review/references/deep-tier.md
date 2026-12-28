# Deep-tier orchestration

Extends the standard fan-out (`fan-out.md`). Read that first: this only adds the deep upgrades. The
deep tier is the "reach for the thermo-nuclear bar" tier: maximum coverage + adversarial
verification. It costs about 8× a light review.

## 0. Setup and blast-radius map

- Run the standard setup in `fan-out.md` §0, including the frozen diff and the repo config.
- **Blast-radius map.** For each exported/public symbol the diff changes, grep importers and
  matching test files, and produce a short impact map (changed symbol -> who depends on it -> which tests
  cover it). Pass this to every facet so they reason about ripple effects, not just the hunk.

## 1. Select facets (deep = everything)

Run **all** facets: correctness, security, performance, tests, standards, and **maintainability via
`facets/maintainability-deep.md`** (thermo-nuclear bar). Add **spec-alignment**
(`facets/spec-alignment.md`) when supplied intent includes checkable acceptance criteria. Add **reliability**
(`facets/reliability.md`) when the change signal in `fan-out.md` applies, or when repo **Always run**
or `--focus` names it. For the facets that always run at deep, **Always run** is a no-op.
**Emphasis**/`--focus` still tell a facet to go deeper and lower its threshold.

## 2. Spawn facet sub-agents in parallel

As standard, and add the blast-radius map to each prompt.

## 3. Dual-judge verification (replaces the single critic)

After aggregate and dedup (`fan-out.md` §3), run the procedure in `dual-judge.md`. When the judges
**refute** a finding (false or no real consequence, not stale), record it in the rejection memory
(`rejection-memory.md`), as the standard critic does, but only after the recheck in section 3.5. Put this line in the brief of each judge, also the tiebreaker:
Say that you used an MCP server or tool only when your tool list holds it and you called it.

## 3.5. Recheck of dropped findings

Run `dropped-recheck.md` on the findings that the judges refuted (not stale) before you record any
rejection.

Without a sub-agent tool, use the self-review path in `fan-out.md`. The two judges then run in one
session and are not blind to each other. Label the report `Self-review: facets not independent`.

## 4. Drop audit (runs after fan-out.md §6)

Run this audit after `fan-out.md` §6 (repo-config overrides) and before `fan-out.md` §7 (rejection
memory). It runs on the audit set below, so the counts in the report are final after it.

**Audit set:** every candidate in the working record whose state is merged or dropped, minus the
judge refutes that section 3.5 already rechecked. Stale drops (the cited code changed) are not in
the set. The posting threshold only hides nits from the report, so it is not a drop.

Each candidate in the set falls under exactly one case:

- **Merged** (`fan-out.md` §3). Upheld when the duplicate and its target name the same file,
  overlapping lines, and the same root issue, and the target remains a kept finding.
  Resolve the target's audit outcome before you finalize the merge.
  If no kept target remains, evaluate the candidate against the applicable drop rule.
  Restore the candidate if that rule does not justify a drop.
- **Suppressed** by a `.pr-review.md` Do-not-flag rule (`repo-config.md`). Repo policy wins, so
  the judge does not need code counter-evidence. It checks only that the rule's text matches the
  finding. A matching rule stands. A rule that does not match restores the finding.
- **Out of scope** (the cited lines are not changed lines). This is a deliberate deep-tier
  exception to the changed-lines rule in `review-rubric.md`. The drop stands unless the judge
  names the changed line that makes the pre-existing path reachable or makes its effect worse.
  Then restore the finding and anchor it to that changed line. Cite the pre-existing code as evidence.
- **Downgraded to nothing**: a coordinator downgrade that removes the finding from the report.
  It needs code counter-evidence, as in the other cases.

Any drop that fits none of these cases is a coordinator defect, so restore it.

For the cases that need code counter-evidence, run the procedure in `dropped-recheck.md` on the
candidates. The judge gets each finding, its drop reason, and the recorded counter-evidence. A drop
stands only when the counter-evidence names a fact from the code, such as a guard at `file:line`, a
test at `file:line` that covers the case, a caller check that makes the path unreachable, or a diff
hunk that leaves the code unchanged and the behavior unreachable. The judge also applies these rules:

- A pre-existing bug stays a finding when the diff makes its path reachable or makes its effect
  worse. The judge names the changed line that does this, for example a new caller, a wider input,
  or a removed guard.
- "Not reproduced" is valid only when the record shows the attempted reproduction and why that
  attempt is conclusive. Otherwise the judge restores the finding.

Without a sub-agent tool, run the same steps as the self-review path in `dropped-recheck.md` and
`fan-out.md`, in a separate pass, and name the limit in the coverage line.

Outcomes:

- **Upheld:** the drop or merge stands. Only an upheld drop that the judge refuted as false or
  without consequence follows the rejection-memory write rule in `dropped-recheck.md`.
- **Restored:** the finding returns to the final list. Its bucket and severity come from the code
  evidence and can be lower than the first grade. Keep it as a question if the judge finds
  insufficient evidence. Apply any repo-config severity override to the restored finding.

If the audit fails or returns output that you cannot use, record a required review gap.
Keep the working record and report `drop audit: not run` in the coverage line (`output-format.md`).

## 5. Remaining steps

Run `fan-out.md` §6, then section 4 of this file. Write re-entry notes (§5) from the audited set.
Then run `fan-out.md` §7–8 and apply its failure rules. With `--benchmark`, the token footer includes facet, dual-judge, tiebreaker,
and audit tokens.
