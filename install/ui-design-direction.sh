#!/usr/bin/env bash
# DESC: set a UI design direction before you build, then check states, polish, design-system fit, and accessibility
# DEPENDS: webapp-testing simple-english
pack_ui_design_direction() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  skill_tree ui-design-direction
}
