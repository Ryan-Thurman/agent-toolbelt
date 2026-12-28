# Measurement rules

These rules keep the loop honest. A loop can improve its number and still fail the user's goal.
Read this file in setup, before you write `plan.md`, and again before you report the result.

## Before the baseline

Write these in `plan.md`. Do not measure the baseline until each one has a value.

- **The user outcome.** Name the task that the user wants to improve, in their words.
- **Why the metric shows the outcome.** One sentence. If the metric is a proxy (a number that moves with the outcome but is not the outcome), say so.
  A gain on a proxy alone does not prove that the user task improved.
- **Hard constraints.** The checks that must pass for each kept change, for example tests, output equality, a size limit, or a correctness count.
  A hard constraint is pass or fail. Do not mix it into the metric as a weight.
- **Guard metrics.** Name each number that must not get worse. A guard is a hard constraint with a number.
  `baseline` measures the noise band of the metric and of each guard from at least 3 runs of unchanged code.
  The baseline stores the median without display rounding. `measure` prints the full precision of the
  parsed numeric median on its first line, followed by each guard as `NAME=VALUE`.
  Each stored band has a numeric `band` for compatibility and a decimal string `bandExact` for decisions.
  Comparisons use the exact spread of the parsed values. For older logs, the helper recovers that spread from the stored samples when available.
- **Expected results.** If the metric compares output with expected output, the expected output must come from a source other than the code under test.
  Do not copy expected results from a candidate run.
- **The budget.** The stop condition, and also the most time or money that the loop can spend.
- **A target.** If the user asks for an unrealistic target, such as "20x faster", keep the target and keep the stop condition. Report the gap at the end.

If a threshold or a tradeoff is missing, propose a value and ask the user. When no person can answer, use the proposed value, and mark it as an assumption in `plan.md`.

## Freeze the measure

The metric command, the input set, the expected results, and the checks stay the same for the whole session.
If you find that the measure is wrong, stop the loop. Record the evidence in `plan.md` and ask the user.
A new measure starts a new comparison: measure the baseline and the best kept change again with the new measure, and keep the old log.
Improve the code. Do not lower the standard to get a better number.

## Count every run

- A crash, a timeout, and a retry stay in the log with their status. Do not drop them from the count.
- If a number covers successful runs only, report the failure count beside it.
- For a quality score that a person or a model judges, the loop's own score is not acceptance.
  Compare with accepted examples, or have a person check the result.

## Compare with the best kept change

`evaluate` compares each candidate with the best kept value in the log, not with the last round. Do not keep a change that only beats the round before it.
A gain must be larger than the noise band. Each guard compares with its baseline value, not with the last kept change.
Pass the first line from `measure` unchanged to `evaluate --metric` and `log --metric`, and pass each guard line to `evaluate --guard`.
Do not round these values: rounding can turn a gain inside or equal to the band into a false keep, including in later comparisons with the best kept value.
When a round changes more than one thing, you cannot tell which change moved the number. Split it into separate rounds.

## Held-back cases

When the metric uses a set of inputs, keep some inputs out of the loop if you can. Use them only once, after the loop ends.
After you tune on a held-back case, it is no longer held back. Say so in the result.
If no held-back cases exist, say in the result that the gain is shown only on the tuning inputs.

## Stop early

Stop the loop before the stop condition when one of these occurs:

- The requested target is met.
- The last gains are within noise, and the ideas in `ideas.md` are of the same kind.
- A hard constraint fails, and no idea in scope can fix it.
- The time or money budget is spent.

## Before you report

1. Measure the baseline commit and the best kept commit again, with the same command and runs. Make sure that the gain repeats.
2. Run the held-back cases on both commits, if they exist.
3. Write "best measured change", not "optimal", unless the loop tried every option.

Report these separately in the result:

- The metric gain on the tuning inputs.
- The result on the held-back cases, or "no held-back cases".
- The hard-constraint result for the best kept change.
- The proxy statement from `plan.md`, when the metric is a proxy.
