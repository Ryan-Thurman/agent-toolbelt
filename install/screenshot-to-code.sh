#!/usr/bin/env bash
# DESC: find the code behind a screenshot from the words in it, with path:line matches and confidence
# DEPENDS: simple-english
pack_screenshot_to_code() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  skill_tree screenshot-to-code
}
