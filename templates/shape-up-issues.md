# <Issue title: a vertical slice>

One file/section per ticket. Each ticket is a **vertical slice**: a narrow but complete path through
every layer (schema, API, UI, tests), demoable on its own. Publish in dependency order.
Remove each optional part that has no content, with its heading.

## What to build

The end-to-end behavior this slice delivers, described by behavior, not layer-by-layer. A completed
slice is demoable or verifiable by itself.

## Acceptance criteria

Use checkboxes or Given/When/Then scenarios. Give each rule its failure path.

- [ ] <independently verifiable criterion>
- [ ] <criterion>

## Must not change

Existing behavior that this slice must keep.

## Blocked by

The ticket(s) that must land first, or "None - can start immediately."
Name each blocker by its ticket title, as its `# <Issue title>` heading reads. Do not name a local file.
The tracker issue cannot open a local file.

## Source, boundaries, and verification

Link the source requirements and agreed exclusions.
Name the observable result and verification method for each acceptance criterion.
Include required setup, tests, and documentation within this slice.
Identify integration points needed for the complete behavior.
Keep approved project ticket fields and scope authoritative.

## Decisions

Optional: choices that are settled. The builder does not reopen them.

## The builder can choose

Optional: choices that are left to the builder.

## Closed rule

Required when the slice detects, recognizes, parses, matches, classifies, or guesses input,
does the same act under another word, such as `import` or `validate`, or when you are not sure.
Give the accepted forms as a short list, and the one safe answer for all else, as `shared/contracts/references/closed-rule.md` says.

## Acceptable mistake

With a closed rule: one mistake that is fine, and one that is not fine.

## Size

Optional: `S`, `M`, or `L`. Measure behavior, not lines.
Size S is one behavior with at most three acceptance criteria and no migration or public interface change.
M is any other slice that one reviewer can read as one PR.
L does not fit one PR. Slice it again, or record the owner's reason to keep it under Decisions.

## Can share a pull request with

Optional: the titles of the tickets in a proposed group, as their `# <Issue title>` headings read.
This is a proposal. The owner of the plan approves it.

## Parent

Optional: the brief or epic this slice belongs to.
