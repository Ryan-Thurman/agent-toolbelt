# Security policy

## Versions that get fixes

Only the latest release gets fixes. [CHANGELOG.md](CHANGELOG.md) lists the releases.
Before you report a fault, make sure that it is in the latest release or on `main`.

## How to report a fault

Do not put the details of a fault in a public issue, pull request, or discussion.

1. Open the [security page](https://github.com/Ryan-Thurman/agent-toolbelt/security) of this repository.
2. Select "Report a vulnerability". Only you and the maintainers can read the report.

If you do not see that button, private reporting is not on for this repository.
[Open an issue](https://github.com/Ryan-Thurman/agent-toolbelt/issues/new) that only asks for a private contact.
Put no details in it: no file name, no steps, and no effect. Then wait for a maintainer to give you a private way to send them.

There is no reward and no fixed reply time.

## What to include

- The release or commit, and the agent that you use (Claude Code, Codex, or Cursor)
- The file or skill that has the fault
- The steps to show it, and what an attacker can get

## Scope

In scope is what this repository ships: the skills, commands, workflows, hooks, templates, scripts, and the installer.
An outside tool that a skill calls is not in scope. Report its faults to its own owners.
