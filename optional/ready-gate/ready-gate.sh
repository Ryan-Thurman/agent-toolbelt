#!/usr/bin/env bash
# Ready gate: block a non-draft `gh pr create`, `az repos pr create`, and `gh pr ready`
# until readiness evidence is recorded for the current commit. It also blocks a
# `gh pr merge` that does not pin the reviewed commit, or that uses `--admin` or `--auto`.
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
# Allowed without evidence: draft PRs (`--draft`, `-d`) and `gh pr ready --undo`.
# A merge needs `--match-head-commit <sha>`. `--help` and `--disable-auto` always pass.
# Not covered: `az repos pr update --status completed` (Azure cannot pin the head;
# run the phase-gate merge check before it) and merges through `gh api`.
# Fail-open: on any error inside the hook, the command goes ahead.
#
# Bypass (for a person, not for the agent): start the agent with
# TOOLBELT_READY_GATE=0 in its environment.
set -u

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" 2>/dev/null && pwd)"
input="$(cat)"
[ "${TOOLBELT_READY_GATE:-1}" = "0" ] && exit 0

# A command starts at the beginning of the input, after a shell operator, or as the
# first word of the "command" value.
start='(^|[;&|(]|"command"[[:space:]]*:[[:space:]]*")[[:space:]]*'

deny() {
  case "$input" in
    *'"tool_input"'*)
      printf '%s\n' "$1" >&2
      exit 2 ;;
    *)
      esc="$(printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g' | awk 'BEGIN{ORS="\\n"} {print}')"
      printf '{"permission":"deny","user_message":"%s","agent_message":"%s"}\n' "$esc" "$esc"
      exit 0 ;;
  esac
}

# Prints one word for the first `gh pr merge` in the command that must not run.
# It splits the command into words the way a shell does, so a flag in a quoted
# string or in another chained command does not count.
read -r -d '' merge_scan <<'PY' || true
import json, sys

def commands(text):
    words, word, quote, i, inner = [], None, "", 0, []
    def push():
        nonlocal word
        if word is not None:
            words.append(word)
            word = None
    while i < len(text):
        c = text[i]
        if c == "\\" and quote != "'" and i + 1 < len(text):
            if text[i + 1] != "\n":
                word = (word or "") + text[i + 1]
            i += 2
            continue
        if quote != "'" and text.startswith("$(", i):
            depth, j = 1, i + 2
            while j < len(text) and depth:
                depth += {"(": 1, ")": -1}.get(text[j], 0)
                j += 1
            inner.append(text[i + 2:j - 1])
            word = (word or "") + "$()"
            i = j
            continue
        if quote:
            if c == quote:
                quote = ""
            else:
                word += c
        elif c in "\"'":
            quote, word = c, word or ""
        elif c == "#" and word is None:
            while i < len(text) and text[i] != "\n":
                i += 1
            continue
        elif c in " \t\r":
            push()
        elif c in ";|()\n" or (c == "&" and text[i - 1:i] not in (">", "<") and text[i + 1:i + 2] != ">"):
            push()
            yield words
            words = []
        else:
            word = (word or "") + c
        i += 1
    push()
    yield words
    for part in inner:
        yield from commands(part)

def verdict(words):
    while words and (words[0] in ("then", "do", "else", "{", "!", "time", "env", "command")
                     or words[0].split("=")[0].isidentifier() and "=" in words[0]):
        words = words[1:]
    if not words or words[0] != "gh":
        return ""
    rest, args = words[1:], []
    while rest:
        if rest[0] in ("-R", "--repo"):
            rest = rest[2:]
        elif rest[0].startswith("--repo="):
            rest = rest[1:]
        else:
            args.append(rest.pop(0))
    if args[:2] != ["pr", "merge"]:
        return ""
    flags = args[2:]
    if {"--help", "-h", "--disable-auto"} & set(flags):
        return ""
    for flag, name in (("--admin", "admin"), ("--auto", "auto")):
        if flag in flags or flag + "=true" in flags:
            return name
    for at, flag in enumerate(flags):
        if flag.startswith("--match-head-commit=") and flag.split("=", 1)[1]:
            return ""
        if flag == "--match-head-commit" and flags[at + 1:] and not flags[at + 1].startswith("-"):
            return ""
    return "unpinned"

data = json.load(sys.stdin)
command = (data.get("tool_input") or data)["command"]
print(next(filter(None, map(verdict, commands(command))), ""))
PY

case "$input" in
  *merge*)
    if ! found="$(printf '%s' "$input" | python3 -c "$merge_scan" 2>/dev/null)"; then
      # No Python, or input that it cannot read: use the simple match.
      found=""
      printf '%s' "$input" | grep -Eq "${start}gh[[:space:]]+pr[[:space:]]+merge([[:space:]\"]|\$)" &&
        ! printf '%s' "$input" | grep -Eq -- '--(match-head-commit|help|disable-auto)' && found=unpinned
    fi
    case "$found" in
      unpinned) deny "Merge blocked: pin the reviewed commit. Run: gh pr merge <pr> --match-head-commit <reviewed-sha>
Use the full SHA that the review read. If the head moved, review the new head first." ;;
      admin) deny "Merge blocked: --admin skips the required checks. Remove it. Wait for the checks to pass, then run:
gh pr merge <pr> --match-head-commit <reviewed-sha>
If only an administrator merge can work, ask a person to do it." ;;
      auto) deny "Merge blocked: --auto can merge later commits that no review read. Remove it. Wait for the checks to pass, then run:
gh pr merge <pr> --match-head-commit <reviewed-sha>" ;;
    esac ;;
esac

# Now the commands that need readiness evidence.
create_re="${start}(gh|az[[:space:]]+repos)[[:space:]]+pr[[:space:]]+create([[:space:]\"]|\$)"
ready_re="${start}gh[[:space:]]+pr[[:space:]]+ready([[:space:]\"]|\$)"
if printf '%s' "$input" | grep -Eq "$create_re"; then
  draft_re='[[:space:]](--draft|-d)([[:space:]="\\]|$)'
  printf '%s' "$input" | grep -Eq "$draft_re" &&
    ! printf '%s' "$input" | grep -Eq -- '--draft[[:space:]=]+false' && exit 0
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
Then run this command again. To open a PR without evidence, make it a draft (--draft)."

deny "$reason"
