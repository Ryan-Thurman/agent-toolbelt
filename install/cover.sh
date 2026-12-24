# DESC: author/strengthen tests (apply on opt-in) + detect-only coverage-gap scan
# DEPENDS: simple-english
pack_cover() {
  cmd write-tests
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  shared_contract references/test-driven-development.md
  shared_contract references/execution.md
  cmd cover
  cmd cover-gaps

  skill cover SKILL.md
  skill cover references/authoring.md
  skill cover references/gap-scan.md
  skill cover references/behavior-inventory.md
  skill cover references/upstream-attribution.md

  template regression-test-brief.md
}
