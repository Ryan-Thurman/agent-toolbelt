# Folder library format

Use this layout when no tool library command is available.
A library command that uses the same manifest fields can read these tools.

## Library roots

| Scope | Root | Shared through |
| --- | --- | --- |
| `project` | `.toolsmith/library/` at the top of the project repository | the Git of that project |
| `personal` | `TOOLSMITH_PERSONAL_LIBRARY`, else `$XDG_DATA_HOME/toolsmith/library`, else `~/.local/share/toolsmith/library` | nothing by default |

`toolsmith.py find` searches the project root first, then the personal root. Use `--root <folder>` to search one other folder.
The use log is `TOOLSMITH_LOG`, else `$XDG_STATE_HOME/toolsmith/uses.jsonl`, else `~/.local/state/toolsmith/uses.jsonl`.
The helper refuses a log inside a Git work tree, because the log names tasks.
Each row of the log names the repository of the use: its `origin` remote without credentials, else the path of its Git folder.
A use belongs to the tool that applied in that repository when the row was written: its project tool, else the personal tool.
A `saved` row with `moved_from`, which `mark --move` writes, takes a tool with its uses from the other scope.
A `promoted` row applies only to the tool that it names. A save of another tool under the same key and scope starts without a promotion and without uses.

## One tool

Each tool is one folder. The folder name is the tool name: lowercase words joined by dashes.

```text
.toolsmith/library/csv-dedupe/
  tool.toml            # the manifest
  csv_dedupe.py        # the script
  test_csv_dedupe.py   # its tests
```

## The manifest

```toml
name = "csv-dedupe"
summary = "Drop duplicate rows from a CSV by key columns."
scope = "project"
script = "csv_dedupe.py"
tests = ["test_csv_dedupe.py"]
use_for = ["Clean a CSV export before an import."]

[[inputs]]
name = "path"
description = "The CSV file."

[[inputs]]
name = "--keys"
description = "Key columns, joined by commas."
required = false
```

The manifest also lists what the tool writes, and where it came from:

```toml
[[outputs]]
name = "stdout"
description = "The CSV without duplicate rows."

[source]
kind = "session"
ref = "TICKET-1234, first written for the order export"
saved = "2026-12-20"
```

- `name`: equals the folder name.
- `summary`: one line that says what the tool does. `find` searches it.
- `scope`: `project` or `personal`. It must match the library that holds the tool.
- `script`: the file to run, inside the folder.
- `tests`: at least one test file, inside the folder.
- `use_for`: one line for each job that the tool does. `find` searches these lines.
- `inputs`: each argument, flag, standard input, or file that the tool reads. Add `required = false` for an optional input.
- `outputs`: at least one entry: standard output, a file that the tool writes, or an exit code.
- `source.kind`: `session`, `script`, `repo`, `url`, or `hand`.
- `source.ref`: the task, path, repository, or URL. Do not put private data in it.

## Save a tool by hand

1. Create the tool folder under the library root of the scope.
2. Copy the script into the folder. Give it a `--help` that names its inputs and outputs.
3. Write `tool.toml` with the fields above.
4. Write the tests. Use the test framework of the project for a project tool. Use `pytest` or `unittest` for a Python tool.
   Give each recorded use one case with a small input and the expected output.
5. Run the tests. If a test fails, fix the script or the test.
6. Run `toolsmith.py find` with a word of the summary, and make sure that the tool is in the output.

A project tool is a change to the repository. Commit it with the task that needed it, and name it in the PR description.
To move a tool to the other scope, follow "Move a tool to another scope" in `SKILL.md`.
