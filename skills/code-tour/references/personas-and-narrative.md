# Personas and narrative

Load this file at step 2 and step 4 of `code-tour`.

## Choose the reader

Pick the persona and the step count from the request. Cut steps when the repository is small.

| Request | Persona | Steps |
| --- | --- | --- |
| Onboarding, new joiner | `new-joiner` | 9 to 13 |
| Quick tour, first look | `vibecoder` | 5 to 8 |
| Architecture | `architect` | 14 to 18 |
| Tour this PR | `pr-reviewer` | 7 to 11 |
| Why did this break | `rca-investigator` | 7 to 11 |
| Security review | `security-reviewer` | 7 to 11 |
| How does this feature work | `feature-explainer` | 7 to 11 |
| Debug this path | `bug-fixer` | 7 to 11 |

Write for the real reader, not for a generic engineer.
For a PR tour, cover the changed files first.

## Narrative

Use this order unless the task needs another one:

1. Orientation: what the reader looks at and why.
2. Module map: where the parts live. Use directory steps.
3. Core path: the main execution path, one step for each hand-off.
4. One gotcha: an edge case that a careful reader can miss.
5. Close: what the reader can do now. Do not repeat the steps.

Use directory steps to orient and file steps for the substance.

## Description rule

Each description answers four questions in a few sentences:

- Situation: what is the reader looking at?
- Mechanism: how does it work?
- Implication: why does it matter to this reader?
- Gotcha: what can a careful reader miss?

Name the real function, type, or pattern. Write the descriptions in the writing rules of the Toolbelt.

## Anti-patterns

| Problem | Fix |
| --- | --- |
| A flat list of files | Link the steps: each step says why the next one follows. |
| A generic description | Name the code path or the pattern. |
| A guessed anchor | Verify the file and the line. |
| Too many steps for a quick tour | Cut steps. |
| A step that only restates the code | Give the reason or the risk. |
