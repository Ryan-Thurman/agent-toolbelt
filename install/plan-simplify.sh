#!/usr/bin/env bash
# DESC: simplify a plan or design so each moving part serves a requirement, a failure, or a constraint
# DEPENDS: simple-english
pack_plan_simplify() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  shared_contract references/right-sizing.md
  cmd plan-simplify

  skill plan-simplify SKILL.md
  skill plan-simplify references/upstream-attribution.md
}
