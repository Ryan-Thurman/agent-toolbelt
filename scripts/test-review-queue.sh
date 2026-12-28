#!/usr/bin/env bash
# Exercise the number checks of skills/review-queue/bin/review-queue.sh against
# temporary queues. No network.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
QUEUE="$ROOT/skills/review-queue/bin/review-queue.sh"
TMP_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/agent-toolbelt-review-queue.XXXXXX")"
trap 'rm -rf "$TMP_ROOT"' EXIT

# Never touch the real queue or inherit its settings.
export HOME="$TMP_ROOT" REVIEW_QUEUE_DB="$TMP_ROOT/queue.db"
unset REVIEW_QUEUE_LEASE REVIEW_QUEUE_MAX_ATTEMPTS

fail() { echo "FAIL: $*" >&2; exit 1; }
command -v sqlite3 >/dev/null 2>&1 || fail "sqlite3 not found on PATH"

q() { bash "$QUEUE" "$@"; }
sql() { sqlite3 "$REVIEW_QUEUE_DB" "$1"; }
jobs_now() { sql 'SELECT * FROM jobs ORDER BY id'; }
expect() { # expect <sql> <value>
  local got; got="$(sql "$1")"
  [ "$got" = "$2" ] || fail "$1 gave '$got', expected '$2'"
}

# Jobs 1 and 2 claimed by worker w, job 3 pending.
fresh() {
  rm -f "$REVIEW_QUEUE_DB" "$REVIEW_QUEUE_DB-wal" "$REVIEW_QUEUE_DB-shm"
  local n
  for n in 1 2 3; do q enqueue --repo /r --target "$n" --sha "sha$n" >/dev/null; done
  q claim --worker w >/dev/null
  q claim --worker w >/dev/null
}

# refused <message> <command...>: exit 1, that message, and no job changed.
refused() {
  local want="$1" before got=0
  shift
  fresh
  before="$(jobs_now)"
  "$@" >/dev/null 2>"$TMP_ROOT/err" || got=$?
  [ "$got" -eq 1 ] || fail "$* exited $got, expected 1"
  grep -qF -- "$want" "$TMP_ROOT/err" || fail "$*: stderr lacks '$want': $(cat "$TMP_ROOT/err")"
  [ "$(jobs_now)" = "$before" ] || fail "$* changed jobs"
}

for cmd in complete requeue; do
  refused "$cmd: job id must be a whole number" q "$cmd" '1 OR 1=1' --worker w
  refused "$cmd: job id must be a whole number" q "$cmd" --id '1 OR 1=1' --worker w
  refused "$cmd: job id required" q "$cmd" '' --worker w
done

# Valid SQL when unchecked, so it would reap both claimed jobs.
payload="0 seconds') OR ('1'<>'1"
msg="claim: --lease (or REVIEW_QUEUE_LEASE) must be a whole number"
refused "$msg" q claim --lease "$payload"
refused "$msg" q claim --lease -5
refused "$msg" q claim --lease ''
refused "$msg" env REVIEW_QUEUE_LEASE="$payload" bash "$QUEUE" claim

msg="REVIEW_QUEUE_MAX_ATTEMPTS must be a whole number"
refused "$msg" env REVIEW_QUEUE_MAX_ATTEMPTS='0 OR 1=1' bash "$QUEUE" claim
refused "$msg" env REVIEW_QUEUE_MAX_ATTEMPTS='0 OR 1=1' bash "$QUEUE" requeue 1 --worker w
refused "complete: --findings must be a whole number" q complete 1 --worker w --findings 1x

# Accepted numbers still work and reach the SQL.
fresh
q claim --worker w --lease 60 >/dev/null
expect "SELECT status FROM jobs WHERE id=3" claimed
q complete 1 --worker w --verdict APPROVE --findings 2 >/dev/null
expect "SELECT status, findings FROM jobs WHERE id=1" "done|2"
expect "SELECT COUNT(*) FROM jobs WHERE status='claimed'" 2
q requeue 2 --worker w >/dev/null
expect "SELECT status, worker IS NULL FROM jobs WHERE id=2" "pending|1"

fresh
sql "UPDATE jobs SET claimed_at=datetime('now','-1 hour') WHERE id=1"
q claim --worker other --lease 60 >/dev/null
expect "SELECT worker, attempts FROM jobs WHERE id=1" "other|2"

fresh
REVIEW_QUEUE_MAX_ATTEMPTS=1 q requeue 1 --worker w >/dev/null
expect "SELECT status FROM jobs WHERE id=1" dead

echo "review-queue tests passed"
