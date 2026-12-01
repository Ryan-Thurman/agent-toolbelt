# Upstream attribution

This file is not loaded by any step. It records the source of the skill.

The loop (hypothesis, change, measure, keep or revert, log), the JSONL log, and the median-absolute-deviation
confidence score come from the `autoresearch` plugin in Factory-AI/factory-plugins
(https://github.com/Factory-AI/factory-plugins, `plugins/autoresearch`). Its `plugin.json` declares the MIT license.
`scripts/experiment_loop.py` is derived from its `autoresearch_helper.py` and keeps a header with the source and license.

MIT License. Copyright Factory. Permission is granted, free of charge, to any person who obtains a copy of the
software and its documentation files, to deal in the software without restriction, including the rights to use, copy,
modify, merge, publish, distribute, sublicense, and sell copies, subject to the inclusion of this copyright notice and
permission notice in all copies or substantial portions of the software. The software is provided "as is", without
warranty of any kind.

Changes in this skill: the branch guard (a protected branch, a dirty tree, and a branch without the `experiment/` prefix are refused),
a guarded revert in place of `git checkout -- .` and `git clean -fd`, session files in an ignored folder,
a metric runner with a median over repeated runs, a required stop condition, and an off-limits metric command.
