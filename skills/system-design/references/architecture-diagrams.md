# Architecture diagrams

Choose diagrams that answer the scoped architecture question.
Reuse the project's notation and diagram source when suitable.
Prefer Mermaid for repository-native diagrams when the destination supports it.
Use an optional HTML explanation only when requested and supported by the available tools.

## Choose the view

The C4 model separates architecture into context, container, component, and code views.
Use only the levels that clarify the decision.
A C4 container means an application or data store. It does not imply a Docker container.

| View | Show | Use when |
| --- | --- | --- |
| System context | People, the scoped system, and directly related external systems. | Readers need the system's purpose, users, and external relationships. |
| Applications and data stores | Major software units, responsibilities, technologies, and connections. | Readers need the system's overall structure. |
| Components | Important internal responsibilities and interfaces within one software unit. | A boundary, dependency, or internal design needs further explanation. |
| Request or event sequence | Ordered interactions, messages, outcomes, and important failure paths. | Timing, retries, asynchronous work, or ownership changes the answer. |
| Deployment | Runtime locations, environment boundaries, and relevant infrastructure. | Placement, replication, isolation, or failover affects the design. |
| Data or state | Data ownership and relationships, or state transitions and their conditions. | Consistency, lifecycle, permissions, or recovery needs a dedicated view. |

Keep structural views separate from deployment placement when their meanings differ.
Avoid class-level diagrams unless the decision needs that detail.

## Limit the diagram size

A diagram must show at most 9 nodes and 12 arrows.
A node is one named element, such as a service, data store, person, or external system.
An arrow is one directed relation between two nodes.
Count both before you publish a diagram.

When a diagram exceeds a limit, change its scope with one of these methods:

1. Split the diagram by boundary. Draw one view for each trust boundary, team, or deployment unit.
2. Split the diagram by level. Draw an overview of the containers, then one component view for each container that needs detail.
3. Move detail into a table. Put field lists, interface parameters, and configuration values in the table, and keep the diagram for the relations.

Merge two nodes that always move together, and remove an arrow that the layout already shows.
Link each split view to the overview by its name.

## Use text when a diagram adds nothing

A diagram must show a structure that prose or a table cannot show clearly.
Use a table or a paragraph instead when the content has one of these shapes:

- A linear list of steps with no branch. Use numbered steps.
- One hub with spokes that have the same meaning. Use a table with one row for each spoke.
- Attributes of one element, such as its owner, technology, or data classes. Use a table.

Keep the diagram when a reader must trace a path across several nodes.
Keep it also when the reader must compare fan-in, cycles, or trust boundaries.
If the diagram shows no such structure, write the table or the paragraph.

## Make the relationships reviewable

State the scope and source or design revision beside each diagram.
Label each relationship with its direction and meaning, such as calls, publishes, reads, writes, or depends on.
Use the same names and interface meanings as the written design and source records.
Keep unobserved connections and proposed changes visibly identified.
Show relevant trust boundaries, asynchronous connections, and data ownership.
Include a legend when shape or line style carries meaning.
Use labels and structure alongside color.

For alternative designs, identify the connections, responsibilities, and failure behavior each option changes.
Explain the mechanism a reader needs to understand rather than drawing unlabeled technology boxes.
For a critical flow, connect input, processing, durable changes, and the caller's observable result.
Cross-check that flow against the written success and failure scenarios.

## Route the connectors

Make each connector show one meaning.
Give each arrow a direction that the legend defines, such as the direction of a call, a data flow, or a dependency.
Label each arrow with a short verb phrase of three words or fewer, such as "calls", "publishes to", or "reads from".
Use one line style for each meaning, and use a dashed line for an optional, asynchronous, or return path.
Add the legend when the line styles differ.

Do not draw an unlabeled arrow.
Do not draw a two-way arrow without a label that names both directions.
When the two directions carry different meanings, draw two labeled arrows instead.
Move nodes so that arrows do not cross.
When a crossing cannot be avoided, mark it clearly or split the diagram.
Do not let a line pass behind a node that is not its source or target. Reroute the line or split the diagram.
Place each label beside its arrow, so that the label does not hide the line.
A reader must trace each arrow from its start to its end without help.

## Verify and maintain

Check current-state paths and relationships against source evidence.
Check proposed views against the requirements, decision records, and design narrative.
Render with an available project renderer and inspect layout, labels, syntax, and edge direction.
If rendering is unavailable, report that limit and retain the diagram source.
Recheck affected views when responsibilities, interfaces, deployment, data ownership, or trust boundaries change.
Do not claim a diagram proves runtime behavior.

## When the model outgrows Mermaid

Mermaid remains the default for sequence, state, and entity-relationship diagrams.
It also remains the default for diagrams in a README or a pull request, because those places render Mermaid.
A system model needs more support when one system has several views, such as context, containers, and deployment.
Drawing each view by hand makes the views drift apart.
[LikeC4](https://likec4.dev) defines the system model once and renders several views from that one source.
Adopt LikeC4 only when the project accepts its toolchain, and keep the existing Mermaid sources until the new views replace them.
