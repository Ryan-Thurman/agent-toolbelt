# Upstream attribution

This file is not loaded by any step. It records the source of the references.

`behavior-inventory.md` is a rewrite in the Toolbelt's own words. It draws on the `spec-miner` agent in
Everything Claude Code (https://github.com/affaan-m/ECC), which is MIT licensed, copyright 2026 Affaan Mustafa.

Taken: the two entry kinds (Requirement and Invariant), the flat list with no type chapters, the metadata fields
(`id`, `entities`, `enforced`, `test`, `depends_on`, `triggers`), the sample-and-expand reading order, and the guardrails.

Added by the Toolbelt: the link from entries with no test to ranked coverage gaps, and the report placement.

Left out: the agent prompt, the tool list, the OpenSpec file layout and its write path, and the integration with other agents of the source.

The test value questions in `gap-scan.md`, in step 4 of `SKILL.md`, and in the `tests` facet of `pr-review`
are adapted from the `test-value` skill (`.agents/skills/test-value/SKILL.md`) of Archify
(https://github.com/tt-a1i/archify, commit `f12ba73ab145b6461fd81f23adfa4c603d2d16f8`), which is Apache-2.0
licensed, copyright (c) 2026 tt-a1i (Archify) and copyright (c) 2025 Cocoon AI (from its `NOTICE` file).

Taken: the three questions.

Changed by the Toolbelt: the wording, the report-only rule, the `nit` severity in review, and the rule that
a slow test is one that the run output shows as slow.

Left out: the audit procedure, the decision table, and the examples.
