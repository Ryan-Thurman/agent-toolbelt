# skills/

Agent **skills** live in one canonical folder per skill, each with a `SKILL.md`.
The native plugin exposes the 54 canonical skills across Cursor, Claude Code,
and Codex. Use the [offline portal](../portal/generated/index.html) for the
complete searchable catalog, taxonomy, examples, and workflow map.
This page documents authoring and copy ownership,
not a manually maintained second skill catalog.

The unattended runner skills live in the separate
[Auto Agent plugin](../plugins/agent-toolbelt-auto-agent/README.md) and are not
part of this standard skill tree.

`style-guide-init` derives and maintains contribution/style guidance from repo
evidence. It distinguishes policy, enforcement, observations and conflicts, and
ships a local checkpoint helper for changed-input detection.
Its skill references define extraction, maintenance, and validation.

Project-specific delivery skills belong to their project repositories.
See the [ownership boundary](../README.md#what-belongs-here).

For managed or resumed assignments, the [execution contract](../shared/contracts/references/execution.md)
defines compact task context, results, and authority.
The [execution schema](../shared/contracts/references/execution-schema.md) defines the optional JSON records and their checker.
`system-design` also maintains current repository maps. `handoff` can preserve evidence-backed execution lessons.
These are conditional procedures within existing skills.

The Vercel specialists preserve their substantive upstream rules under each
skill's `references/rules/` tree. They are not universal policy: repository
instructions, configuration, versions, runtime boundaries, and measured impact
remain authoritative. Install them individually. The `react-quality` convenience pack covers the
web specialists, and `vercel-react-native-skills` is a separate install.

## Canonical copies

`skills/phased-delivery/` is the **canonical** source. The repo also ships
`.agents/skills/phased-delivery/` as the repo-scoped Codex copy. The full tree
must stay byte-identical, including `SKILL.md`, `references/`, and
`agents/openai.yaml`. Edit the canonical tree, then mirror the change. Run
`scripts/check-skill-sync.sh` to verify the two copies match (also runnable in
CI).

The repository's `.cursor/commands/dev-*.md` files also mirror their canonical
`commands/dev-*.md` sources. The same check detects command drift.

## Skill authoring checklist

Use this checklist when creating or updating a skill:

- Keep runtime skills agent-invoked with a model-facing `description`. Human
  entry points belong in `commands/`. Do not add `disable-model-invocation` for
  runtime skills unless a future support-only artifact explicitly needs it.
- State in the description what the skill is for ("Use when ...") and what it is
  not for ("Not for ..." or "Use <other-skill> for ..."). Overlapping skills
  make routing matter. `scripts/check-skill-shape.sh` warns when either is
  missing (set `SKILL_SHAPE_STRICT_ROUTING=1` to fail instead).
- Write the `description` on one line, plain or quoted. Do not use a YAML block
  scalar such as `|` or `>`, even with a trailing comment. Do not continue the
  value on an indented line. `scripts/check-skill-shape.sh` fails on each.
- `allowed-tools` is optional. It holds only list entries of the form
  `Bash(python3 "${CLAUDE_SKILL_DIR}/scripts/<name>.py" *)`, or the exact text
  `Bash(git worktree list *)`, and `SKILL.md` writes the same command.
  Pre-approve only a script that changes nothing. Never pre-approve a script that runs a command
  from its caller or changes files. `scripts/check-skill-shape.sh` checks the form and that the file
  exists. The author and the reviewer check that the script is read-only.
  `pr-review` declares `tier-signals.py` and `fingerprint.py`. `worktree` declares
  `git worktree list`.
  As of 2026-12-28, `doc-drift` and `system-design` have no entry, because the security scan
  (SkillSpector 2.14.0) reports the file reads of their scripts as not covered by one.
- An injected command (`` !`command` ``) reads only and cannot fail: end it with `|| true`.
  Claude Code runs it when the skill loads, and a failed or refused command stops the whole skill.
- Quote a frontmatter value that contains `: ` or ` #`, or that starts with a YAML symbol, in
  skills and commands. The `name` must equal the folder, with at most 64 lower-case letters,
  digits, or hyphens. The same check fails on each.
- Leave `effort` out of the frontmatter by default. Add it only when the owner of
  the skill asks for a level for that skill. The optional field takes `low`,
  `medium`, `high`, `xhigh`, or `max`, as one plain value.
  `scripts/check-skill-shape.sh` fails on another value. As of 2026-12-27, the
  Claude Code skill documentation says that the level applies to the rest of the
  current turn and overrides the session level. Thus a low level weakens the rest
  of the turn, and `high` lowers a session that runs at `xhigh`. Other hosts can
  ignore the field. This was not checked.
- Use a placeholder for a home path, such as `/Users/<you>/` or `/home/user/`,
  in `skills/`, `shared/`, `commands/`, `templates/`, and `workflows/`. The check
  fails on a path that contains a real user name. It passes `$VAR`, `${VAR}`,
  `%VAR%`, and common placeholder names such as `you` and `example`. It skips
  URLs. Use `~/` or `$HOME` for a path that the reader resolves.
  `scripts/test-skill-shape.py` tests both rules.
- Make the description pay for its context load. Use leading words users and
  agents actually say, and keep distinct trigger branches rather than repeated
  synonyms. All `skills/*/SKILL.md` descriptions together have a limit of 13,000
  characters. `scripts/check-skill-shape.sh` prints the sum and the five longest,
  and it fails above the limit. Shorten text to fit a new skill, and do not raise
  the limit. Commands and the auto agent plugin are not counted.
- Keep ownership clear: command files own argument syntax and user-facing entry
  text. `SKILL.md` owns process, invariants, gates, mutation policy, and output
  contracts. `agents/openai.yaml` owns host UI metadata. References own
  provider/framework mechanics, long examples, and branch-only detail.
- Keep project-specific work and personal conventions in the target project's
  instruction owner. In shared skills, select formal traceability from the
  task's requirements, rather than from nearby artifacts or an installed pack.
- Keep `agents/openai.yaml` concise and generated from the cleaned description:
  exactly `display_name`, `short_description`, and `default_prompt`, with no
  optional icon/color fields unless the repo standardizes them.
- When a skill step runs a fixed command sequence, or chains three or more tool calls,
  read `shared/contracts/references/code-mode-sorting.md` to decide whether to script it.
- Keep `SKILL.md` focused on steps and always-needed rules. Move branch-only
  reference behind a clearly worded pointer in `references/`.
- List each file of `references/` that `SKILL.md` or an installed reference names in
  `install/<pack>.sh`, or install the whole folder with `skill_tree`. An installed
  reference can be any text file, such as a JSON index.
  `scripts/check-skill-shape.sh` runs the pack function without writing files and fails
  when the install does not contain such a file.
- Use progressive disclosure by branch: inline what every successful invocation
  needs to choose and execute the workflow. Move variant-specific detail,
  optional paths, schemas, examples, and provider/framework mechanics to
  `references/`. In the pointer from `SKILL.md`, name the exact condition for
  loading the file, such as "Read `references/provider.md` when posting to that
  provider." If the condition is vague or every branch needs the material, keep
  it inline.
- State completion criteria that let the agent tell done from not done.
- Use the [human-readable output contract](../shared/contracts/references/human-readable-output.md)
  when defining outputs: tables for structured findings and comparisons,
  diagrams for relationships, and actions with a reason and completion check
  for plans. It is the complete writing rule set. The `simple-english` skill is read only
  for the tasks in its "Full writing skills" table. ASD-STE100 output is an intentional Toolbelt-wide standard,
  not a personal convention. It keeps output from many parallel agents
  consistent and easy to review. All standard skills load this reference.
  New skills must include its runtime pointer, its installer line, and a
  `# DEPENDS: simple-english` header.
- Keep one source of truth for each behavior. Do not repeat the same rule in the
  description, body, commands, and references unless each copy has a distinct
  job.
- Prune no-ops and sediment: remove lines that do not change agent behavior,
  stale provenance notes, or branches no current workflow can reach.
- After you change a skill, run the same input again and compare the results.
- Before you add a rule, try to remove one.
- In a long skill with rounds, each extra round must add evidence or settle a
  conflict. Otherwise, the skill stops.
- Phrase the target behavior positively first. Keep prohibitions only for hard
  safety guardrails, and pair each one with the action the agent takes
  instead.

- Fill the `touches` field of the catalog entry. See [What a skill touches](#what-a-skill-touches).
- Write the `headline_output` line of the catalog entry, and add a row to a similar group. See
  [Result line and "Which one?" tables](#result-line-and-which-one-tables).

Applied check:

- `shape-up/`: keep the model-facing description because it has distinct trigger
  branches for fuzzy ideas/tickets before Phased Delivery planning, with clear
  exclusions for bug diagnosis and project-owned delivery rules. Keep
  `references/interrogation.md` behind a pointer because only the questioning
  branch needs those techniques. Do not inline it into `SKILL.md`.
- `pr-review/`: keep the mutation policy, principles, inputs, and short tier
  sections inline because every invocation needs them to pick scope, intensity,
  and output. Keep `## On-demand references` as navigation only. Reviewer safety
  lives in `references/review-rubric.md`, and provider, posting, tier, and schema
  mechanics belong in the other referenced files.

## Result line and "Which one?" tables

`headline_output` is the one result that a user gets from the skill, in at most
80 characters. The skill card and each workflow stage show this line. The skill
dialog still lists all `expected_outputs`.

`choosers` in `catalog/agent-toolbelt.json` holds the tables that compare similar
skills. Each entry has a `title`, a list of `skills`, and `rows`. Each row has a
`question`, which states the situation of the reader, and the `skill` that fits.
Write the question from the `use_when` and `avoid_when` lines of the skill.

The library shows a table under the category of the first skill in `skills`. A
search shows no table. When a new skill is similar to the skills of a table, add
it to `skills` and add a row.

`scripts/validate-catalog.js` requires the line and checks its length. It makes
sure that each skill of a table exists and is in at least one row. It cannot test
whether a line or a question is true, so a reviewer reads them.

## What a skill touches

Each skill entry in `catalog/agent-toolbelt.json` has a `touches` field. A user
reads it before they let the skill work in a repository.

| Key | What to list |
|---|---|
| `reads` | Files, history, threads, and pages that the skill reads |
| `writes` | Files, branches, commits, and local databases that it creates or changes |
| `runs` | Programs and commands that it runs |
| `network` | Hosts and services that it contacts |
| `posts` | What another person or system sees, such as a comment, a ticket, a push, or a deploy |

Each key holds a list of short plain words. An empty list means "nothing", so
write it out. When an effect has a condition, state it, for example "only with
--comment". A list that is broader than the skill is acceptable. A list that
leaves out a write or a post is not. When you are not sure, list the effect.

A skill that only gives instructions has `runs: []` and the optional key `note`
with the line "The agent runs what the instructions name."

`scripts/validate-catalog.js` requires the five lists. For a skill with scripts,
it also requires each program in `runs` and each host in `network` that
`scripts/test-script-reach.py` lists for that skill. Name a listed program even
when it is only a word in a script, and say that the skill does not start it.
The check cannot test `reads`, `writes`, or `posts`, scripts below `shared/` or
`optional/`, or a skill with no scripts. A reviewer compares those with the
skill text.

A skill that only gives instructions:

```json
{
  "touches": {
    "reads": [
      "the plan and its source requirements",
      "observed failure records"
    ],
    "writes": [
      "the plan file (only when you ask)"
    ],
    "runs": [],
    "network": [],
    "posts": [],
    "note": "The agent runs what the instructions name."
  }
}
```

A skill with a script:

```json
{
  "touches": {
    "reads": [
      "the queue database",
      "git head SHA and repo path",
      "PR diff, comments, review markers and project rules (worker)"
    ],
    "writes": [
      "local SQLite queue ~/.review-queue/queue.db or REVIEW_QUEUE_DB / --db (not changed by a --report-only trial, apart from creating it)",
      ".atb-work/pr-review/ files and .git/pr-review-rejections.jsonl in each reviewed repo (worker)"
    ],
    "runs": [
      "bash review-queue.sh",
      "sqlite3",
      "git",
      "pr-review in sub-agents (with python3 scripts such as tier-signals.py)",
      "gh or az (worker)"
    ],
    "network": [
      "github.com or dev.azure.com (to resolve a PR and in the worker)",
      "the git remote (git fetch in the review)"
    ],
    "posts": [
      "PR review comments and summaries (worker, /pr-review --comment; not with --report-only or for a branch target)"
    ],
    "note": "A producer only writes a queue row. /loop repeats the worker."
  }
}
```
