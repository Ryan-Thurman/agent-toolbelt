#!/usr/bin/env bash
# DESC: bounded experiment loop that tunes one metric on its own branch, keeping gains and reverting the rest
# DEPENDS: simple-english
pack_experiment_loop() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  cmd experiment-loop
  skill_tree experiment-loop
}
