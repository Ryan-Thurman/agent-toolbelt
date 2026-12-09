# Goal contract

A loop compares its result to the goal after each round. The comparison only works when a machine can answer yes or no.

## Bad and good goals

- Bad: "Make the code better." A machine cannot judge it. The loop never passes, or it passes at random.
- Good: "All unit tests pass, no test file is deleted or weakened, coverage does not drop, and a change list exists."
  One command set decides it.

## The five parts

1. **Done check.** A command or script that exits with a clear result. It does not use a person's opinion.
2. **Boundaries.** What the loop must not do. Write them next to the done check.
   A goal with a done check only invites the loop to reach it by any means, such as deleting a failing test.
3. **Failure rule.** A retry cap and an escalation to a person when the cap is reached.
4. **Layers.** Split a large goal into smaller goals that each have their own done check.
5. **Outside fact.** Prefer a check against a source the loop cannot change: a reference sample, an upstream total, a ledger tie-out.
   "All tests pass" can be gamed with weaker asserts, fake mocks, or swallowed errors. "The difference from the reference is under 0.01" is harder to game.

## Test

Give the goal to a person who does not know the domain.
If they cannot run one command and say if the loop is done, the goal is not ready.
