# Upstream attribution

This file is not loaded by any step. It records the sources of the skill.

Topic references in `SKILL.md` are adapted from these projects (all MIT, except `references/change-to-artifact.md`, which is adapted from an Apache-2.0 source, and the guard and failure path rule in `references/architecture-diagrams.md`, which is also adapted from an Apache-2.0 source). No source text is copied.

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
  The rule to show a guard or failure path and its outcome is adapted from the "Composition & substance" rule in `archify/SKILL.md` of
  [Archify](https://github.com/tt-a1i/archify), commit `f12ba73ab145b6461fd81f23adfa4c603d2d16f8`, which is Apache-2.0
  licensed, copyright (c) 2026 tt-a1i (Archify) and copyright (c) 2025 Cocoon AI (from its `NOTICE` file).
  The wording is new. The rule to split a view that then exceeds a size limit is the Toolbelt's.
- `scripts/svg_check.py`: the list of checks, their tolerances, and the style of fixable messages are adapted from the geometry and self-check scripts of [diagram-design](https://github.com/cathrynlavery/diagram-design) (MIT). The code is new and no source code is copied. The idea to test a proposed fix comes from [Archify](https://github.com/tt-a1i/archify) (Apache-2.0), and no source code is copied.
- `scripts/open_decisions.py`, and the endpoint and open question tables in `templates/system-design.md`: ideas from [floorplan](https://github.com/haydenschmitty/floorplan) (MIT, Copyright (c) 2026 Hayden Smith), reviewed at commit `94f81b463b7617e06d873ac71323ce71644c8399`.
  Taken: who may use each planned endpoint, a reason for a public one, open questions that name the affected parts,
  and a list of what is not decided. The code and the text are new and no source text is copied.
- `references/change-to-artifact.md`: adapted from the agent instructions in [UIGraph's `.uigraph/AGENTS.md`](https://github.com/uigraph-oss/uigraph/blob/main/.uigraph/AGENTS.md)
  (repository: https://github.com/uigraph-oss/uigraph). Copyright 2026 UIGraph, licensed under the
  [Apache License, Version 2.0](http://www.apache.org/licenses/LICENSE-2.0). The source has no NOTICE file, so none is copied.
  This file is a modified version of the source. The text is a rewrite in the Toolbelt's own words, and no source text is copied.
  Taken: the idea of one table that maps each kind of change to the artifact to update, the rule to base each change on code,
  and the rule to leave an artifact alone when a change does not affect it.
  Left out: the UIGraph file layout and its config keys, the `uigraph sync` command, the Lens pull request review,
  and the diagram styling rule. The sync check and gap format are new.
