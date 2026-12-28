# DESC: tiered multi-agent PR/code review (light/standard/deep): commands (incl. /pr-review-init config generator), skill tree, config sample, examples
# DEPENDS: simple-english
pack_pr_review() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  cmd pr-review
  cmd pr-review-init
  cmd review-diff
  cmd pr-ready-check
  cmd role-review

  local f
  for f in \
    SKILL.md \
    benchmarks/style-contract/cases.md \
    checklists/README.md checklists/python.md checklists/sql.md checklists/typescript.md \
    facets/_shared.md facets/correctness.md facets/maintainability-deep.md \
    facets/maintainability.md facets/performance.md facets/security.md \
    facets/reliability.md facets/spec-alignment.md facets/standards.md facets/tests.md \
    references/auto-tier.md references/benchmarking.md references/config-init.md \
    references/deep-tier.md references/dropped-recheck.md \
    references/dual-judge.md references/fan-out.md references/finding-schema.md \
    references/lang-checklists.md references/output-format.md references/posting.md \
    references/providers.md references/rejection-memory.md references/repo-config.md \
    references/review-rubric.md references/targets-and-diff.md \
    references/ready-check.md references/role-review.md \
    references/triggers.md \
    scripts/check-lines.py \
    scripts/fingerprint.py \
    scripts/review-verdict.py \
    scripts/tier-signals.py
  do
    skill pr-review "$f"
  done

  shared_contract references/maintainability-taxonomy.md
  shared_contract references/style-precedence.md
  shared_contract references/anti-slop-naming.md
  shared_contract references/typescript-react-baseline.md
  shared_contract scripts/react-rule-scan.py
  shared_contract references/evidence-packet.md
  shared_contract scripts/evidence-packet.py
  shared_contract references/react-acceptance.md
  shared_contract references/providers.md
  shared_contract references/posting.md
  shared_contract references/operation-retries.md
  shared_contract references/security-checklist.md
  shared_contract references/risk-areas.md
  shared_contract references/execution.md
  shared_contract references/materials-folder.md
  shared_contract references/review-example-attribution.md

  template pr-review.md
  template check-proposal.md

  local e
  for e in \
    README.md ai-code-security.md code-review-best-practices.md \
    code-review-comments-and-tone.md code-review-principles-and-standards.md \
    defect-density.md pr-review-reference.md secure-code-review.md thermo-nuclear-review.md
  do
    example "$e"
  done
}
