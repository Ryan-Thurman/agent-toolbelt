# Session evidence packet

The session evidence packet is a file of mechanical facts about a coding session.
It shows which checks ran on the reviewed revision, which checks went stale after a later edit,
which claimed checks did not run, and which files the session wrote compared with the PR diff.
The implementer makes it. The independent reviewer reads it in place of the implementer's
summary. The packet holds no prose, no reasoning, and no check output.

`shared/contracts/scripts/evidence-packet.py` makes the packet. It needs Python 3 and Git.

## Record the checks

Run each required check through the recorder, from the repository root:

```sh
python3 shared/contracts/scripts/evidence-packet.py record -- npm test
```

The recorder runs the command with its normal output and exits with the command's exit code.
It appends one line to `.atb-work/evidence/checks.jsonl`. Pass `--log <path>` to use a different log.
Each line holds the command, the exit code, the start and end times, the `HEAD` commit, and the Git
tree of the working tree when the command started. The tree includes tracked and untracked files
and excludes ignored files and `.atb-work/`. When the command changes the working tree, the line
also holds the tree after the run.

## Build the packet

Build the packet after the last commit and before the review:

```sh
python3 shared/contracts/scripts/evidence-packet.py build --base main --head HEAD \
  --claims .atb-work/evidence/claims.txt --written .atb-work/evidence/written.txt \
  --format markdown --out .atb-work/evidence/packet.md
```

| Option | Content |
| --- | --- |
| `--base`, `--head` | The PR base and the head commit under review. |
| `--claims` | Optional. One check command per line that the PR body or the handoff says passed. Lines that start with `#` are comments. |
| `--written` | Optional. One repository-relative path per line that the session wrote. |
| `--format` | `json` (default) or `markdown`. |
| `--out` | The packet file. Without it, the packet goes to standard output. |

The same inputs always give the same packet. The packet has no build time and sorts every list.

## Packet fields

| Field | Facts |
| --- | --- |
| `revision` | The base, head, head tree, and merge-base IDs. |
| `checks` | The last run of each command: exit code, `passed` or `failed`, freshness, and the run count. |
| `claims` | Each claimed command with a status. Present only with `--claims`. |
| `files` | The PR files. With `--written`, the written files that are not in the PR and the PR files that the session did not write. When the head is checked out, the uncommitted files. |
| `capture_gaps` | Each evidence source with its state. |

Check freshness:

- `current`: the run used the exact head tree.
- `stale`: files changed after the run. `changed_since_run` lists them.
- `unknown`: Git no longer has the recorded tree.

Claim status: `current-pass`, `current-fail`, `stale` (passed on an older tree),
`stale-failed`, or `not-run`. The claim matches a recorded command after the spaces are normalized.

Capture gap states: `present`, `partial` (for example, no check ran on the head tree), `missing`
(the source was not supplied), or `inconclusive` (for example, the head is not checked out).

## Read the packet as a reviewer

- A check is evidence only when it is `passed` and `current`. Treat a `stale`, `unknown`, or
  `failed` check as a check that did not run. It is a scope gap, not a passed check.
- A claim with any status other than `current-pass` is an unverified claim. Name it in the review
  limits. A `current-fail` claim is a false claim. Report it as a finding.
- Written files that are not in the PR can show work that the PR left out. PR files that the
  session did not write can show work from a different source. Inspect them. They are not
  findings by themselves.
- List each `partial`, `missing`, or `inconclusive` capture gap in the review limits.
- Do not ask for the implementer's transcript to fill a gap. Name the next check that closes it.
