# Change to artifact

Use this contract when a change adds, removes, renames, or changes a component, an interface,
a data store, a flow, a dependency, a trust boundary, or a configuration value.
It names the diagram or document that must change with the code, and it defines a sync check
for a pull request.

Read `references/architecture-diagrams.md` before you change a diagram. Use the project's own
notation and diagram source when they exist.

## Map each kind of change to an artifact

Find the row that matches each change. A change can match more than one row.

| Kind of change | Diagram or document | What to change |
| --- | --- | --- |
| New, changed, or removed endpoint or route | API doc. Sequence diagram when the route starts, changes, or ends a multi-step flow. | For a new or changed route, add or update the method, path, request and response fields, and the auth requirement. For a removed route, delete its entry and each sequence step that calls it. |
| Changed request or response shape | API doc. Sequence diagram when the field changes the order or the outcome of a flow. | Update each field with its type and whether it is required. Note the compatibility impact. |
| New service or deployable | C4 container view. Deployment view when placement changes. README of the service. | Add the unit with its technology, its responsibility, and its connections. Add its runtime location. Describe its purpose and how to run it. |
| Removed service or component | C4 container and component views. Sequence diagrams and docs that name it. | Remove the node and each arrow that uses it. Update each flow that used it. Remove or correct each doc that names it. |
| New or removed external dependency | C4 system context view. Container view. Decision record when the provider choice is significant. | Add the external system and its relation to the scoped system. Add the arrow from each calling unit. Record the choice and its reason. |
| Schema change (table, column, index, migration) | ER diagram. Data design doc. | Add or change the entity, the key, and the relation. Record the owner, the migration path, and the reason for each index. |
| New user flow or changed flow step | Flow diagram or sequence diagram. State diagram when the flow changes a state. | Add the step, the branch, and each failure path. Keep one flow in each diagram. |
| New async message, queue, or event | Sequence diagram. Container view. Interface doc for the event. | Show the producer, the consumer, the order, and the retry behavior. Show the queue or topic as a node with its publish and read arrows. Document the event payload. |
| Changed auth or trust boundary | Container view with its trust boundaries. Sequence diagram for the auth flow. Threat model. Decision record. | Move each node and boundary that changed. Update the auth flow. Run the threat review again for the changed design. Record the decision. |
| New, changed, or removed config or flag | Configuration reference or README. State diagram when the flag changes a state. | For a new or changed setting, record the name, the default value, the allowed values, the owner, and the effect. For a removed setting, delete its entry and each state that only it controls. |
| Renamed component | Every diagram and doc that names the component. Domain language reference. | Rename the node in each view. Keep the same meaning and the same relations. Use the new name in every doc. |

When no row matches a change, the change needs no artifact. Record in the sync report that the change matched no row.

## Never

- Never merge a change of a mapped kind without its mapped artifact changed in the same pull request.
  When the artifact does not need a change, record the reason in the sync report and in the pull request.
- Never leave a removed component, interface, or flow in a diagram.
- Never leave a renamed component under its old name in any view or doc.
- Never hand-edit a generated diagram. Change its source and generate it again.
- Never invent an endpoint, dependency, table, or flow to fill an artifact. Base each change on the code.
- Never add an artifact that no row of the table requires.

## Sync check

A reviewer runs this check on each pull request. Run it in the order below. The output is the sync report: the gap lines and the result line that the Gap format section defines.

1. Read the diff. List each changed interface, schema, flow, dependency, component, trust boundary, and configuration value.
2. Classify each listed change with the table. Record the row that matches, or record that no row matches.
3. Find the mapped artifact for each classified change.
4. Check that the diff changes the mapped artifact. A change in the artifact must be in the same pull request.
5. When the diff does not change the artifact, check the pull request for a reason. Accept the reason only when the code shows
   that the artifact does not need a change, and cite the code by path and line.
6. Check the changed artifact against the diff. Each node, endpoint, table, and arrow that the artifact names must exist in the code.
7. Report each gap in the format below.

### Gap format

Report each gap on one line:

`<change path>:<line> - <kind of change>: <artifact path> <what is missing>. Fix: <what to change in the artifact>.`

Report the total gap count and the number of changes that the check classified.
When no gap exists, report:

```text
Sync: Pass
```

When a gap exists, report:

```text
Sync: Gap
```

For example, a gap line reads:

```text
src/routes/orders.ts:42 - removed endpoint: docs/api/orders.md DELETE /orders/{id} still listed. Fix: delete the DELETE /orders/{id} entry and its sequence step.
```
