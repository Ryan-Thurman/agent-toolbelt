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

A structural view must show at most 9 nodes and 12 arrows.
Structural views are the context, container, component, and deployment views.
A node is one named element, such as a service, data store, person, or external system.
An arrow is one directed relation between two nodes.
Boundary boxes and legend entries do not count as nodes or arrows.
Count the nodes and arrows before you publish a diagram.

Sequence, state, and entity-relationship diagrams use their own counts.
A sequence diagram counts each participant as a node. It does not count each message as an arrow.
Keep one flow in each sequence diagram. Show the success path and each failure path in separate diagrams, or in separate alt blocks.
A state diagram counts each state as a node and each transition as an arrow.
An entity-relationship diagram counts each entity as a node and each relationship as an arrow.
It does not count attributes, which belong in a table.

When a structural view exceeds a limit, change its scope with one of these methods:

1. Split the diagram by boundary. Draw one view for each trust boundary, team, or deployment unit.
2. Split the diagram by level. Draw an overview of the containers, then one component view for each container that needs detail.
3. Move detail into a table. Put field lists, interface parameters, and configuration values in the table, and keep the diagram for the relations.

Merge two nodes only when they have the same role at the chosen level.
Remove duplicate arrows. Keep each distinct relationship that the view needs.
Keep the names that the design uses for the merged node, or update the design document to the new name.
Put a cross-reference line under each split diagram that names the overview, for example "Overview: system context".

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
When a flow has a guard, such as an access check, or a failure path, show that guard or path and its outcome in the view that draws the flow, also in a structural view.
If the view then exceeds a size limit, split it and keep the guard or path with the flow.

## Route the connectors

Make each connector show one meaning.
State the arrow direction in the legend or the caption, such as the direction of a call, a data flow, or a dependency.
Label each arrow with a short verb phrase of three words or fewer, such as "calls", "publishes to", or "reads from".
Use a consistent line style for each meaning.
If a diagram uses dashed lines, give them one meaning in its legend.
Use the notation's standard line styles when it defines them.
Include a legend when shape or line style carries meaning, as described above.

Do not draw an unlabeled arrow.
Do not draw a two-way arrow. Draw two one-way arrows, each with its own label.
Keep arrows from crossing. Mermaid lays out the lines itself, so control the layout from the source:

- Reorder the node declarations so that connected nodes sit next to each other.
- Change the flow direction, for example from top-to-bottom (TB) to left-to-right (LR).
- Group related nodes in a subgraph.
- Split the diagram when none of these changes removes the crossing.

In a hand-drawn diagram, mark a crossing that you cannot avoid with a bridge or hop, which draws a small arc over the other line.
Do not let a line pass behind a node that is not its source or target.
In Mermaid, reorder the nodes or split the diagram.
In a hand-drawn diagram, reroute the line or split the diagram.
Place each label beside its arrow, so that the label does not hide the line.
Check the render. Shorten the label or split the diagram when a label covers a line.
A reader must trace each arrow from its start to its end without help.

## Verify and maintain

Check current-state paths and relationships against source evidence.
Check proposed views against the requirements, decision records, and design narrative.
Render with an available project renderer and inspect layout, labels, syntax, and edge direction.

When you draw an SVG by hand, run `python3 "${CLAUDE_SKILL_DIR}/scripts/svg_check.py" <file>` before you render it.
`${CLAUDE_SKILL_DIR}` is the folder that contains the SKILL.md of this skill.
Write its full path in the command and keep the quotes.
The script also checks each inline `<svg>` element in an HTML or Markdown file.
It reports clipped content, text that does not fit its node, overlapping nodes, connectors that pass through a node, diagonal or stacked connectors, crowded connector ends, the node and arrow budget, and the accessible SVG contract.
The accessible SVG contract is `role="img"`, a `<title>` as the first child, a `<desc>`, unique ids, and `aria-labelledby` that names the title id and then the desc id.
Each message names the part and gives a fix, so correct the SVG and run the script again until it reports no errors.
A `fix:` part gives one new `viewBox`, `x`, or `y` value that the script tested alone on a copy in memory, with no new error, so apply one, run the script again, and center the label of a moved node if necessary.
Use `--no-budget` for a sequence, state, or entity-relationship diagram, and `--json` for a list that a tool reads.
The script estimates text width and does not render, so render the diagram after it passes.
If rendering is unavailable, report that limit and retain the diagram source.
Recheck affected views when responsibilities, interfaces, deployment, data ownership, or trust boundaries change.
Do not claim a diagram proves runtime behavior.

## When the model outgrows Mermaid

Mermaid remains the default for sequence, state, and entity-relationship diagrams.
Use Mermaid for diagrams in a README or pull request when the host renders Mermaid.
A system model needs more support when one system has several views, such as context, containers, and deployment.
Drawing each view by hand makes the views drift apart.
[LikeC4](https://likec4.dev) defines the system model once and renders several views from that one source.
Adopt LikeC4 only when the project accepts its toolchain, and keep the existing Mermaid sources until the new views replace them.
