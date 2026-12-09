# Loop shapes

## Loop type

| Task | Type | How it stops |
|---|---|---|
| A clear done check exists, such as "write until the tests pass". | Goal-driven | It stops when the check passes. |
| No end exists. The loop keeps a state healthy, such as a daily health check. | Maintenance | It does not stop. It acts only when the state changes, so small noise does not trigger work. |
| The loop samples on a clock and ends on a condition, such as "watch a PR until CI is green". | Maintenance with an exit | It stops when the exit condition holds. |
| The work must happen at a set time. | Any type, run by a scheduler | The scheduler starts each run. |

## Skeleton for upkeep work: document-driven

The loop reads a document on a timer and acts only when the document changed.
The document holds the task queue, the state, and the place where a person gives input.

- The person writes the problem column. The loop writes the result column. State moves forward and never back.
- The exit code of a check is final. If the script fails, the script wins over the agent's opinion.
- State stops at "waiting for verification". Only a person marks a task as done.

## Skeleton for new work: plan, build, judge

| Role | Job | Rule |
|---|---|---|
| Plan | Split the goal into a spec and acceptance checks. | Each check must run as a script. |
| Build | Write the work to the spec. | It must not change the acceptance checks. |
| Judge | Run the checks on its own. On a pass, stop. On a fail, return the reason to Build. | It must be independent and deterministic. |

Rules for the judge:

1. The judge is not the agent that built the work. An agent that grades its own work gives itself a pass.
2. The judge uses fixed rules: tests, a diff against a reference, a type check. "It looks right" is not a rule.
3. Build cannot edit the acceptance checks to make them pass.

After three failed rounds, escalate to a person.

## Damping

A loop with feedback and no damping repeats a failure forever. Damping is a retry cap, a hard stop, and a person who makes the last decision.
