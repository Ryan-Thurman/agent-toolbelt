# Merging the phase PR (solo `--merge` mode)

Only the **solo** flow (`--merge`) merges, and only the **phase PR**, and only when the latest review
approves it. Team mode (the default, no `--merge`) never reaches this step.

## When an agent can merge

This rule applies to each merge by an agent. All of these must be true:

- A reviewer that did not write the change reviewed it.
- All blocker and should-fix findings are fixed, or the owner accepted them. Nits do not block.
- A review of the current head cleared it.
- CI checks exist and pass on that commit. In a repository without CI, the tests for the changed area pass
  locally on that commit, and the PR says so.

## Precondition

In `phase-gate`, do not merge unless **all** of these also hold:

- The gate ran in `--merge` mode (solo).
- The latest review verdict at the current head is `APPROVE`. A `NEEDS DISCUSSION` verdict with zero
  blockers and no scope gap can merge only after the user answers each open question. A scope gap
  (failed facet, failed verification, or unreviewed file) always stops the merge.
- For a Phased Delivery PR, the user explicitly authorized solo merge in this session
  (when `phased-delivery` is installed, `skills/phased-delivery/references/review-rules.md` gives that
  decision to a human). Without the authorization, stop and hand off as team mode.
- The PR targets an ordinary base branch (a feature or integration branch, or `main`, per the normal
  flow of the repository).

Never force-push or rewrite shared history to "merge". Use the host's merge so the PR is recorded as
merged. If the host CLI is missing or the merge is refused (protections, conflicts, required checks),
**stop and report**. Do not push to the base branch.

## Run the merge check

Record the reviewed SHA when the review subagent returns. Directly before the merge, run:

```bash
python3 skills/phase-gate/scripts/merge-check.py <pr> <reviewed-sha> --wait 540
```

A foreground command in Claude Code stops after 10 minutes at most, so `--wait 540` stays below that
limit. Set the time limit of the tool call to 600 seconds. If checks are still not finished, run the
script again.

Exit 0 means that all of these are true:

- The PR head is the reviewed SHA.
- The PR is open and not a draft.
- The local tree is clean, on the PR head branch, and at the reviewed SHA.
- At least one CI check passed, and no check failed or is unfinished.

On another exit code, **do not merge**. Fix the cause that each `NO:` line names. If the head or the
tree changed, review the new head first.

The script cannot know that a review happened. You apply the review rule above.

No reported checks is a failure, because a host can report none directly after a push. If the repository
has no CI, add `--allow-no-ci` and put the `NO-CI FLAG USED` line in your report. Do not use the flag
to get past checks that are late.

The script has these limits:

- It cannot tell a CI check from another status, such as a status that a review bot posts. The `OK:`
  line names each passed check. Make sure that at least one name is a CI check of the repository.
- It reads only the checks that the host has reported. A check that registers much later is not seen.
- On Azure Repos, it reads the `Build` and `Status` branch policies. A rejected blocking policy of
  a type that it does not know also stops the merge. It cannot prove that a build ran
  on the reviewed commit. If a build policy does not expire on a push, make sure that the build is new.

If Python 3 is missing, do not auto-merge. Ask a person to merge.

## Provider-aware merge

Detect the host with the shared provider contract (`shared/contracts/references/providers.md`).

**GitHub (`gh`):**
```bash
# --squash is the default phase-PR strategy; adjust to repo norm
gh pr merge <pr> --squash --match-head-commit <reviewed-sha>
```
- `--match-head-commit` stops the merge when a push arrived after the merge check. Then re-review.
- Honors branch protections / required checks. If it cannot merge, it errors. Surface that and do not work around it.
- Add `--delete-branch` only when no open PR uses this branch as its base.
- For stacked phase PRs, use a merge commit or update each child PR after the merge.
  A squash merge rewrites the parent's commits under the child branch.

**Azure Repos (`az`):**
```bash
az repos pr update --id <id> --status completed \
  --merge-commit-message "Merge phase PR #<id>"
# add --squash true to squash-merge, per repo norm
# add --delete-source-branch true only when no open PR uses this branch as its base
```
- This command does not pin the head. Run the merge check directly before it.
- Completing the PR is Azure's merge. If policies block completion, report it.

**Generic git / no host CLI:** do not auto-merge. Report the PR as review-clean and ask the human to
merge (degrade like the rest of the review family).

## After merge

Confirm the merge succeeded (the PR shows merged/completed), then hand control back to the phase loop:
the main agent proceeds to the next phase (e.g. branch the next phase off the updated base). Retarget
and re-check each child PR of a stacked phase. Print a
one-line record: `merged PR #<n> (squash) → next phase`.
