# Upstream attribution

This file is not loaded by any step. It records the source of the skill.

The method comes from the `egm-drift-report` skill in google/elephant-goldfish-model
(https://github.com/google/elephant-goldfish-model, Apache-2.0): for each design doc, find the code that the
doc names, report only the differences, and ask for code links in the doc to make the next scan cheaper.
The skill text and the report format here are rewritten. The deterministic name checker
(`scripts/doc_claims.py`) and the triage steps are Toolbelt additions.
