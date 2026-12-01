#!/usr/bin/env bash
# DESC: detect-only report of where docs no longer match the code they name
# DEPENDS: simple-english
pack_doc_drift() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  cmd doc-drift
  skill_tree doc-drift
}
