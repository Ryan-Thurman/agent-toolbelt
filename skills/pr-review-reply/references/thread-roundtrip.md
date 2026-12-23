# Thread round-trip: fetch, diff since review, triage, reply

The full mechanics for `pr-review-reply`: pull the human reviewer's open threads, diff the code
changed since the review, triage each thread, and reply per the contract. Host-touching steps
reuse the shared provider layer. Detect the provider once, up front
(`shared/contracts/references/providers.md`), and route every host call through it.

## Fetch threads per host

Detect the provider from the origin remote / the PR URL (`shared/contracts/references/providers.md`).
Resolve the target: a PR number/URL -> use directly. **Empty** -> the current branch's open PR
(`gh pr list --head <branch>` / `az repos pr list --source-branch <branch> --status active`). If
there is no open PR, or the host CLI is missing/unauthenticated, **degrade to report-only** (see the
Degrade path) and say so.

Fetch only the threads worth answering: **OPEN**, **unresolved**, and started by a **human reviewer**.
Exclude bots (`author.__typename == "Bot"` on GitHub) and your own account. Keep an **outdated** thread that is
still unresolved: its anchor moved, but its concern can still be open. For each thread capture: a stable **thread id**, the file/line it anchors
to (if inline), the reviewer's text, and the **commit/timestamp** of the review it belongs to (used
to find the reviewed SHA, below).

### GitHub (`gh`)

```bash
# Line-anchored review threads, with resolution state (REST has no isResolved field).
# --paginate follows the first pageInfo, so keep the threads pageInfo before the nodes.
gh api graphql --paginate -F owner=<owner> -F name=<repo> -F n=<n> -f query='
  query($owner:String!,$name:String!,$n:Int!,$endCursor:String){repository(owner:$owner,name:$name){
    pullRequest(number:$n){reviewThreads(first:100,after:$endCursor){pageInfo{hasNextPage endCursor} nodes{
      id isResolved isOutdated path line originalLine
      comments(first:100){pageInfo{hasNextPage} nodes{databaseId body author{login __typename} commit{oid} createdAt}}}}}}}'

# Only for a thread whose comments have hasNextPage true: all comments of that thread.
gh api graphql --paginate -F id=<thread-node-id> -f query='
  query($id:ID!,$endCursor:String){node(id:$id){... on PullRequestReviewThread{
    comments(first:100,after:$endCursor){pageInfo{hasNextPage endCursor}
      nodes{databaseId body author{login __typename} commit{oid} createdAt}}}}}'

# PR-level review summaries + the PR's general (non-inline) comments:
gh pr view <n> --json reviews,comments,headRefOid,url
```

- Use one **thread** per `reviewThreads` node. The thread id is the `databaseId` of its first comment.
  Use that id as `in_reply_to` when you post.
- Skip `isResolved: true`. Keep `isOutdated: true` when it is unresolved, and say in the
  Response that the anchor moved.
- A general PR comment or review summary has no thread. Triage it with id `pr-comment-<id>`.
  Post its reply as a new PR comment that quotes the first line.
- The first comment's `commit.oid` is the SHA the reviewer saw.

### Azure Repos (`az`)

Azure models everything as **threads** on the PR. Pull them and filter:

```bash
az repos pr show --id <id> \
  --query '{repoId:repository.id, proj:repository.project.name, src:lastMergeSourceCommit.commitId}'
# org comes from the remote URL (dev.azure.com/{org} or {org}.visualstudio.com)

az devops invoke --area git --resource pullRequestThreads \
  --route-parameters project=<proj> repositoryId=<repoId> pullRequestId=<id> \
  --http-method GET --api-version 7.1
```

- Each thread has `id`, `status` (`active`/`fixed`/`closed`/`wontFix`/`pending`), `threadContext`
  (`filePath`, `rightFileStart`/`rightFileEnd`), and `comments[]` (with `author.displayName`,
  `content`, `commentType`). Keep `status == active`. Skip `fixed`/`closed`/`wontFix`.
- Drop **system** threads (`comments[].commentType == "system"`, vote/status churn).

### Degrade path (no host / no PR)

If the provider CLI is absent/unauthenticated, or the target resolves to a branch with no open PR,
there are no host threads to fetch. Do not hard-fail:

- Acquire the diff from plain git with `git diff <reviewedSha>..HEAD`. If `reviewedSha` is unknown,
  ask for it or use the branch merge-base and state the assumption.
- Emit a **report-only** result: state that no host threads were fetched, and (if the user pasted
  reviewer comments into the prompt) triage *those* against the since-SHA diff using the same rubric.
- Never invent thread ids. If there is no host thread, use `[[thread:pasted-<n>]]` and make clear
  these are local, un-postable.

## Diff since the review

The reviewed SHA is the commit the human review was submitted against:

- **GitHub:** the first comment's `commit.oid` (or the review's `commit_id`). If a
  thread spans commits, use the earliest reviewed SHA so you do not miss intervening fixes.
- **Azure:** the source commit at review time. Use the comment's `publishedDate` to pick the PR
  iteration's commit, or take the user-supplied `--since`.
- **`--since=<sha>`** always overrides (e.g. after a force-push rewrote history).

Then diff **since that SHA**, not the whole PR:

```bash
git fetch origin
git diff <reviewedSha>..HEAD --stat
git diff <reviewedSha>..HEAD            # the evidence pool for "changed" claims
git log  <reviewedSha>..HEAD --oneline  # commits that landed after the review
```

This delta is the **only** thing that can have resolved a thread since the review. A concern is
"resolved" **only** if a line in this diff demonstrably addresses it. Cite the `file:line`/commit.
If nothing in the delta touches the thread's concern, it is **not** resolved by code. It is either
`answered` (already fine before the review) or `needs-follow-up`.

## Triage rubric

Classify each OPEN thread into **exactly one** status. Default to `needs-follow-up` when evidence is
thin. Never upgrade to `answered`/`changed`/`partial`/`declined` without a citation.

| Status | When | Required evidence |
|---|---|---|
| **`answered`** | The concern was already addressed in code that **predates** the review, or it rests on a misreading the existing code/prior discussion refutes. No new change needed. | Cite the existing `file:line` (or the prior comment) that already satisfies it. |
| **`changed`** | Code was **changed in response** to this thread, in the since-SHA diff. | Cite the commit + `file:line` in `git diff <reviewedSha>..HEAD` that resolves it. |
| **`partial`** | The since-SHA diff answers **part** of the concern. The rest is still open and no change or question settles it yet. | Cite the commit + `file:line` for the part that is done. Name the missing change (what + where) for the rest. |
| **`declined`** | The concern is valid, but the author **decides not to change the code**, and a fact settles the decision: the code, a spec clause, or a linked decision. The agent drafts this reply, and the author confirms the decision before `--post`. | Cite the fact (`file:line`, spec clause, or decision link) and state the reason in one sentence. |
| **`needs-follow-up`** | Still open: a code change is warranted but **not yet made**, *or* the thread needs a clarifying question back to the reviewer before you can act. | State the missing change (what + where) or the exact question. No false-resolution. |

Resolved threads are **skipped entirely** (not given a status). Outdated but unresolved threads get a status.

### Worked examples

- Reviewer: *"This `parseConfig` call can throw on malformed input — handle it."* The since-SHA diff
  shows `config.ts:42` now wraps it in try/catch returning a typed error. -> **`changed`**, cite
  `config.ts:42` + the commit.
- Reviewer: *"Won't this N+1 the DB?"* but the loop already batches via `loadMany()` at
  `repo.ts:88`, unchanged and visible at review time. -> **`answered`**, cite `repo.ts:88` (the
  reviewer misread, so no change is needed).
- Reviewer: *"Should this be configurable per-tenant?"* No code addresses it and the answer depends
  on product intent. -> **`needs-follow-up`** with the clarifying question, not a guess.
- Reviewer: *"Add a test for the empty-list case."* No test was added in the since-SHA diff. ->
  **`needs-follow-up`** naming the missing test (file + case), even if the production code is fine.

## Reply contract

One block per OPEN thread, in fetch order. The block is mandatory and exactly:

```
[[thread:<id>]]
Status: answered | changed | partial | declined | needs-follow-up
Response: <concise, evidence-bearing — cite file:line / commit, or state the change/question>
```

- `<id>` is the host thread id (GitHub root comment id / Azure thread id), or `pasted-<n>` on the
  degrade path.
- `Status:` is exactly one of the five rubric values.
- `Response:` is 1–4 sentences. For `changed`/`answered`, it **must** carry the citation. For
  `partial`, it cites the done part and names the open part. For `declined`, it cites the fact and
  states the reason. For `needs-follow-up`, it states the concrete missing change *or* the question,
  nothing vague.
- Never write a block for a resolved thread (those are skipped), and never close a thread
  inside the Response without a substantive answer above it.

The full set of blocks **is** the default output (the report). Posting consumes these same blocks.

## Posting & idempotency

Apply `shared/contracts/references/posting.md` for opt-in and confirmation. Only `--post` writes.

- **One reply per thread**, posted as a reply *to that thread* (not a new top-level comment), with
  the `Status:` and `Response:` rendered as the comment body plus a trailing idempotency marker:

  ```
  Status: changed
  <response text…>

  <!-- pr-review-reply:<thread-id> -->
  ```

  - **GitHub:** reply into the existing thread,
    `gh api repos/{owner}/{repo}/pulls/<n>/comments -F in_reply_to=<rootCommentId> -f body=…`
    (or `--method POST` with `--input` for bodies with backticks/newlines: build the JSON with a
    real tool, never string concatenation).
  - **Azure:** add a comment to the thread,
    `az devops invoke --area git --resource pullRequestThreadComments --route-parameters
    project=<proj> repositoryId=<repoId> pullRequestId=<id> threadId=<id> --http-method POST
    --in-file comment.json --api-version 7.1`.
- **Idempotency.** Before triage, skip any thread whose latest comment is yours and carries the
  `pr-review-reply:<thread-id>` marker. Do not write a block for it.
  Report "posted X new, skipped Y already replied." Safe to re-run after pushing more fixes.
- **Never auto-resolve.** Posting a reply must **not** flip the thread's resolved/`fixed` state. A
  human owns that. A `changed` reply records the fix. The reviewer decides whether to resolve. (Only
  if the user *explicitly* asks "and resolve answered threads" do you set status, and only for ones
  with a substantive reply already posted.)
- **Dry-run / preview.** Before the writes, print one line per thread (`thread:<id> — <status>`) and
  the count.
- **Failure handling.** Auth/CLI error -> print the full report, note posting was skipped and why. One
  thread rejected (e.g. stale id) -> post the rest, report what did not. The report stays the source of
  truth.
