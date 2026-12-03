# Design-system audit

Read this file in step 6 when the user asks for a design-system audit, a styling PR needs review,
or a redesign is planned. The audit reports. It does not change files unless the user asks.

## Scope

Name the pages or components that you audit. Read their styles, tokens, and components.
When a running app is available, also view it at the target viewports.
Mark each finding `[read]` (seen in code) or `[observed]` (seen in the rendered UI).

## Score ten dimensions

Score each dimension from 0 to 10. For each one, give at least one example and a fix with `file:line`.
Skip the score when you have no evidence for the dimension, and say so.

| Dimension | Question |
| --- | --- |
| Color | Does the UI use the palette, or random hex values? |
| Typography | Is there a clear order from heading to caption? |
| Spacing | Does it follow one scale, such as 4, 8, and 16 px, or arbitrary values? |
| Components | Do similar elements look and act alike? |
| Responsive | Does the layout stay usable at each breakpoint? |
| Dark mode | Is it complete, or only half done? |
| Motion | Does each animation have a purpose? |
| Accessibility | Do contrast, focus, and target size pass? Use `references/accessibility-checks.md`. |
| Density | Is the screen cluttered, or does it scan well? |
| Finish | Are hover, transition, loading, and empty states present? |

Do not average the scores into one number. A single low dimension can block a release.

## Generic-pattern check

Report these patterns when they have no purpose in the product:

- Gradients on every surface, or a purple-to-blue default.
- Glass cards with no job.
- Rounded corners where the design system uses sharp corners.
- Cards inside cards.
- Heavy scroll animation.
- A centered hero over a stock gradient, when the first screen must show the workflow.
- A default font stack with no chosen type scale.

Ask whether each pattern serves the user. If it does, it is not a finding.

## Report

Rank findings by how many screens each one affects. Show the dimension table first, then the generic patterns,
then the fixes in order. List what you did not audit.
