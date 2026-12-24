# DESC: in-loop phase-boundary PR-review gate: a subagent reviews each phase PR, then posts to host (team) or feeds back + merges (solo)
# DEPENDS: pr-review pr-improve simple-english
pack_phase_gate() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  cmd phase-gate

  skill phase-gate SKILL.md
  skill phase-gate references/modes.md
  skill phase-gate references/merge.md
  skill phase-gate scripts/merge-check.py
  skill phase-gate references/acceptance-evidence.md
  skill phase-gate references/upstream-attribution.md
  shared_contract references/providers.md
  shared_contract references/evidence-packet.md
  shared_contract references/materials-folder.md
  shared_contract scripts/evidence-packet.py

  workflow phase-gate-solo-workflow.md
  workflow phase-gate-team-workflow.md
}
