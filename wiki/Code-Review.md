# Code review

`pr-review` is the review engine. The rest of this page is the triggers and
round-trip tooling layered over it. All three triggers end in `/pr-review --comment`.

For TypeScript/React changes, the review facets first use the shared baseline
and can load one of the five web React specialist packs (see
[React quality specialists](Utilities.md#react-quality-specialists)) for the exact changed behavior. Those MIT-licensed references are
conditional and never override repository policy or measured evidence.

- [PR Review](#pr-review): the tiered review engine.
- [PR Summary](#pr-summary): the state of a pull request in a few lines.
- [Code Quality Gate](#code-quality-gate): a policy- or risk-driven pre-PR quality verdict.
- [PR Improve](#pr-improve): bounded fix-and-rereview loop.
- [PR Review Reply](#pr-review-reply): answer a human reviewer's threads.
- [Review on Open](#review-on-open): event/poller trigger.
- [Review Queue](#review-queue): local push-queue trigger.
- [Phase Gate](#phase-gate): in-loop trigger at phase boundaries.
- [Cursor Hooks](#cursor-hooks): commit/push advisory gates.
- [Ready gate](#ready-gate): opt-in hook that blocks an unready PR open and an unpinned PR merge.

## PR review

The `pr-review` tool reviews a PR, branch, or local diff with escalating depth:

| Tier | Use When |
|---|---|
| `light` | quick gut-checks and tiny or low-risk diffs |
| `standard` | normal PRs that need broad facet coverage |
| `deep` | high-stakes, security-sensitive, or pre-merge reviews |

When a diff removes or weakens a check, such as a null check, a retry, or a
timeout, the review reads Git history to find why the check was added. It reports
a finding only when that reason still applies.

At standard and deep tier, a script sorts the findings after the merge step into kept, outside the
changed lines, and flagged. At every tier the report has a "Lines read" table that shows how many
lines of each changed file the review read. When a change alters a screen, the review asks for a
picture before, a picture after, and the steps to reach the screen, and names a missing picture.

In Claude Code, the skill pre-approves its two read-only scripts, `tier-signals.py` and
`fingerprint.py`, so these commands run without a permission question.

Install it into a project for Cursor, Claude Code, and Codex skill use:

```sh
./install.sh --harness all pr-review /path/to/project
```

Use `--dry-run` to preview and `--force` only when replacing a previous install.
The installer adds the `/pr-review`, `/pr-review-init`, `/review-diff`, `/pr-ready-check`, and `/role-review` commands, the full
`pr-review` skill tree, the `templates/pr-review.md` config sample, and the
`examples/` reference material. On
macOS, double-click `install.command` and follow the prompts.

Run it with:

```text
/pr-review [target] [--tier=light|standard|deep] [--comment]
```

Useful options:

- Omit `--tier` to let the workflow auto-select a tier from the diff.
- Add `--comment` for inline PR review comments when a supported host CLI is
  available.
- Add `--focus=<facet>` to emphasize correctness, security, performance, tests,
  maintainability, standards, or another supported review facet.
- Add `--intent=<path|url>` to check the diff against acceptance criteria. The
  default source is the PR body and linked issues. The report then has an
  acceptance coverage table. The frozen diff and a stable copy of each intent
  input go in a local, git-ignored materials folder
  (`.atb-work/pr-review/<slug>/`). A repository file is copied at the head
  commit of the review. The manifest records the hash of each copy, and the
  review checks the hashes again before the verdict. Facet sub-agents get the
  paths, not pasted intent text.
- Add `--evidence=<path>` to pass a session evidence packet. The packet lists
  the recorded checks, if each check ran on the reviewed tree or went stale, the
  claimed checks that did not run, and the written files compared with the PR
  files. The review counts only current passing checks as test evidence.
- Add `--benchmark` to print the token-usage footer. Posted PR summaries never
  include it.

Target repos declare local review priorities in a `.pr-review.md` at their
root: domain context, always-run facets, concrete budgets, severity overrides,
do-not-flag suppressions, and a minimum tier. Draft one from repo evidence with
`/pr-review-init` (it mines the docs, revert/hotfix history, review threads, and
rejection memory, then leaves a draft for the team to prune and commit), or copy
`templates/pr-review.md` as a blank starter. The `## Risk areas` section lists
the high-impact paths. A change that touches one gets at least the standard tier.
Draft the section with `/risk-areas` (see the
[risk-based testing workflow](../workflows/risk-based-testing-workflow.md)).
When a review runs in a repo
without one and hits a situation a config solves, the report footer
nudges once toward the generator.

## PR summary

`/pr-summary <pr-number|pr-url> [--length=short|medium|long]` prints what a pull request does, its
state, its open points with a link for each, and who must act, in 5, 15, or 40 lines. It works for
GitHub and Azure Repos. It is read-only and posts nothing. The Codex plugin loads no commands.

## Code quality gate

`code-quality-gate` is the pre-PR orchestration layer over the existing
`simplify-code`, `pr-review`, and `pr-improve` owners. It freezes the current scope,
discovers required repository checks, assesses every changed hunk against local
style evidence and the shared anti-slop/maintainability contracts, then runs one
`/pr-review --tier=standard --show-nits` call for the standards and maintainability review.

```sh
./install.sh --harness all code-quality-gate /path/to/project
```

```text
/code-quality-gate [--mode=report|apply]
```

Report mode is the default and never edits tracked files. Apply mode is explicit.
It hands the accepted findings to `pr-improve`, which owns the scope, the rounds,
and the ledger, then runs the gate again in report mode. Its durable scratch report
is `.atb-work/code-quality-gate/<target-slug>/report.md`, with exactly one of:
`PASS`, `FAIL`, `CAPPED`, or `BLOCKED`. A cap is not a pass. PASS requires green
required checks, unchanged scope, no unresolved blocker/should-fix/evidence-backed
quality issue, verified fixes for accepted findings, and an explicit disposition
for every nit. Its installed fingerprint script records the frozen diff and
untracked content, then makes a PASS stale when `head_fingerprint` changes.
The gate covers the whole diff, so `coverage` is always `final`.
When `.crap-analysis.json` exists on the base commit, the gate also runs
`crap-analysis` on the changed files. A REFACTOR verdict becomes a should-fix
finding, and an ERROR verdict is a failed check. Without that config, the gate
records one `Skipped` row. Installing the gate also installs `crap-analysis`.
The gate covers only the current checked-out branch and local working tree
(committed-since-merge-base, staged, unstaged, and untracked changes). Check out
the intended branch first. Use `/pr-review` for a named PR, remote branch, or
other branch. Scope entries must be repository-relative worktree paths. Absolute
paths and `..` escapes are rejected.
The gate judges observable code consequences and never attributes code to AI or a person.

Phased Delivery uses this pack when repository policy, user request, or phase
risk requires it. It is not a universal prerequisite for every PR.

## PR improve

Use `pr-improve` after a review produces accepted findings that need a controlled fix loop.

```sh
./install.sh --harness all pr-improve /path/to/project
```

It freezes the base and explicit scope, maintains stable finding IDs and decisions, requires
behavior pins for behavior fixes, re-reviews after each bounded round, and reports clean convergence
or capped/non-converged work honestly. Its baseline, diff, and ledger live in a guarded local
`.atb-work/pr-improve/<target-slug>/` workspace. It never commits or pushes automatically.

`pr-review` reads approved base/merge-base style sources and local evidence before generic naming
guidance. Findings must state policy or consequence. A generic variable in a tiny scope is not a
finding, and reports never characterize code as AI-generated.

## PR review reply

The `pr-review-reply` tool is the **round-trip** half of `pr-review`: where
`/pr-review` produces a one-shot review, `/pr-review-reply` answers a human
reviewer's threads on a PR.

```sh
./install.sh --harness all pr-review-reply /path/to/project
```

It reads the reviewer's **open** threads (GitHub `gh` or Azure Repos `az`,
reusing the `pr-review` provider layer), re-reviews **only the code changed
since the review** (`<reviewedSha>..HEAD`, not the whole PR), and triages each
thread into exactly one of `answered`, `changed`, or `needs-follow-up`, never
claiming a thread resolved without citing the commit/lines. It emits one reply
block per thread:

```text
[[thread:<id>]]
Status: answered | changed | needs-follow-up
Response: <concise, evidence-bearing>
```

Run it with:

```text
/pr-review-reply [target] [--post] [--since=<sha>]
```

By default it prints the reply blocks (a report). `--post` writes the replies
back via the host CLI, **opt-in, confirmed, and idempotent** (a re-run skips
threads already replied to), and never auto-resolves a human's thread. With no
host CLI or no open PR it degrades to report-only. It complements `pr-review`:
run `/pr-review` to produce the findings, then `/pr-review-reply` to close the
loop.

## Review on open

The `review-on-open` tool is the **trigger** layer over `pr-review`: it answers
*when to start a review with a fresh agent* so that PRs other agents (or people)
open get reviewed automatically, with no one pressing the button. It adds no review
logic. Every path ends in `/pr-review … --comment`.

```sh
./install.sh --harness all review-on-open /path/to/project
```

Two triggers, pick by host:

- **Event-driven (GitHub).** Copy `templates/review-on-open-github.yml` into the
  repo's `.github/workflows/`. On `pull_request: [opened, synchronize, reopened]`
  it runs Claude Code headless (`claude -p "/pr-review <n> --comment"`) and
  posts inline findings. Each CI run is a brand-new process, so the reviewer is
  structurally isolated from the agent that wrote the PR. Uses the untrusted
  `pull_request` context with a read-scoped token (never `pull_request_target`).
  The job is green only when the head commit has a posted review with the verdict
  `APPROVE`. Hardening notes are in `skills/review-on-open/references/ci-event.md`.
- **Host-agnostic poller** (Azure Repos, mixed hosts, or local watching):

  ```text
  /review-on-open [repo-or-filter] [--tier=…] [--max=N] [--host=…] [--dry-run]
  ```

  One poll lists open PRs and reviews each PR whose current head has no
  `<!-- pr-review:head=<sha> tier=<tier> verdict=<verdict> -->` summary marker. Each review runs in a fresh
  sub-agent. `pr-review` writes that marker when it posts, so a poll and a CI run
  do not post twice. The local `.git/pr-review-seen.jsonl` ledger is only a cache.
  Run it with `/loop 10m /review-on-open` (local) or a `/schedule` cloud routine.
  A cloud routine uses the host marker only. `--dry-run` lists what it will
  review and posts nothing.

The decision rule: if the host can run CI on the PR event, prefer the event path
(the event already names the PR, so no ledger is needed). The poller covers
everything that cannot. After a review posts, `/pr-review-reply` handles the
inbound threads: `review-on-open` -> `pr-review` -> `pr-review-reply` is the full
loop.

## Review queue

The `review-queue` tool is the **push-based** trigger: a local work queue
that decouples the agent that *opens* a PR from the agent that *reviews* it.
Instead of polling a host or waiting on CI, the producing agent enqueues a job
and a worker claims it. It is fully local, so it runs on your subscription with no
GitHub webhook, no CI, and no `ANTHROPIC_API_KEY`. Any harness (Claude Code,
Cursor, Codex) can produce or consume against the one shared queue.

```sh
./install.sh --harness all review-queue /path/to/project
```

State is a single SQLite file (`$REVIEW_QUEUE_DB`, else `~/.review-queue/queue.db`)
driven by a shipped CLI: pure bash + `sqlite3`, nothing to install. Two lanes:

- **Producer**: after opening/updating a PR, enqueue it (idempotent on the head
  SHA, so re-runs are safe and a new push gets its own job):

  ```text
  /enqueue-review [target] [--repo=path] [--sha=…] [--tier=…] [--reason=…]
  ```

- **Consumer**: a worker drains the queue, running `/pr-review --comment` on each
  claimed job in a fresh sub-agent:

  ```text
  /review-queue-worker [--worker=id] [--max=N] [--tier=…]
  ```

  Run it on an interval with `/loop 5m /review-queue-worker`. The worker must run
  locally, because it reads the local SQLite file and `cd`s to the job's
  `--repo` checkout path.

Claiming is an atomic `BEGIN IMMEDIATE` transaction (exactly-once: two workers
never grab the same job, verified under concurrency). A claim takes a lease
(default 30m), so a job whose worker dies mid-review is reaped back to the queue.
A job that fails `MAX_ATTEMPTS` times is **dead-lettered** rather than retried
forever (`review-queue list --status dead`). Full CLI contract:
`skills/review-queue/references/cli.md`.

**Caveat:** a queue still needs a worker draining it. It removes *remote
polling*, not the need for a live consumer. Use the queue for agent-to-agent
hand-off. Use `review-on-open` (event/poller) for host-originated PRs. All three
end in `/pr-review --comment`.

## Phase gate

The `phase-gate` tool is the **in-loop (synchronous)** PR-review trigger,
the sibling of the async `review-on-open` (CI event + poller) and `review-queue`
(local push queue). In a phased build loop (plan -> build phase -> open PR -> **gate**
-> next phase) it removes the manual "stop and review each phase PR" step: the main
agent delegates the review to a **fresh subagent** (clean context, not biased by the
build reasoning) that runs `/pr-review --comment` and posts inline findings to the PR.

```sh
./install.sh --harness all phase-gate /path/to/project
```

Run it at a phase boundary with:

```text
/phase-gate [target] [--merge] [--tier=light|standard|deep] [--intent=path|url] [--evidence=path] [--rereview] [--no-post]
```

Before the review, the main agent runs the checks through the evidence recorder
and builds the session evidence packet
(`shared/contracts/scripts/evidence-packet.py`). The reviewer reads the packet,
not the coding agent's summary. Stable copies of the acceptance criteria and the scoped
plan section go in a local, git-ignored materials folder (`.atb-work/phase-gate/<slug>/`),
and the reviewer gets their paths. If a copy changes between rounds, the gate stops.

**Both flows post the review to the PR**, and they differ only in what happens *after*:

- **Team (default).** Post the review, then **stop**. Humans do the manual review
  and merge. The auto-review supplements theirs. No auto-merge.
- **Solo (`--merge`).** Post the review **and** fix blockers and should-fix findings through the
  `pr-improve` loop. After each fix commit, the gate reviews the new head again.
  It merges the phase PR (`gh pr merge --squash` / `az repos pr update --status
  completed`) only when the verdict is `APPROVE`, each should-fix finding is fixed or
  accepted by the owner, and `merge-check.py` passes. It needs CI checks that pass on the
  reviewed commit. A Phased Delivery PR also needs an explicit user override for the merge.

`--no-post` makes it report-only (also the automatic fallback when no host CLI is
present). `--rereview` requests a confirming review even when no fix commit
landed. Re-review after a fix commit is automatic. The host (GitHub
`gh` / Azure `az`) is auto-detected from the remote. It adds no review logic. It
wraps `pr-review`'s provider and posting layers, and pairs with
`phase-context-workflow` when each phase opens its own PR. All three triggers end in
`/pr-review --comment`.

The gate puts test evidence in the reviewer packet. The commands come from the project instructions.
The checks run again on each fix head.
A criterion that a user or host sees needs an evidence chain or an acceptance gap.
The chain has four parts: host, workspace, loaded artifact, and outcome.

## Cursor hooks

`cursor-hooks` installs project-level [Cursor hooks](https://cursor.com/docs/hooks)
(`.cursor/hooks.json` + `.cursor/hooks/*.sh`) that wire two toolbelt principles into
Cursor's agent loop. Cursor-only (gated on `--harness cursor`). The scripts are pure
bash, invoked as `bash .cursor/hooks/<script>`, and run in cloud agents too since they
live in version control.

```sh
./install.sh --harness cursor cursor-hooks /path/to/project
```

| Hook | Fires on | Behavior |
|---|---|---|
| `doc-sync-guard.sh` | `git commit` (`beforeShellExecution`) | If the commit changes code but no docs (README, `docs/**`, `*.md`, `AGENTS.md`, `CLAUDE.md`), returns `ask` so you confirm, and it is the local counterpart to the PR-open doc gate. |
| `review-nudge.sh` | `git push` (`beforeShellExecution`) | Returns `ask` to nudge running `/pr-review` before the branch leaves your machine. |

Both are **advisory** (worst case they prompt, and they never hard-block) and **fail-open** (a
hook error allows the action). Bypass per-action with `[skip-docs]` / `[skip-review]` in
the command, or disable entirely with `TOOLBELT_DOC_CHECK=0` / `TOOLBELT_REVIEW_NUDGE=0`.
If the target already has a `.cursor/hooks.json`, the installer **skips** it rather than
clobber your hooks. Merge the two entries from `optional/cursor-hooks/hooks.json` by hand.

The pack is opt-in: `install.sh ... all` does not install it. The files that it writes are listed in
[Installation](Installation.md#optional-project-scoped-compatibility-install). The doc-sync guard reads the staged files when the hook
runs. A chained command such as `git add -A && git commit -m "..."` stages nothing before the hook
runs, so the guard allows it. Stage the files in a separate command first to get the check.

## Ready gate

The `ready-gate` pack installs an opt-in hook for Claude Code and Cursor.
The hook blocks `gh pr create`, `az repos pr create`, and `gh pr ready` until the agent has recorded a passing check for the current commit.
It stops an agent from opening a PR for review before it ran the checks. Draft PRs and `gh pr ready --undo` always pass.
The idea comes from the ready gate in the woodshed project. This version is written from scratch.

```sh
./install.sh ready-gate /path/to/project
```

The pack is opt-in: `install.sh ... all` does not install it. It writes two scripts under `.agents/hooks/ready-gate/` and edits no settings file.
Wire the hook yourself:

| Agent | Wiring |
|---|---|
| Claude Code | Merge `optional/ready-gate/claude-settings.json` into `.claude/settings.json`. It adds a `PreToolUse` hook on `Bash`. |
| Cursor | Merge `optional/ready-gate/cursor-hooks.json` into `.cursor/hooks.json`. It adds a `beforeShellExecution` entry. |

How it works:

1. The agent runs each check through the recorder: `bash .agents/hooks/ready-gate/ready-evidence.sh run npm test`.
   The recorder runs the command, keeps its exit code, and appends one line to `.atb-work/ready-gate/evidence.tsv`. Git ignores that folder.
2. The agent runs `gh pr create`. The hook looks for a passing check recorded for the commit at `HEAD`.
   With none, it blocks the command and prints how to record one, or to open a draft. A new commit makes older evidence stale.
3. To require named checks, add a `.ready-gate` file at the repository root. Each line is a text that a passing record must contain, for example `npm test` or `pr-ready-check`.
   Use `ready-evidence.sh note "pr-ready-check: Ready"` to record the result of a check that is not a command.
   Without this file, one passing `run` record is enough, and a note alone does not count.

The hook is a guardrail that helps a cooperative agent. It is not a security boundary. An agent can still record a note that a config accepts, open a draft PR, or write a merge in a form that the hook does not read.
It fails open: an error inside the hook lets the command go ahead. A person can disable it for a session with `TOOLBELT_READY_GATE=0` in the agent's environment.
The command text cannot disable it, so the agent cannot bypass it with a marker.

The hook also checks merges. It does not need evidence for them.

| Command | Result |
|---|---|
| `gh pr merge` without `--match-head-commit <sha>` | Blocked. Add the SHA that the review read. |
| `gh pr merge --admin` | Blocked, because it skips the required checks. |
| `gh pr merge --auto` | Blocked, because it can merge later commits that no review read. |
| `gh pr merge --help`, `--disable-auto` | Allowed. |
| `az repos pr update --status completed` | Not covered. Azure Repos cannot pin the head, so run the `phase-gate` merge check first. |
| `gh api` merge requests | Not covered. |
| A merge through `xargs`, `sudo`, `eval`, `bash -c`, a shell or `gh` alias, or a heredoc that is fed to `bash` or `sh` | Not covered. |

The hook reads the usual shell forms, such as chains, `if`, `timeout`, and `env`. It skips heredoc bodies, so a commit message or a PR body can name `gh pr merge`. It is not a full shell parser.
