---
name: loop-design-check
description: Decide whether a task needs an autonomous agent loop, then design the loop or review one. Checks the goal, the judge, the stop rules, and the human gate. Use before you build a loop. Not for one-off tasks or metric tuning (use experiment-loop).
---

# loop-design-check

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`. Write the full path in each command.

An agent loop runs a task again and again without a person. A loop makes fast progress toward its goal.
It cannot ask if the goal is right. A person must own that question.
This skill decides if a loop is worth building, then makes the design safe. It does not wire the loop.

Neighbors:

- `experiment-loop` runs a bounded loop that tunes one metric. Use this skill first when the loop is new.
- `phase-gate` and `phased-delivery` split delivery work into phases with a person at each boundary.

## Steps

1. **Run the gate.** A loop needs all four conditions. If one is missing, do not build the loop. Say which one and stop.

   - The task repeats at least once a week.
   - A machine can check the result.
   - The token and time cost is acceptable.
   - The agent has tools that run the work and show the result.

   A repository with no tests, no reference data, and no lint check is not ready. A loop there makes its errors larger.
2. **Write the goal.** The goal must be a yes or no check that a machine can run.
   Read `references/goal-contract.md` and fill in all five parts: done check, boundaries, failure rule, layers, and a reference to outside fact.
   Test the goal. Give it to a person who does not know the domain. They must be able to run one command and say if the loop is done.
3. **Pick the loop type and the skeleton.** Read `references/loop-shapes.md`.
   Choose goal-driven, maintenance, or on-a-clock. Then choose a document-driven skeleton for upkeep work, or plan, build, and judge roles for new work.
4. **Add the stop rules.** Set a retry cap, a hard stop for time or cost, and an escalation to a person.
   Three failed rounds on the same step is the default cap. A loop with no stop rule repeats the same failure.
5. **Put the person at the gate.** The loop prepares the work. A person accepts it.
   The loop must not merge, publish, deploy, pay, or mark work as done. Ask every question before the loop starts, because a loop does not stop to ask.
6. **Review the design.** Read `references/review-checklist.md` and run all five failure checks, then the three red lines.
   One hit means the design goes back to step 2, 3, or 5.
7. **Start in three stages.** Run the loop once by hand. Then run it from a skill or a main agent that calls sub-agents.
   Add a schedule last. Do not skip a stage.

## Review mode

If the user gives an existing loop, start at step 1 for the gate, then run step 6 on the loop as it stands.
Report each hit with the part of the loop to change. Do not rewrite the loop unless the user asks.

## Done when

- The four-condition gate has a result, and a missing condition ends the work with a reason.
- The goal passes the one-command test, or the report says why it does not.
- The design names the judge, the retry cap, the hard stop, and the person who accepts the result.
- Each of the five failure checks and three red lines has a result.

## Reference map

- `references/goal-contract.md`: read in step 2.
- `references/loop-shapes.md`: read in step 3.
- `references/review-checklist.md`: read in step 6, and read its worked example when the user asks for one.
- `references/upstream-attribution.md`: source and license. No step loads it.
