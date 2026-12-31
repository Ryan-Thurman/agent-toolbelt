# Utilities

Cross-cutting tools that support the [delivery lanes](Workflows.md): cleanup,
test authoring, BDD scenarios, release, codebase-wide change, handoff, and tracker sync.

- [Simplify code](#simplify-code): active code cleanup plus detect-only smell scans.
- [React quality specialists](#react-quality-specialists): conditional Vercel
  composition and React/Next performance references.
- [Code Quality Gate](#code-quality-gate): policy- or risk-driven pre-PR quality evidence.
- [Style Guide Init](#style-guide-init): evidence-derived repository conventions.
- [Test Case Design](#test-case-design): report-only QA test design.
- [BDD Scenarios](#bdd-scenarios): Gherkin feature files from acceptance criteria.
- [Cover](#cover): test authoring.
- [Security Audit](#security-audit): bounded read-only security review.
- [Ship It](#ship-it): release readiness.
- [Retrofit](#retrofit): one change across many sites.
- [Worktree](#worktree): isolated worktrees for parallel agents.
- [CRAP Analysis](#crap-analysis): complexity + coverage risk via repo-configured commands.
- [Handoff](#handoff): resumable handoffs.
- [Code tour](#code-tour): a CodeTour walkthrough with verified file and line anchors.
- [Papercuts](#papercuts): codebase friction reports for a shared team log.
- [Plan simplify](#plan-simplify): cut or defer plan parts that no requirement needs.
- [Doc drift](#doc-drift): detect-only report of docs that no longer match the code.
- [UI design direction](#ui-design-direction): a design contract before UI work, and state, polish, and accessibility checks after.
- [Click path audit](#click-path-audit): read-only trace of UI handlers to find buttons that do nothing.
- [Screenshot to code](#screenshot-to-code): find the code behind a picture of a screen.
- [Experiment loop](#experiment-loop): bounded metric tuning on a dedicated branch.
- [Loop design check](#loop-design-check): decide if a task needs an agent loop, then check its goal and stop rules.
- [Toolsmith](#toolsmith): reuse saved scripts, save a script at its second use, and promote a tool to a rule.
- [Simple English length check](#simple-english-length-check): report long sentences and paragraphs.
- [Ticket Sync](#ticket-sync): publish tickets to a tracker.
- [Vet package](#vet-package): check an outside skill, plugin, or package before you install it.

## Style guide init

`style-guide-init` discovers existing instructions, enforced configuration, representative code/tests,
and local vocabulary before proposing a canonical style owner. It updates an existing owner when
present. Otherwise it waits for explicit approval before creating `STYLE_GUIDE.md`.

```sh
./install.sh --harness all style-guide-init /path/to/project
```

`/style-guide-init --rails` sets up the quality rails for a new team: one canonical quality command
that local use, CI, and release all run. It reuses the formatter, linter, type checker, and task
runner that the repository already has. It does not change application code or fix findings.
A new check that finds problems in existing code stays out of the required CI path until the team fixes them.

## Test case design

`test-case-design` turns requirements and risks into prioritized QA cases without writing tests. It
covers relevant behavioral, boundary, state, failure, access, and UI states, then hands selected
cases to `/cover` or `/webapp-test`. Give it a pull request number or a branch to plan focused cases
for that change. It finds the affected callers and gives cases in a declared risk area high impact.
Declare risk areas in a `## Risk areas` section of `.pr-review.md`, `AGENTS.md`, or `CLAUDE.md`, or draft them with `/risk-areas`.
For a large set, it shows the first five to ten cases for your feedback before it writes the rest.

```sh
./install.sh --harness all test-case-design /path/to/project
```

## BDD scenarios

`bdd-scenarios` turns acceptance criteria into Gherkin feature files, maps each step to an existing
step definition, and traces each criterion to a scenario or a unit test. The scenarios are the outer
test loop of `phased-delivery`: each phase runs its scenarios red before the implementation and green after it.
Unit TDD cycles run inside that loop. The skill also reviews feature files and plans a runner:
`playwright-bdd` for TypeScript, `pytest-bdd` for Python, or Cucumber-JVM for Java and Kotlin.

```sh
./install.sh --harness all bdd-scenarios /path/to/project
```

## Security audit

`security-audit` performs a bounded read-only review of code, configuration, dependencies, and
secret exposure. It redacts sensitive values and requires written authorization immediately before
any active test or probe. It also reviews tool approvals and literal secrets in the MCP, Codex, and
Claude Code settings files of a repository. It runs its own Git commands with options that turn
off some programs that the configuration of the target can name, such as hooks and the file system
monitor. These options alone do not make every Git command safe. So for a target from outside, it reads
the files directly and runs no `git status`, `git diff`, checkout, or submodule command there. For a target that
listens on a loopback address, it also reads how the code checks `Host` and `Origin`.

```sh
./install.sh --harness all security-audit /path/to/project
```

## Code quality gate

The `code-quality-gate` skill has its own section in [Code Review](Code-Review.md#code-quality-gate).

## Simplify code

The `simplify-code` tool is the active counterpart to `pr-review`: where review *finds* problems
and applies nothing, simplify-code *drives the cleanup* and applies it on opt-in.

```sh
./install.sh --harness all simplify-code /path/to/project
```

- `/simplify-code` (diff/feature-scoped): propose high-conviction cleanups (dead code, debug
  remnants, thin wrappers, reuse, small inefficiencies), then apply the ones you select.
  Every candidate must state `rootIssue -> consequence -> benefit`, and changes are
  behavior-preserving (existing tests must pass unmodified).
  It compares the test counts before the first edit and after the last edit.
- `/code-smell`: detect-only scan of an area, ranked by severity × confidence. It applies
  nothing. Use `/code-smell <path> --architecture` for no-code architecture/deepening
  candidates. Its errors family uses a silent-failure hunt list: empty catch blocks, fallbacks
  that hide failures, floating promises, and lost causes. Its state family uses a type design
  review: it checks if a domain type lets code build a value that the domain does not allow.

Scripts in `skills/simplify-code/scripts/` do the steps that need no judgment.
`leads.py` lists the files of the scope and measures function size.
`report-path.py` prints the default report path and creates its git-ignored folder.
`mutation-check.py` shows that a test fails when the lines that it protects are gone,
and that it passes again after the script restores the file.

## React quality specialists

Install `react-quality` for the five web React specialist skills.
Add `vercel-react-native-skills` in a React Native or Expo repository:

```sh
./install.sh --harness all react-quality /path/to/project
./install.sh --harness all react-quality vercel-react-native-skills /path/to/mobile-app
```

Use `vercel-composition-patterns` for component API and composition decisions,
`vercel-react-best-practices` for evidence-backed React/Next performance work,
`use-effect-killer` to audit effects against React's
"You Might Not Need an Effect" guide, `vercel-react-view-transitions` for View Transition animations,
`vercel-web-interface-guidelines` for UI accessibility, forms, and interaction,
and `vercel-react-native-skills` for React Native and Expo lists, animation,
navigation, and native UI. Their copied MIT-licensed rule files are loaded selectively. Local
policy, framework version, runtime boundary, and concrete impact decide applicability.

The React rule scan makes the rules hard to skip:

```sh
python3 shared/contracts/scripts/react-rule-scan.py --base main
```

It matches the changed lines against each installed specialist's
`references/rule-index.json` and lists the rule files that the change triggers.
`pr-review`, `code-quality-gate`, `simplify-code`, and `phased-delivery` run it and
record each listed rule as `Applied` or `Not applicable`. Rules without a code
signal stay in each skill's generated `references/rule-routing.md`.

`shared/contracts/references/react-acceptance.md` sets the severity of each
finding: a short blocker list, should-fix rules, and rules that need measured
evidence. It also maps the lint rules for ESLint, Biome, and Oxlint. A repository
changes the defaults in the `Severity overrides`, `Do not flag`, and `Budgets`
sections of its base-branch `.pr-review.md`.

## Cover

The `cover` tool is the test-authoring lane, the active/detect pair that mirrors `simplify-code`. It
authors and strengthens **behavior-pinning** tests for a diff, a module, or a bug reproduction, and
turns a bug repro into a committed regression test. It writes tests only. It never edits production
code.

```sh
./install.sh --harness all cover /path/to/project
```

- `/cover`: author/strengthen tests for a diff, module, or bug reproduction, applied on opt-in.
  Tests pin observable behavior (not implementation). Every new test is **falsified** (confirmed to
  fail when the behavior is broken). For a bug repro it writes the test that fails before the fix and
  passes after (a red->green regression lock). It detects the repo's test framework first and keeps
  tests deterministic (no real network/time/RNG, no flaky sleeps).
- `/cover-gaps`: detect-only scan of an area for missing/weak coverage (untested branches, error
  paths, boundary conditions, regressions waiting to happen), ranked by risk × likelihood. It applies
  nothing and hands its top gaps to `/cover`. On request it also mines a behavior inventory: each
  behavior that the code enforces, where the code enforces it, and the test that checks it. A behavior
  with no test becomes a gap.

It is the hand-off target from `bug-to-fix`: `/reproduce` establishes a manual or failing-test repro,
and `/cover` turns it into the committed regression test. `/ship-it`'s readiness checklist wants that
suite green.

## Ship It

The `ship-it` tool is the lightweight release step at the tail of the dev lanes. They end at
"PR merged," and this takes it to "released safely."

```sh
./install.sh --harness all ship-it /path/to/project
```

Run `/ship-it` after a change is merged/approved. It produces a **go/no-go readiness check**, a
**rollback plan + trigger**, a **release-notes draft** (`.agents/templates/release-notes.md`), and a
**rollout/monitor plan** with advance/hold/roll-back thresholds.

It is **pipeline-aware**: when an external CI/CD pipeline you do not control owns the deploy (a
common org setup), `/ship-it` prepares the release package and **hands off**. It does not run
deploy steps, and it frames the monitor plan as the watch-list for after the pipeline deploys. When
*you* own the deploy, it walks the staged rollout and proposes the exact commands, never executing
a deploy without explicit confirmation. Project-owned release and document approvals remain with the target repository.

For a change behind a feature flag, it asks for proof that the flag does nothing when it is off: the old
tests run with the flag off and then on, and no old test file changes.

## Retrofit

The `retrofit` tool applies **one defined change across every site that needs it**: a library
swap (moment -> dayjs), an API/symbol rename across N call sites, a framework upgrade, a pattern
replacement. It is *not* a database migration and does *not* decide what the change is.

```sh
./install.sh --harness all retrofit /path/to/project
```

`/retrofit` runs **discover -> transform -> verify**: enumerate every site (grep / AST),
classify mechanical vs. judgment, transform each in worktree isolation (a codemod
for the mechanical bulk), and verify exhaustively: the judgment sites adversarially checked,
zero references to the old path before it is removed, then a full suite that passes except for recorded,
unchanged baseline failures under [the shared test count rule](../shared/contracts/references/test-count-check.md).
New failures block completion, and the report lists existing failures. Every site ends
`done` or `skipped (reason)`, with no silent truncation.
It compares the test counts before the first edit and after the last edit. For a change behind a feature
flag, it asks for the same flag-off proof as [Ship It](#ship-it).

It is a deterministic fan-out, so it maps onto the `Workflow` orchestration tool and is **explicitly
opt-in** (it can spawn many agents). Distinct from `/simplify-code`, which makes many small *different*
cleanups in a diff. Retrofit makes the *same* change in *many* places.

## Worktree

The `worktree` tool gives **independent agents sharing one directory of repos** a safe way to
isolate work: **one worktree per task, on its own branch**, instead of a `git checkout` in one
checkout that yanks the branch out from under another agent.

```sh
./install.sh --harness all worktree /path/to/project
```

`/worktree new [repo] [branch]` creates a worktree on a new branch and prints the path to `cd` into.
Omit the branch and it auto-names `agent/<repo|task>-<n>` so concurrent agents never collide (an
explicit name errors if taken). Worktrees live **outside** the repos at
`<parent>/.worktrees/<repo>/<branch-slug>`, so repos stay clean and `worktree list --all` shows every
agent's checkout across every repo. `worktree rm <branch> --delete-branch` tears one down (refusing a
dirty tree or ignored files such as `.env`, and keeping an unmerged branch, unless you pass
`--force`). Pure bash + git, with no runtime. In Claude Code, the skill shows the current worktrees when
it loads, at most 20 lines.

Scope boundary: this is for **cross-session** work the harness cannot coordinate. For parallel fan-out
*inside a single `Workflow` run*, use the tool's `isolation: 'worktree'` (auto-cleanup)
instead. This is the same discipline `retrofit` uses for its in-run transforms.

## CRAP analysis

The `crap-analysis` tool orchestrates CRAP (complexity + coverage) checks using **commands the repo
defines**, with no embedded analyzer and no language lock-in. A wizard hydrates `.crap-analysis.json`.
A bash orchestrator runs coverage and analysis **once** per invocation, and review is **deterministic**.

```sh
./install.sh --harness all crap-analysis /path/to/project
```

- `/crap-config`: wizard. Collect analysis, coverage, verify commands, output paths, threshold.
  Write `.crap-analysis.json`.
- `/do-crap-analysis`: run on branch changes since the base (committed, staged, unstaged, and
  untracked): orchestrator `execute --changed`, then `review` for the verdict (PASS, WARN, REFACTOR,
  ERROR, or NO_TARGETS) with fixed templates. **Detect-only**: never edits source.
- `/crap-refactor`: apply-on-opt-in. Read refactor brief, change source/tests, run verify once,
  re-review.

Config is loaded from the base branch, so a working branch cannot silently weaken thresholds. The base
is `--base`, else `origin/HEAD`, `origin/main`, `origin/master`, `main`, or `master`. Use `--config` to
override the config explicitly. The review then starts with `CONFIG_OVERRIDE`. When
CRAP exceeds threshold, the agent **must** read the refactor brief markdown into context before
prompting the user toward `/crap-refactor`.

## Handoff

The `handoff` tool is a small, cross-cutting capability: `/handoff` writes a resumable handoff so a
fresh agent (or a teammate) can continue work without context loss (the most common cause of
multi-session and multi-agent failure). Useful in any lane.

```sh
./install.sh --harness all handoff /path/to/project
```

It leads with the single concrete **next action**, references the lane's durable state file (the
bug-investigation file, the implementation plan, or the retrofit plan) instead of duplicating it,
captures what has been ruled out, redacts secrets, and stays compact. It also copies at most three
short quotes of the user (the main request, the last correction, and a limit that still holds), and
these words win over the summary. It is bundled with the `bug-to-fix` pack and also installs
standalone for the other lanes.

In a Git repository it also writes each handoff to one fixed file, `~/.agent-handoffs/<slug>.md`, so
that the next session can find it. All worktrees of a repository share the file. Its first two lines
hold the time and the commit, and a new handoff replaces it. A repository with no commit gets no fixed
file.

## Papercuts

The `papercuts` skill reports what in the repository slowed the work.
Examples are a doc that the code contradicts, two copies of one config, a misleading name, and a command that fails on the first try.
The difficulty of the task itself is not in the report.

```sh
./install.sh --harness all papercuts /path/to/project
```

Run `/papercuts` at the end of a task, or `/papercuts --feature <branch>` at the end of a feature.
The feature scope also reads phase plans, handoffs, PR review threads, CI runs, and commits.
The skill saves a ranked table under `.atb-work/papercuts/` and edits no other file.
Each row names the file that its fix changes, and has a key such as `tooling:packages/api/package.json`.

To build a team log, add `--post` with a Markdown file, a GitHub issue URL, or an Azure Boards work item URL.
The skill shows a preview first. It marks each row whose key is already in the log as a repeat, so the team can see which friction recurs.
For Jira, paste the saved report, or turn selected rows into tickets with `ticket-sync`.

## Plan simplify

The `plan-simplify` skill checks a plan or a design before you build from it.
It lists each moving part, such as a service, queue, scheduled job, abstraction, or rollout phase.
Each part must have a ground: a current requirement, an observed failure, or a constraint.
The skill removes, merges, or defers a part without a ground, and gives each deferred part a trigger.
It keeps every safeguard that the shared right-sizing check lists.

```sh
./install.sh --harness all plan-simplify /path/to/project
```

Run `/plan-simplify <plan-file>`. The reply holds the revised plan and a table of parts, grounds, and results.
The skill does not edit the plan file unless you ask. Use `plan-review` to check plan coverage and `simplify-code` for code.

## Doc drift

The `doc-drift` skill finds docs that no longer match the code they name.
A helper script lists the paths, commands, flags, and symbols that a doc mentions and checks that each one still exists.
The skill then triages each missing name, looks for a rename, and compares stated behavior such as defaults and option lists with the code.

```sh
./install.sh --harness all doc-drift /path/to/project
```

Run `/doc-drift README.md docs/`. The skill saves a table under `.atb-work/doc-drift/`.
Each row has a claim, code evidence, a kind (`missing`, `renamed`, `changed`, or `unimplemented`), and a suggested fix.
It edits no doc and no code. The helper needs Python 3 and Git. Without them, the skill reads the doc and uses `git grep`.

### Reference report

A project tool can already check Markdown links, heading anchors, and commands.
The skill can add the findings of that tool to its candidate list.
To turn this on, name the command in the agent instructions of the project (`AGENTS.md` or `CLAUDE.md`):

```text
doc-drift reference report: <command that prints the JSON>
```

The skill runs the command in the repository root, saves the output, and passes it to the helper with `--refs-report`.
The command prints one JSON object in this format:

```json
{
  "refs": {
    "links":    [{"path": "README.md", "line": 12, "target": "docs/setup.md", "reason": "missing file"}],
    "anchors":  [{"path": "README.md", "line": 30, "target": "#install", "reason": "missing heading"}],
    "commands": [{"path": "docs/dev.md", "line": 8, "target": "make lint", "reason": "unknown target"}],
    "new":      {"links": [], "anchors": [], "commands": []},
    "baseline": {"known": 31, "new": 0, "fixed": 2}
  }
}
```

The three lists can be inside `refs` or at the top level, and each list is optional.
When the object `new` is present, the helper reads only the lists in `new`.
Use it when the tool compares its findings with a list of accepted findings.
`baseline.known` is the number of accepted findings, and the helper prints it under its summary.
Each `path` is relative to the repository root, and the helper uses only the docs in scope.
The helper skips a report finding when it already has a row with the same doc, line, and name, including rows with status `found`.
The file limit is 5 MB.

## Experiment loop

The `experiment-loop` skill tunes one number by trial: test time, bundle size, a benchmark score.
Each round has one hypothesis, one change, one run of a fixed metric command, and a keep or revert decision.
Before the first round, the loop measures a noise band on the unchanged code, and it keeps only a gain larger than that band.
Guard metrics must not get worse. The agent logs every round. The confidence score is information only.

```sh
./install.sh --harness all experiment-loop /path/to/project
```

Run `/experiment-loop <goal and metric command>`. The metric command prints a line `METRIC <name>=<number>`.
The loop needs a clean working tree and works on a branch named `experiment/<goal>`. A helper script refuses `main`, the default branch, `release/*`, a detached HEAD, and a dirty tree.
It reverts only to commits made in the session. The agent does not edit the metric command, and the loop stops at the condition that you give (default: 20 experiments) or after 5 failures in a row.
The session files are under `.atb-work/experiments/` and stay out of the diff. The skill pushes and merges nothing.
Before the baseline, the plan names the user outcome, the hard constraints, and if the metric is only a proxy.
The measure stays frozen for the session, and failed runs stay in the count.
Before the report, the agent measures the baseline and the best kept change again, and reports held-back cases separately.

## Loop design check

The `loop-design-check` skill decides if a repeating task needs an autonomous agent loop, before you build it.
It runs a four-condition gate: the task repeats, a machine can check the result, the cost is acceptable, and the agent can run the work and see the result.
It then sets a goal that a machine can decide, with boundaries, an independent judge, a retry cap, and a person who accepts the result.
You can also give it an existing loop. It runs five failure checks and three red lines and reports each hit.

```sh
./install.sh --harness all loop-design-check /path/to/project
```

The skill has no command. Ask for it by name, or describe the loop that you plan.
It does not wire the loop. Use `experiment-loop` to run a bounded loop that tunes one metric.

## Toolsmith

The `toolsmith` skill makes the agent reuse a saved script in place of a new one.
Before the agent writes a script that parses, converts, filters, counts, or reports on data, it searches the tool library.
After the script gives a correct result, the agent records one use with the task name and the evidence that the output was correct.

```sh
./install.sh --harness all toolsmith /path/to/project
```

At the second use, the agent saves the script as a tool: a folder with the script, a `tool.toml` manifest, and tests made from the real uses.
When a saved tool has at least 3 uses with evidence, from at least 2 tasks in the last 30 days, the agent proposes a rule line.
The line goes in the project `AGENTS.md` or in your global instructions, and the agent adds it only after you approve it.

The skill has no command. If your instructions name a tool library command, the skill uses it.
Otherwise it uses `.toolsmith/library/` in the project and a personal library outside Git.
The use log is in your state folder (`~/.local/state/toolsmith/uses.jsonl` by default), not in the project.
Each use names its repository. A project tool counts only the uses in its repository, and a personal tool counts the uses in all repositories.
When you move a tool from one scope to the other, its recorded uses move with it. A promotion applies only to the tool that it names.
The helper script needs Python 3.11 or later.

## UI design direction

The `ui-design-direction` skill sets the design direction for a UI change before you build it.
It writes a contract with the surface, the user job, the target viewports, and the evidence behind each choice.
It adds a state table for loading, empty, error, partial, success, and permission.
After the build, it checks the rendered UI for accessibility and, on request, for polish and design-system fit.

```sh
./install.sh --harness all ui-design-direction /path/to/project
```

The skill has no command. Ask for it by name, or describe the UI change.
Use `vercel-web-interface-guidelines` to review UI code against a fixed rule list and `webapp-testing` to run browser flows.
A check that did not run, such as a missing permission state, is reported as `untested`, not as passed.

## Code tour

The `code-tour` skill writes a guided walkthrough of code as a `.tour` file in `.tours/`.
The format is CodeTour, an open format that the CodeTour editor extension reads.
The skill picks one reader (for example a new engineer, a PR reviewer, or an incident investigator), then writes steps that tell a story.
It checks each path, each line, and the `ref` field, so that every step opens.

```sh
./install.sh --harness all code-tour /path/to/project
```

The skill has no command. Ask for it by name, or ask for a code tour.
It changes no source code. Use `handoff` for a resumable work record and `system-design` for architecture documents.

## Click path audit

The `click-path-audit` skill finds buttons that do nothing although each function that they call works.
It maps the store actions that reset state, then traces each handler in order and compares the final state to the button label.
It checks six patterns: sequential undo, async race, stale closure, missing transition, dead path, and effect interference.

```sh
./install.sh --harness all click-path-audit /path/to/project
```

The skill has no command and changes no code unless you ask for fixes. Use `webapp-testing` to confirm a finding in a browser.
A finding that depends on runtime order is reported as `Suspected`.

## Screenshot to code

The `screenshot-to-code` skill finds the code behind a picture of a screen.
It reads the words in the picture, searches string and translation files and then code,
and answers with `path:line` and a confidence.

```sh
./install.sh --harness all screenshot-to-code /path/to/project
```

The skill has no command and changes no file. Give it the picture and ask where the screen comes from.
`Not found` means that no searched word led to a line that the agent opened. The answer lists those words
and the searched places. It does not guess a path.

## Vet package

The `vet-package` skill checks an outside skill, plugin, or package before you install it.
It gives APPROVE, CAUTION, or REJECT with reasons and the files to look at.

```sh
./install.sh --harness all vet-package /path/to/project
```

The skill has no command. Ask for it by name, or ask if a package is safe to install.
Give it a repository with a full 40-character commit, a folder, or a zip.
It needs Python 3.9 or later, Git, and SkillSpector 2.14.0 (`skillspector` on `PATH`).
Without SkillSpector, each part is listed as not scanned, and the verdict is at most CAUTION.
The report gives the scanner version. A version other than 2.14.0 adds a line to the report and does not stop the check.

After you say yes to a package, the agent records the approval with a reason for each finding.
The record is in `$XDG_STATE_HOME/vet-package/` or `~/.local/state/vet-package/`, outside every repository.
For a new version, `update` scans it and shows only the new findings and the added, changed, and removed files.
It says "not compared" when a part was not scanned or the record cannot be read.

The report starts with the hooks, the MCP commands, and the executable files.
Then it lists what nobody scanned, and the findings with the judgment of a reader that can only read and search.
The script never runs package code. APPROVE is not possible while a part is neither scanned nor read.
It is also not possible when the scanner gave no report for any part, even after a full read.

The scanner sends dependency names to `api.osv.dev`.
When a package tells the agent to fetch instructions from a URL, the scanner also downloads from that address.
For a private repository, clone it and give the local folder with the commit.

The hook facts come from text matching, and a reader can be wrong. A clean result is not proof that a package is safe.
In a host that cannot limit the tools of a sub-agent, the verdict stops at CAUTION.

## Simple English length check

`skills/simple-english/scripts/check_length.py` reads Markdown or plain text from files or standard
input. It reports each sentence over 25 words and each paragraph over 6 sentences with its line. It
skips code blocks, inline code, tables, headings, and quotes.

## Ticket sync

The `ticket-sync` tool is a **provider-agnostic issue-tracker adapter**. The lanes already slice work
into tickets (`/to-issues`, `/bug-intake`, or project-owned workflows) but only ever as local markdown or
GitHub Issues. `/ticket-sync` publishes those same ticket files to whichever tracker a repo declares
(**GitHub Issues, Jira, or Azure Boards**), so approved local tickets can be published to Jira
instead of staying as markdown. It mirrors how `pr-review` abstracts the gh-vs-az *host*. Here the
abstraction is the *tracker*.

```sh
./install.sh --harness all ticket-sync /path/to/project
```

A target repo declares the tracker in a repo-local `.tickets.md` (copy `.agents/templates/tickets-config.md`):
`provider`, the project/board key, default issue type, labels/components, and FIELD MAPPINGS from
the ticket-template fields (feature ID, release ID, acceptance criteria, dependencies, test
expectation, doc-delta status) to the tracker's fields. When absent, ticket-sync infers the provider
from the remote and asks for the project key.

`/ticket-sync` is **idempotent**: it records the created issue's key back into each ticket (a
`Tracker:` line) and on re-run **updates** rather than duplicating. It **never creates or modifies
remote issues without confirmation** (a dry-run preview first), takes credentials only from the
tracker CLI's own auth, and **degrades to a publish-ready manifest** when no tracker CLI/credentials
are present. Like pr-review, it loads `.tickets.md` from the base branch so a working branch cannot
silently retarget publishing.
