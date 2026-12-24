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
# The script replaces the output folder. To update, run it again.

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

echo "Building Cursor plugin into: $OUT"
# The next step deletes the output folder, so accept only a new or empty folder, or an earlier build.
if [ -d "$OUT" ] && [ ! -L "$OUT" ] && [ -n "$(ls -A "$OUT")" ]; then
  if [ -e "$OUT/.git" ] || ! grep -q '"name": "agent-toolbelt"' "$OUT/.cursor-plugin/plugin.json" 2>/dev/null; then
    echo "build-cursor-plugin: $OUT is not an earlier build of this plugin. Give a new or empty folder." >&2
    exit 2
  fi
fi
rm -rf "$OUT"
mkdir -p "$OUT/.cursor-plugin" "$OUT/skills" "$OUT/commands" "$OUT/shared"
[ "$WITH_RULES" = "1" ] && mkdir -p "$OUT/rules"

# --- Manifest -----------------------------------------------------------------
# Keep the assembled package on the same metadata contract as the tracked root
# plugin. The manifest declares skills and commands. Hooks and always-on rules are
# opt-in project-install features, not global plugin defaults.
if [ ! -f "$ROOT/.cursor-plugin/plugin.json" ]; then
  echo "build-cursor-plugin: missing tracked Cursor manifest" >&2
  exit 1
fi
cp "$ROOT/.cursor-plugin/plugin.json" "$OUT/.cursor-plugin/plugin.json"

# --- Skills (each pack dir with a SKILL.md) -----------------------------------
skill_count=0
for d in "$ROOT"/skills/*/; do
  d="${d%/}"
  [ -f "$d/SKILL.md" ] || continue          # only real skill folders, skip README etc.
  cp -R "$d" "$OUT/skills/" && skill_count=$((skill_count + 1))
done

# --- Commands that the manifest lists ------------------------------------------
command_count=0
while IFS= read -r command; do
  cp "$ROOT/$command" "$OUT/commands/" || exit 1
  command_count=$((command_count + 1))
done < <(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).commands.join("\n")' "$OUT/.cursor-plugin/plugin.json")

# --- Shared support contracts -------------------------------------------------
if [ -d "$ROOT/shared/contracts" ]; then
  cp -R "$ROOT/shared/contracts" "$OUT/shared/"
fi

# Skills refer to these support documents by their repository-root paths. Include
# them in the frozen package so those references work from the plugin cache.
for support_dir in templates workflows examples; do
  if [ -d "$ROOT/$support_dir" ]; then
    cp -R "$ROOT/$support_dir" "$OUT/"
  fi
done

# --- Rules (*.mdc) — opt-in only ----------------------------------------------
# From templates/cursor-rules-*.mdc (strip the cursor-rules- prefix) and .cursor/rules/.
rule_count=0
if [ "$WITH_RULES" = "1" ]; then
  for f in "$ROOT"/templates/cursor-rules-*.mdc; do
    [ -f "$f" ] || continue
    base="$(basename "$f")"; base="${base#cursor-rules-}"
    cp "$f" "$OUT/rules/$base" && rule_count=$((rule_count + 1))
  done
  for f in "$ROOT"/.cursor/rules/*.mdc; do
    [ -f "$f" ] || continue
    cp "$f" "$OUT/rules/$(basename "$f")" && rule_count=$((rule_count + 1))
  done
fi

node "$ROOT/scripts/check-public-content.js" --package "$OUT" || exit 1

echo "Done: $skill_count skills, $command_count commands, $rule_count rules$([ "$WITH_RULES" = 1 ] || echo ' (rules omitted; pass --with-rules to include always-on rules globally)')."
echo
echo "Install privately (user-scoped, all projects):"
echo "  ./build-cursor-plugin.sh ~/.cursor/plugins/local/$NAME"
echo "  # then quit the app and open it again"
