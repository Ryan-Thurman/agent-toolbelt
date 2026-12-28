---
name: experiment-loop
description: Run a bounded experiment loop that tunes one metric on its own branch. Each round changes, measures with a fixed command, and keeps or reverts the change, with a log. Use for speed, size, or score tuning. Not for bug fixes or refactors.
---

# experiment-loop

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`. Write the full path in each command.

Improve one measurable number by trial. Each round is one hypothesis, one change, one measurement, and one decision.
If the `loop-design-check` skill is installed, use it before you build a new agent loop of any kind. It decides if the loop is worth building and checks its goal and stop rules.
The loop runs on its own branch in a clean working tree. It never touches `main` or any other protected branch.

## Safety rules

- Run `scripts/experiment_loop.py preflight` before anything else. It refuses a protected branch (`main`, `master`, the default branch, `release/*`),
  a branch that does not start with `experiment/`, a detached HEAD, and a tree with uncommitted changes.
  If it refuses, stop and tell the user why. Do not work around it.
  For an isolated checkout, use the `worktree` skill if it is installed, or `git worktree add -b experiment/<goal> <path>`.
- Change only the files that the plan lists as in scope. The metric command and its checks are off limits. A loop that edits its own measure is invalid.
- Do not push, merge, rebase, or open a PR unless the user asks after the loop ends.
- Revert only with `scripts/experiment_loop.py revert --to <sha>`. It refuses a commit outside the session and a branch other than the session branch.
  Do not use `git reset --hard` or `git clean` by hand.
- The loop needs a stop condition before it starts. If the user gives none, use 20 experiments.

## Setup

1. **Gather the plan.** Read `references/measurement-rules.md` first. Ask for what the context does not give: the goal, the metric command, the metric name, its direction (lower or higher), the files in scope, the files off limits,
   hard constraints (tests pass, no new dependency), the guard metrics (numbers that must not get worse, each with a direction), and the stop condition (experiment count, time, or target value).
   The metric command prints a line `METRIC <name>=<number>`. If none exists, write a small script that does, and have the user approve it. Then it is off limits.
   The command also prints one `METRIC` line for each guard metric.
   For a noisy command that runs in under five seconds, plan 3 to 5 runs for each measurement. The helper takes the median.
2. **Create the branch** `experiment/<goal>` from the current clean commit, then run `preflight`.
3. **Write the session files** in `.atb-work/experiments/<slug>/`. Ensure `.atb-work/` has a `.gitignore` that contains `*`, so the files survive a revert and stay out of the diff.
   - `plan.md`: goal, metric command, metric name and direction, files in scope, off limits, constraints, guard metrics, stop condition, and a "What has been tried" section.
   - `ideas.md`: hypotheses that you have not tried.
   Then run `scripts/experiment_loop.py init --log .atb-work/experiments/<slug>/log.jsonl --name <slug> --metric-name <name> --direction <lower|higher>`.
   Add `--guard <name>:<lower|higher>` for each guard metric. Add `--max-failures <n>` to change the limit of 5 failures in a row.
4. **Measure the baseline** with `scripts/experiment_loop.py baseline --log <log> [--runs N] -- <metric command>`, before you change any code.
   It runs the command 5 times by default, and 3 times or more. It records the noise band (the largest value minus the smallest one) and writes the baseline row.
   Primary and guard bands retain the exact decimal spread of the parsed values, so float rounding cannot change a boundary decision.
   Do not log the baseline again.

## One round

1. Read `plan.md` and `ideas.md`. Pick one hypothesis. Save `BASE=$(git rev-parse HEAD)`.
2. Make the smallest change that tests it. Edit only files in scope.
3. Run `scripts/experiment_loop.py measure --metric-name <name> [--guard <name>] [--runs N] -- <metric command>`, with `--guard` for each guard metric. A crash or a timeout is status `crash`.
   The first output line is the numeric median at full precision. Pass it unchanged to `evaluate --metric` and `log --metric` so rounding cannot change a noise-band decision.
4. If a checks command exists and the measurement succeeded, run it. A failure is status `checks_failed`.
5. Run `evaluate --log <log> --metric <value> [--guard <name>=<value>]`, with each guard line that `measure` printed. Follow its `keep` or `discard`.
   It keeps only a gain larger than the noise band with no guard worse than its own band. The confidence score is information only.
   Keep a change that leaves the metric equal and removes code.
6. On keep: commit the change, then `log --status keep --commit <sha>`.
   On discard, crash, or checks failure: `log` the result with a `--note` JSON that holds the hypothesis and why it failed, then `revert --to $BASE`.
7. Every few rounds, update "What has been tried" in `plan.md`. Do not repeat a dead end. If the same idea keeps failing, try a different kind of change.

## Stop and finish

Stop when the stop condition is met, when `log` prints `STOP` or `status` shows `"stop": true`, when the user interrupts, or when your context runs low.
Before you stop for context, update `plan.md` and commit nothing that is not a kept change.
To resume, read `plan.md`, run `status`, and read `git log --oneline` on the branch.

Before you report, follow "Before you report" in `references/measurement-rules.md`.
At the end, run `status` and show the user the result as a table: baseline, best kept value, change in percent, confidence, and the kept changes with their commits.
Leave the branch as it is. Offer to group the kept changes into separate branches or to open a PR. Do not do either without a request.

## Completion

`preflight` passed at the start and the branch is not protected.
The log has a baseline and one row for each round, and each row has a status.
Every kept change is a commit on the experiment branch, and the tree is clean.
The reply gives the result table, the confidence score, and the branch name. It says that nothing was pushed or merged.

## Reference map

- `scripts/experiment_loop.py`: the branch guard, the metric runner, the keep or discard decision, the log, and the revert. Run it with `--help`.
- `references/measurement-rules.md`: read in setup and before you report: the user outcome and proxy, hard constraints,
  a frozen measure, failures in the count, held-back cases, early stop, and the final check.
- `references/upstream-attribution.md`: source and license. No step loads it.
