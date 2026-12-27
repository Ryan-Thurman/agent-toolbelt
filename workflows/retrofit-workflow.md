# Retrofit workflow

Use the `retrofit` skill for this workflow.
The skill owns the scope, the mutation tiers, the principles, and the completion criteria.
Run this fan-out only when the user explicitly asks for parallel agents.

## Steps

1. **`/shape-up`** (if needed): if the transform is not defined, define it first (rule +
   before -> after example + sharp edges).
2. **Discover (inline)**: enumerate every site (grep / AST), classify mechanical vs. judgment,
   decide codemod vs. hand-edit, and slice into independent units. Record them in
   a plan file made from `templates/retrofit-plan.md` only when the user asks for a durable plan.
   You need the work-list before fanning out.
3. **Transform (fan out)**: before the first agent starts, record the test counts as "Record the test counts"
   in `skills/retrofit/references/transform-and-verify.md` says. Then run `pipeline()` over the units: one agent per unit, `isolation: 'worktree'`
   so parallel edits do not collide, with a codemod for the mechanical bulk and per-site edits for judgment
   sites. Each unit self-verifies. Keep the tree working via the chosen coexistence strategy.
4. **Verify the whole**: follow the complete "Verify the whole" sequence in
   `skills/retrofit/references/transform-and-verify.md` once: repeat discovery until dry, check risky
   sites, pass the zero-usage gate, remove the old path, then run the final full suite and build/type-check
   and compare the test counts.
5. **Aggregate**: report the results as "Final report" in that reference says. Reuse the verification
   results from step 4; do not run the suite again for the report.
