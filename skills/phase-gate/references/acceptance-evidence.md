# Acceptance evidence

Read this when a phase criterion describes behavior that a user or a host sees, for example a screen,
an embedded surface, or a message in a conversation. Green compile, test, and lint results do not prove
such a criterion.

## Evidence chain

Before the review, turn each such criterion into evidence with four parts:

| Part | Meaning |
| --- | --- |
| Host | The app, browser, desktop host, or embedded surface that the criterion names. |
| Workspace | The repository, branch, environment, or document that the run used. |
| Loaded artifact | The bundle, revision, or build that the host loaded. The source that built it is not enough. |
| Outcome | The behavior that you saw through the real interaction and the ordinary user path. |

## Proxy evidence

A proxy does not replace the outcome. These examples fail:

- A frame address is set, but the app did not render.
- The build passed, but the host did not load it.
- The expanded view works, but the ordinary view was not checked.
- A script clicked instantly, but the criterion needs a press of human length.
- A message was queued or delivered, but it is not visible in the target conversation.

## Acceptance gap

If the environment cannot show a required outcome, record the exact acceptance gap in the reviewer packet.
The review treats the gap like a check that did not run. It is a scope gap. Team mode reports it. Solo mode stops and reports it.
Never write that the criterion passed on proxy evidence.
