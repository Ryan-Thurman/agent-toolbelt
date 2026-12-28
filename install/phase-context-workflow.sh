# DESC: durable phase context files, handoffs, and context packets; includes handoff for safe /clear or /compact boundaries
# DEPENDS: simple-english
pack_phase_context_workflow() {
  shared_contract references/human-readable-output.md
  shared_contract references/docs-writing.md
  shared_contract references/execution.md
  shared_contract references/execution-schema.md
  shared_contract references/failure-recovery.md
  shared_contract references/execution-lessons.md
  shared_contract references/operation-retries.md
  shared_contract references/posting.md
  shared_contract references/providers.md
  shared_contract scripts/validate-execution.py
  cmd handoff
  cmd phase-create
  cmd phase-start
  cmd phase-close
  cmd phase-status

  skill handoff SKILL.md
  skill handoff scripts/handoff_path.py
  skill phase-context-workflow SKILL.md

  template phase-file.md
  template phase-handoff.md
  template context-packet.md

  workflow phase-context-workflow.md
}
