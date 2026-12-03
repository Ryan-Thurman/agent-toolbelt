#!/usr/bin/env python3
"""Exercise the block-scalar and personal-path checks of check-skill-shape.sh.

Each test builds a small skill tree in a temporary folder, copies the checker
into that folder, and runs it. The real repository is not read.
"""

import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
CHECKER = SCRIPTS / "check-skill-shape.sh"

OPENAI_YAML = (
    'display_name: "Demo"\n'
    'short_description: "Demo skill"\n'
    'default_prompt: "Use demo."\n'
)


class SkillShapeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="skill-shape-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / "scripts").mkdir()
        shutil.copy(CHECKER, self.root / "scripts" / "check-skill-shape.sh")

    def write_skill(self, description_lines, extra=None):
        skill = self.root / "skills" / "demo"
        (skill / "agents").mkdir(parents=True)
        (skill / "agents" / "openai.yaml").write_text(OPENAI_YAML)
        frontmatter = "---\nname: demo\n" + "\n".join(description_lines) + "\n---\n\n# Demo\n"
        (skill / "SKILL.md").write_text(frontmatter)
        for rel, text in (extra or {}).items():
            path = self.root / rel
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text)

    def check(self):
        return subprocess.run(
            ["bash", str(self.root / "scripts" / "check-skill-shape.sh")],
            capture_output=True,
            text=True,
            check=False,
        )

    def assert_fails(self, result, text):
        self.assertNotEqual(result.returncode, 0, result.stderr)
        self.assertIn(text, result.stderr)

    def assert_passes(self, result):
        self.assertEqual(result.returncode, 0, result.stderr)

    # Description scalars

    def test_literal_block_scalar_fails(self):
        self.write_skill(["description: |", "  Use when demo runs."])
        self.assert_fails(self.check(), "YAML block scalar")

    def test_folded_block_scalar_fails(self):
        self.write_skill(["description: >-", "  Use when demo runs."])
        self.assert_fails(self.check(), "YAML block scalar")

    def test_block_scalar_with_keep_indicator_fails(self):
        self.write_skill(["description: |+", "  Use when demo runs."])
        self.assert_fails(self.check(), "YAML block scalar")

    def test_empty_description_fails(self):
        self.write_skill(["description:"])
        self.assert_fails(self.check(), "single line")

    def test_plain_description_passes(self):
        self.write_skill(["description: Use when demo runs. Not for other tasks."])
        self.assert_passes(self.check())

    def test_quoted_description_passes(self):
        self.write_skill(['description: "Use when demo runs. Not for other tasks."'])
        self.assert_passes(self.check())

    # Personal home paths

    def test_unix_home_path_fails(self):
        self.write_skill(
            ["description: Use when demo runs. Not for other tasks."],
            {"skills/demo/references/notes.md": "Run from /Users/alice/src/app.\n"},
        )
        self.assert_fails(self.check(), "personal home path")

    def test_linux_home_path_fails(self):
        self.write_skill(
            ["description: Use when demo runs. Not for other tasks."],
            {"shared/contracts/notes.md": "Config lives in /home/alice/.config.\n"},
        )
        self.assert_fails(self.check(), "personal home path")

    def test_windows_home_path_fails(self):
        self.write_skill(
            ["description: Use when demo runs. Not for other tasks."],
            {"commands/demo.md": "Open C:\\Users\\alice\\repo first.\n"},
        )
        self.assert_fails(self.check(), "personal home path")

    def test_placeholder_paths_pass(self):
        text = (
            "Use /Users/<you>/src, /home/user/src, /Users/username/src, C:\\Users\\<you>\\repo,\n"
            "~/.config and $HOME/.cache are fine.\n"
        )
        self.write_skill(
            ["description: Use when demo runs. Not for other tasks."],
            {"templates/paths.md": text},
        )
        self.assert_passes(self.check())


if __name__ == "__main__":
    unittest.main()
