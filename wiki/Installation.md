# Installation

The native cross-host plugin is the primary installation path. The repository
root exposes 52 skills from one canonical tree. Install it from GitHub:

| Host | Install | Update | Call a skill |
|---|---|---|---|
| Claude Code | `claude plugin marketplace add Ryan-Thurman/agent-toolbelt`<br>`claude plugin install agent-toolbelt@agent-toolbelt` | `claude plugin marketplace update agent-toolbelt`<br>`claude plugin update agent-toolbelt@agent-toolbelt` | `/agent-toolbelt:skill-name` |
| Codex | `codex plugin marketplace add Ryan-Thurman/agent-toolbelt`<br>`codex plugin add agent-toolbelt@agent-toolbelt` | `codex plugin marketplace upgrade agent-toolbelt`<br>`codex plugin add agent-toolbelt@agent-toolbelt` | `$` or `/skills`, then `agent-toolbelt:skill-name` |
| Antigravity | `agy plugin install https://github.com/Ryan-Thurman/agent-toolbelt` | Run the install command again | `/skill-name` |
| Pi (not tested) | `pi install git:github.com/Ryan-Thurman/agent-toolbelt` | `pi update --extensions` | `/skill:skill-name` |
| Grok Build (formerly Cursor) | The desktop app loads the plugin that you installed in Claude Code. Without Claude Code, run `./build-cursor-plugin.sh ~/.cursor/plugins/local/agent-toolbelt` in a clone | Update the Claude Code plugin, or `git pull` and build again. Then restart the app | `/skill-name` |
| Cursor CLI (local clone) | `cursor-agent --plugin-dir /path/to/agent-toolbelt` | `git pull` in the clone | `/skill-name` |

Natural-language requests can also match skills.
The [offline portal](../portal/generated/index.html)
owns discovery and examples. Its setup page shows the same install and update
commands. The catalog check fails when the README table and the catalog differ.
On wider screens, the install tabs wrap to keep each host visible. On phones,
the Install link opens the setup page.

When an update reaches you:

- Claude Code compares the `version` field. A GitHub install changes only when a release increases the version.
  Third-party marketplaces do not update automatically by default, so run the two update commands.
- Antigravity replaces its copy each time you run the install command.

For development, use your local clone in place of the GitHub name:

```sh
claude plugin marketplace add /path/to/agent-toolbelt   # reads the clone in place at each session start
claude plugin install agent-toolbelt@agent-toolbelt
codex plugin marketplace add /path/to/agent-toolbelt    # copies the clone: run "plugin add" again after a change
codex plugin add agent-toolbelt@agent-toolbelt
agy plugin install /path/to/agent-toolbelt              # copies the clone: run again after a change
```

To try the clone for one Claude Code session, run `claude --plugin-dir /path/to/agent-toolbelt`.

Know these limits:

- Claude Code gives all skill descriptions together 1% of the context window. In a 200k window, the Toolbelt
  descriptions do not fit, and Claude Code then lists the skill names only. To keep the descriptions, set
  `"skillListingBudgetFraction": 0.03` in `~/.claude/settings.json`. This uses more context in each session.
- Codex can list skill names without descriptions. To include them, set `omit_skill_descriptions = false`
  under `[features]` in `~/.codex/config.toml`.
- In one host, use the plugin or `install.sh`, not both. With both, the host lists each skill two times.
- Grok Build is the new name of Cursor since November 2026. The files, folders, and `--harness cursor` keep the old name.
  Its new `grok` CLI is not tested with the Toolbelt.
- Grok Build loads Claude Code plugins only when its setting for third-party plugins is on. If the skills do not show,
  check that setting, or use the private build.
- In Grok Build, use the Claude Code plugin or the private build, not both. With both, it lists each skill two times.

`install.sh` is the second path, for a project that needs files in its own tree.

## Optional project-scoped compatibility install

`./install.sh` remains available when a project needs local commands, templates,
workflow files, rules, or opt-in hooks. It answers **which packs**, **which
harness(es)**, and **into which folder**:

```sh
./install.sh --harness <cursor|claude|codex|all> <pack ...|all> <target-folder>
```

The most common command: install every standard pack into one project for Cursor:

```sh
./install.sh --harness cursor all /path/to/project
```

Other shapes:

```sh
./install.sh --list                                          # list the available packs
./install.sh --harness cursor phased-delivery ~/pilot    # one pack, one harness
./install.sh --harness cursor,claude bug-to-fix simplify-code shape-up ~/project
./install.sh --harness all react-quality ~/project
./install.sh --harness all all ~/project                     # every standard pack, every harness
```

`all` leaves out the private packs, the deprecated aliases, and the opt-in
`cursor-hooks` pack. Name `cursor-hooks` in the pack list to install it. The pack
writes these files for Cursor:

- `.cursor/hooks.json`, with the `git commit` and `git push` entries
- `.cursor/hooks/doc-sync-guard.sh` and `.cursor/hooks/review-nudge.sh`

Every install also writes the shared writing contracts under `.agents/shared/contracts/`.
A Cursor install also writes `.cursor/rules/agent-toolbelt-router.mdc` and the `AGENTS.md`
pointer block. These files come from the installer, not from the hooks pack.

The installer never overwrites an existing `.cursor/hooks.json` without `--force`. It
prints the two entries to merge into that file. The hooks stay Not wired until you merge
them. Do not use `--force` for the merge, because it replaces the whole file.

New to the compatibility installer? Read [Workflows](Workflows.md) for the shared workflow entry points.

After install, open the target folder and run `/workflow-router` (installed with
`phased-delivery` or `all`) or a specific pack's entry command from chat.

Each pack's file list lives in `install/<pack>.sh`. The shared logic is in
`install/lib.sh`. Use `--dry-run` to preview and `--force` only when replacing a
previous install:

```sh
./install.sh --dry-run --harness cursor phased-delivery /path/to/pilot-folder
```

On macOS, non-developer pilot users can double-click `install.command`, which
asks which pack(s) to install, which harness(es), whether to sweep child repos,
and then the target folder (drag it into the Terminal prompt and press Enter).

### Install stamp

A non-dry-run install writes `.agents/.toolbelt-stamp.json` in the target. The stamp records:

- the Toolbelt `version`, `tag`, `commit`, and `dirty` state, with `origin` set to `public`
- the sorted `harnesses` and the sorted, resolved `packs`, including `# DEPENDS:` additions
- `installed_at`, in UTC
- `files`: each file the installer wrote or found identical under `--force`, mapped to its
  `sha256:` hash. Each maintained pointer block is keyed `<file>#agent-toolbelt`. Its hash covers
  only the lines between the markers.

A later install merges its harnesses, packs, and files into the existing stamp, so an
incremental install keeps the full record. A rerun with the same inputs changes only
`installed_at`. Files that the installer skipped because they already existed are not recorded.
`--dry-run` writes no stamp and prints the stamp path that a real run writes.

The public stamp is safe to commit. It holds no machine paths and no private pack names.

A private pack, such as `auto-agent-contract`, is recorded in
`.agents/.toolbelt-private-stamp.json` instead, with `origin` set to `private`. The installer prints a
warning when it writes this file. Keep it untracked, for example in `.git/info/exclude`.

The stamp is written by `install/stamp.py`, so the installer needs `python3` (standard library only)
for this step. Without `python3`, the install succeeds, prints a warning, and writes no stamp.

### Installed files in a team repository

An `all` install adds several hundred files to each target. Git lists them as
untracked. Choose one approach before the first install in a team repository:

- Commit `.agents/`, `.cursor/`, `.claude/`, `AGENTS.md`, and `CLAUDE.md`, so every clone
  gets the same files.
- Add `.agents/`, `.cursor/`, and `.claude/` to `.gitignore`, and run the installer in each
  clone. Commit the pointer blocks in `AGENTS.md` and `CLAUDE.md` either way.

The installer does not change `.gitignore`. Run `git status --short` to list the installed
files before you commit them.

## First repository setup

An installation provides agent workflows, templates, and pointers. The target
repository still needs a small amount of repository-owned policy before agents
can consistently implement and review code in its local style.

### Baseline files

| Artifact | Create or update | Ownership |
|---|---|---|
| The existing canonical style owner, or root `STYLE_GUIDE.md` when no owner exists | Run `/style-guide-init`. Use repository instructions, enforced configuration, representative code and tests, domain vocabulary, and accepted external standards as evidence. A newly created guide remains `Status: Draft` until maintainers approve it. | Team-owned and tracked. Keep the rules here, not duplicated in agent pointer files. |
| Root `.pr-review.md` | Run `/pr-review-init`. Remove generic sections that lack evidence and review the resulting priorities before committing them to the base branch. | Team-owned and tracked. PR review reads the base-branch copy so a change cannot weaken its own review policy. |
| Root `AGENTS.md` and/or `CLAUDE.md` | Let `install.sh` maintain its compact entry instructions between markers. Merge around existing content and add only a concise pointer to the canonical style owner when one is needed. | Installer-maintained pointer block plus any existing team-owned instructions. |

An existing `CONTRIBUTING.md`, engineering handbook, or repository-specific
standards document can already be the canonical style owner. Update that owner
instead of adding a competing `STYLE_GUIDE.md`.

### Conditional and generated artifacts

Do not create empty documents to make the repository look complete:

- Product-discovery reports, QA test cases, threat models, and security audits
  are work artifacts. Create one from the corresponding installed template only
  when a real request supplies evidence and scope, and place it according to the
  repository's existing documentation convention.
- `.atb-work/pr-improve/<target-slug>/` contains generated baselines, diffs, and
  ledgers for a bounded improvement loop. It is scratch state and must remain
  ignored.
- Installed `.agents/`, `.cursor/`, and `.claude/` content is workflow machinery,
  not a substitute for repository policy.

### React quality specialists

Install `react-quality` to include the five web React specialist packs, or install any of them
separately. The [React quality specialists](Utilities.md#react-quality-specialists) section
describes each one:

```sh
./install.sh --harness all react-quality /path/to/project
./install.sh --harness cursor vercel-react-best-practices /path/to/project
```

The packs preserve the substantive MIT-licensed upstream rules as progressive
disclosure references. They are conditional guidance, not universal repository
policy. The baseline's React rule scan lists the installed
`vercel-composition-patterns`, `vercel-react-best-practices`,
`use-effect-killer`, `vercel-react-view-transitions`,
`vercel-web-interface-guidelines`, and
`vercel-react-native-skills` rules that changed code triggers. Check the
repository's React/Next versions, runtime boundaries, local conventions, and
concrete performance impact before applying a rule.

Repository bootstrap is complete when:

- exactly one canonical style owner is named, its evidence paths resolve, and
  weak or conflicting conventions are recorded as decisions rather than facts,
- the team baseline and any local TypeScript/React deviations are explicit,
  without repeating formatter or linter configuration in prose,
- `.pr-review.md` contains only repository-relevant priorities and is ready for
  team review on the base branch,
- agent instruction files point to policy instead of maintaining duplicate
  copies, and
- no placeholders, empty conditional artifacts, or accidentally tracked
  `.atb-work/` files remain.

## Choosing harnesses

`--harness` is required (there is no implicit default) and takes a comma-separated
list of `cursor`, `claude`, `codex`, or `all`. Only the selected harness' files are
written:

| Harness | Installs |
|---|---|
| `cursor` | `.cursor/commands/`, `.cursor/rules/`, and a root `AGENTS.md` pointer block |
| `claude` | `.claude/commands/`, `.claude/skills/` links, and a root `CLAUDE.md` pointer block |
| `codex` | A root `AGENTS.md` pointer block |
| All selections | One shared `.agents/` tree with `skills/`, `shared/contracts/`, `templates/`, `workflows/`, and `examples/` |

The installer migrates existing `.atb/` files into `.agents/` before it installs
selected packs. It removes matching duplicates and updates installed Toolbelt paths,
including packs outside the current selection. Other `.agents/` files remain in place.

If copies differ after path conversion, the installer stops before migration.
Merge the reported files, then rerun the command. The `--force` flag does not
resolve migration conflicts. Use `--dry-run` to preview migration without writes.
The ignored `.atb-work/` directory keeps its current name.

## Claude Code skill links

Claude Code loads project skills from `.claude/skills/`, not from `.agents/skills/`. For the `claude` harness,
the installer makes one relative link for each installed skill:
`.claude/skills/<name>` points to `../../.agents/skills/<name>`. The stamp records the links under `links`.

- The installer never replaces a path that exists, also not with `--force`. It prints `not linked` for that skill.
- If `.claude` or `.claude/skills` is itself a link or a file, the installer makes no skill links.
- A skill takes precedence over a `.claude/commands/` file with the same name, so `/name` then starts the skill.

### The renamed `simplify` pack

The `simplify` pack is `simplify-code` since v1.6.0, because Claude Code has a built-in `simplify` skill.
The installer does not remove old copies, and it does not update a file that exists unless you use `--force`.
To upgrade a project:

1. Check the installed Toolbelt files for local edits, because `--force` replaces them.
2. Install all the packs of the project again with `--force`, and use `simplify-code` in place of `simplify`.
   Other packs also name the skill. For example, an old `/code-smell` command starts the skill `simplify`,
   which is then the built-in skill of Claude Code that applies its edits at once.
3. Delete the old copies:
   - `.agents/skills/simplify/`
   - `.claude/skills/simplify`, if a link exists
   - `.claude/commands/simplify.md` and `.cursor/commands/simplify.md`

## Cursor routing rule

Cursor installs write one minimal routing rule:

```sh
./install.sh --harness cursor all /path/to/project
```

The install writes one small always-on router/guardrail rule at
`.cursor/rules/agent-toolbelt-router.mdc`. The rule tells the agent to read the
shared writing rules before responding and the documentation rules before writing
project documents. The selected skill supplies its references and templates.

The root `AGENTS.md` and `CLAUDE.md` blocks contain the same writing-rule pointers
and instructions to load matching skills. Reinstalling replaces the old workflow
catalog inside the Toolbelt markers, including without `--force`.
Content outside those markers remains in place.
If `CLAUDE.md` is a symlink to `AGENTS.md`, the installer writes through the link.
The link and the file mode stay the same, and the file gets one block.

Existing Cursor rules remain unchanged without `--force`.
To refresh the routing rule, review local edits and rerun the install command with `--force`.
That flag replaces existing files selected by the install command.

The former `--rules full` option is retired.
The target repository owns process rules, forms, and approval requirements.

The installer does not delete rules from earlier installations.
Review each old rule against its owner before removing it.
Preserve project-owned rules and local changes.
Read [the ownership boundary](../README.md#what-belongs-here) before an update.

## Polyrepo / `--sweep`

For repos kept side-by-side under a common parent, `--sweep` treats the target as
the **parent** and installs into it **and** every immediate child git repo, so the
tooling works both inside a single repo and across the whole application:

```sh
./install.sh --sweep --harness cursor all /path/to/parent
```

Each level is a self-contained install with its own `.agents/` folder (commands
reference the skills tree by path), root instruction pointer files, and selected
`.cursor/rules` routing rule, so a repo opened on its own carries its guardrails.

**Multi-root caveat (verified against Cursor):** in a Cursor multi-root workspace,
only the **top root's `AGENTS.md`** reliably loads into context (nested per-repo
`AGENTS.md` files do not auto-apply), and per-root `.cursor/rules` are not applied
consistently across the session. This is a documented Cursor limitation, not an
installer issue. The per-repo project rules this installs are reliable when you
**open a single repo as the project**. For always-on behavior across the *whole
application* in a multi-root workspace, promote those rules to **Cursor User Rules**
(Settings -> Rules, Skills, Subagents -> User) instead of relying on a repo's
`.cursor/rules`.

## Cross-host plugin

The repository root is the canonical plugin package. It contains
one shared `skills/` tree with 52 on-demand skills, and these manifests:

| Host | Manifest | Marketplace catalog |
|---|---|---|
| Claude Code | `.claude-plugin/plugin.json` | `.claude-plugin/marketplace.json` |
| Codex | `.codex-plugin/plugin.json` | `.agents/plugins/marketplace.json` |
| Grok Build (formerly Cursor) | `.cursor-plugin/plugin.json` | None |
| Antigravity | `plugin.json` | None |
| Pi | The `pi` key in `package.json` | None |

The Claude Code and Grok Build plugins also load 36 commands from `commands/`: each command that has no skill of
the same name. A command starts one mode or step of a skill. Claude Code adds a prefix, for example
`/agent-toolbelt:code-smell`. Grok Build uses `/code-smell`. When a project has its own command of the same name,
Grok Build shows the project command. Grok Build reads `.cursor-plugin/plugin.json` before the Claude Code manifest,
so both manifests list the commands. The Codex plugin loads no commands, so name the skill and the step there.
`install.sh` installs all commands for Cursor and Claude Code.

No plugin has hooks. The `cursor-hooks` pack remains available through `install.sh`, but its manifest and
scripts live under `optional/cursor-hooks/` so installing the plugin does not enable hooks automatically.

The Claude and Codex catalogs also have an optional Auto Agent entry.

Keep the root `plugin.json`. Without it, Antigravity reads the Claude Code manifest and also converts each
file in `commands/` to a skill. That gives 120 skills in place of 52.

Cursor's public marketplace requires review and a manual submission at
`https://cursor.com/marketplace/publish`. Publishing has not been performed.
Until approval, use the Claude Code plugin, the private build, or `cursor-agent --plugin-dir`.

Validate the package and all catalogs from the repository root:

```sh
scripts/check-plugin-package.sh
```

This check verifies the root manifests, aligned version and identity metadata,
both catalog source paths, all 52 canonical skills, and that default plugin
payloads do not include hooks or always-on rules. Claude's installed validator is
run as part of the check. Run the repository check script from the clone rather
than relying on an installation-specific validator path.
The steps run in parallel, and the script prints the time of each step. A failed
step prints its full log. Set `ATB_CHECK_SERIAL=1` to run the steps one at a time.

### Skill security scan

CI runs a static security scan of `skills/`, `commands/`, and `shared/` with NVIDIA
SkillSpector (Apache-2.0).
The scan runs in no-LLM mode. It sends no file content to a model provider and
needs no API key. CI installs SkillSpector 2.14.0 and its dependencies from
`scripts/skill-security-requirements.txt`. For the local command, install SkillSpector
2.14.0 and use this command:

```sh
ATB_REQUIRE_SKILL_SECURITY=1 python3 scripts/check-skill-security.py
```

The committed baseline, `scripts/skill-security-baseline.json`, lists the findings
that the regression check permits. The check fails for a new finding or a missing
result. It lists the skills and folders with partial analysis.
Moving a line does not create a finding. The check reports findings that disappear.

Each of the three folders has a time limit of 600 seconds. If a folder scan does not
finish or fails, the check reports the folder as "not scanned" and exits 2. Then it
does not compare the findings and does not write the baseline.

The repository owner accepts each new finding. After the owner accepts all new findings,
run `python3 scripts/check-skill-security.py --update-baseline`. If the owner accepts only
some of them, add only those entries to the baseline by hand. Then commit the baseline change with the reason in the pull request.

Without SkillSpector, the script prints a skip message and exits 0. The package check
still passes. The fixture tests for the comparison logic run in the package check and
need no scanner.

### Optional auto-agent package

The unattended runner contract and its legacy Dev Lite adapter live in the separate
[Auto Agent plugin](../plugins/agent-toolbelt-auto-agent/README.md). Neither the
standard native plugin nor `install.sh all` includes those skills. Install
`agent-toolbelt-auto-agent@agent-toolbelt` explicitly from the Codex or Claude
marketplace, load its directory in Cursor, or use the compatibility installer:

```sh
./install.sh --harness all auto-agent-contract /path/to/project
```

### One private plugin build for all projects

Instead of installing into each repo, you can bundle the toolbelt as a **private,
user-scoped plugin** for Grok Build, formerly Cursor. Its skills and commands become available in *every* project from a
single install, with nothing published. `build-cursor-plugin.sh` assembles the plugin:

```sh
./build-cursor-plugin.sh ~/.cursor/plugins/local/agent-toolbelt
# then quit the app and open it again
```

Notes:
- **Skills** are the reliable, self-contained unit here, and Cursor auto-discovers them
  globally and surfaces them on demand with the same `agents/openai.yaml` metadata
  shipped by per-repo installs. This is the main reason to use the plugin.
- **Rules are omitted by default**: the routing rule is `alwaysApply: true`,
  and a user-scoped plugin will fire it in *every* project. Pass `--with-rules` only
  if you want that. For scoped, per-project rules, use the per-repo `install.sh` instead.
- **Commands** are the 36 that the manifest lists. For project files with
  `.agents/` paths, use `install.sh --harness cursor`.

To update, run the build again. It refuses a folder with content that is not from a build.
Do not use a symlink: the app rejects a link to a folder outside `~/.cursor/plugins/local`.
