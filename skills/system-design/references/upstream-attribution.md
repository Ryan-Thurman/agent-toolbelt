# Upstream attribution

This file is not loaded by any step. It records the sources of the skill.

Topic references in `SKILL.md` are adapted from these projects (all MIT, except `references/change-to-artifact.md`, which is adapted from an Apache-2.0 source). No source text is copied.

- proyecto26/system-design-skills
- mattpocock/skills
- addyosmani/agent-skills
- wondelai/skills
- cursor/plugins pstack
- cathrynlavery/diagram-design

Method sources by file:

- `references/design-method.md`: method informed by [Jeffallan's architecture designer](https://github.com/Jeffallan/claude-skills/tree/main/skills/architecture-designer).
- `references/design-conversation.md`: method adapted from [Superpowers brainstorming](https://github.com/obra/superpowers/blob/main/skills/brainstorming/SKILL.md).
- `references/decision-records.md`: method adapted from [Addy Osmani's documentation and ADR guidance](https://github.com/addyosmani/agent-skills/blob/main/skills/documentation-and-adrs/SKILL.md).
- `references/architecture-diagrams.md`: sources are [C4 diagram guidance](https://c4model.com/diagrams), [C4 container views](https://c4model.com/diagrams/container), and [Visual Explainer](https://github.com/nicobailon/visual-explainer/blob/main/plugins/visual-explainer/SKILL.md). The readability budget and connector rules are adapted from [diagram-design](https://github.com/cathrynlavery/diagram-design) (MIT).
- `scripts/svg_check.py`: the list of checks, their tolerances, and the style of fixable messages are adapted from the geometry and self-check scripts of [diagram-design](https://github.com/cathrynlavery/diagram-design) (MIT). The code is new and no source code is copied.
- `references/change-to-artifact.md`: adapted from the agent instructions in [UIGraph's `.uigraph/AGENTS.md`](https://github.com/uigraph-oss/uigraph/blob/main/.uigraph/AGENTS.md)
  (repository: https://github.com/uigraph-oss/uigraph). Copyright 2026 UIGraph, licensed under the
  [Apache License, Version 2.0](http://www.apache.org/licenses/LICENSE-2.0). The source has no NOTICE file, so none is copied.
  This file is a modified version of the source. The text is a rewrite in the Toolbelt's own words, and no source text is copied.
  Taken: the idea of one table that maps each kind of change to the artifact to update, the rule to base each change on code,
  and the rule to leave an artifact alone when a change does not affect it.
  Left out: the UIGraph file layout and its config keys, the `uigraph sync` command, the Lens pull request review,
  and the diagram styling rule. The sync check and gap format are new.
