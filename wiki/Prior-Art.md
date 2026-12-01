# Prior art

This page lists public projects that informed changes to the Toolbelt, the verdict for each, and the pull request that applies the idea. All sources are public. The Toolbelt borrows ideas and short prompt phrases. It does not vendor code.

| Project | License | Verdict | What the Toolbelt takes | Applied in |
|---|---|---|---|---|
| [block/review](https://github.com/block/review) | Apache-2.0 | Learn | A recheck of dropped findings, and an accounting rule for every candidate | `pr-review` dropped-findings pass |
| [google/elephant-goldfish-model](https://github.com/google/elephant-goldfish-model) | Apache-2.0 | Learn | Loop convergence rules, and a mandatory fresh-context plan reviewer | `plan-review` and `pr-improve` convergence |
| [Factory-AI/factory](https://github.com/Factory-AI/factory) | No license file | Ideas only | Read review config from the default branch, never from the PR | `pr-review` config source |
| [Factory-AI/eslint-plugin](https://github.com/Factory-AI/eslint-plugin) | MIT | Learn | Turn a recurring review finding into a lint rule with a short per-rule README | `style-guide-init` and `pr-review-init` |

## block/review

The project runs three reviewers, a coordinator, and a judge. The judge looks only at the findings that the coordinator dropped. It distrusts reasons such as "pre-existing pattern" and "not reproduced".

Takeaways:

- A dropped finding is lost today, because the critic checks only kept findings. A second look at the drops closes that gap.
- Every candidate must end as kept, merged into a named finding, or dropped with counter-evidence. "Not reproduced" is not counter-evidence.
- Not taken: per-pass model routing, and the rule to report existing defects in touched code. That rule conflicts with the review-only-changed-lines rule of `pr-review`.
- Watch: its benchmark can give `pr-review` a known-bug test set. This needs a model key and a wrapper, so it is not planned.

## google/elephant-goldfish-model

The project keeps one agent with the full context and sends reviewers with no history and a reading list. Its review loop has exact stop rules.

Takeaways:

- A round is clean when it has no new findings. Two clean rounds in a row mean the loop converged. The loop stops after five rounds.
- Churn is a new finding at the scope of a fix that the loop just applied.
- A reviewer that failed or returned nothing parseable counts as "not run". It never counts as zero findings.
- A review in the same context as the author is not a fresh-context review. Plan review must use a fresh reviewer.
- Not taken: the brainstorm and draft skills, because `shape-up`, `system-design`, and `dev-intake` already cover that work.
- Open idea: a skill that compares a design document with the code that it names.

## Factory-AI/factory

This repository holds the documentation of a closed product, so the Toolbelt takes ideas only. One idea is useful. The review configuration comes from the default branch, so a pull request cannot loosen its own review rules.

## Factory-AI/eslint-plugin

The plugin is a set of lint rules that steer coding agents. The authors say to copy the ideas and not the package.

Takeaways:

- A review finding that keeps recurring is a candidate for a mechanical check. A check is cheaper and more reliable than one more line of review guidance.
- Each rule gets a short README with rationale, incorrect code, and correct code. An agent can read it as a specification.
- The rules themselves are house style and are not taken.
