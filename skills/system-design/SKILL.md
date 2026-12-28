---
name: system-design
description: Work through system design questions, compare options, and create or review architecture documents, diagrams, and decision records. Also map implemented architecture; use phased-delivery for implementation planning.
allowed-tools:
  - Bash(python3 "${CLAUDE_SKILL_DIR}/scripts/svg_check.py" *)
---

# System design

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`. Write the full path in each command.
Read `shared/contracts/references/evidence-quality.md` when establishing design evidence.

Choose the mode from the requested outcome.

| Request | Procedure | Result |
| --- | --- | --- |
| Explore a system design question or compare approaches. | Read `references/design-conversation.md`. | Give a reasoned answer, relevant evidence, alternatives, and unresolved decisions. |
| Create or review a concrete architecture proposal. | Follow the design procedure below. | Deliver a design document, appropriate diagrams, and linked threat review. |
| Record or revisit a significant architecture decision. | Read `references/decision-records.md`. | Produce or update a decision record with evidence and its actual approval state. |
| Map or maintain implemented architecture. | Read `references/repository-map.md`. | Deliver source-backed structure, dependencies, flows, and coverage limits. |

Choose the depth with `shared/contracts/references/depth-levels.md` and state it first.
At the Light level, give a short design note or a direct answer from the rows that can change it.
A Light design proposal still runs step 4: the threat review, and the reliability review when its trigger applies.
At the Standard level, follow the full procedure and load each topic reference only when its trigger applies:

| Trigger | Read |
| --- | --- |
| An API, an event, or a webhook is added or changed. | `references/interface-contracts.md` |
| A data store, a schema, or data ownership changes. | `references/data-design.md` |
| Terms are unclear, or the design crosses domain boundaries. | `references/domain-language.md` |
| A flow crosses services, queues, or scheduled jobs. | `references/distributed-workflows.md` |
| Scale or cost decides the design (also every Deep design). | `references/estimation.md` |
| Deep level only: a person asks for a design review, or the project requires one. | `references/design-review.md` |

At any depth, when a change adds, removes, renames, or changes a component, interface, data store, flow, dependency, trust boundary, or configuration value, read `references/change-to-artifact.md`. It maps the change to the diagram or document to update, and it defines the sync check for a pull request.

At the Deep level, also do estimation (`references/estimation.md`), design it twice (`references/design-conversation.md`),
and the design review (`references/design-review.md`) when a person or the project asks for it.

Start with the team member's question and existing project evidence.
In each mode, use `references/design-method.md` to check relevant design coverage and find material gaps.
Scale the investigation to the decision's consequences.
A focused question can end with an answer and explicit limits.
A conceptual explanation, decision record, or current-state map does not need a new design or threat report.
Create documents when requested or needed for the agreed design handoff.
No mode authorizes implementation or grants project approval.
Use the project's existing design record and format when suitable.
Keep controlled records, internal control registers, and formal approvals project-owned.
Keep generated internal documents in the project's designated location or an external private directory.
Publish generated documents only when the project authorizes it.

## Design procedure

1. Record the requirements, source revisions, goals, exclusions, constraints, and current system evidence.
   Separate agreed decisions, delegated technical choices, deferred ideas, and unresolved questions.
   If a consequential decision is unclear, use `references/design-conversation.md` to resolve it.
2. Describe components, interfaces, data ownership, deployment, failure behavior, and important alternatives.
   Include views that explain the scoped structure, connected behavior, and trust boundaries.
   Use `references/architecture-diagrams.md` to select, size, and check those views.
   For an SVG that you draw by hand, run `python3 "${CLAUDE_SKILL_DIR}/scripts/svg_check.py" <file>`.
   If `${CLAUDE_SKILL_DIR}` is not replaced, use the folder that contains this SKILL.md.
3. Produce a design draft using the existing project record or `templates/system-design.md`.
   Label current behavior, proposed behavior, assumptions, and unsupported estimates.
   Use `references/decision-records.md` for significant decisions that need a durable explanation.
4. Run the installed `threat-model` skill against that draft and its revision.
   Keep a linked threat report with attack paths, control evidence, security requirements, verification methods, and remaining risks.
   If the skill or required evidence is unavailable, report the threat review as `Not verified` and identify the missing input.
   When the design adds or changes a service, a dependency, a data store, a queue, a job, the topology, or a reliability target,
   also run the installed `reliability-review` skill against the same draft and revision.
   If it is unavailable, report the reliability review as `Not verified`.
5. Resolve design findings and record their disposition.
   Apply the readiness checks from the design method.
   Resolve repository facts and delegated choices directly. Surface only decisions that require the source owner.
   At the Standard and Deep levels, run `python3 skills/system-design/scripts/open_decisions.py <design-file>`.
   Show the listed items to the source owner. A table that the script does not find means unknown, not that nothing is open.
6. Hand the design and security requirements to the requested planning or test-design workflow.

## Completion and maintenance

Name the weakest point of the design: the part that fails or limits the design first.
Name each design revision. In a git repository, use the commit hash and the design file path.
Without git, use a version label, the date, and the SHA-256 hash of the design file (`sha256sum`, or `shasum -a 256` on macOS). Record the same revision in the threat report.
When step 5 changes the design, run the threat review of step 4 again on the changed revision, and run the reliability review again when its trigger applies.
A review of an earlier revision does not cover the change.

For a design proposal, deliver the design document and linked threat review for the same design revision.
Every important threat needs a disposition, owner or unassigned status, and a verification method.
For discussion, decision-record, or mapping work, deliver the scoped result from the mode table.
Record unresolved decisions and review limits instead of claiming readiness.
Preserve decision history and recheck affected document sections after source changes.
When an architecture, identity, data, trust boundary, or deployment changes, reassess the affected design and threats.
