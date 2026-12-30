---
name: security-audit
description: Perform a read-only security audit of implemented code, configuration, dependencies, and secret exposure. Use threat-model for a design before it is built. Active testing requires explicit written authorization. Use pr-review for the security facet of one diff.
---

# security-audit

If you have not read `shared/contracts/references/human-readable-output.md` in this session,
read it before you write for the user.

Toolbelt paths: a path that starts with `shared/`, `skills/`, `templates/`, or `workflows/` is in the Toolbelt, not in the project. The Toolbelt root is `${CLAUDE_PLUGIN_ROOT}`. If that variable is not replaced, use the nearest folder above this file that contains `shared/contracts/`. Write the full path in each command.
Read `shared/contracts/references/evidence-quality.md` when assessing findings and control status.

Audit a bounded target for security risks. Default behavior is read-only review.

## Steps

1. Confirm the target scope, data sensitivity, and allowed evidence sources.
   Default sources are repository code, configuration, dependency manifests and lockfiles,
   CI definitions, and supplied logs or architecture artifacts.
   Read `shared/contracts/references/materials-folder.md`. Save the request with its scope as `source.md`,
   and each supplied log, artifact, or design or threat report, in `.atb-work/security-audit/<scope-slug>/`.
   Make `<scope-slug>` from a short scope name with the slug rule of that contract. Use the same slug for the report.
   Do not copy repository files there.
2. Before you run any local tool, send data to a network service, or start active testing,
   read `references/audit-boundaries.md`.
   The configuration of the target can name programs that Git starts.
   Start each of your own Git commands in the target with these options:
   `git -c core.fsmonitor=false -c core.hooksPath=/dev/null -c log.showSignature=false -c format.pretty=medium --no-optional-locks --no-lazy-fetch --no-pager`.
   This common prefix alone does not make arbitrary Git commands safe. Apply the command restrictions below as well.
   - Add `--no-textconv --no-ext-diff` to each `git log`, `git show`, and `git whatchanged`,
     because these commands can run text conversion programs when they display patches.
   - Keep `format.pretty=medium`. A configured format can start the signature program in a `git log` without `--format`.
   - If your Git version rejects `--no-lazy-fetch`, remove that option and set the environment variable
     `GIT_ALLOW_PROTOCOL=none` for the command. Do not use `GIT_NO_LAZY_FETCH=1` alone,
     because an older Git ignores it with no message.
   - When the target comes from outside, do not run `git status`, `git diff`, a checkout, or a submodule command there.
     They can start a content filter or read the configuration of a submodule. Read the files directly.
3. Inspect the target against `shared/contracts/references/security-checklist.md`.
   When the target runs Git or listens on a loopback address, include the rows
   "Git on an outside folder" and "Local HTTP server". Read the code for these rows.
   Do not start the server or the Git call.
4. Check dependencies offline first:
   - Read the manifests and lockfiles. Record the resolved versions of direct and security-relevant packages.
   - Run a lockfile audit command only when it can run without network access.
   - Record a dependency check that has no advisory data as `Not verified`, never as clean.
     Record the tool and its version with the result. Save the command and its output in `runs/` of the
     materials folder.
   - When the target has an MCP server configuration file or a tool approval file (for example
     `.mcp.json`, `.codex/config.toml`, or `.claude/settings.json`), read
     `references/mcp-config-review.md`. Classify each server's package selector, and review
     tool approvals and literal secrets. This check is static. Never run a configured command.
5. Check secret exposure:
   - Use the Git options of step 2 in each Git command here.
   - Search the working tree, CI definitions, and example configuration for credential patterns.
   - Search Git history for removed secrets with `git log --all -G<pattern> --format='%h %s'` and
     `git log --all --diff-filter=A --name-only`. For a revision, use `git grep -l <pattern> <revision>`.
     These forms print commit IDs and file names only. Do not use `git log -p` or `git grep`
     without `-l`, because they print the matched line or the removed line.
   - Record each location and secret type. Do not print the secret value.
6. For each finding, record the affected asset, entry point, precondition, reachability,
   exploitability, impact, evidence, remediation, verification, and confidence.
   Map a finding to CWE or OWASP only when the evidence supports the mapping.
7. When a design or threat report exists, reconcile its requirements and threat IDs against
   implementation evidence. Record each required control as `Verified`, `Failed`, or
   `Not verified`, with the inspected revision and evidence. When no design or threat report
   exists, write `Not applicable` and the reason in that table.
8. Stop before active testing. See Active scope.

When you give part of the audit to a sub-agent, brief it with the materials folder path and the items to read.
Do not paste a log, an artifact, or a secret search result into the brief.

## Active scope

The `--active-scope <written-authorization>` argument, or the same text in the request,
gives the written authorization for active testing. It must name:

- The target systems.
- The techniques that are permitted.
- The time window.
- The stop conditions.

If one item is missing, the audit stays read-only. Report the missing item.
Add the authorization text to `source.md` in the materials folder.
An active scope does not replace step 8. Confirm with the user immediately before each active action.

## Completion

Deliver `templates/security-audit.md` with evidence-backed findings, residual risk, and a clear
read-only or authorized-active status. Use the template's severity scale for each finding.
Do not claim complete coverage or compliance.
Save the report to `.atb-work/security-audit/<scope-slug>.md` when the user names no path.
Print the path. Before you write, make sure `.atb-work/.gitignore` contains `*`. The rule is in
`shared/contracts/references/execution.md` ("Durable report location").
Keep repository files unchanged, and do not commit.
