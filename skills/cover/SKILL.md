---
name: cover
description: Author behavior-pinning tests for a diff, a module, or a bug-to-fix regression gap, applied on opt-in, or scan an area for missing and weak coverage (detect-only). Use when adding regression coverage, strengthening tests, or surveying coverage gaps. Use test-case-design to plan cases from requirements.
---

# cover

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`. Write the full path in each command.

Author tests from existing code and behavior, or report coverage gaps. `cover` writes tests only.
To plan cases against the intended behavior of a requirement or a pull request, use `/test-case-design`.

## Mutation policy

Default: report-only.
Edit test files only when the user explicitly asks to apply selected tests.
Never edit production code to make a test pass.

## Two modes

- **`/cover`**: author or strengthen tests for a diff, a module, or a bug reproduction.
  Report the proposed tests, let the user select, then apply. Each test pins current behavior,
  or intended behavior that the user agreed. For a bug, see Hand-offs.
- **`/cover-gaps`**: detect-only scan of an area for missing or weak coverage. Do not write a test.
  Read `references/gap-scan.md` for this mode. When the user asks for a behavior inventory or a spec of
  existing code, or the area has no spec, also read `references/behavior-inventory.md`.

## Principles (always)

- **Pin behavior, not implementation.** Assert observable behavior (return values, outputs, errors,
  side-effects, ordering), not private internals, call counts, or incidental structure.
- **Keep existing tests intact.** Existing tests must pass. Strengthen an existing test only by
  adding assertions. Never weaken or delete an existing assertion.
- **Hand production changes away.** If a green result needs a production edit, that is a fix.
  Hand it to the implementation or bug-to-fix lane.
- **Match the repository.** Detect the test framework, runner, and conventions before you write.
  Do not add a new framework or a parallel convention. Do not copy a convention from a nearby test
  when that convention makes the test fail. Name that test and its failure in the proposal.
- **Make the case.** Every proposed test states the behavior it pins and the risk it guards.
  Drop a test that has no named risk.

## Flow

1. **Scope** the target: a diff (default if the tree is dirty), a named module/path, a
   regression-coverage gap recorded in a `bug-investigation.md` file, or selected cases from a
   `test-case-design` report (`TC-` IDs). Name the case ID in the test. A `TC-` case names a test
   level. Write the test at that level. When the case names none, state the level that you choose in the proposal.
2. **Detect** the framework, runner, and conventions from the repo. Never assume. Read 2–3 nearby
   tests and match their style.
   - Manifest or config: `package.json` scripts and devDeps (jest, vitest, mocha, node:test,
     playwright), `pyproject.toml`, `pytest.ini`, or `tox.ini` (pytest, unittest), `go.mod`
     (`go test`), `Cargo.toml` (`cargo test`), `pom.xml` or `build.gradle` (JUnit), `*.csproj`
     (xUnit, NUnit), `Gemfile` (RSpec, minitest), `composer.json` (PHPUnit).
   - Existing tests: find the test directory or glob (`test/`, `tests/`, `__tests__/`,
     `*_test.go`, `*.spec.ts`, `*_test.py`). Match their file location, naming, assertion library,
     fixtures, setup and teardown, and mocking approach.
   - Run command: the command the repo uses (`npm test`, `pytest -q`, `go test ./...`,
     `cargo test`). Prefer a single-file or single-test run for the fast falsify loop.
   - Baseline: run the existing suite once with the run command before you write a test. Record the result,
     and the name of each failing test, in the proposal. `Completion` compares the final run with this baseline.
3. **Identify** what to lock: for a diff/module, the behaviors and branches worth pinning (lean on a
   `/cover-gaps` report if one exists). For a recorded bug gap, the exact user-visible symptom.
4. **Propose** each test with the behavior it pins, the risk it guards, its kind (pinning or
   red -> green regression lock), and its target file. Flag determinism hazards.
   For each new test, also answer in one sentence: which real mistake makes it fail, does a refactor
   with the same behavior make it fail, and which other check already catches the mistake. The answers
   help the user select. They change no existing test.
   Stop here and wait for the user's selection. When no person can answer, apply no test. Write the
   proposal to `.atb-work/cover/<scope-slug>.md`, as `shared/contracts/references/execution.md`
   ("Durable report location") requires, and print its path. Then stop.
5. **Apply on opt-in.** Before you write a test, read `references/authoring.md`.

## Completion

The report lists each proposed test with its behavior, risk, and kind.
After apply, each written test was seen red when its behavior broke, or is marked `Not verified`.
The existing suite passes, or it matches the baseline with no new failing test. No production code changed.

## Hand-offs

- **From bug-to-fix.** `bug-to-fix` owns the bug regression test through
  `shared/contracts/references/test-driven-development.md`. Use `cover` for a bug only when
  `bug-to-fix` recorded a regression-coverage gap. Do not re-diagnose the bug.
- **Other lanes.** `/pr-review` finds problems with a verdict. `/simplify-code` cleans up code.
  `/webapp-test` runs browser checks.

## References

- `references/authoring.md`: read before you apply tests: pinning detail,
  the red -> green regression lock, the falsify check, determinism rules, and apply discipline.
- `references/gap-scan.md`: read for `/cover-gaps`: gap families, ranking, and report shape.
- `references/behavior-inventory.md`: read for `/cover-gaps` when you mine a behavior inventory:
  Requirement and Invariant entries with enforcement and test anchors. An entry with no test is a gap.
- `references/upstream-attribution.md`: source and license. No step loads it.
- `templates/regression-test-brief.md`: use it to record a single regression lock.
