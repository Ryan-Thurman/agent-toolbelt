# Apply discipline

How to apply simplifications safely. Load this before editing (the `/simplify-code` apply step).
`/code-smell` never reaches here. It stops at the report.

## Selection

- Pre-select `safe` items. Leave `confirm` and `review` items unselected.
- Apply only after the user confirms the selection. Never silently rewrite during the report.

## Behavior-preserving mandate

- Preserve output, errors, side-effects, and ordering.
- **All existing tests must still pass without modification**, except for recorded, unchanged baseline
  failures allowed by `shared/contracts/references/test-count-check.md`. New failures block completion;
  list existing failures in the report. If applying a change requires editing a test to stay green,
  you changed behavior. Revert it.
  The valid reasons in `shared/contracts/references/test-count-check.md` explain a missing test.
  They do not permit an edit of a test to make it pass.
- Submit cleanup separately from feature or bug-fix changes (its own commit/PR).

## Chesterton's fence: pre-removal checklist

Before deleting or inlining anything, answer:

- What is its responsibility?
- What calls it (including dynamic/reflective callers)?
- What edge cases does it handle?
- What tests cover it?
- Why was it written this way (performance, platform, historical reason)? Check `git blame`.

If you cannot answer these, you are not ready to simplify it. Mark it `review` and move on.

## Apply loop

- **Record the test counts.** Before the first edit, read `shared/contracts/references/test-count-check.md`.
  Use one test command that covers the relevant tests of all selected changes, not the full suite.
- **One change at a time.** Run the relevant tests after each change. If a test that passed before fails,
  revert and reconsider rather than piling on fixes. After the last change, run the command from the
  record step, and compare the results.
- **Check that the test can fail.** For each change that a test protects, run
  `python3 skills/simplify-code/scripts/mutation-check.py --file <file> --lines <N-M> --expect <regex> -- <test command>`
  from the folder where the test command runs. The script runs the test, removes the protected lines, and runs the test again.
  Then it restores the file byte for byte and runs the test a third time. It never starts a shell.
  - Write the failure that you expect as `--expect`, for example the assertion message.
  - If a removal breaks the syntax, give `--replace '<one line with its indentation>'`, for example `    return 0`.
  - Exit 0 prints `CAUGHT` and the matching output line. Exit 1 prints the reason that the check is not proven.
    Exit 2 is a setup error. If the restore failed, it names the backup copy.
    If the file changed during the baseline run, the script does not mutate it and exits 2. Run the check again.
  - Record each command and its output. Without Python 3, do the same steps by hand.
  Read `shared/contracts/references/test-driven-development.md#Implement one behavior at a time` for the red rule.
- **Rule of 500:** if a cleanup touches more than ~500 lines, use a codemod / AST transform, not
  hand edits.
- Do not edit inside `simplify-ignore` blocks. Respect existing abstraction boundaries.

## Red flags (stop and reconsider)

- A "simplification" that requires modifying tests to pass (you changed behavior).
- "Simplified" code that is longer or harder to follow.
- Removing error handling because "it makes the code cleaner."
- Batching many simplifications into one large, hard-to-review commit.
