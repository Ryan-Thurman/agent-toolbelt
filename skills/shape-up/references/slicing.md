# Slice an approved brief into tickets

Use this procedure when the user wants tickets from an approved brief.
If no approved brief exists, run interactive shaping first.

Each ticket is a vertical slice.
A vertical slice is a narrow but complete path through every layer, such as schema, API, UI, and tests.
Each slice must be demoable or verifiable by itself.

| Step | Do | Done when |
| --- | --- | --- |
| 1 | Read the approved brief and its source requirements. | The scope, exclusions, and decisions are known. |
| 2 | Cut the work into vertical slices. Put any necessary prefactoring in the first slice. | No slice delivers only one layer. |
| 3 | Write each slice as one file in the `tickets/` folder with `templates/shape-up-issues.md`. Describe end-to-end behavior, checkbox acceptance criteria, and `Blocked by`. Name each blocker by its ticket title. For each slice, ask if `shared/contracts/references/closed-rule.md` applies. When it does, write the closed rule and the acceptable mistake. Mark a rule that the brief does not settle as your proposal. | Each slice has all required template sections, and each slice where the closed rule applies has one. |
| 4 | Put setup, tests, and documentation in the slice that needs them. | No separate test-only or docs-only slice remains. |
| 5 | Quiz the breakdown. Check granularity, dependencies, and slices to merge or split. Give each slice a size with the measure in the template, and split each L. Confirm the proposed closed rules. Propose groups as the Groups section says. | Each slice is the right size, and each dependency is real. |
| 6 | Map each source requirement to a ticket and a verification method in `requirement-map.md`, with one row for each requirement. | Missing coverage, contradictory decisions, and dependency cycles are reported. |
| 7 | Order the tickets by dependency, with blockers first. | Each `Blocked by` reference points to an earlier ticket. |

## Groups

3 to 7 tickets of size S, in one repository, with no dependency between them and no file that two of them change, can be one phase and one PR with one commit for each ticket.
Size S is one behavior with at most three acceptance criteria and no migration or public interface change.
A group is a proposal, and the owner of the plan approves it. A project rule wins.
When a condition is not known, propose no group.
Write the proposal in `Can share a pull request with` on each ticket of the group.

## Ticket boundaries and handoff

Keep supplied project requirements and ticket fields.
Keep approved ticket boundaries. Get the owner's decision before you change them.

Give the ordered tickets to `$phased-delivery` (or `/dev-plan`).
Each ticket maps to one phase and one PR, or a group that the owner of the plan approved maps to one phase and one PR.
To publish the tickets to a tracker, use `ticket-sync` when it is available.
