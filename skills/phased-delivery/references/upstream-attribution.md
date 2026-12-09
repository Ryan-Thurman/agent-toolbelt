# Upstream attribution

This file is not loaded by any step. It records the sources of the skill.

The ladder in `reasoning-ladder.md` is a variation of the 19-rung reasoning ladder in the gist
"A 19 rung reasoning ladder for agents when building software" by acidgreenservers:
https://gist.github.com/acidgreenservers/5ed69b5f2f3390bb809c306c9d72a7f5.
The gist has no license. The repository owner allows the copy, with this source recorded.
Toolbelt groups the rungs into four stages, merges two rungs, adds the size rule, and links each
rung to the skill that covers it in depth.

The reuse check in `reuse-check.md` adapts the `search-first` skill in Everything Claude Code
(https://github.com/affaan-m/ECC), which is MIT licensed, copyright 2026 Affaan Mustafa.
Taken: the order of the steps (repository first, then outside sources) and the four decisions
(reuse, extend, compose, build).
Left out: the agent launch, the tool preflight table, the package lists by category, and the
links to other ECC agents and skills. Added: the dependency-approval limit and the rule to name
channels that were not reachable.
