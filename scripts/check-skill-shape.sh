#!/usr/bin/env bash
# Validate the lightweight shape constraints for runtime skills.

set -u

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
status=0
description_limit=45
# Hosts load all descriptions into each session and cut a long list. This is the
# limit in characters for their sum. Shorten text instead of raising it.
description_total_limit=13000
description_total=0
description_lengths=""
# An allowed-tools entry is one script of the skill's own scripts/ folder, or the
# one command below. The script name has no slash, so a path cannot leave that
# folder. The check does not prove that a script is read-only. See skills/README.md.
allowed_tools_entry='^ *- Bash\(python3 "\$\{CLAUDE_SKILL_DIR\}/scripts/([A-Za-z0-9_-]+\.py)" \*\)$'
# Exact text only: a wider git pattern also pre-approves commands that change things.
allowed_command_entry='^ *- Bash\(git worktree list \*\)$'
# Routing check: a description should say what the skill is for and what it is
# not for. It only warns, so existing skills can be fixed over time.
# Set SKILL_SHAPE_STRICT_ROUTING=1 to make a warning fail the check.
routing_warnings=0

# installed_skill_files <pack> — print each file of skills/<pack>/ that
# install/<pack>.sh installs, relative to the skill folder. It runs the pack
# function in a subshell with _install replaced, so nothing is written.
installed_skill_files() {
  (
    TARGET=/nonexistent
    DRY_RUN=1
    FORCE=0
    HARNESS_ENABLED=" cursor claude codex "
    CURRENT_PACK="$1"
    # shellcheck source=../install/lib.sh
    . "$ROOT/install/lib.sh"
    _install() { printf '%s\n' "$2"; }
    # shellcheck disable=SC1090
    . "$ROOT/install/$1.sh"
    "pack_${1//-/_}"
  ) 2>/dev/null | sed -n "s#^\.agents/skills/$1/##p" | sort -u
}

# normalize_path <base> <path> — print <base>/<path> with "." and ".." segments
# removed, for example "./references/a.md" -> "references/a.md". Return 1 when
# the path goes above <base>'s root. It works in bash 3.2.
normalize_path() {
  local IFS=/ part
  local -a parts out
  out=()
  read -ra parts <<< "$1/$2"
  for part in "${parts[@]}"; do
    case "$part" in
      ""|.) ;;
      ..)
        [ "${#out[@]}" -gt 0 ] || return 1
        unset "out[$((${#out[@]} - 1))]"
        ;;
      *) out+=("$part") ;;
    esac
  done
  [ "${#out[@]}" -gt 0 ] || return 1
  printf '%s\n' "${out[*]}"
}

for skill_md in "$ROOT"/skills/*/SKILL.md; do
  skill_rel="${skill_md#"$ROOT"/}"
  skill_dir="$(dirname "$skill_md")"
  skill_name="$(basename "$skill_dir")"
  install_file="$ROOT/install/$skill_name.sh"

  if [ "$(sed -n '1p' "$skill_md")" != "---" ]; then
    echo "! $skill_rel: frontmatter must start on line 1" >&2
    status=1
    continue
  fi

  if grep -Eq '`(shared|skills|templates|workflows)/' "$skill_md" \
    && ! grep -q '^Toolbelt paths: .*${CLAUDE_PLUGIN_ROOT}' "$skill_md"; then
    echo "! $skill_rel: root-relative paths need the \"Toolbelt paths:\" line for plugin installs" >&2
    status=1
  fi

  frontmatter="$(sed -n '2,/^---$/p' "$skill_md" | sed '$d')"
  name_count="$(printf '%s\n' "$frontmatter" | grep -c '^name:')"
  description_count="$(printf '%s\n' "$frontmatter" | grep -c '^description:')"

  if [ "$name_count" -ne 1 ]; then
    echo "! $skill_rel: expected exactly one name field" >&2
    status=1
  fi
  if [ "$description_count" -ne 1 ]; then
    echo "! $skill_rel: expected exactly one description field" >&2
    status=1
  fi

  unexpected_keys="$(printf '%s\n' "$frontmatter" | grep -E '^[A-Za-z0-9_-]+:' | grep -Ev '^(name|description|allowed-tools|effort):' || true)"
  if [ -n "$unexpected_keys" ]; then
    echo "! $skill_rel: unexpected frontmatter keys:" >&2
    printf '%s\n' "$unexpected_keys" >&2
    status=1
  fi

  allowed_count="$(printf '%s\n' "$frontmatter" | grep -c '^allowed-tools:')"
  if [ "$allowed_count" -gt 1 ]; then
    echo "! $skill_rel: expected at most one allowed-tools field" >&2
    status=1
  elif [ "$allowed_count" -eq 1 ]; then
    # The text after the key, then each line up to the next top-level key.
    allowed_lines="$(printf '%s\n' "$frontmatter" | awk '
      /^allowed-tools:/ { in_field = 1; sub(/^allowed-tools:[[:space:]]*/, ""); if ($0 != "") print; next }
      /^[A-Za-z0-9_-]+:/ { in_field = 0 }
      in_field
    ')"
    if [ -z "$allowed_lines" ]; then
      echo "! $skill_rel: allowed-tools has no entry" >&2
      status=1
    fi
    while IFS= read -r line; do
      [ -n "$allowed_lines" ] || break
      [[ "$line" =~ $allowed_command_entry ]] && continue
      if [[ ! "$line" =~ $allowed_tools_entry ]]; then
        echo "! $skill_rel: allowed-tools takes only list entries of the form - Bash(python3 \"\${CLAUDE_SKILL_DIR}/scripts/<name>.py\" *) or - Bash(git worktree list *), found: $line" >&2
        status=1
      elif [ ! -f "$skill_dir/scripts/${BASH_REMATCH[1]}" ]; then
        echo "! $skill_rel: allowed-tools names a missing script scripts/${BASH_REMATCH[1]}" >&2
        status=1
      fi
    done <<< "$allowed_lines"
  fi

  # effort is optional, with the values of Claude Code. The value includes any
  # continuation line or second effort key, so both fail.
  if printf '%s\n' "$frontmatter" | grep -q '^effort:'; then
    effort="$(printf '%s\n' "$frontmatter" | awk '
      { sub(/[[:space:]]+$/, "") }
      /^effort:/ { in_effort = 1; sub(/^effort:[[:space:]]+/, ""); print; next }
      /^[[:space:]]*(#|$)/ { next }
      /^[^[:space:]]/ { in_effort = 0 }
      in_effort
    ')"
    case "$effort" in
      low|medium|high|xhigh|max) ;;
      *)
        echo "! $skill_rel: effort must be one plain value: low, medium, high, xhigh, or max" >&2
        status=1
        ;;
    esac
  fi

  description="$(printf '%s\n' "$frontmatter" | sed -n 's/^description:[[:space:]]*//p')"
  # The description must be one line, plain or quoted. A YAML block scalar (| or >,
  # with optional chomping or indent indicators and an optional comment), an empty
  # value, or an indented continuation line starts a multi-line value, which hosts
  # parse differently. Quoted "|" and '|' are plain values and pass.
  if printf '%s\n' "$description" | grep -Eiq "^[[:space:]]*(#.*)?$|^(''|\"\"|null|~)([[:space:]]+#.*)?[[:space:]]*$"; then
    echo "! $skill_rel: description must be a single line on the description: line" >&2
    status=1
  elif printf '%s\n' "$description" | grep -Eq '^[|>][-+0-9]*([[:space:]]+#.*)?[[:space:]]*$'; then
    echo "! $skill_rel: description uses a YAML block scalar (| or >); write one plain or quoted line" >&2
    status=1
  fi
  continuation="$(printf '%s\n' "$frontmatter" | awk '
    /^description:/ { in_description = 1; next }
    /^[[:space:]]*#/ { next }
    /^[^[:space:]]/ { in_description = 0 }
    in_description && /^[[:space:]]+[^[:space:]]/ { print; exit }
  ')"
  if [ -n "$continuation" ]; then
    echo "! $skill_rel: description continues on an indented line; write one plain or quoted line" >&2
    status=1
  fi

  if [ -n "$description" ]; then
    word_count="$(printf '%s\n' "$description" | wc -w | tr -d ' ')"
    if [ "$word_count" -gt "$description_limit" ]; then
      echo "! $skill_rel: description has $word_count words, limit is $description_limit" >&2
      status=1
    fi
    # Count characters, not bytes, in any locale: drop UTF-8 continuation bytes.
    char_count="$(printf '%s' "$description" | LC_ALL=C tr -d '\200-\277' | wc -c | tr -d ' ')"
    description_total=$((description_total + char_count))
    description_lengths+="$char_count $skill_rel"$'\n'
  fi

  if [ -n "$description" ]; then
    lower_description="$(printf '%s' "$description" | tr '[:upper:]' '[:lower:]')"
    if ! printf '%s' "$lower_description" | grep -Eq '(^|[^a-z])(use|used|run|apply|plan|write|review|produce)[^.]*(when|before|after|for|to)([^a-z]|$)|(^|[^a-z])when([^a-z]|$)'; then
      echo "~ $skill_rel: description does not say what the skill is for (add \"Use when ...\")" >&2
      routing_warnings=$((routing_warnings + 1))
    fi
    if ! printf '%s' "$lower_description" | grep -Eq '(^|[^a-z])(not for|not a|not to|never|detect-only|read-only|analysis only|plan output only|only for|only when|only for|use [a-z][a-z-]* (for|to|when|instead|directly)|without |does not|do not|no code)'; then
      echo "~ $skill_rel: description does not say what the skill is NOT for (add \"Not for ...\" or \"Use <other-skill> for ...\")" >&2
      routing_warnings=$((routing_warnings + 1))
    fi
  fi

  refs="$(grep -Eo 'shared/contracts/references/[-A-Za-z0-9_./]+\.md|skills/[-A-Za-z0-9_./]+/references/[-A-Za-z0-9_./]+\.md|references/[-A-Za-z0-9_./]+\.md' "$skill_md" | sort -u || true)"
  for ref in $refs; do
    case "$ref" in
      shared/*)
        target="$ROOT/$ref"
        ;;
      skills/*)
        target="$ROOT/$ref"
        ;;
      *)
        target="$skill_dir/$ref"
        ;;
    esac
    if [ ! -f "$target" ]; then
      echo "! $skill_rel: missing referenced file $ref" >&2
      status=1
    fi
  done

  invocation_terms="$(grep -En 'user-invoked|model-invoked|disable-model-invocation' "$skill_md" || true)"
  if [ -n "$invocation_terms" ]; then
    echo "! $skill_rel: misleading invocation-model wording:" >&2
    printf '%s\n' "$invocation_terms" >&2
    status=1
  fi

  sediment_terms="$(grep -En 'Credits|Lifts concepts|future .*CLI' "$skill_md" || true)"
  if [ -n "$sediment_terms" ]; then
    echo "! $skill_rel: top-level sediment should move to references or docs:" >&2
    printf '%s\n' "$sediment_terms" >&2
    status=1
  fi

  shared_refs="$(grep -RhoE 'shared/contracts/references/[-A-Za-z0-9_./]+\.md' "$skill_dir" | sort -u || true)"
  for shared_ref in $shared_refs; do
    shared_rel="${shared_ref#shared/contracts/}"
    if [ ! -f "$install_file" ]; then
      echo "! $skill_rel: references $shared_ref but install/$skill_name.sh is missing" >&2
      status=1
    elif ! grep -q "shared_contract $shared_rel" "$install_file"; then
      echo "! $skill_rel: references $shared_ref but install/$skill_name.sh does not install it" >&2
      status=1
    fi
  done

  # Each file of this skill's own references/ that SKILL.md or an installed file
  # names must be in the install. A file that does not exist in references/ is not
  # checked here: the path can name a file of the target project. A skill without
  # an install file installs nothing.
  installed=""
  not_installed="install/$skill_name.sh is missing"
  if [ -f "$install_file" ]; then
    not_installed="install/$skill_name.sh does not install it"
    installed="$(installed_skill_files "$skill_name")"
    case $'\n'"$installed"$'\n' in
      *$'\n'SKILL.md$'\n'*) ;;
      *)
        echo "! $skill_rel: install/$skill_name.sh does not install SKILL.md (or its pack function failed)" >&2
        status=1
        ;;
    esac
  fi
  # Scan each installed file, of any type. grep -I skips binary files, so
  # Markdown, JSON indexes, scripts and other text files are all read.
  installed_files=()
  while IFS= read -r source_rel; do
    [ -n "$source_rel" ] || continue
    [ -f "$skill_dir/$source_rel" ] && installed_files+=("$skill_dir/$source_rel")
  done < <(printf 'SKILL.md\n%s\n' "$installed" | sort -u)
  # The pattern takes the whole folder prefix, so a project path such as
  # docs/references/a.md does not count as this skill's references/a.md.
  # It accepts any extension (or none): the file test below removes each
  # match that is not a file of this skill's references/.
  own_pattern='([-A-Za-z0-9_.]+/)*references/[-A-Za-z0-9_./]+'
  # A Markdown link target is read from the folder of its own file, so b.md in
  # references/a.md is references/b.md. The "](" marks such a hit below.
  link_pattern='\]\([-A-Za-z0-9_./]+'
  while IFS= read -r hit; do
    [ -n "$hit" ] || continue
    source_rel="${hit%%:*}"
    source_rel="${source_rel#"$skill_dir"/}"
    raw_ref="${hit#*:}"
    # A sentence can end just after a path, as in "Read references/a.txt.".
    while :; do
      case "$raw_ref" in
        *.|*/) raw_ref="${raw_ref%?}" ;;
        *) break ;;
      esac
    done
    [ -n "$raw_ref" ] || continue
    # Remove "." and ".." segments before the path is classified. Read the path
    # from the skill folder, as the bare references/ form is read. A path that
    # starts with ./ or ../ in a file below the skill folder can also be read
    # from that file's folder, so check that reading too.
    source_dir="$(dirname "$source_rel")"
    case "$raw_ref" in
      "]("*) candidates="$(normalize_path "$source_dir" "${raw_ref#"]("}" || true)" ;;
      *) candidates="$(normalize_path . "$raw_ref" || true)" ;;
    esac
    case "$raw_ref" in
      ./*|../*)
        if [ "$source_dir" != "." ]; then
          from_source="$(normalize_path "$source_dir" "$raw_ref" || true)"
          if [ -n "$from_source" ] && [ "$from_source" != "$candidates" ]; then
            candidates="$candidates"$'\n'"$from_source"
          fi
        fi
        ;;
    esac
    while IFS= read -r own_ref; do
      [ -n "$own_ref" ] || continue
      own_ref="${own_ref#.agents/}"
      case "$own_ref" in
        references/*) ;;
        "skills/$skill_name/references/"*) own_ref="${own_ref#"skills/$skill_name/"}" ;;
        *) continue ;;
      esac
      [ -f "$skill_dir/$own_ref" ] || continue
      case $'\n'"$installed"$'\n' in
        *$'\n'"$own_ref"$'\n'*) ;;
        *)
          echo "! skills/$skill_name/$source_rel: names $own_ref but $not_installed" >&2
          status=1
          ;;
      esac
    done <<< "$candidates"
  done < <(
    [ "${#installed_files[@]}" -gt 0 ] || exit 0
    {
      grep -HIEo "$own_pattern" "${installed_files[@]}" 2>/dev/null
      for file in "${installed_files[@]}"; do
        if [[ "$file" == *.md ]]; then
          grep -HIEo "$link_pattern" "$file" 2>/dev/null
        fi
      done
    } | sort -u || true
  )

  metadata_file="$skill_dir/agents/openai.yaml"
  if [ ! -f "$metadata_file" ]; then
    echo "! $skill_rel: missing agents/openai.yaml metadata" >&2
    status=1
  fi

  if [ -f "$metadata_file" ]; then
    if grep -q '^interface:$' "$metadata_file"; then
      metadata_prefix='  '
      allowed_top_keys='^(interface|policy):'
      allowed_metadata_keys='^(  (display_name|short_description|default_prompt|allow_implicit_invocation)):'
    else
      metadata_prefix=''
      allowed_top_keys='^(display_name|short_description|default_prompt):'
      allowed_metadata_keys='^(display_name|short_description|default_prompt):'
    fi

    for key in display_name short_description default_prompt; do
      key_count="$(grep -c "^${metadata_prefix}$key:" "$metadata_file")"
      if [ "$key_count" -ne 1 ]; then
        echo "! ${metadata_file#"$ROOT"/}: expected exactly one $key field" >&2
        status=1
      else
        value="$(sed -n "s/^${metadata_prefix}$key:[[:space:]]*//p" "$metadata_file")"
        case "$value" in
          ""|\"\"|\'\')
            echo "! ${metadata_file#"$ROOT"/}: $key must not be empty" >&2
            status=1
            ;;
        esac
      fi
    done

    extra_keys="$(grep -E '^[A-Za-z0-9_-]+:|^  [A-Za-z0-9_-]+:' "$metadata_file" | grep -Ev "$allowed_top_keys|$allowed_metadata_keys" || true)"
    if [ -n "$extra_keys" ]; then
      echo "! ${metadata_file#"$ROOT"/}: unexpected metadata keys:" >&2
      printf '%s\n' "$extra_keys" >&2
      status=1
    fi
  fi
done

echo "skill descriptions: $description_total characters, limit is $description_total_limit; longest:"
printf '%s' "$description_lengths" | sort -k1,1nr -k2 | head -n 5 | sed 's/^/  /'
if [ "$description_total" -gt "$description_total_limit" ]; then
  echo "! skills: all descriptions have $description_total characters, limit is $description_total_limit; shorten descriptions" >&2
  status=1
fi

for ref in "$ROOT"/shared/contracts/references/*.md; do
  [ -f "$ref" ] || continue
  rel="${ref#"$ROOT"/shared/contracts/}"
  if ! grep -q "\"path\": \"$rel\"" "$ROOT/shared/contracts/manifest.json"; then
    echo "! shared/contracts/manifest.json: missing $rel" >&2
    status=1
  fi
done

# YAML validity of skill and command frontmatter, and skill names.
python3 "$ROOT/scripts/check-frontmatter.py" "$ROOT" || status=1

# Personal home paths leak one machine's layout into public text. A match is a
# home path that names a real user: /Users/<name>/, /home/<name>/, or
# <drive>:\Users\<name>\ (drive letter in either case).
# - Boundary: the path must start a line or follow a character outside
#   [A-Za-z0-9._~:/-]. This skips URLs such as https://host/home/x, because the
#   host text sits before the slash.
# - Passes: placeholders in angle brackets (never matched), [you] brackets, $VAR,
#   ${VAR}, %VAR%, and the names user, username, you, yourname, example, me, name,
#   runner, ubuntu, and Shared (case-insensitive). Under /home/, the route names
#   dashboard, index, login, logout, settings, and api also pass.
# - Never matched: ~/ and $HOME.
personal_dirs=()
for dir in skills shared commands templates workflows; do
  if [ -d "$ROOT/$dir" ]; then
    personal_dirs+=("$ROOT/$dir")
  fi
done
if [ "${#personal_dirs[@]}" -gt 0 ]; then
  boundary='(^|[^A-Za-z0-9._~:/-])'
  name_class='[^/\\[:space:]<>"`'"'"']+'
  personal_pattern="${boundary}/(Users|home)/${name_class}|${boundary}[A-Za-z]:\\\\[Uu]sers\\\\${name_class}"
  while IFS= read -r hit; do
    [ -n "$hit" ] || continue
    match="${hit#*:}"
    match="${match#*:}"
    # Drop the one boundary character that grep matched before the path.
    path="$(printf '%s' "$match" | sed -E 's#^[^/A-Za-z]##')"
    segment="$(printf '%s' "$path" | sed -E 's#^(/Users/|/home/|[A-Za-z]:\\[Uu]sers\\)##')"
    case "$segment" in
      \$*) continue ;;
    esac
    lower="$(printf '%s' "$segment" | sed -E 's/[]).,;:!?}]+$//' | LC_ALL=C tr '[:upper:]' '[:lower:]')"
    case "$lower" in
      user|username|you|yourname|example|me|name|runner|ubuntu|shared) continue ;;
      %*|\[*)
        if printf '%s' "$segment" | grep -Eq '^(%[^%]+%|\[[^]]+\])[]).,;:!?}]*$'; then
          continue
        fi
        ;;
    esac
    case "$path" in
      /home/*)
        case "$lower" in
          dashboard|index|login|logout|settings|api) continue ;;
        esac
        ;;
    esac
    echo "! ${hit%%:*}: personal home path $path; use a placeholder such as /Users/<you>/ or /home/user/" >&2
    status=1
  done < <(grep -rIEno "$personal_pattern" "${personal_dirs[@]}" 2>/dev/null || true)
fi

if [ "$routing_warnings" -gt 0 ]; then
  echo "warning: $routing_warnings routing finding(s): descriptions should state what a skill is for and not for" >&2
  if [ "${SKILL_SHAPE_STRICT_ROUTING:-0}" = "1" ]; then
    status=1
  fi
fi

if [ "$status" -eq 0 ]; then
  echo "ok: skill frontmatter, descriptions, metadata, references, shared contracts, and top-level wording are valid"
fi

exit "$status"
