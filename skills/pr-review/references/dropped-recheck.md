# Dropped-findings recheck (standard and deep tiers)

The critic and the dual-judge test the findings that survive. This step tests the findings that do not
survive. A finding that verification wrongly drops is lost, because the rejection memory only
downranks later runs. The step is adapted from the judge prompt of
[block/review](https://github.com/block/review) (Apache-2.0).

Light tier does not run this step. It has no candidate list to account for.

## Accounting rule

Every candidate finding ends in exactly one state:

- **kept**: it is a final finding.
- **merged**: it duplicates a named final finding. Record the target finding.
- **dropped**: it is not a finding. Record the counter-evidence.

Counter-evidence is a fact from the code that disproves the claim. Valid examples: the cited line
is outside the diff, a guard or caller check on a named line makes the path unreachable, or the test
at a named line covers the case. These are not counter-evidence:

- "pre-existing pattern" or "the codebase already does this"
- "not reproduced" or "could not confirm"
- "low confidence"
- "another facet did not report it"

A drop that has only these reasons returns to the final list as a **question** until the recheck
rules on it.

## When to run

Run after verification, when at least one candidate was dropped as false or no real
consequence. A stale drop (the cited code changed) is not rechecked. If nothing was dropped, skip
the step.

- **Standard:** run it once, after the critic (`fan-out.md` section 4).
- **Deep:** run it once after the dual-judge (`dual-judge.md`). The candidates are the findings that
  both judges refuted, and the findings that the tiebreaker refuted. At deep tier, the same
  procedure also runs for the drop audit in `deep-tier.md` section 4, which covers the other merged
  and dropped candidates.

## Procedure

1. Spawn one judge sub-agent with read-only tools. Give it only the dropped candidates. For each one
   give the finding, the drop reason, and the evidence that the dropper recorded. Put this line in its brief:
   Say that you used an MCP server or tool only when your tool list holds it and you called it.
2. The judge opens the cited `file:line` and the code around it. It does not trust the drop reason.
   It treats each reason in the list above as a claim with no support until it finds a concrete
   fact in the code.
3. The judge returns one decision per candidate:
   - `UPHOLD`: the counter-evidence holds. State the fact that the judge checked.
   - `RESTORE`: the counter-evidence is missing or wrong. Give the code evidence for the finding.
     The finding returns to the final list with its original bucket and severity, then follows
     the calibration and threshold rules as usual.
   - `QUESTION`: the facts are not enough to rule. Name the missing fact. The finding returns as a
     question.
4. Bias: restore on a doubt that has code evidence. Uphold when the dropper cited a concrete fact
   that the judge confirmed. Do not restore on suspicion alone.

Without a sub-agent tool, run the same steps yourself in a separate pass and name the limit in the
coverage line, as the self-review path in `fan-out.md` does.

## After the recheck

- Write a rejection-memory entry (`rejection-memory.md`) only for a drop that the recheck upheld
  with counter-evidence. Never write one for a restored finding.
- Add the candidate ledger line (`output-format.md`, audit footers) to the report.
- If the recheck failed or returned nothing parseable, the drops stand, but the coverage line must
  say `dropped-findings recheck: not run`. Do not report it as a clean recheck.
