# Review format

`vet_package.py report --review` reads one JSON object. A wrong shape, or an id that `scan.json`
does not have, ends the command with exit code 2.

| Field | Content |
| --- | --- |
| `reader_limited` | `true` only when the reader had only read and search tools. |
| `findings[]` | `id`, `verdict` (`true`, `false`, or `unclear`), `file`, `line`, `reason`. |
| `manual_reads[]` | `id` of a `not_scanned` row, `read_all`, `note`, and the lists `network`, `program_starts`, `deletes`. |
| `hooks[]` | `id`, `can_send` (`yes`, `no sign found`, or `unknown`), `file`, `line`, `reason`. |
| `observations[]` | `file`, `line`, `note`: harmful or deceptive behavior that the reader saw. |

Each entry of `network`, `program_starts`, and `deletes` has `file`, `line`, and `note`.
Paths start at the package copy. The lists can be empty or absent.

The command makes sure that each cited file and line exists in the package copy.

- A finding judgment counts as `unclear` when its location does not exist, or when it cites a file
  other than the file of the finding.
- A finding in a file that is not in the package, for example a downloaded reference, cannot be judged `false`.
- A hook judgment with a location that does not exist cannot lower the result of the script.
- A `yes` from the script or the reader stays `yes`. A hook file that does not parse stays `unknown`.
- REJECT needs a finding judged `true`, or an observation or a manual-read entry with a location that exists.
