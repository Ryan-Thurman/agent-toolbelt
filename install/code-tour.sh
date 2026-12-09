#!/usr/bin/env bash
# DESC: write a CodeTour walkthrough with verified file and line anchors for onboarding, PR, or architecture
# DEPENDS: simple-english
pack_code_tour() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  skill_tree code-tour
}
