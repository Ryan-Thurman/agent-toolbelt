# Tour format

Load this file at step 3 and step 6 of `code-tour`.

A tour is one JSON file in `.tours/`. The format is the open CodeTour format.
The editor extension that reads it is published at https://github.com/microsoft/codetour.

## File fields

| Field | Use |
| --- | --- |
| `$schema` | Set to `https://aka.ms/codetour-schema`. |
| `title` | The name of the tour. |
| `description` | One sentence about the reader and the goal. |
| `ref` | Optional. A branch or commit. See below. |
| `steps` | The ordered list of steps. |

## Step types

Each step has a `title` and a `description`. The other fields choose the type.

| Type | Fields | Use |
| --- | --- | --- |
| Content | none | A closing step only. Never the first step. |
| Directory | `directory` | Orient the reader to a module. |
| File and line | `file`, `line` | The default step. |
| Selection | `file`, `selection` with `start` and `end` (`line`, `character`) | One block matters more than the file. |
| Pattern | `file`, `pattern` | The lines can move. The pattern is a regular expression that matches the line. |
| URI | `uri` | A PR, an issue, or a document. |

Example of a file and line step:

```json
{ "file": "src/auth/middleware.ts", "line": 42, "title": "Auth gate", "description": "Every protected request passes here first." }
```

## The `ref` field

If `ref` is not the branch that the reader has checked out, the extension opens each file from that
revision in git, not from the disk. If the file is not in that revision, the step does not open.
The reader sees "file not found" and the tour text still shows, so the cause is easy to miss.

| Tour type | Set `ref` to |
| --- | --- |
| PR tour | The PR branch. Never the base branch, because new files do not exist there. |
| Onboarding or architecture | The branch that the reader will use, often `main`. Or leave it out. |
| Not sure | Leave it out. The extension reads the files from the disk. |

## Validation

Make sure that each of these is true before you report:

- Each `file` and `directory` exists. For a `ref`, it exists at that `ref`.
- Each `line` is in range, and each selection covers the intended block.
- Each `pattern` matches one place in the file.
- The first step is anchored to a real file or directory.
- The file parses as JSON.
- The tour reads as a story, not as a list of files.

If you cannot run a check, say which one in the report.
