#!/usr/bin/env bash
# Build a private Grok Build (formerly Cursor) plugin from the agent-toolbelt content.
#
#   ./build-cursor-plugin.sh [--with-rules] [output-dir]
#
# Assembles a plugin (skills/ + commands/ [+ rules/] + .cursor-plugin/plugin.json)
# from this repo. The repository itself is also a native Cursor, Claude Code, and
# Codex plugin; this build is the optional frozen/user-scoped Cursor package.
#
# By DEFAULT rules are NOT bundled: the routing rule is `alwaysApply: true`,
# and a user-scoped plugin would fire them in EVERY project. Skills are on-demand and
# safe to globalize; pass --with-rules only if you really want always-on rules everywhere.
#
# This does NOT publish anything. To use it privately:
#   ./build-cursor-plugin.sh ~/.cursor/plugins/local/agent-toolbelt
#   # then quit the app and open it again
#
# Build into that folder. The app rejects a symlink to a folder outside ~/.cursor/plugins/local.
# To update, run it again. The script builds and checks the package in a temporary folder,
# and then replaces the output folder. It refuses a folder with content that is not from a build.

set -u
set -o pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NAME="agent-toolbelt"
WITH_RULES=0
OUT="$ROOT/build/cursor-plugin/agent-toolbelt"
for arg in "$@"; do
  case "$arg" in
    --with-rules) WITH_RULES=1 ;;
    -*) echo "build-cursor-plugin: unknown option: $arg" >&2; exit 2 ;;
    *) OUT="$arg" ;;
  esac
done

fail() {
  echo "build-cursor-plugin: $1" >&2
  exit "${2:-1}"
}

# A path with a trailing slash follows a symlink, so remove the slash.
while [ "${#OUT}" -gt 1 ] && [ "${OUT%/}" != "$OUT" ]; do OUT="${OUT%/}"; done

# The last step deletes the output path. Accept only a new path, a symlink, an empty folder, or an earlier build.
if [ -e "$OUT" ] && [ ! -L "$OUT" ]; then
  [ -d "$OUT" ] || fail "$OUT is a file. Give a folder." 2
  entries="$(ls -A "$OUT")" || fail "cannot read $OUT" 2
  if [ -n "$entries" ]; then
    grep -q '"name": "agent-toolbelt"' "$OUT/.cursor-plugin/plugin.json" 2>/dev/null \
      || fail "$OUT is not an earlier build of this plugin. Give a new or empty folder." 2
    while IFS= read -r entry; do
      case "$entry" in
        .cursor-plugin|skills|commands|shared|templates|workflows|examples|rules|.DS_Store) ;;
        *) fail "$OUT contains $entry, which is not from a build. Give a new or empty folder." 2 ;;
      esac
    done <<< "$entries"
  fi
fi

echo "Building Cursor plugin into: $OUT"
STAGE="$(mktemp -d "${TMPDIR:-/tmp}/agent-toolbelt-build.XXXXXX")" || exit 1
trap 'rm -rf "$STAGE"' EXIT
PKG="$STAGE/package"
mkdir -p "$PKG/.cursor-plugin" "$PKG/skills" "$PKG/commands" "$PKG/shared" || exit 1

# --- Manifest -----------------------------------------------------------------
# Keep the assembled package on the same metadata contract as the tracked root
# plugin. The manifest declares skills and commands. Hooks and always-on rules are
# opt-in project-install features, not global plugin defaults.
[ -f "$ROOT/.cursor-plugin/plugin.json" ] || fail "missing tracked Cursor manifest"
cp "$ROOT/.cursor-plugin/plugin.json" "$PKG/.cursor-plugin/plugin.json" || exit 1

# --- Skills (each pack dir with a SKILL.md) -----------------------------------
skill_count=0
for d in "$ROOT"/skills/*/; do
  d="${d%/}"
  [ -f "$d/SKILL.md" ] || continue          # only real skill folders, skip README etc.
  cp -R "$d" "$PKG/skills/" || fail "cannot copy $d"
  skill_count=$((skill_count + 1))
done

# --- Commands that the manifest lists ------------------------------------------
commands="$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).commands.join("\n")' "$PKG/.cursor-plugin/plugin.json")" \
  || fail "cannot read the command list"
command_count=0
while IFS= read -r command; do
  [ -n "$command" ] || continue
  cp "$ROOT/$command" "$PKG/commands/" || fail "cannot copy $command"
  command_count=$((command_count + 1))
done <<< "$commands"

# --- Shared support contracts -------------------------------------------------
if [ -d "$ROOT/shared/contracts" ]; then
  cp -R "$ROOT/shared/contracts" "$PKG/shared/" || fail "cannot copy shared/contracts"
fi

# Skills refer to these support documents by their repository-root paths. Include
# them in the frozen package so those references work from the plugin cache.
for support_dir in templates workflows examples; do
  if [ -d "$ROOT/$support_dir" ]; then
    cp -R "$ROOT/$support_dir" "$PKG/" || fail "cannot copy $support_dir"
  fi
done

# --- Rules (*.mdc) — opt-in only ----------------------------------------------
# From templates/cursor-rules-*.mdc (strip the cursor-rules- prefix) and .cursor/rules/.
rule_count=0
if [ "$WITH_RULES" = "1" ]; then
  mkdir -p "$PKG/rules" || exit 1
  for f in "$ROOT"/templates/cursor-rules-*.mdc; do
    [ -f "$f" ] || continue
    base="$(basename "$f")"; base="${base#cursor-rules-}"
    cp "$f" "$PKG/rules/$base" || fail "cannot copy $f"
    rule_count=$((rule_count + 1))
  done
  for f in "$ROOT"/.cursor/rules/*.mdc; do
    [ -f "$f" ] || continue
    cp "$f" "$PKG/rules/$(basename "$f")" || fail "cannot copy $f"
    rule_count=$((rule_count + 1))
  done
fi

node "$ROOT/scripts/check-public-content.js" --package "$PKG" || exit 1

# --- Replace the output folder with the checked package -------------------------
mkdir -p "$(dirname "$OUT")" && rm -rf "$OUT" && mv "$PKG" "$OUT" || fail "cannot write $OUT"

echo "Done: $skill_count skills, $command_count commands, $rule_count rules$([ "$WITH_RULES" = 1 ] || echo ' (rules omitted; pass --with-rules to include always-on rules globally)')."
echo
echo "Install privately (user-scoped, all projects):"
echo "  ./build-cursor-plugin.sh ~/.cursor/plugins/local/$NAME"
echo "  # then quit the app and open it again"
