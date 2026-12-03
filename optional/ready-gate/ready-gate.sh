#!/usr/bin/env bash
# Ready gate: block a non-draft `gh pr create` and `gh pr ready` until readiness
# evidence is recorded for the current commit.
#
# Works as a Claude Code PreToolUse hook (matcher: Bash) and as a Cursor
# beforeShellExecution hook. It reads the hook JSON on stdin.
#   Claude Code: exit 2 with the reason on stderr blocks the command.
#   Cursor: prints {"permission":"deny", ...}.
#
# Evidence comes from ready-evidence.sh, next to this file. It writes one line per
# check to .atb-work/ready-gate/evidence.tsv. The gate passes when a check that
# exited 0 is recorded for the commit at HEAD. An optional .ready-gate file in the
# repository root lists substrings (one per line, # for comments) that each need a
# matching passing record, for example "npm test" or "pr-ready-check".
#
# This is a guardrail that stops an agent from skipping its checks. It is not a
# security boundary: an agent can still record a note or open a draft PR.
#
# Allowed without evidence: draft PRs (`gh pr create --draft`, `-d`) and `gh pr ready --undo`.
# Fail-open: on any error inside the hook, the command goes ahead.
#
# Bypass (for a person, not for the agent): start the agent with
# TOOLBELT_READY_GATE=0 in its environment.
set -u

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" 2>/dev/null && pwd)"
input="$(cat)"
[ "${TOOLBELT_READY_GATE:-1}" = "0" ] && exit 0

# `gh pr create` or `gh pr ready` where a command starts: at the beginning of the input,
# after a shell operator, or as the first word of the "command" value.
start='(^|[;&|(]|"command"[[:space:]]*:[[:space:]]*")[[:space:]]*'
create_re="${start}gh[[:space:]]+pr[[:space:]]+create([[:space:]\"]|\$)"
ready_re="${start}gh[[:space:]]+pr[[:space:]]+ready([[:space:]\"]|\$)"
if printf '%s' "$input" | grep -Eq "$create_re"; then
  draft_re='[[:space:]](--draft|-d)([[:space:]="\\]|$)'
  printf '%s' "$input" | grep -Eq "$draft_re" && exit 0
elif printf '%s' "$input" | grep -Eq "$ready_re"; then
  printf '%s' "$input" | grep -Eq '[[:space:]]--undo([[:space:]"\\]|$)' && exit 0
else
  exit 0
fi

repo="${CLAUDE_PROJECT_DIR:-${CURSOR_PROJECT_DIR:-$PWD}}"
cd "$repo" 2>/dev/null || exit 0
root="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
head="$(git rev-parse HEAD 2>/dev/null)" || exit 0
file="$root/.atb-work/ready-gate/evidence.tsv"

# Lines are: epoch, commit, branch, exit code, kind (run or note), command or note text.
passing="$(awk -F'\t' -v head="$head" '$2 == head && $4 == "0"' "$file" 2>/dev/null)"
stale="$(awk -F'\t' -v head="$head" '$2 != head && $4 == "0"' "$file" 2>/dev/null | wc -l | tr -d ' ')"
missing=""
if [ -f "$root/.ready-gate" ]; then
  while IFS= read -r want || [ -n "$want" ]; do
    case "$want" in ''|'#'*) continue ;; esac
    printf '%s\n' "$passing" | awk -F'\t' '{ print $6 }' | grep -Fq -- "$want" || missing="$missing
  - $want"
  done < "$root/.ready-gate"
elif ! printf '%s\n' "$passing" | awk -F'\t' '$5 == "run"' | grep -q .; then
  missing="
  - at least one passing check"
fi
[ -z "$missing" ] && exit 0

reason="Not ready: no readiness evidence for commit ${head:0:7}.${missing:+ Missing:$missing}"
[ "$stale" -gt 0 ] 2>/dev/null && reason="$reason
Earlier evidence exists for another commit. The code changed since then, so run the checks again."
reason="$reason
Run each check through the recorder, for example: bash $here/ready-evidence.sh run <check command>
Then run this command again. To open a PR without evidence, make it a draft: gh pr create --draft."

case "$input" in
  *'"tool_input"'*)
    printf '%s\n' "$reason" >&2
    exit 2 ;;
  *)
    esc="$(printf '%s' "$reason" | sed 's/\\/\\\\/g; s/"/\\"/g' | awk 'BEGIN{ORS="\\n"} {print}')"
    printf '{"permission":"deny","user_message":"%s","agent_message":"%s"}\n' "$esc" "$esc"
    exit 0 ;;
esac
