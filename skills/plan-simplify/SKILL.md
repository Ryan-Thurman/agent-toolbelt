---
name: plan-simplify
description: Simplify a plan, design, or workflow so that each moving part serves a requirement, an observed failure, or a constraint. Cut or defer the rest with a trigger. Use before you build. Not for code cleanup (use simplify-code) or plan coverage review (use /plan-review).
---

# plan-simplify

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`. Write the full path in each command.

Reduce a plan to the smallest design that meets the current requirements.
The rule is in `shared/contracts/references/right-sizing.md`. Read it first.
This skill applies that rule to one supplied plan and returns a revised plan.

## Mutation policy

Default: return the revised plan in the reply. Do not edit the plan file unless the user asks.
Never remove a safeguard that `right-sizing.md` lists, even if its part has no other ground.

## Steps

1. **Find the contract.** Read the plan and its source requirements. List the outcome, the acceptance criteria,
   the constraints, and the failures that someone observed. If the plan has no requirements, stop and ask for them.
   Name this gap. Do not guess requirements from the plan itself.
2. **List the moving parts.** Include services, processes, state stores, queues, scheduled jobs, secrets,
   abstractions, rollout phases, and operating procedures. Use the level of detail that the plan uses.
3. **Link each part to one ground.** A ground is a current requirement, an observed failure with its record,
   or a constraint (security, correctness, durability, compatibility, operations).
   A possible future need is not a ground.
4. **Decide for each part without a ground.** Remove it, merge it into a part that has a ground, or defer it.
   Prefer fewer ownership boundaries, state transitions, failure modes, and coordination paths.
5. **Name a trigger for each deferred part.** Use a measurable trigger. When the source gives no number,
   write `Decision needed` with an owner. Do not invent a threshold.
6. **Check the safeguards.** Trust and permission boundaries, correctness and durability guarantees, recovery paths
   for destructive actions, acceptance criteria, and compatibility must all survive. Restore any that the cut removed.
7. **Write the result** in the form that the Report section gives.

If the plan is already the right size, say so and give the ground of each part.
Do not cut a part to show that the pass did something.

## Report

Give the revised plan first, in the same form as the original.
Then give one table. Keep it shorter than the revised plan.

| Part | Ground | Result | Trigger to add it |
| --- | --- | --- | --- |

`Result` is `kept`, `removed`, `merged into <part>`, or `deferred`.
`Trigger to add it` is empty unless the part is deferred.
For a phased-delivery plan, put deferred parts in the plan's Deferred parts table.
After the table, list the safeguards that you kept in one line each.

## Completion

Every part of the original plan appears in the table with a ground or a result.
Every deferred part has a trigger or `Decision needed` with an owner.
The revised plan keeps every safeguard and acceptance criterion of the original.
The reply says that the plan file is unchanged, or names the file that you edited at the user's request.

## Reference map

- `shared/contracts/references/right-sizing.md`: the grounds, the safeguards, and the trigger rule.
- `references/upstream-attribution.md`: source. No step loads it.
