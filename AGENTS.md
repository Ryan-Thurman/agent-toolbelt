# Communication

Read [the shared output rules](shared/contracts/references/human-readable-output.md)
before you write text for the user or project documents. They apply ASD-STE100 and
say when to read [the documentation writing rules](shared/contracts/references/docs-writing.md).

# Public repository content

Publish reusable skills, required references, templates, workflows, package tooling, automated checks, and essential usage instructions only.
Keep maintainer reports, project handoff documents, and evaluation material outside this repository.
Do not add `docs/` or `evals/` to commits or plugin packages.
Keep project benchmark reports and evaluation ledgers private, regardless of their directory.
Exclude credential files, authentication state, and execution logs from published source and packages.
Do not name or link private repositories or private tools. `scripts/check-public-content.js` rejects known private names.
`scripts/sanitize-public-content.js` also checks for secrets, personal paths, and email addresses. It reads private names from `ATB_PRIVATE_TERMS` or `ATB_PRIVATE_TERMS_FILE`. Never add private names to its public config.
Use ignored `.atb-work/` only for disposable local output.
Preserve durable private documents outside the repository and report their local paths to the user.

## Code context and verification

Use available MCP tools for code context and verification. Follow installed
skills when their descriptions match the task.
