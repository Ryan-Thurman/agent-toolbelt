# DESC: active code cleanup (apply on opt-in) + detect-only smell scan
# DEPENDS: simple-english
pack_simplify_code() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  cmd simplify-code
  cmd code-smell

  skill simplify-code SKILL.md
  skill simplify-code references/apply-discipline.md
  skill simplify-code references/silent-failure-hunt.md
  skill simplify-code references/type-design-review.md
  skill simplify-code references/upstream-attribution.md
  skill simplify-code scripts/leads.py
  skill simplify-code scripts/mutation-check.py
  skill simplify-code scripts/report-path.py
  shared_contract references/maintainability-taxonomy.md
  shared_contract references/anti-slop-naming.md
  shared_contract references/typescript-react-baseline.md
  shared_contract scripts/react-rule-scan.py
  shared_contract references/react-acceptance.md
  shared_contract references/execution.md
  shared_contract references/test-driven-development.md
  shared_contract references/test-count-check.md
}
