#!/usr/bin/env bash
# DESC: check an outside skill, plugin, or package before install: facts, static scan, limited source review, verdict
# DEPENDS: simple-english
pack_vet_package() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  shared_contract references/materials-folder.md
  skill_tree vet-package
  # Claude Code loads project agents, with their tool limit, from .claude/agents/.
  if harness_enabled claude; then
    _install "skills/vet-package/agents/vet-package-reader.md" ".claude/agents/vet-package-reader.md"
  else
    gated=$((gated + 1))
  fi
}
