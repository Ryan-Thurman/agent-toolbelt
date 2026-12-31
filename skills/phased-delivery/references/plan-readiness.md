# Plan readiness

Start from the source outcome and acceptance criteria.
Assess whether planned work covers them without adding product scope.

| Check | Required evidence |
| --- | --- |
| Coverage | Each requirement maps to implementation work and an observable verification method. |
| Decisions | The plan preserves agreed choices and exclusions, and each ticket's closed rule and acceptable mistake. Delegated technical choices remain explicit. |
| Dependencies | Prerequisites are available or unresolved. Dependency order has no cycles or hidden cross-ticket work. |
| Integration | Components connect through specified interfaces. Tests cover the complete behavior where feasible. |
| Unit tests | Source criteria map to observable interfaces, important branches, boundaries, and error cases. Test commands and material gaps are identified. |
| Acceptance scenarios | When the source has Given/When/Then criteria, each criterion maps to a phase scenario or a named unit test. |
| Test levels | Each boundary that the work crosses has a planned test at that boundary, or `Not covered` with a reason. See `shared/contracts/references/test-levels.md`. |
| Negative cases | Each family in `shared/contracts/references/negative-testing.md` that applies has a planned case, or `Not applicable` with a reason. |
| Reliability | Work that adds a trigger in `shared/contracts/references/reliability-checklist.md` answers its story tier. Failure scenarios map to tests. |
| Execution | Steps identify important files, owners, interfaces, source constraints, and checkable results. |
| Scope | Each supplied ticket retains its approved phase and PR boundary. A group of tickets in one phase meets the group rule in the skill, and the owner of the plan approved it by name. In a draft plan, the group can still wait for that approval. |
| Reasoning ladder | The plan has a "Reasoning ladder" section for its level, as `reasoning-ladder.md` defines. It has one line for each rung of that level, and `n/a: reason` for each other rung. It names the invariant and, at Standard and Deep, the downstream implications. At Deep it also names the blind-spot answer and the cold-user simulation. |
| Right size | Each service, store, queue, job, abstraction, or rollout phase that the plan adds has a ground from `shared/contracts/references/right-sizing.md`. Deferred parts have a trigger. |

Return one result with evidence and material gaps:

| Result | Use when |
| --- | --- |
| `Ready` | Every row passes, and no warning row has an open gap. |
| `Ready with warnings` | Every row except the warning rows passes. A warning row has an open gap. List each open warning with its owner. |
| `Needs revision` | A required row fails, or the Decisions row conflicts with the Right size row. |
| `Not verified` | The plan or its evidence cannot be read, or a required check did not run. |

Do not report Ready when required scope or evidence remains unresolved.
Report gaps in the Acceptance scenarios, Test levels, Negative cases, Reliability, and Right size rows as warnings.
They do not change the result unless the project instructions make them a gate.
The Decisions row wins over the Right size row. Right size never removes a part that the plan keeps as an agreed decision.
When the two rows conflict, report `Needs revision` and name the owner who decides.
Record an unanswered owner question as `Decision needed`. Use a default only when this file or the skill names it, and label it as the default.
This assessment does not grant plan approval or authorize implementation.

During authorized planning, correct technical gaps within existing scope and recheck the affected requirements.
Apply `shared/contracts/references/review-loop.md` to the revision loop. A round is clean when the review finds nothing new. Two clean rounds in a row mean the plan converged. Run at most 5 rounds, then report the open findings and stop.
Stop early and report the structural choice when a revision causes a new finding at the same part of the plan twice.
Plan review changes nothing. To get the revised plan, run the planning step (`/dev-plan`, or step 1 of the delivery loop) with this readiness report as input. Only that step runs the revision rounds.

Run the review with a fresh reviewer: a sub-agent that gets the plan, the source requirements, and a reading list, and no history of the author. A review in the same context as the author is not a plan review.
If the reviewer fails or returns nothing that you can parse, the review did not run. Retry once. If it still fails, report `Not verified`. Never report zero findings.
Use a self-review only when the host has no sub-agent tool or the user does not authorize delegation. Label it `Self-review: not independent` and report `Ready` only when you name that limit.
