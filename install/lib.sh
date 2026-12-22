#!/usr/bin/env bash
# Shared installer library. Sourced by ../install.sh; each install/<pack>.sh uses
# the helpers below to declare what a pack installs. Not meant to run directly.
#
# Expects these globals to be set by install.sh before a pack function runs:
#   REPO_ROOT  TARGET  FORCE  DRY_RUN  HARNESS_ENABLED  CURRENT_PACK
# and maintains the counters: created updated skipped gated.
#
# HARNESS_ENABLED is a space-wrapped list of enabled harnesses (e.g. " cursor claude ");
# helpers below gate each write on it so only the selected harness' files are installed.

# Resolve the repo root from this file's location (install/lib.sh -> repo root).
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

. "$REPO_ROOT/install/migrate-layout.bash"

created=0
updated=0
skipped=0
unchanged=0      # --force found the same content, so it wrote nothing
gated=0          # files skipped because their harness was not selected

# Support files already installed for this target. Reset by install.sh.
INSTALLED_SHARED_CONTRACTS=()

# ---- Harness gating -----------------------------------------------------------

# harness_enabled <name> — true if <name> is in the selected harness set.
harness_enabled() {
  case " ${HARNESS_ENABLED:-} " in
    *" $1 "*) return 0 ;;
    *) return 1 ;;
  esac
}

# ---- Install stamp ------------------------------------------------------------
# Records every file the installer wrote (or found identical under --force) in
# <target>/.agents/.toolbelt-stamp.json. Packs marked "# PRIVATE: true" go to
# .toolbelt-private-stamp.json instead, because the public stamp may be committed.

STAMP_PUBLIC_FILES=""
STAMP_PRIVATE_FILES=""
STAMP_PUBLIC_LINKS=""
STAMP_PRIVATE_LINKS=""
STAMP_FILE_REL=".agents/.toolbelt-stamp.json"
PRIVATE_STAMP_FILE_REL=".agents/.toolbelt-private-stamp.json"

# pack_is_private <pack> — true when install/<pack>.sh carries "# PRIVATE: true".
pack_is_private() {
  [ -n "${1:-}" ] && [ -f "$REPO_ROOT/install/$1.sh" ] &&
    grep -Eq '^# PRIVATE: true$' "$REPO_ROOT/install/$1.sh"
}

# stamp_record <abs-path-or-key> — remember a written file (path under TARGET) for the stamp.
stamp_record() {
  [ "$DRY_RUN" = "1" ] && return 0
  local rel="${1#"$TARGET"/}"
  if pack_is_private "${CURRENT_PACK:-}"; then
    STAMP_PRIVATE_FILES="$STAMP_PRIVATE_FILES$rel"$'\n'
  else
    STAMP_PUBLIC_FILES="$STAMP_PUBLIC_FILES$rel"$'\n'
  fi
}

# stamp_record_link <abs-path> — remember a Toolbelt symlink for the stamp.
stamp_record_link() {
  [ "$DRY_RUN" = "1" ] && return 0
  local rel="${1#"$TARGET"/}"
  if pack_is_private "${CURRENT_PACK:-}"; then
    STAMP_PRIVATE_LINKS="$STAMP_PRIVATE_LINKS$rel"$'\n'
  else
    STAMP_PUBLIC_LINKS="$STAMP_PUBLIC_LINKS$rel"$'\n'
  fi
}

# _stamp_write <origin> <stamp-rel> <packs> <files> — one stamp via install/stamp.py.
# <files> lists files and links. stamp.py records a link with its link target.
_stamp_write() {
  local origin="$1" rel="$2" packs="$3" files="$4" tag="" commit="" dirty="" version
  version="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' \
    "$REPO_ROOT/.cursor-plugin/plugin.json")" || return 1
  if git -C "$REPO_ROOT" rev-parse --git-dir >/dev/null 2>&1; then
    tag="$(git -C "$REPO_ROOT" describe --tags --exact-match 2>/dev/null || true)"
    commit="$(git -C "$REPO_ROOT" rev-parse --short HEAD 2>/dev/null || true)"
    if [ -n "$(git -C "$REPO_ROOT" status --porcelain 2>/dev/null)" ]; then dirty=true; else dirty=false; fi
  fi
  printf '%s' "$files" | python3 "$REPO_ROOT/install/stamp.py" \
    --target "$TARGET" --stamp "$TARGET/$rel" --origin "$origin" --version "$version" \
    --tag "$tag" --commit "$commit" --dirty "$dirty" \
    --harnesses "${HARNESS_ENABLED# }" --packs "$packs"
}

# write_stamps <selected packs...> — write the public stamp, and the private stamp when a
# private pack was selected. A failure warns but does not fail the install.
write_stamps() {
  local pub="" priv="" p
  for p in "$@"; do
    if pack_is_private "$p"; then priv="$priv $p"; else pub="$pub $p"; fi
  done
  if [ "$DRY_RUN" = "1" ]; then
    echo "  (dry run) would write stamp: $TARGET/$STAMP_FILE_REL"
    [ -n "$priv" ] && echo "  (dry run) would write private stamp: $TARGET/$PRIVATE_STAMP_FILE_REL (keep untracked)"
    return 0
  fi
  if ! command -v python3 >/dev/null 2>&1; then
    echo "  warning: python3 not found, so no install stamp was written." >&2
    return 0
  fi
  if _stamp_write public "$STAMP_FILE_REL" "$pub" "$STAMP_PUBLIC_FILES$STAMP_PUBLIC_LINKS"; then
    echo "+ stamp: $TARGET/$STAMP_FILE_REL"
  else
    echo "  warning: could not write $TARGET/$STAMP_FILE_REL" >&2
  fi
  if [ -n "$priv" ]; then
    if _stamp_write private "$PRIVATE_STAMP_FILE_REL" "$priv" "$STAMP_PRIVATE_FILES$STAMP_PRIVATE_LINKS"; then
      echo "+ private stamp: $TARGET/$PRIVATE_STAMP_FILE_REL"
      echo "  warning: $PRIVATE_STAMP_FILE_REL names private packs. Keep it untracked (do not commit it)." >&2
    else
      echo "  warning: could not write $TARGET/$PRIVATE_STAMP_FILE_REL" >&2
    fi
  fi
}

# DRY_DIRS: newline-separated directories that a dry run already reported. A directory
# prints once, not once per file inside it.
DRY_DIRS=""
# SEEN_PATHS: newline-separated paths that this target already counted.
SEEN_PATHS=""

ensure_dir() {
  local dir="$1"
  if [ "$DRY_RUN" = "1" ]; then
    [ -d "$dir" ] && return 0
    case $'\n'"$DRY_DIRS" in
      *$'\n'"$dir"$'\n'*) ;;
      *) echo "+ would create directory: $dir"; DRY_DIRS="$DRY_DIRS$dir"$'\n' ;;
    esac
  else
    mkdir -p "$dir" || exit 1
  fi
}

# The shared, harness-agnostic folders (skills/ templates/ workflows/ examples/ shared/)
# are installed under .agents/ in the target so they don't collide with a brownfield
# project's own top-level dirs. Content shipped by the packs still refers to them by
# their *source* path (e.g. `skills/pr-review/references/foo.md`), so we rewrite those
# absolute-from-root refs to `.agents/…` as each file is copied. Relative refs
# (`../../examples/…`) are left alone: since these dirs move together, their
# relative distance is unchanged and they still resolve. Matching only at a path
# boundary ([start | space | ` | ( | =]) skips relative refs (preceded by `/`) and
# makes the rewrite idempotent (an existing `.agents/` prefix is preceded by `/`).
AGENTS_REWRITE='s#(^|[[:space:](=`])(skills|templates|workflows|examples|shared)/#\1.agents/\2/#g'

# install_copy <src> <dest> — copy while rewriting shared-folder refs to .agents/.
# The "Toolbelt paths:" line in each SKILL.md resolves root-relative refs for plugin
# installs. The rewrite above makes those refs project-relative, so drop that line.
install_copy() {
  sed -E -e '/^Toolbelt paths: /d' -e "$AGENTS_REWRITE" "$1" > "$2"
}

# install_file <abs-src> <abs-dest>
install_file() {
  local src="$1" dest="$2"

  if [ ! -f "$src" ]; then
    echo "! missing source: $src" >&2
    exit 1
  fi

  if [ -d "$dest" ]; then
    echo "! destination is a directory, refusing to overwrite: $dest" >&2
    exit 1
  fi

  note_skill "$dest"
  ensure_dir "$(dirname "$dest")"

  # Two packs can write the same path. Count each target path once, so the dry run
  # and the real run give the same totals. The first pack reports the path.
  local repeat=0
  case $'\n'"$SEEN_PATHS" in
    *$'\n'"$dest"$'\n'*) repeat=1 ;;
    *) SEEN_PATHS="$SEEN_PATHS$dest"$'\n' ;;
  esac

  if [ -e "$dest" ] && [ "$FORCE" != "1" ]; then
    # Skipped files are not ours to vouch for, so they stay out of the stamp.
    if [ "$repeat" = "0" ]; then
      echo "skip existing: $dest"
      skipped=$((skipped + 1))
    fi
    return 0
  fi

  # With --force, an existing file with the same content needs no write.
  local state=new
  if [ -e "$dest" ]; then
    state=changed
    if install_copy "$src" /dev/stdout | cmp -s - "$dest"; then state=same; fi
  fi

  if [ "$state" = "same" ]; then
    stamp_record "$dest"
    if [ "$repeat" = "0" ]; then
      echo "= same: $dest"
      unchanged=$((unchanged + 1))
    fi
    return 0
  fi

  if [ "$DRY_RUN" = "1" ]; then
    [ "$repeat" = "1" ] && return 0
    if [ "$state" = "changed" ]; then
      echo "~ would change: $dest"
      updated=$((updated + 1))
    else
      echo "+ would install: $dest"
      created=$((created + 1))
    fi
    return 0
  fi

  install_copy "$src" "$dest" || exit 1
  stamp_record "$dest"
  [ "$repeat" = "1" ] && return 0
  if [ "$state" = "changed" ]; then
    echo "~ updated: $dest"
    updated=$((updated + 1))
  else
    echo "+ installed: $dest"
    created=$((created + 1))
  fi
}

# _install <rel-src> <rel-dest> — src relative to REPO_ROOT, dest relative to TARGET.
_install() {
  install_file "$REPO_ROOT/$1" "$TARGET/$2"
}

# ---- Claude Code skill links ---------------------------------------------------
# Claude Code loads project skills from .claude/skills/, not from .agents/skills/.
# For the claude harness, each installed skill gets one relative symlink there.

# "<pack> <name>" lines for the skills of this target. Reset by install.sh.
CLAUDE_SKILLS=""

# note_skill <abs-dest> — remember a skill when its SKILL.md is installed.
note_skill() {
  local rel="${1#"$TARGET"/}" name
  case "$rel" in
    .agents/skills/*/SKILL.md) ;;
    *) return 0 ;;
  esac
  name="${rel#.agents/skills/}"
  name="${name%/SKILL.md}"
  case $'\n'"$CLAUDE_SKILLS" in
    *" $name"$'\n'*) ;;
    *) CLAUDE_SKILLS="$CLAUDE_SKILLS${CURRENT_PACK:-} $name"$'\n' ;;
  esac
}

# link_claude_skills — never replaces a path that exists, also not with --force.
link_claude_skills() {
  harness_enabled claude || return 0
  [ -n "$CLAUDE_SKILLS" ] || return 0
  local dir="$TARGET/.claude/skills" pack name dest want
  # A link in the parent path would send the new links to another folder.
  if [ -L "$TARGET/.claude" ] || [ -L "$dir" ] || { [ -e "$dir" ] && [ ! -d "$dir" ]; }; then
    echo "! $dir is a link or is not a folder, so no skill links were made."
    return 0
  fi
  while read -r pack name; do
    [ -n "$name" ] || { name="$pack"; pack=""; }
    [ -n "$name" ] || continue
    CURRENT_PACK="$pack"
    dest="$dir/$name"
    want="../../.agents/skills/$name"
    if [ -L "$dest" ] && [ "$(readlink "$dest")" = "$want" ]; then
      stamp_record_link "$dest"
      echo "= same: $dest"
      unchanged=$((unchanged + 1))
    elif [ -e "$dest" ] || [ -L "$dest" ]; then
      echo "! not linked: $dest exists and is not the Toolbelt link"
      skipped=$((skipped + 1))
    elif [ "$name" = "simplify" ]; then
      # A project skill with this name replaces the bundled /simplify of Claude Code,
      # and Claude Code then runs it before each code commit. The user must choose that.
      echo "  note: simplify is not linked, because a project skill with this name replaces the"
      echo "  bundled /simplify and runs before each code commit. To link it anyway:"
      echo "    ln -s $want '$dest'"
    elif [ "$DRY_RUN" = "1" ]; then
      echo "+ would link: $dest -> $want"
      created=$((created + 1))
    else
      ensure_dir "$dir"
      ln -s "$want" "$dest" || exit 1
      stamp_record_link "$dest"
      echo "+ linked: $dest -> $want"
      created=$((created + 1))
    fi
  done <<EOF
$CLAUDE_SKILLS
EOF
  CURRENT_PACK=""
}

# ---- Semantic helpers used by install/<pack>.sh -------------------------------

# cmd <name> — a slash command for Cursor and/or Claude Code (per selected harness).
cmd() {
  if harness_enabled cursor; then _install "commands/$1.md" ".cursor/commands/$1.md"; else gated=$((gated + 1)); fi
  if harness_enabled claude; then _install "commands/$1.md" ".claude/commands/$1.md"; else gated=$((gated + 1)); fi
  return 0
}

# cmd_cursor <name> — a slash command for Cursor only.
cmd_cursor() {
  if harness_enabled cursor; then _install "commands/$1.md" ".cursor/commands/$1.md"; else gated=$((gated + 1)); fi
  return 0
}

# _skill_metadata <pack> <dest-root> — install host metadata next to a skill copy.
_skill_metadata() {
  _install "skills/$1/agents/openai.yaml" "$2/agents/openai.yaml"
}

# skill <pack> <rel> — one shared copy for commands and skill discovery.
# Claude commands also read this tree by path.
skill() {
  _install "skills/$1/$2" ".agents/skills/$1/$2"
  if [ "$2" = "SKILL.md" ]; then
    _skill_metadata "$1" ".agents/skills/$1"
  fi
  return 0
}

# skill_shared <pack> <rel> — shared payload for a Cursor-only pack.
skill_shared() {
  skill "$@"
}

# skill_tree <pack> — install a complete skill reference tree without hand-listing
# every file. The skill entrypoint installs its host metadata; agents/openai.yaml
# is therefore skipped when walking the remaining source files.
skill_tree() {
  local pack="$1" root rel
  root="$REPO_ROOT/skills/$pack"
  if [ ! -d "$root" ]; then
    echo "! missing skill tree: $root" >&2
    exit 1
  fi
  skill "$pack" SKILL.md
  while IFS= read -r rel; do
    [ -n "$rel" ] || continue
    case "$rel" in
      SKILL.md|agents/openai.yaml) continue ;;
    esac
    skill "$pack" "$rel"
  done < <(find "$root" -type f -print | sed "s#^$root/##" | sort)
}

# template <name>, workflow <name>, example <name> — shared artifacts (harness-agnostic).
# Installed under .agents/ so they don't collide with the target project's own top-level dirs.
template() { _install "templates/$1" ".agents/templates/$1"; }
workflow() { _install "workflows/$1" ".agents/workflows/$1"; }
example()  { _install "examples/$1"  ".agents/examples/$1"; }

# shared_contract <rel> — support-only contracts consumed by multiple packs.
# These support files live under .agents/shared/, outside skill discovery.
shared_contract() {
  local rel="$1" e
  for e in "${INSTALLED_SHARED_CONTRACTS[@]:-}"; do
    [ "$e" = "manifest.json" ] && break
  done
  if [ "${e:-}" != "manifest.json" ]; then
    _install "shared/contracts/manifest.json" ".agents/shared/contracts/manifest.json"
    INSTALLED_SHARED_CONTRACTS+=("manifest.json")
  fi
  for e in "${INSTALLED_SHARED_CONTRACTS[@]:-}"; do
    [ "$e" = "$rel" ] && return 0
  done
  _install "shared/contracts/$rel" ".agents/shared/contracts/$rel"
  INSTALLED_SHARED_CONTRACTS+=("$rel")
}

# hook_json <src> — the Cursor hooks manifest (cursor only). install_file skips an existing
# .cursor/hooks.json (no --force), so we never clobber hooks you already have. The hooks then
# stay Not wired until you merge the entries that this function prints.
hook_json() {
  if harness_enabled cursor; then
    if [ -e "$TARGET/.cursor/hooks.json" ] && [ "$FORCE" != "1" ]; then
      HOOKS_NOT_WIRED=1
      echo "! $TARGET/.cursor/hooks.json exists, so it was not changed. Not wired."
      echo "  Merge these entries into its beforeShellExecution list:"
      sed -n '/"command"/p' "$REPO_ROOT/optional/cursor-hooks/$1" | sed 's/^ */    /'
    fi
    _install "optional/cursor-hooks/$1" ".cursor/hooks.json"
  else
    gated=$((gated + 1))
  fi
  return 0
}

# hook_script <name> — a Cursor hook script under .cursor/hooks/ (cursor only). hooks.json
# invokes these via `bash .cursor/hooks/<name>`, so no executable bit is required.
hook_script() {
  if harness_enabled cursor; then _install "optional/cursor-hooks/$1" ".cursor/hooks/$1"; else gated=$((gated + 1)); fi
  return 0
}

# write_cursor_router_rule — in minimal Cursor rule mode, install one small always-on
# router/guardrail rule instead of every workflow's detailed project rules.
write_cursor_router_rule() {
  harness_enabled cursor || return 0
  [ "${RULE_MODE:-minimal}" = "minimal" ] || return 0
  _install "templates/cursor-rules-agent-toolbelt-router.mdc" ".cursor/rules/agent-toolbelt-router.mdc"
}

# ---- Root instruction pointers ------------------------------------------------

AGENTS_BEGIN="<!-- BEGIN agent-toolbelt -->"
AGENTS_END="<!-- END agent-toolbelt -->"

# The same compact entry instructions serve every host. Skills own their task
# procedures and references, so the root block does not list installed packs.
toolbelt_instructions_block() {
  printf '%s\n' "$AGENTS_BEGIN"
  install_copy "$REPO_ROOT/templates/agent-toolbelt-instructions.md" /dev/stdout
  printf '%s\n' "$AGENTS_END"
}

# write_marked_pointer_file <file> <display-name> — replace only the managed block.
write_marked_pointer_file() {
  local f="$1" display="$2" block tmp blkfile
  block="$(toolbelt_instructions_block; printf x)"
  block="${block%x}"

  if [ ! -f "$f" ]; then
    if [ "$DRY_RUN" = "1" ]; then
      echo "+ would create $display: $f"; created=$((created + 1)); return 0
    fi
    ensure_dir "$(dirname "$f")"
    printf '%s' "$block" > "$f" || exit 1
    stamp_record "$f#agent-toolbelt"
    echo "+ installed: $f"; created=$((created + 1)); return 0
  fi
  if ! grep -q "^$AGENTS_BEGIN\$" "$f"; then
    if [ "$DRY_RUN" = "1" ]; then
      echo "~ would update $display block: $f"; updated=$((updated + 1)); return 0
    fi
    { printf '\n'; printf '%s' "$block"; } >> "$f" || exit 1
    stamp_record "$f#agent-toolbelt"
    echo "~ updated: $f"; updated=$((updated + 1)); return 0
  fi
  # Splice the block in place. The block is read from a temp file rather than an
  # awk -v var: BSD/macOS awk rejects a literal newline in a -v value ("newline in
  # string"), which would break every re-install over an existing AGENTS.md.
  # Copy the result back with cat, not mv: mv replaces a CLAUDE.md -> AGENTS.md
  # symlink with a regular file and gives the file the 0600 mode of the temp file.
  blkfile="$(mktemp "$(dirname "$f")/.agents-block.XXXXXX")" || exit 1
  printf '%s' "$block" > "$blkfile" || { rm -f "$blkfile"; exit 1; }
  tmp="$(mktemp "$(dirname "$f")/.AGENTS.md.XXXXXX")" || { rm -f "$blkfile"; exit 1; }
  awk -v b="$AGENTS_BEGIN" -v e="$AGENTS_END" -v bf="$blkfile" '
    $0==b { while ((getline line < bf) > 0) print line; close(bf); skip=1; next }
    skip && $0==e { skip=0; next }
    skip { next }
    { print }
  ' "$f" > "$tmp" || { rm -f "$tmp" "$blkfile"; exit 1; }
  # A rerun with the same block text changes nothing, so it does not count as an update.
  if cmp -s "$tmp" "$f"; then
    rm -f "$tmp" "$blkfile"
    stamp_record "$f#agent-toolbelt"
    echo "= unchanged: $display block in $f"; skipped=$((skipped + 1)); return 0
  fi
  if [ "$DRY_RUN" = "1" ]; then
    rm -f "$tmp" "$blkfile"
    echo "~ would update $display block: $f"; updated=$((updated + 1)); return 0
  fi
  cat "$tmp" > "$f" || { rm -f "$tmp" "$blkfile"; exit 1; }
  rm -f "$tmp" "$blkfile"
  stamp_record "$f#agent-toolbelt"
  echo "~ updated: $f"; updated=$((updated + 1)); return 0
}

# write_agents_md — write compact entry instructions in $TARGET/AGENTS.md.
# Only runs when cursor or codex is selected (the AGENTS.md-consuming harnesses).
write_agents_md() {
  harness_enabled cursor || harness_enabled codex || return 0
  write_marked_pointer_file "$TARGET/AGENTS.md" "AGENTS.md"
}

# write_claude_md — same pointer block for Claude Code, which reads
# CLAUDE.md rather than AGENTS.md.
write_claude_md() {
  harness_enabled claude || return 0
  write_marked_pointer_file "$TARGET/CLAUDE.md" "CLAUDE.md"
}
