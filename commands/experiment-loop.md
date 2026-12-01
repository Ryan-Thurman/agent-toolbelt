---
description: Tune one metric by trial on a dedicated experiment branch. Each round changes, measures, and keeps or reverts the change. Never touches main.
argument-hint: "<goal and metric command>"
---

# /experiment-loop

**Arguments:** `$ARGUMENTS`

Use this command to improve a number such as test time, bundle size, or a benchmark score.
It needs a clean working tree and creates its own `experiment/` branch.
Follow the `experiment-loop` skill for `$ARGUMENTS`.
