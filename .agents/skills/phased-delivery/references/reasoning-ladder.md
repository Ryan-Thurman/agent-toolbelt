# Reasoning ladder

Use this ladder to question a plan before a person approves it.
It has 18 rungs in four stages. The size of the change decides how many rungs you use.
A rung is one question. Answer it in one line of the plan.

## Choose the size

Use the levels in `shared/contracts/references/depth-levels.md`. Choose the lowest level that fits.
State the level and the reason in the first line of the section.

| Level | Change | Rungs to answer |
| --- | --- | --- |
| Light (small) | Inside existing boundaries. No new service, data store, public API, queue, or trust boundary. | Scope stage, D1, D2 |
| Standard (medium) | Adds or changes a component, data store, API, queue, dependency, or trust boundary. | Light, plus I1, I3, T2, T3 |
| Deep (large or risky) | A request for depth, or a signal: money, personal data, a new platform, several teams, an irreversible migration. | All 18 rungs |

Move up one level when a rung finds a signal of a higher level. A lower level does not skip a required check.
For example, a trust boundary still needs `threat-model` at the Light level.

## Rungs

Each rung has an ID. Use the ID as the start of its line in the plan.

### Scope

| ID | Question | Skill or reference for depth |
| --- | --- | --- |
| S1 | What is the change? What is explicitly out of scope? | |
| S2 | What does the change accomplish? | |
| S3 | Where is the change made? Name the modules, files, or interfaces. | |
| S4 | What is the invariant of the goal? This is the one statement that must stay true when the change is done. | |
| S5 | What justifies the change? State the improvement over the current pattern and the fit with project patterns. | `right-sizing.md` for each moving part |
| S6 | Does the change follow the project rules in `AGENTS.md` or `CLAUDE.md`? If the rules are missing, derive the invariants from the code and state them. | `style-guide-init` |

### Implications

| ID | Question | Skill or reference for depth |
| --- | --- | --- |
| I1 | What is adjacent to the change? Name the code, data, and features that touch the same files or interfaces. | `risk-area-mapping` |
| I2 | What does the change imply that nobody has said yet? | |
| I3 | What does the change imply for later choices? Name each choice that is now easier, harder, or fixed. | `system-design` |
| I4 | What does the change shift in the project that nobody is likely to notice? Examples are a default, a convention, a dependency, or a cost. | |

### Stress test

| ID | Question | Skill or reference for depth |
| --- | --- | --- |
| T1 | Assume that the plan missed something. Check settings, feature debt, security, authentication, and the database. Build the plan again with that assumption and list each gap. | `risk-area-mapping`, `tech-debt-discovery` |
| T2 | What are the options? Weigh each by blast radius and fault domain (the set of things that fail together). | `reliability-review` |
| T3 | Can any part go? Check YAGNI (you are not going to need it), reuse of existing code and UI areas, and removal without breaking the application. Check the OWASP Top 10 risks that apply. | `right-sizing.md`, `simplify-code`, `security-audit` |
| T4 | What can a hostile and competent user do with the change? | `threat-model` |
| T5 | Blind-spot question: "Tell me something about this plan that I might not be seeing." Answer it with a specific finding, not a general warning. | |

### Deliverables

| ID | Question | Skill or reference for depth |
| --- | --- | --- |
| D1 | Which files will change? List all of them. | |
| D2 | Do the docs match the actual changes? Name each doc that needs an update, or say that none does. | |
| D3 | Simulate a user who has not read the docs. Name where that user gets stuck, and what the change must show or say. | |

## Plan outputs

Four rungs produce a named item in the plan. Write each item in its own line, not inside a longer answer.

- Invariant (S4): one sentence.
- Downstream implications (I3): a list of the later choices that change.
- Blind-spot answer (T5): one finding.
- Cold-user simulation (D3): the first point where the user gets stuck.

## Output shape

Add a section named "Reasoning ladder" to the plan. Use this shape:

```markdown
## Reasoning ladder

Level: Standard. The change adds a queue.

- S1: ...
- S2: ...
- I2: n/a: Light and Standard levels skip this rung.
```

Write one line for each rung of the chosen level. Write `n/a: reason` for each other rung.
Do not leave a rung out and do not repeat an answer. If a rung has nothing to report, write the reason in the line.
Answer a rung that a skill covers with the skill's result in one line and a link to its output.
Do not copy the skill's analysis into the plan.
