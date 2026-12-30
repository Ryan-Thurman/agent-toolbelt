# System design: <system>

Reuse the project's document format when one exists.
Scale this template to the scoped design and retain reasons for material exclusions.
Keep unknown targets and unresolved decisions explicit.
Tag each claim that a decision depends on: `checked in code`, `from a code index`, `reported`, `inferred`, or `assumed`.

## Document identity and sources

- Design status, owner, and revision:
- Depth level and reason: Light / Standard / Deep
- Source requirements, existing decisions, and inspected revisions:
- Evidence limitations and relevant local changes:
- Project review and approval evidence, if any:

## Question, outcomes, and scope

- Decision or problem the design must address:
- Users, operators, affected owners, and intended outcomes:
- Scope, exclusions, constraints, and current behavior:
- Proposed behavior and key changes:

## Requirements and quality scenarios

| Requirement or scenario | Source | Design response | Verification method | Gap or open decision |
| --- | --- | --- | --- | --- |

State operating conditions, expected outcomes, units, and measurement methods for material quality requirements.
Distinguish agreed targets, measured values, and estimates.

## Architecture views

Include the context and software-unit views needed to explain the design.
Add sequence, deployment, component, data, or state views when they resolve an important question.
Label current and proposed relationships, important flows, and trust boundaries.
Record each view's source or design revision and rendering limits.

## Responsibilities, interfaces, and data

| Component or boundary | Responsibility and owner | Interface contract | Data ownership and consistency | Evidence or decision |
| --- | --- | --- | --- | --- |

Describe relevant validation, authorization, errors, compatibility, transactions, retention, deletion, and migration behavior.

Use this endpoint table at the Standard and Deep levels, and leave it out at the Light level.
Add one row for each planned endpoint, and keep the table with no rows when the design plans none.
Until the owner decides, leave `Who may use it` empty and set Status to `open`. Then set it to `decided`.
In "Why public", give the reason, or write `not public`.

| Endpoint | `Who may use it` | Why public | Status |
| --- | --- | --- | --- |

## Connected behavior and failure cases

| Scenario | Request, event, or state flow | Success or failure outcome | Recovery and owner | Verification |
| --- | --- | --- | --- | --- |

Include representative success cases and the highest-impact failure cases.
Address partial success, retries, duplicates, concurrency, and dependency loss where they affect the design.

## Alternatives and decision records

| Option | Fit with requirements | Benefits and disadvantages | Effort and reversibility | Selection or rejection reason |
| --- | --- | --- | --- | --- |

| Decision | Solves | Makes worse | Change it when |
| --- | --- | --- | --- |

- Recommendation and its conditions:
- Accepted decisions and approval evidence:
- Delegated technical choices:
- Linked architecture decision records and their status:
- Conditions that change the recommendation:

## Right size

Check each moving part with the right-sizing check in `right-sizing.md`.
Record each part, its ground, and its result: kept, merged, removed, or deferred.
For a deferred part, put its trigger in the "Change it when" column of the decision table.

| Moving part | Ground | Result |
| --- | --- | --- |

## Operation, rollout, capacity, and cost

- Runtime placement and operating owners:
- Monitoring signals, failure detection, and support:
- Rollout, compatibility, migration, rollback, and recovery:
- Demand and resource estimates, inputs, uncertainty, and bottlenecks:
- Infrastructure cost and operator workload assumptions:

## Threat review and security requirements

Link the threat report and reviewed design revision.
Distinguish proposed controls, observed implementation, and verified behavior.

| Threat ID | Requirement and control status | Owner | Verification method and evidence | Remaining risk or decision |
| --- | --- | --- | --- | --- |

## Reliability review and requirements

Link the reliability review and the reviewed design revision.

| Requirement ID | Linked risks | Owner | Verification level and evidence | Status |
| --- | --- | --- | --- | --- |

## Open questions and evidence gaps

Use this table at the Standard and Deep levels. At the Light level, leave it out and name open questions in the text.
In "Affects", name the components or endpoints. "Default" is the choice that applies if nobody answers.
Set Status to `open` or `decided`.

| ID | Question or missing evidence | Affects | Default | Consequence | Owner or Unassigned | Resolution method | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |

## Readiness, review, and handoff

- Weakest point:
- Glossary link, if terms were defined:
- Result: Ready for planning / Needs decision / Needs revision / Not verified
- Source coverage and connected-flow review:
- Findings, corrections, and disposition:
- Remaining limits and required project decisions:
- Requested planning or test-design handoff and acceptance links:

## Maintenance

- Source changes that require revalidation:
- Design sections, diagrams, and decision records affected:
- Owner and last verified revision:

Design readiness does not grant project approval or implementation authority.
