#!/usr/bin/env python3
"""Check the audit's text conversion guard without running target programs."""

import re
import unittest
from pathlib import Path


class GitGuidanceTests(unittest.TestCase):
    def test_patch_display_commands_require_both_guards(self):
        skill = (Path(__file__).resolve().parents[1]
                 / "skills/security-audit/SKILL.md").read_text()
        bullets = re.split(r"(?m)^   - ", skill)
        for command in ("log", "show", "whatchanged"):
            with self.subTest(command=command):
                self.assertTrue(any(
                    f"`git {command}`" in bullet
                    and "`--no-textconv --no-ext-diff`" in bullet
                    for bullet in bullets[1:]
                ), f"git {command} needs text conversion and external diff guards")


if __name__ == "__main__":
    unittest.main()
