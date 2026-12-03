# DESC: opt-in hook that blocks a non-draft gh pr create or gh pr ready until readiness evidence is recorded
# OPT_IN: true
pack_ready_gate() {
  _install optional/ready-gate/ready-gate.sh .agents/hooks/ready-gate/ready-gate.sh
  _install optional/ready-gate/ready-evidence.sh .agents/hooks/ready-gate/ready-evidence.sh
  echo "  The ready gate is Not wired. Add it to your agent's hook settings:"
  echo "    Claude Code: merge optional/ready-gate/claude-settings.json into .claude/settings.json"
  echo "    Cursor: merge optional/ready-gate/cursor-hooks.json into .cursor/hooks.json"
}
