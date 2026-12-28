# Finding schema

The block below is one entry of the `findings` array that a facet returns (see "Facet output"). The
aggregator merges/dedups the entries, and the host (not the model) derives the verdict from them.
**Emit an empty list if the change is clean.**

```jsonc
{
  "file": "src/auth/session.ts",
  "lineStart": 142,            // anchor on the diff's NEW side
  "lineEnd": 148,              // == lineStart for a single line
  "facet": "security",         // correctness|security|performance|reliability|tests|maintainability|standards|spec-alignment
  "bucket": "blocker",         // blocker | should-fix | nit
  "severity": "high",          // critical | high | medium | low
  "title": "Session token compared with non-constant-time equality",
  "rootIssue": "`token === stored` short-circuits on first mismatch.",
  "consequence": "Timing side-channel lets an attacker recover the token byte-by-byte.",
  "benefit": "Constant-time compare removes the side-channel.",
  "existingCode": "if (token === stored) {",          // optional
  "improvedCode": "if (timingSafeEqual(token, stored)) {",  // optional committable suggestion
  "confidence": 0.9,           // 0..1, tracks how thoroughly you verified
  "evidence": "src/auth/session.ts:142 — direct === on secret; no constant-time path in file"
}
```

## Rules

- **Re-entry notes are not findings.** The orchestrator writes them. They sit outside this schema and are not graded.
- **Anchor on the new side.** `lineStart`/`lineEnd` reference post-change line numbers (see
  `targets-and-diff.md`). If you cannot anchor confidently, lower `confidence` and say so in
  `evidence`. Do not invent a line number.
- **One facet per finding.** If two facets apply, emit the stronger one (or two findings).
- **`improvedCode` is optional** and only for concrete, safe, in-place fixes, not large rewrites.
  Omit it when it equals `existingCode`.
- **Each cited file and line must exist.** Make sure of this before you emit the finding.
- **One defect per finding.** If two repairs are independent, write two findings.
- **`rootIssue`/`consequence`/`benefit` are required**: they are the "make the case" gate. A
  finding without a real consequence must not be emitted.
- **`confidence`** below ~0.5 means "worth a question, not an assertion": render it as a question
  in the report, not a blocker.

## Facet output

```jsonc
{
  "findings": [],
  "filesRead": [
    { "file": "src/auth/session.ts", "linesRead": 180, "linesTotal": 412 }
  ]
}
```

- **`linesRead`** is the number of different new-side lines that the facet saw, in the supplied diff
  or with a read tool. A search that returns only file names reads no lines.
- **`linesTotal`** is the number of lines in the file at the reviewed revision. It is `null` when it is
  not known.
- **Both are `null`** for a deleted or binary file, or a file with no text lines to review.
- **A bare findings array stays valid.** It means that the facet did not report its lines read.
- **A file with `linesRead` 0** gets no finding from that facet.
