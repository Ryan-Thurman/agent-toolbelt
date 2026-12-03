#!/usr/bin/env bash
# DESC: bounded PR finding-fix-rereview loop with frozen scope and a persistent ledger
# DEPENDS: pr-review simple-english
pack_pr_improve() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  shared_contract references/test-driven-development.md
  shared_contract references/failure-recovery.md
  shared_contract references/review-loop.md
  shared_contract references/execution-lessons.md
  cmd pr-improve
  skill pr-improve SKILL.md
  skill pr-improve references/loop-contract.md
  template pr-improve-ledger.md
}
