# Phase gate modes

`phase-gate` has two modes. Both run a fresh review subagent at the phase
boundary. They differ in what happens after the review is posted.

## Mode matrix

| | default team mode | solo `--merge` mode |
|---|---|---|
| Reviewer | subagent runs `/pr-review --comment` | subagent runs `/pr-review --comment` |
| Review posted to PR | yes, inline on GitHub/Azure | yes, inline on GitHub/Azure |
| Findings returned to main agent | verdict summary only (humans drive follow-up) | yes (blockers and should-fix findings become the action list) |
| Who fixes | humans during manual review | main agent, in context, through `pr-improve` |
| Re-review | humans decide | automatic after every fix commit |
| Merge | never | main agent merges under `references/merge.md` |
| After the gate | stop for human review | proceed to the next phase |

`--no-post` makes either mode report-only: drop `--comment`, print the full review report as
`pr-review` renders it (`skills/pr-review/references/output-format.md`), and do not write to the host.
The verdict-summary row of the matrix applies only when the review posts. With `--no-post`,
`--rereview` needs no `--repost`. If the host CLI is absent, posting degrades to the same report-only
path. Host detection follows `shared/contracts/references/providers.md`.

## Inputs before the review

- **Test evidence.** The main agent runs the project's required checks on the phase head before the
  review starts. Team mode: the author runs them. The reviewer is read-only and does not run tests.
  Run each check through the recorder in `shared/contracts/references/evidence-packet.md`, then build
  the session evidence packet for the phase base and head. Pass the commands that the PR body or the
  handoff says passed as `--claims`, and the files that the session wrote as `--written`. The packet
  holds each command, exit code, run date, and freshness. A failed check, a stale check, or a
  check that did not run is a scope gap in the review. Team mode reports it. Solo mode stops and reports it.
  Find the commands in the project instructions first, then in the package scripts or the build file.
  If you find none, ask the user once. Do not invent a command. Run the cheapest check first (compile or type check,
  then tests, then lint) and stop at the first failing group.
  A custom project check counts only if it fails on input that breaks its stated rule.
  After each fix commit in solo mode, run the checks again on the new head and build a new packet before the next review.
- **Acceptance evidence.** If a phase criterion describes behavior that a user or a host sees,
  read `references/acceptance-evidence.md` and add its result to the packet.
- **Materials.** Read `shared/contracts/references/materials-folder.md`. Use `.atb-work/phase-gate/<slug>/`.
  The key is `pr-<number>` (`pr-123`), or the branch name when there is no PR. Make the slug from the key with
  the slug rule of the contract (the branch `phase/2-api` gives `phase-2-api`).
  The acceptance criteria and the scoped plan section are stable inputs (contract -> "Stable inputs").
  Capture them once, before the first review round, and record the SHA-256 of each:
  - Criteria from a URL or a tracker: save them as `source.md`.
  - Criteria in a committed repository file: save the file at the head commit of the first round as `source.md`
    (`git show <commit>:<path>`), and write `<commit>:<path>` in the Source column.
  - Criteria in any other file on disk: copy the file as it is now to `source.md`, with its path as the Source.
  - The plan section: save it as `plan-section.md`, with the plan path and the commit as the Source.

  Pass `--intent=<absolute path of source.md>`. In the reviewer prompt, give the folder path and the plan section
  path, and name the plan section as an intent file. Do not paste the plan section.
  Add a manifest row for the evidence packet at its own path. After each fix commit, update the packet row.
  Before each round and before the merge decision, compute the hashes of `source.md` and `plan-section.md` again.
  If one is different, the verdicts of the earlier rounds are not valid. Stop, tell the user which file changed,
  and do not merge. Capture the inputs again only when the user confirms the new criteria, then review the current
  head again as round 1.
- **Branch with no PR.** Team and solo flows need a PR to post to. For a branch target with no open PR,
  run as `--no-post`, print the verdict, and stop. Solo mode never merges a branch.
- **No sub-agent tool.** The main agent runs the review in its own session, labeled
  `Self-review: facets not independent`. Team mode posts it with that label. Solo mode does not merge a
  self-review. It stops and reports, and the user decides the next step.

## Tier

`--tier=light|standard|deep` passes through to `pr-review`. This section is the
single source of tier advice for phase gates.

- Pass **`standard`** for a normal phase. Deep buys severity calibration (dual-judge),
  which the final pre-merge review buys again. Pay for it once, at the end.
- Pass **`light`** for low-risk docs, tests, config, or mechanical phases.
- Pass **`deep`** for the final merge-gating review, or for phases on high-stakes surfaces:
  auth, payments, migrations, breaking public-API changes, or security-sensitive code.
- Omit `--tier` only when you want `pr-review` auto-tier.

## Team flow

1. Spawn one review-only subagent and instruct it to run
   `/pr-review <pr> --comment --tier=<t> --intent=<source> --evidence=<packet>`.
   With `--no-post`, drop `--comment`.
2. The subagent reviews the phase diff, posts findings inline, and returns a
   verdict summary.
3. Print the verdict and one-line summary, then stop. Do not merge and do not
   start the next phase until a human says so.

## Solo flow

The gate counts fix rounds across the whole flow. The total bound is 2, unless the user
sets another bound.

1. Spawn one review-only subagent with the same command as Team flow step 1.
   Record the reviewed head branch and SHA.
2. Route by verdict:
   - `APPROVE` with no open should-fix finding (fixed, or accepted by the owner): go to step 5. With `--rereview`, first spawn one more review subagent with
     `--repost` added, because the head SHA already has a review marker. Route its verdict
     again, but do not run `--rereview` a second time.
   - `APPROVE` with open should-fix findings: go to step 3. If the gate has used all fix rounds,
     stop and ask the owner to accept them.
   - `REQUEST CHANGES`: if the gate has used all fix rounds, stop and report
     capped-not-converged with the remaining blockers. Otherwise, go to step 3.
   - `NEEDS DISCUSSION`: stop and report the open questions and scope gaps. Do not merge.
     Continue only after the user resolves each one.
3. Run one fix round with the `pr-improve` skill and these settings:
   - findings: the review's blockers and should-fix findings, pre-accepted by this gate
   - scope: the phase PR's changed paths
   - round bound: 1 (this gate owns the total count).

   `--merge` authorizes commit and push to the phase branch. Nits are
   surfaced but do not gate. If `pr-improve` reports escalated, stop and report it.
4. Add 1 to the fix-round count. Commit, push, and spawn a fresh review subagent on the new
   head. This review replaces `pr-improve`'s own re-review step. Go back to step 2.
5. Merge the phase PR through `merge.md`. Confirm the merge, then proceed to the next phase.
