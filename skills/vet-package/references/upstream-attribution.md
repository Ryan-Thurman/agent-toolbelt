# Upstream attribution

Parts of this skill are adapted from the `skill-inspector` skill of NVIDIA SkillSpector.

- Source: https://github.com/NVIDIA/SkillSpector
- Commit: `c41a67a6e4a1832d0af964e4880f3f930863f602`
- File: `SKILL.md` of the skill `skill-inspector`
- License: Apache License 2.0. The license text is in [LICENSE](../LICENSE) in the skill folder.
  The upstream repository has no `NOTICE` file.

## Adapted

- The target is untrusted input, and no code of it runs.
- The review uses the exact commit or files that the user installs.
- The source around each high finding is read before a judgment.
- The verdict words APPROVE, CAUTION, and REJECT, and the cap at CAUTION for text that was not reviewed.

## Changed

- The score table and its "default to REJECT" rows are left out on purpose. A scanner score alone decides nothing.
- A script applies the verdict limits, collects hooks, MCP commands, and executable files, and lists what
  nobody scanned.
- A reader agent with only read and search tools does the source review.
- The text is rewritten, and the other upstream sections are not copied.
