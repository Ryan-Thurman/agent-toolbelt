# Review checklist

Run the loop through each row. One hit means the design must change.

| # | Failure | Question | Fix |
|---|---|---|---|
| 1 | The goal is a vague aim, so the loop spins and burns cost. | Can a machine decide the exit condition? Or is it "manage it well"? | Write a goal that a check decides (`goal-contract.md`). |
| 2 | The check is "see if it looks fine", so the agent says it is fine and stops. | Is the judge the agent that did the work? Does the check use fixed rules? | Use an independent judge, an outside reference, and exit codes. |
| 3 | The only gate is "tests pass", so the agent deletes the tests. | Does the goal list what the loop must not do? | Add boundaries next to the done check. |
| 4 | The design expects the agent to ask a question during the run. It does not ask. It finishes the wrong answer. | Does any step need a clarification at run time? | Settle every question before the loop starts. Leave unclear cases for a person. |
| 5 | The docs and memory that the loop reads are large or stale, so each round adds errors faster. | Are the docs fresh? Who keeps them current? | Trim them and add a regular check for stale content. |

## Red lines

A loop that breaks one of these must not run without a person.

- **A person keeps the judgment.** A person accepts the result and marks work as done. The loop does not accept its own work.
- **Responsibility stays with a person.** Do not give the loop the right to do what you cannot undo or afford to get wrong: merge a change, publish, move money.
- **Self-changing loops need stricter review.** A loop that rewrites its own rules needs a person to approve each rewrite before it takes effect. A review after the fact is too late.

## Worked example: a nightly loop that fixes failing tests

- Weak goal: "All tests pass." The agent can win by deleting a failing test (failure 3).
- Better goal: tests pass, no test file is deleted or weakened, coverage does not drop, and a change list exists.
- Type and cap: goal-driven, three retries.
- Skeleton: plan, build, judge. The judge is the CI run, not the agent that fixes (failure 2).
- Unclear fixes: the loop leaves them for a person. It does not guess at night (failure 4).
- Red line: the loop opens a pull request. It does not merge. A person merges.

Four added constraints separate a morning with a deleted test suite from a morning with a clean pull request.
