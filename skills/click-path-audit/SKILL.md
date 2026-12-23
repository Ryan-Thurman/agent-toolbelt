---
name: click-path-audit
description: Trace each button and form handler through its state changes to find handlers that undo each other or leave a wrong state. Use when a button does nothing but the code looks right. Not for API bugs (use bug-to-fix) or browser test runs (use webapp-testing).
---

# Click-path audit

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`. Write the full path in each command.

Read the code of a UI touchpoint and find out whether the final state matches its label.
A handler can call functions that each work, and the sequence can still cancel itself.
A wiring check, a crash check, and a type check do not find this.
This skill reads code only. It is a detect-only audit unless the user asks for fixes.

Use a neighbor skill for work that this skill does not own:

- `bug-to-fix` reproduces and fixes a reported defect. Use it when the cause is not a handler sequence.
- `webapp-testing` runs the flow in a browser. Use it to confirm a finding or when a check needs runtime proof.
- `use-effect-killer` audits `useEffect` calls. This skill only checks an effect that resets state that a handler sets.

## Steps

1. **Set the scope.** Name the page, the component folder, or the changed store actions.
   For a changed store action, scope to all callers of that action.
   List the touchpoints: each click, submit, toggle, and change handler in scope.
   For a large scope, split by page and write the store map (step 2) first, because every part needs it.
2. **Map the state stores.** For each store or shared context in scope, list each action with the fields it sets
   and the fields it resets. Mark each reset of a field that the action does not own as a `dangerous reset`.
   Read `references/trace-patterns.md` for the map format.
3. **Trace each touchpoint.** Read the handler. List each call in order. For each call, record the state it reads,
   the state it writes, and the state it resets. Include async calls and effects that watch the written state.
4. **Check the six patterns.** Read `references/trace-patterns.md`. Check each touchpoint for sequential undo,
   async race, stale closure, missing transition, dead path, and effect interference.
5. **Compare the final state to the label.** Write what the user expects from the label.
   Write the state after the handler and its effects settle. A mismatch is a finding.
6. **Report.** Use the finding format in `references/trace-patterns.md`.
   List each touchpoint that you traced, including those without a finding.
   Rate each finding: `High` when a primary action does nothing or corrupts data, `Medium` when the user can work around it,
   `Low` when the effect is cosmetic.

## Rules

- Read the real code of each called function. Do not infer a reset from a function name.
- Mark a finding `Suspected` when the trace depends on runtime order that you did not run.
  Mark it `Confirmed` only with a test or a browser run.
- Do not trace a touchpoint outside the scope. List it as `Not traced`.
- Name the regression test that each confirmed bug needs. Do not write the test unless the user asks.

## Done when

- The store map exists for each store in scope.
- Each touchpoint has a trace and a verdict, or is listed as `Not traced` with a reason.
- Each finding has the file and line, the pattern, the trace, the expected state, the actual state, and a fix.
