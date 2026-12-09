# Upstream attribution

This file is not loaded by any step. It records the sources of the skill.

The ladder in `reasoning-ladder.md` is a variation of the 19-rung reasoning ladder in the gist
"A 19 rung reasoning ladder for agents when building software" by acidgreenservers:
https://gist.github.com/acidgreenservers/5ed69b5f2f3390bb809c306c9d72a7f5.
The gist has no license. The repository owner allows the copy, with this source recorded.
Toolbelt groups the rungs into four stages, merges two rungs, adds the size rule, and links each
rung to the skill that covers it in depth.

The reuse check in `reuse-check.md` adapts the "search first" workflow of the `search-first` skill
in Everything Claude Code (ECC): https://github.com/affaan-m/ECC.
ECC is MIT licensed. Copyright (c) Affaan Mustafa.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
associated documentation files (the "Software"), to deal in the Software without restriction,
including without limitation the rights to use, copy, modify, merge, publish, distribute,
sublicense, and/or sell copies of the Software, subject to the following condition: the above
copyright notice and this permission notice must be included in all copies or substantial portions
of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.

Toolbelt took the order of the steps (repository first, then outside sources) and the four
decisions (adopt, extend, compose, build). It dropped the harness-specific tools, the agent
launch, and the package lists. It added the dependency-approval limit and the rule to name
channels that were not reachable.
