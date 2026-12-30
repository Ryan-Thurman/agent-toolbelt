# Transform and verify

The second and third phases: apply the defined change to every site safely, keep the build working
throughout, and prove it is complete.

## Keep the tree working: coexistence strategies

A retrofit can touch hundreds of sites. The tree must not be broken between them. Pick a strategy so
old and new coexist until the sweep finishes:

- **Strangler**: run old and new in parallel, move sites from old to new incrementally. Remove the
  old path only when it handles nothing. The default for large sweeps.
- **Adapter**: wrap the new implementation behind the old interface so unconverted consumers keep
  working while you migrate the backend, then migrate consumers off the adapter.
- **Feature flag**: switch consumers old->new one at a time behind a flag. Flip fully, then remove
  the flag and the old path. Before you remove them, prove that the flag changes nothing when it is off:
  - Run the test command from "Record the test counts" with the flag off, and then with the flag on.
    Do not change an old test file. If the project forbids the full suite, run the tests that it allows
    and name them.
  - Compare each run with the recorded counts, as `shared/contracts/references/test-count-check.md` says.
  - If the run with the flag off has a new failure, stop the work. Correct or revert the change.
    Never edit a test to make this run pass.
  - If the run with the flag on has a new failure, keep the flag off and do not remove the old path.
  - Say in one line of the pull request and the final report that both runs passed, or which run failed
    or did not happen. Never write that both runs passed unless both happened and passed.

For a small, fast sweep you can do in one pass, a single atomic change is fine, but still verify
each unit.

For a library swap, add the new package first, and migrate the sites to it. Remove the old package from the
manifest and the lockfile last, after the zero-usage gate passes. Until then, both packages stay installed,
so the build keeps working.

## Record the test counts

Before the first edit, and before any parallel agent starts, read `shared/contracts/references/test-count-check.md`.
Run the full test suite one time in the main tree. Record the result in the plan file, as that file says,
so that a resumed retrofit still has it.

## Isolate parallel work

When you transform units in parallel, give each unit its own git worktree.
Inside one `Workflow` run, use `isolation: 'worktree'` so the harness manages cleanup.
For independent sessions, use the `worktree` skill. Sequential work needs no worktree.

## Transform each site

For each unit: apply the defined change (codemod output for the mechanical bulk, hand edits for the
judgment sites), then **self-verify before moving on**: compile/type-check and run the unit's tests.
A site that needs a test edited to pass means behavior changed: stop and treat it as a judgment site,
do not paper over it. Update the site's status in the plan.

When a unit has no tests, or its tests do not run, set the site to `needs-review`. Name the test that must run
for the unit. Do not mark the site `done` on a build or type-check alone, and do not claim that its tests pass.

## Verify the whole

After the sweep:
- **Loop until dry**: run discovery again. Transform any new sites, then repeat until a pass finds
  no new site.
- **Adversarial pass on the risky sites**: re-check every site marked `judgment`/`needs-review`:
  did the behavior difference get handled (moment mutate->dayjs immutable), the capability set up (the
  plugin registered), the edge case covered? Try to disprove "this site is correct."
- **Zero-usage gate before removal**: before deleting the old library/API/pattern, confirm there
  are no remaining references (a fresh grep and AST search). Remove the old
  code, its tests, config, and docs only once usage is provably zero.
- **Full test suite + build/type-check** green across the tree, except for recorded, unchanged baseline
  test failures allowed by `shared/contracts/references/test-count-check.md`. New test failures block
  completion. List existing failures in the report. The build/type-check must pass. Run them once after
  the removal, or after the last edit when a blocker stops the removal. Then compare the test counts
  as that shared rule says.

## No silent truncation

The contract is *exhaustive*. If any sites were deferred or skipped (a class that needs manual
redesign, a generated file, an out-of-scope package), the final report must **list them explicitly
with the reason** and mark the retrofit partial. A report that implies "done" when sites remain is
worse than no retrofit. The status column of the plan file made from `templates/retrofit-plan.md` is the source of truth:
every site ends `done` or `skipped (reason)`.

## Final report

Summarize: sites transformed, codemod vs. hand-edited, judgment sites and how each was handled, the
coexistence strategy used and whether the old path was removed (or what blocks removal), and the
explicit skipped/deferred list. Add the test count line from `shared/contracts/references/test-count-check.md`.
When a partial retrofit has no full suite run after its last edit, that line says `test count not checked`
with that reason. Keep the plan file as the durable record so a partial retrofit can resume.
