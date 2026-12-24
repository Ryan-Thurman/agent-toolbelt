---
name: toolsmith
description: Look in the tool library before you write an ad-hoc script. Record each use, save the script as a tool at its second use, and propose a rule when it meets the promotion rule. Use for repeated scripts. Not for one-off or skill-owned scripts.
---

# toolsmith

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`. Write the full path in each command.

Agents write the same small scripts again in many sessions, for example a log parser or a CSV transform.
This skill makes the agent reuse a saved tool, and save a script when the agent needs it a second time.
A tool is a folder with a script, a manifest (`tool.toml`), and tests. A library is a folder of tools.

## When to use it

Use it before you write a script that parses, converts, filters, counts, or reports on data.
Also use it after such a script gives a correct result for a task.
Do not use it for these scripts:

- A one-off script for one bug, one file, or one migration. Run it and discard it.
- A pipeline of standard commands that is shorter than the command that runs a tool.
- A mechanical step that one skill owns. Move that step into a script in the skill folder.
  `shared/contracts/references/code-mode-sorting.md` gives the buckets ("Skill to script" and "Mini app").

## The library

Use the first library that you find:

1. A tool library command that your instructions name (the user's or the project's `AGENTS.md`, or your memory).
   Use its `find`, `show`, `run`, `test`, and `new` subcommands. Read its help once for the exact syntax.
2. The folder library: `.toolsmith/library/` at the top of the project repository (project scope, shared through its Git),
   and the personal library outside any repository (personal scope).
   `references/library-format.md` gives the layout, the manifest, and the steps to save a tool by hand.

`scripts/toolsmith.py` in this skill folder searches the folder library and keeps the use log. Run it with `--help`.
The commands below show its path from the skill folder. Write its full path when you run it from the project.
Run `record`, `mark`, and `status` from the project folder, or give `--project <project folder>`,
because the helper uses the Git repository of that folder to connect uses, saves, and promotions.
It needs Python 3.11 or later and no packages.

## Safety rules

- Do not put secrets, tokens, customer data, or personal paths in a saved script, a manifest, or a test.
  Make each value an argument or an input file.
- Keep work tools on the work machine. If the library command has a work scope, save each tool that touches work data there.
  If it has none, use the personal folder library, which is not in Git. Never save such a tool in a library that a public or personal Git remote shares.
- Read a saved tool before you run it for the first time in a session: `show` it, or read its script.
- Ask the user before you write a rule line in an instructions file. Promotion changes what every later session does.

## Look before you write

1. Search the library with two or three words of the job: `find csv dedupe` with the library command,
   or `python3 scripts/toolsmith.py find csv dedupe` for the folder library. Exit 1 means no match.
2. If a tool matches, read its manifest. If it fits, run it and use its output. Then record the use (next section).
3. If a tool almost fits, change the tool and add a test for the new case. Do not save a second copy with a small difference.
4. If no tool matches, run `python3 scripts/toolsmith.py status` and read the keys.
   A key is a short name of the job, for example `csv-dedupe`. If a key names the same job, use that key for this script.
5. Write the script in a temporary folder outside the project, for example the session scratch folder.
   Take each value as an argument or a file, so that the next task can use the same script.

## Record each use

After the script or the tool gives a correct result for a task, record one use:

```sh
python3 scripts/toolsmith.py record --key csv-dedupe --task TICKET-1234 \
  --eval "test_csv_dedupe.py::test_key_columns"
```

- `--task` names the ticket, the branch, or the user request. Use the same name for each use in one task.
  The helper adds the repository to each use, so the same task name in two repositories is two tasks.
- `--eval` names the evidence that the output was correct: a test case of the tool, or a check and its result,
  for example "row count matches the source query: 1,204". A use without `--eval` does not count toward promotion.
- Record a use when the script does its job for the task. Do not record each run while you fix the script.

The log is in your state folder, not in the project. The command prints the verdict for the key in this repository.
The helper names a repository by its `origin` remote, else by its Git folder, so each clone and worktree of a repository has the same name.
Each use belongs to the tool that applied in the repository at that time: its project tool, else the personal tool.
The first save of a key also takes the earlier uses that belong to no tool: those of the repository for a project tool, or those of all repositories for a personal tool.

| Verdict | Meaning | Next step |
| --- | --- | --- |
| `once` | One use. | Keep the script until the task ends. |
| `save` | The second use, and no saved tool for this repository. | Save the script as a tool now. |
| `saved` | A saved tool. The promotion rule is not met. | Use the tool and record each use with an eval. |
| `promote` | The saved tool meets the promotion rule. | Propose promotion. |
| `promoted` | A rule line points to the tool. | Use the tool. |

A project tool of another repository does not apply here. Its uses do not count here, and its key gives `once` and `save` again here.

## Save at the second use

1. Choose the scope. Use the project scope for a job of this repository only. Use the personal scope for a job across repositories.
   If the `save` advice says that the uses come from 2 or more repositories, use the personal scope.
2. Save the script with the library command `new`, or by hand as `references/library-format.md` says.
   Write the manifest from what the script does: summary, use for, inputs, outputs, and source.
3. Write tests from the real uses: one case for each use, with a small input and its expected output.
   Remove private data from each input. These cases are the evals of the saved tool.
4. Run the tests of the tool. If a test fails, fix the script or the test before you go on.
5. Run `python3 scripts/toolsmith.py mark --key <key> --saved <tool-name> --scope <project|personal>`.
   If a different script replaces a saved tool, give it a new tool name. The replacement starts with no uses. After a change to the same tool, keep its name and its uses.
6. Tell the user the tool name, its scope, and its folder. A project tool is part of the diff, so name it in the PR.

## Promote at the rule

The promotion rule: at least 3 uses in the last 30 days, from at least 2 different tasks, and each counted use has an eval.
The window is fixed: from now minus 30 days through now. A use with a time after now does not count.
Only the uses that the tool counts (see "Record each use") apply.
`status` and `record` apply the rule and print `promote` when it is met. `mark --promoted` refuses when the rule is not met.

Promotion turns the tool into a rule, so that later sessions use it without a search.

1. Write one rule line: `- To <job>, run <command that runs the tool> (<inputs>). It prints <output>.`
2. Choose the file. For a project tool, use the project `AGENTS.md`. For a personal tool, use the user's global instructions.
   If `status` says that other repositories also use the key of a project tool, propose to move the tool to the personal scope (see "Move a tool to another scope").
3. Show the user the rule line, the file, and the uses that met the rule (the output of `status --key <key>`).
4. After the user approves, add the line, and run `python3 scripts/toolsmith.py mark --key <key> --promoted <file>`.

If the user refuses, do not ask again for that key in the same session.

A promotion applies only to the tool that it names. If you save another tool under a promoted key, or move the tool, the helper tells you that the old rule line points to the old tool.
Change or remove that line, and promote the new tool again when it meets the rule.

## Move a tool to another scope

Move a project tool to the personal scope when other repositories need it. Move a personal tool to the project scope when only one repository needs it.
Get the approval of the user first, because a move changes the tool for each repository that uses it.

1. Move the tool folder to the library root of the new scope, and set `scope` in its `tool.toml`.
   For a move out of the project, remove the folder from `.toolsmith/library/` in the diff.
2. Run the tests of the tool in its new folder.
3. From the repository of the old tool, run `python3 scripts/toolsmith.py mark --key <key> --saved <tool-name> --scope <new scope> --move`.
   `--move` retires the old tool: the project tool of this repository for `--scope personal`, or the personal tool for `--scope project`.
   The tool keeps its name and its uses. If the new scope already has a tool for the key, the moved tool replaces it, and the uses of the replaced tool do not count.
   Without `--move`, a personal save does not replace the project tool in its repository, and the helper prints a warning.
4. If the old tool was promoted, change or remove its rule line, then promote the moved tool when it meets the rule.

## Completion

The reply names each script that you recorded, with its key and verdict.
For a save, the reply gives the tool name, scope, folder, and the test result.
For a promotion, the reply gives the rule line, its file, and the approval, or says that the line waits for approval.

## Reference map

- `scripts/toolsmith.py`: `find` for the folder library, and `record`, `mark`, and `status` for the use log. Run it with `--help`.
- `references/library-format.md`: the folder library layout, the `tool.toml` manifest, and the steps to save a tool by hand.
  Read it before you save a tool without a library command.
