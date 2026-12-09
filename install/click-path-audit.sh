#!/usr/bin/env bash
# DESC: trace UI handlers through their state changes to find buttons whose final state does not match their label
# DEPENDS: bug-to-fix webapp-testing simple-english
pack_click_path_audit() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  skill_tree click-path-audit
}
