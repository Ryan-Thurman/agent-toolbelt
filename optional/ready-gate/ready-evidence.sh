#!/usr/bin/env bash
# Record readiness evidence for the ready gate (ready-gate.sh).
#
#   ready-evidence.sh run <command> [args...]   run a check, record its exit code, and exit with it
#   ready-evidence.sh note <text>               record a passing note, such as "pr-ready-check: Ready"
#   ready-evidence.sh show                      print the evidence for the current commit
#
# Evidence is stored in .atb-work/ready-gate/evidence.tsv in the repository root. The folder is
# ignored by Git. Each line is: epoch, commit, branch, exit code, kind, command or note.
set -u

root="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "error: not inside a Git repository" >&2; exit 2; }
head="$(git rev-parse HEAD 2>/dev/null)" || { echo "error: no commit yet" >&2; exit 2; }
branch="$(git symbolic-ref --short -q HEAD || echo detached)"
dir="$root/.atb-work/ready-gate"
file="$dir/evidence.tsv"

record() {
  mkdir -p "$dir"
  [ -f "$root/.atb-work/.gitignore" ] || printf '*\n' > "$root/.atb-work/.gitignore"
  text="$(printf '%s' "$3" | tr '\t\n' '  ')"
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$(date +%s)" "$head" "$branch" "$1" "$2" "$text" >> "$file"
}

case "${1:-}" in
  run)
    shift
    [ "$#" -gt 0 ] || { echo "usage: ready-evidence.sh run <command> [args...]" >&2; exit 2; }
    "$@"
    code=$?
    record "$code" run "$*"
    exit "$code" ;;
  note)
    shift
    [ "$#" -gt 0 ] || { echo "usage: ready-evidence.sh note <text>" >&2; exit 2; }
    record 0 note "$*" ;;
  show)
    awk -F'\t' -v head="$head" '$2 == head { printf "%s  %s  %s\n", ($4 == "0" ? "pass" : "FAIL"), $5, $6 }' "$file" 2>/dev/null ;;
  *)
    echo "usage: ready-evidence.sh run <command> | note <text> | show" >&2
    exit 2 ;;
esac
