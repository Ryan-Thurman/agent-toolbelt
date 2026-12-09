# Upstream attribution

This file is not loaded by any step. It records the source of the skill.

The test-evidence rules in `references/modes.md` and `references/acceptance-evidence.md` adapt one skill, in the Toolbelt's own words.
The source is `verify-gate` in pskoett-skills (https://github.com/pskoett/pskoett-skills),
which is MIT licensed, copyright 2025 Peter Skøtt Pedersen.

Taken: the order in which to find check commands, the cheapest-check-first order, the rule that a custom check must fail on input
that breaks its rule, the rerun of checks after a fix, and the evidence chain with the acceptance gap.

Left out: the fix-loop limits (`pr-improve` owns the fix loop), the PASSED and BLOCKED signal block, the Playwright and agent-qa references,
the self-healing and self-improvement handoffs, and the `.verify-gate.yml` configuration.
