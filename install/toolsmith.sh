#!/usr/bin/env bash
# DESC: tool library habits: look for a saved tool before writing a script, save a script at its second use, promote it to a rule
# DEPENDS: simple-english
pack_toolsmith() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  shared_contract references/code-mode-sorting.md
  skill_tree toolsmith
}
