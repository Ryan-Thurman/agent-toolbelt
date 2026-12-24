# Code-mode sorting

Use these rules to sort a task that an agent repeats into one of four buckets.
Each bucket names the cheapest way to run that task again.
The rules are about where the work runs and what enters the model context.

Public background:

- Cloudflare, "Code Mode: the better way to use MCP" (https://blog.cloudflare.com/code-mode/).
- Anthropic, "Code execution with MCP" (https://www.anthropic.com/engineering/code-execution-with-mcp).
- Armin Ronacher, "codemode" (https://lucumr.pocoo.org/2026/10/6/codemode/).

None of these sources gives a measured task-success result. Do not quote a saving as a fact.
Measure the task before and after the change.

## Buckets

### Stay MCP

Test: the task needs one call, or a few independent calls, and each result is small enough to read in full.
A result under about 5 KB is an example default, not a fact. Set the limit that fits the model and the task. The service can also use OAuth, because the harness or
the server already holds the token.

- Example: "Create one issue in the tracker." One call, a short result.
- Counter-example: "List all open issues and count them by label." The result grows with the data, and the count belongs in code.

### Wrap as a code API

Test: any one of these is true.

- The task chains three or more calls, and each call uses the result of the one before.
- A call returns a large result, for example about 500 KB from a design-search tool (an example size, not a measured one), and the task needs a small part of it.
- The task pages through results, or repeats one call for each item in a list.

The agent imports a typed wrapper module for the server. It runs the calls and filters or counts the results
in code. Only the small, filtered result enters the model context.
Give each wrapper the same result shape at every batch size, and add an `outputSchema` when the server supports it.
For a large binary, return a pre-signed URL or a file path, not the bytes.

- Example: Search 40 pages of screens, keep the 10 that match a rule, and return their names.
- Counter-example: One search call with a result of 2 KB. A wrapper adds a module to maintain and saves nothing.

### Skill to script

Test: a skill has a step that needs no judgment, runs in the same order each time, and the agent
has run it by hand in at least two sessions. Examples are a fixed command sequence, a file edit with a known pattern, or a data transform.

Move that step into a script in the skill folder. The skill names the script, its arguments, and what the output means.
The skill keeps the steps that need judgment.

- Example: A release skill runs the same four commands to bump a version. The skill calls one script.
- Counter-example: A review step that depends on what the diff contains. It stays in the skill text.

### Mini app

Test: the agent needs the same ad-hoc script a second time, and the script is not part of one skill.

Save it as a small tool in a tool library: the script, a manifest (name, summary, inputs, and outputs), tests made from the real uses,
and its source. Put it where the next session finds it. If the `toolsmith` skill is installed, follow it.
A mini app is for a task that many workflows share. If one skill owns the task, use "Skill to script" instead.

A saved tool becomes a rule in the instructions only when it meets the promotion rule: at least 3 uses in 30 days,
from at least 2 different tasks, and each use has an eval. One repeat can be chance, so the save is small and the rule waits for a pattern.

- Example: A script that converts a CSV export into a table, written again in each session.
- Counter-example: A script that fixes one bug in one file. Run it once and discard it.

## Order of evaluation

When a task matches more than one bucket, take the first match in this order.

1. Stay MCP, if the call count and the result size both fit. Do not add code to a task that one call solves.
2. Wrap as a code API, if the task chains calls, returns large results, or pages.
3. Skill to script, if one skill owns the mechanical steps.
4. Mini app, if the steps repeat across skills or sessions.

A task can move down the list. A wrapped call sequence that one skill always runs becomes a script in that skill.
A script that a second skill needs becomes a mini app.
Re-sort a task when its call count, result size, or repeat count changes.

## Where the code runs

Code runs on the harness side. Use the shell tool, or a restricted interpreter that can call tools and nothing else
(no network, no file system, no timers).
Do not build an MCP tool that takes code and executes it. Two things go wrong:

- The code travels inside JSON, so each string is escaped twice and errors are hard to read.
- The inner code cannot call the tools of the harness, because it runs inside the server.

A restricted interpreter must keep the secrets outside the code. The harness holds the tokens and the code reaches
a service only through a tool binding.

## Discovery

An agent that has only a search tool and an execute tool does not know that a tool exists, and it can skip the search.
A skill that uses code must name, one line each, the servers and methods that its workflow needs.
Write each line as `server.method(args)`, then the result in a few words. Give the full signature only on request,
for example from a search tool with levels: name only, name and description, then the full schema.

Example lines in a skill:

- `designs.search(query, page)` returns screen records, 500 KB for each page.
- `tracker.createIssue(title, body)` returns the issue id.

## Report

For each task that you sort, state the bucket, the test that matched, and the numbers that you used
(call count, result size, repeat count). If you have no number, say so and mark the bucket as provisional.
