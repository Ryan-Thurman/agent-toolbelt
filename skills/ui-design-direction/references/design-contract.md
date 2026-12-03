# Design contract and state table

Read this file in step 2. Write the contract before you write UI code.
Keep it short. Each line must be something that a reviewer can check against the rendered UI.

## Contract

| Field | What to record |
| --- | --- |
| Surface | The page, component, or flow that changes. |
| User job | What the user wants to finish here, and how often. |
| Primary action | The one action that must be easiest to find. |
| Hierarchy | What the user must see first, second, and third. |
| Target viewports | A list such as `390x844` and `1440x900`. Use the same label each time. |
| Direction | Purpose, audience, tone, one memorable detail, constraints. |
| Evidence | The observation behind each important choice. See below. |

Write each target viewport in one form. `375px` and `375x812` are different targets.
A capture at one viewport does not cover another.

## Evidence

Each important choice cites one of these:

- A product screen or component that already exists in the repository.
- A reference that you looked at, with a note of what you took from it.
- A stated user need or a measured limit, such as content length or data volume.

Use local references first. When no reference is available, say so. Do not invent one.

## State table

Fill one row for each state that the surface can show.

| State | Trigger | Visible feedback | Safe next action | Check |
| --- | --- | --- | --- | --- |
| Loading | | | | Structure stays stable. Progress is visible. A user can cancel where the product supports it. |
| Empty | | | | The text says why data is missing and offers a useful next action. |
| Error | | | | The text names the failure. A recovery path exists. |
| Partial | | | | The available data shows. The missing part is clearly marked. |
| Success | | | | The UI confirms the result and shows the next action or a supported undo. |
| Permission | | | | The text explains the access limit. A safe request or return path exists. |

Rules for the table:

- If a state does not apply, write a specific reason. "Not needed" is not a reason.
- If you cannot reach a state in testing, such as a permission you cannot get, mark it `untested`.
  `untested` is not the same as `not applicable`.
- Check the partial state with real partial data, not with an empty list.

## Result record

For each row and each viewport, record `pass`, `fail`, `untested`, or `not applicable`, and one line of what you saw.
When you save screenshots or traces, keep them in the workspace and name what each one shows.
A pass line must describe an observation. "Looks fine" is not an observation.
