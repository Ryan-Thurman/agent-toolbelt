#!/usr/bin/env bash
# DESC: decide if a task needs an agent loop, then design or review the loop goal, judge, stop rules, and human gate
# DEPENDS: experiment-loop simple-english
pack_loop_design_check() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  skill_tree loop-design-check
}
