#!/usr/bin/env python3
"""Exercise the frontmatter, allowed-tools, effort level, personal-path, pack-reference,
and total description length checks of check-skill-shape.sh.

Each test builds a small skill tree in a temporary folder, copies the checker
into that folder, and runs it. The permission regression also reads the shipped skills.
"""

import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
CHECKER = SCRIPTS / "check-skill-shape.sh"

PLAIN = "description: Use when demo runs. Not for other tasks."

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
        shutil.copy(SCRIPTS / "check-frontmatter.py", self.root / "scripts" / "check-frontmatter.py")
        (self.root / "install").mkdir()
        for name in ("lib.sh", "migrate-layout.bash"):
            shutil.copy(SCRIPTS.parent / "install" / name, self.root / "install" / name)

    def write_skill(self, description_lines, extra=None, name="demo"):
        skill = self.root / "skills" / name
        (skill / "agents").mkdir(parents=True, exist_ok=True)
        (skill / "agents" / "openai.yaml").write_text(OPENAI_YAML)
        frontmatter = f"---\nname: {name}\n" + "\n".join(description_lines) + "\n---\n\n# Demo\n"
        (skill / "SKILL.md").write_text(frontmatter, encoding="utf-8")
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
            timeout=30,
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

    def test_null_or_empty_yaml_description_fails(self):
        for value in ("# comment only", "''", '"" # empty', "null", "~"):
            with self.subTest(value=value):
                self.write_skill([f"description: {value}"])
                self.assert_fails(self.check(), "single line")

    def test_indented_yaml_comment_passes(self):
        self.write_skill([PLAIN, "  # comment"])
        self.assert_passes(self.check())

    def test_yaml_comment_does_not_hide_continuation(self):
        self.write_skill(["description: Use when demo runs.", "# note", "  Not for other tasks."])
        self.assert_fails(self.check(), "continues on an indented line")

    def test_quoted_description_passes(self):
        self.write_skill(['description: "Use when demo runs. Not for other tasks."'])
        self.assert_passes(self.check())

    # Allowed tools

    def test_shipped_declarations(self):
        declared = {
            path.parent.name: re.findall(r"^  - (.*)$", path.read_text().split("---", 2)[1], re.M)
            for path in (SCRIPTS.parent / "skills").glob("*/SKILL.md")
        }
        self.assertEqual({name: entries for name, entries in declared.items() if entries}, {
            "pr-review": [
                f'Bash(python3 "${{CLAUDE_SKILL_DIR}}/scripts/{script}" *)'
                for script in ("tier-signals.py", "fingerprint.py")
            ],
            "worktree": ["Bash(git worktree list *)"],
        })

    ENTRY = '  - Bash(python3 "${CLAUDE_SKILL_DIR}/scripts/check.py" *)'

    def check_allowed(self, *lines):
        scripts = {f"skills/demo/scripts/{name}": "" for name in ("check.py", "other.py")}
        self.write_skill([PLAIN, *lines], scripts)
        return self.check()

    def test_allowed_script_entries_pass(self):
        for entries in ([self.ENTRY], [self.ENTRY, self.ENTRY.replace("check.py", "other.py")],
                        ["  - Bash(git worktree list *)"]):
            with self.subTest(entries=entries):
                self.assert_passes(self.check_allowed("allowed-tools:", *entries))

    def test_wider_allowed_tools_fail(self):
        cases = (
            ["allowed-tools: Bash"],
            ["allowed-tools: [Bash]"],
            ["allowed-tools:", "  - Bash"],
            ["allowed-tools:", "  - Bash(*)"],
            ["allowed-tools:", "  - Bash(python3 *)"],
            ["allowed-tools:", "  - Read"],
            ["allowed-tools:", "  - Bash(git worktree *)"],
            ["allowed-tools:", "  - Bash(git *)"],
            ["allowed-tools:", self.ENTRY.replace("scripts/check.py", "scripts/../scripts/check.py")],
            ["allowed-tools:", self.ENTRY + " Bash"],
            ["allowed-tools:", self.ENTRY, "  - Bash"],
            ["allowed-tools:", self.ENTRY, "- Bash"],
            ["allowed-tools:", self.ENTRY, "# note", "  - Bash"],
        )
        for lines in cases:
            with self.subTest(lines=lines):
                self.assert_fails(self.check_allowed(*lines), "allowed-tools takes only list entries")

    def test_empty_duplicate_and_missing_script_fail(self):
        cases = {
            ("allowed-tools:",): "has no entry",
            ("allowed-tools:", self.ENTRY, "allowed-tools:", self.ENTRY): "at most one allowed-tools",
            ("allowed-tools:", self.ENTRY.replace("check.py", "gone.py")): "missing script scripts/gone.py",
        }
        for lines, message in cases.items():
            with self.subTest(lines=lines):
                self.assert_fails(self.check_allowed(*lines), message)

    # Effort level

    def test_valid_effort_passes(self):
        for value in ("low", "medium", "high", "xhigh", "max"):
            with self.subTest(value=value):
                self.write_skill([PLAIN, f"effort: {value}"])
                self.assert_passes(self.check())

    def test_invalid_effort_fails(self):
        for lines in (["effort: huge"], ["effort:"], ["effort:high"], ["effort: high", "  er"],
                      ["effort: high", "effort: low"]):
            with self.subTest(lines=lines):
                self.write_skill([PLAIN, *lines])
                self.assert_fails(self.check(), "effort must be")

    def test_model_key_fails(self):
        self.write_skill([PLAIN, "model: opus"])
        self.assert_fails(self.check(), "unexpected frontmatter keys")

    # Flow sequences

    def write_command(self, line):
        self.write_skill([PLAIN], {"commands/demo.md": f"---\n{line}\n---\n"})

    def test_flow_sequence_passes(self):
        for value in ("[Bash, Read]", "[]", "[Read]  # note", "[Read, 'Bash(git:*)', \"a, b\"]",
                      "[Bash(git *), Read,]"):
            with self.subTest(value=value):
                self.write_command(f"allowed-tools: {value}")
                self.assert_passes(self.check())

    def test_broken_flow_sequence_fails(self):
        for value in ("[Bash, Read", "[a] [b]", "[a,, b]", "[,]", "[a: b]", "[a #b]", "[a]b", "[a, [b]",
                      "['a' b]", "[*]", "[- a]", "{a}",
                      "[Bash(git:*)]", "[a?]"):
            with self.subTest(value=value):
                self.write_command(f"allowed-tools: {value}")
                self.assert_fails(self.check(), "line 2:")

    def test_long_broken_flow_sequence_fails_fast(self):
        self.write_command("allowed-tools: [" + "a , " * 2000 + "x:]")
        self.assert_fails(self.check(), "line 2:")

    def test_flow_sequence_description_fails(self):
        self.write_command("description: [Use, when]")
        self.assert_fails(self.check(), "description must be text")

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

    def test_url_with_home_segment_passes(self):
        self.write_skill(
            [PLAIN],
            {"shared/contracts/links.md": "See https://example.com/home/x/page for details.\n"},
        )
        self.assert_passes(self.check())

    def test_web_route_passes(self):
        self.write_skill([PLAIN], {"commands/route.md": "Open /home/dashboard/ in the app.\n"})
        self.assert_passes(self.check())

    def test_shell_variables_pass(self):
        text = "/Users/$USER/src, /home/${USER}/x, C:\\Users\\%USERNAME%\\repo\n"
        self.write_skill([PLAIN], {"templates/vars.md": text})
        self.assert_passes(self.check())

    def test_placeholder_names_pass(self):
        text = "/home/runner/ /Users/Shared/ /home/Example/ /Users/me/ /home/ubuntu/ /Users/[you]/ /home/name/\n"
        self.write_skill([PLAIN], {"templates/names.md": text})
        self.assert_passes(self.check())

    def test_placeholder_paths_with_prose_punctuation_pass(self):
        text = "Use /home/user. See [/home/user], or use (C:\\Users\\[you]).\n"
        self.write_skill([PLAIN], {"templates/paths.md": text})
        self.assert_passes(self.check())

    def test_two_matches_on_one_line_both_fail(self):
        self.write_skill([PLAIN], {"skills/demo/notes.md": "/Users/alice/a and /home/bob/b\n"})
        result = self.check()
        self.assert_fails(result, "personal home path")
        self.assertEqual(result.stderr.count("personal home path"), 2, result.stderr)

    def test_workflows_path_fails(self):
        self.write_skill([PLAIN], {"workflows/flow.md": "Run from /Users/alice/src.\n"})
        self.assert_fails(self.check(), "personal home path")

    def test_end_of_line_path_fails(self):
        self.write_skill([PLAIN], {"shared/contracts/cd.md": "Run cd /Users/alice\n"})
        self.assert_fails(self.check(), "personal home path")

    def test_lowercase_windows_drive_path_fails(self):
        self.write_skill([PLAIN], {"commands/win.md": "Open c:\\users\\alice\\repo first.\n"})
        self.assert_fails(self.check(), "personal home path")

    # Block scalars and continuation lines

    def test_quoted_pipe_passes(self):
        for value in ('"|"', "'|'"):
            with self.subTest(value=value):
                self.write_skill([f"description: {value}"])
                self.assert_passes(self.check())

    def test_block_indicator_with_comment_fails(self):
        self.write_skill(["description: | # comment", "  Use when demo runs."])
        self.assert_fails(self.check(), "YAML block scalar")

    # YAML validity and names

    def test_invalid_command_scalars_fail(self):
        cases = {
            "Scan a diff. Detect-only: writes no tests.": 'contains ": "',
            "Scan issue #12 only.": 'contains " #"',
            "[optional] target": "starts with '['",
            "`code` first": "starts with '`'",
            '"unterminated': "quoted value",
        }
        for value, message in cases.items():
            for folder in ("commands", "plugins/pack/commands"):
                with self.subTest(value=value, folder=folder):
                    text = f"---\ndescription: {value}\n---\n"
                    self.write_skill([PLAIN], {f"{folder}/demo.md": text})
                    self.assert_fails(self.check(), message)
                    (self.root / folder / "demo.md").unlink()

    def test_valid_command_frontmatter_passes(self):
        text = (
            '---\ndescription: "Survey tests. Detect-only: writes none."\n'
            "argument-hint: '<path> [focus]'\nallowed-tools:\n  - Bash(git:*)\n---\n"
        )
        self.write_skill([PLAIN], {"commands/demo.md": text})
        self.assert_passes(self.check())

    def test_plugin_skill_name_rules(self):
        cases = {
            ("demo", "other"): "differs from its folder",
            ("Demo_1", "Demo_1"): "lower-case",
            ("a" * 65, "a" * 65): "limit is 64",
        }
        for (folder, name), message in cases.items():
            with self.subTest(name=name):
                rel = f"plugins/pack/skills/{folder}/SKILL.md"
                self.write_skill([PLAIN], {rel: f"---\nname: {name}\n{PLAIN}\n---\n"})
                self.assert_fails(self.check(), message)
                (self.root / rel).unlink()

    # Own references that the pack does not install

    def write_pack(self, body):
        (self.root / "install" / "demo.sh").write_text(
            "#!/usr/bin/env bash\n# DESC: demo\npack_demo() {\n" + body + "\n}\n"
        )

    def write_referencing_skill(self, skill_text, files):
        self.write_skill([PLAIN])
        skill_md = self.root / "skills" / "demo" / "SKILL.md"
        skill_md.write_text(skill_md.read_text() + skill_text)
        for rel, text in files.items():
            path = self.root / "skills" / "demo" / rel
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text)

    def test_skill_reference_missing_from_install_fails(self):
        self.write_referencing_skill("Read `references/a.md`.\n", {"references/a.md": "A\n"})
        self.write_pack("  skill demo SKILL.md")
        self.assert_fails(
            self.check(), "skills/demo/SKILL.md: names references/a.md but install/demo.sh does not install it"
        )

    def test_root_relative_reference_missing_from_install_fails(self):
        self.write_referencing_skill(
            "Toolbelt paths: `${CLAUDE_PLUGIN_ROOT}`\n\nRead `skills/demo/references/a.json`.\n",
            {"references/a.json": "{}\n"},
        )
        self.write_pack("  skill demo SKILL.md")
        self.assert_fails(self.check(), "names references/a.json but install/demo.sh does not install it")

    def test_dot_relative_reference_missing_from_install_fails(self):
        for link in ("./references/a.md", "references/./a.md", "references/sub/../a.md"):
            with self.subTest(link=link):
                self.write_referencing_skill(f"Read [a]({link}).\n", {"references/a.md": "A\n"})
                self.write_pack("  skill demo SKILL.md")
                self.assert_fails(
                    self.check(), "skills/demo/SKILL.md: names references/a.md but install/demo.sh does not install it"
                )

    def test_dot_relative_reference_in_install_passes(self):
        self.write_referencing_skill("Read [a](./references/a.md).\n", {"references/a.md": "A\n"})
        self.write_pack("  skill demo SKILL.md\n  skill demo references/a.md")
        self.assert_passes(self.check())

    def test_parent_relative_reference_from_reference_fails(self):
        self.write_referencing_skill(
            "Read `references/a.md`.\n",
            {"references/a.md": "Then read [b](../references/b.md).\n", "references/b.md": "B\n"},
        )
        self.write_pack("  skill demo SKILL.md\n  skill demo references/a.md")
        self.assert_fails(
            self.check(), "skills/demo/references/a.md: names references/b.md but install/demo.sh does not install it"
        )

    def test_sibling_link_missing_from_install_fails(self):
        for link in ("b.md", "./b.md", "b.md#part", "sub/../b.md"):
            with self.subTest(link=link):
                self.write_referencing_skill(
                    "Read `references/a.md`.\n",
                    {"references/a.md": f"Then read [b]({link}).\n", "references/b.md": "B\n"},
                )
                self.write_pack("  skill demo SKILL.md\n  skill demo references/a.md")
                self.assert_fails(
                    self.check(),
                    "skills/demo/references/a.md: names references/b.md but install/demo.sh does not install it",
                )

    def test_reference_without_install_file_fails(self):
        self.write_referencing_skill("Read `references/a.md`.\n", {"references/a.md": "A\n"})
        self.assertFalse((self.root / "install" / "demo.sh").exists())
        self.assert_fails(self.check(), "names references/a.md but install/demo.sh is missing")

    def test_installed_sibling_and_outside_links_pass(self):
        self.write_referencing_skill(
            "Read `references/a.md` and [c](c.md).\n",
            {
                "references/a.md": "[b](b.md), [c](../c.md), [gone](gone.md), [web](https://example.com/b.md), [here](#b.md)\n",
                "references/b.md": "B\n",
                "references/c.md": "C\n",
            },
        )
        self.write_pack("  skill demo SKILL.md\n  skill demo references/a.md\n  skill demo references/b.md")
        self.assert_passes(self.check())

    def test_path_above_skill_folder_is_not_checked(self):
        self.write_referencing_skill("See `../references/a.md`.\n", {"references/a.md": "A\n"})
        self.write_pack("  skill demo SKILL.md")
        self.assert_passes(self.check())

    def test_reference_named_by_installed_reference_fails(self):
        self.write_referencing_skill(
            "Read `references/a.md`.\n",
            {"references/a.md": "Then read `references/b.md`.\n", "references/b.md": "B\n"},
        )
        self.write_pack("  skill demo SKILL.md\n  skill demo references/a.md")
        self.assert_fails(
            self.check(), "skills/demo/references/a.md: names references/b.md but install/demo.sh does not install it"
        )

    def test_reference_named_by_installed_json_index_fails(self):
        self.write_referencing_skill(
            "Read `references/rule-index.json`.\n",
            {
                "references/rule-index.json": '{"rules": [{"file": "references/rules/a.md"}]}\n',
                "references/rules/a.md": "A\n",
            },
        )
        self.write_pack("  skill demo SKILL.md\n  skill demo references/rule-index.json")
        self.assert_fails(
            self.check(),
            "skills/demo/references/rule-index.json: names references/rules/a.md "
            "but install/demo.sh does not install it",
        )

    def test_reference_with_any_extension_missing_from_install_fails(self):
        for name in ("a.txt", "a.ts", "Makefile"):
            with self.subTest(name=name):
                self.write_referencing_skill(f"Read `references/{name}`.\n", {f"references/{name}": "A\n"})
                self.write_pack("  skill demo SKILL.md")
                self.assert_fails(
                    self.check(),
                    f"skills/demo/SKILL.md: names references/{name} but install/demo.sh does not install it",
                )
                (self.root / "skills" / "demo" / "references" / name).unlink()

    def test_reference_at_sentence_end_missing_from_install_fails(self):
        self.write_referencing_skill("Then read references/a.txt.\n", {"references/a.txt": "A\n"})
        self.write_pack("  skill demo SKILL.md")
        self.assert_fails(
            self.check(), "skills/demo/SKILL.md: names references/a.txt but install/demo.sh does not install it"
        )

    def test_reference_folder_and_missing_file_pass(self):
        self.write_referencing_skill(
            "Read the files in `references/rules/` and `references/rules`, not `references/b.ts`.\n",
            {"references/rules/a.md": "A\n"},
        )
        self.write_pack("  skill demo SKILL.md")
        self.assert_passes(self.check())

    def test_uninstalled_file_is_not_scanned(self):
        self.write_referencing_skill(
            "Read `references/a.md`.\n",
            {"references/a.md": "A\n", "fixtures/case.md": "See `references/b.md`.\n", "references/b.md": "B\n"},
        )
        self.write_pack("  skill demo SKILL.md\n  skill demo references/a.md")
        self.assert_passes(self.check())

    def test_skill_tree_install_passes(self):
        self.write_referencing_skill(
            "Read `references/a.md`.\n",
            {"references/a.md": "Then read `references/b.md`.\n", "references/b.md": "B\n"},
        )
        self.write_pack("  skill_tree demo")
        self.assert_passes(self.check())

    def test_pack_without_skill_md_fails(self):
        self.write_referencing_skill("Demo.\n", {})
        self.write_pack("  template demo.md")
        self.assert_fails(self.check(), "install/demo.sh does not install SKILL.md")

    def test_project_path_and_other_skill_pass(self):
        self.write_referencing_skill(
            "Write `docs/references/a.md` and `.agents/skills/other/references/a.md`.\n"
            "Toolbelt paths: `${CLAUDE_PLUGIN_ROOT}`\n\nSee `skills/other/references/a.md`.\n",
            {"references/a.md": "A\n"},
        )
        (self.root / "skills" / "other" / "references").mkdir(parents=True)
        (self.root / "skills" / "other" / "references" / "a.md").write_text("A\n")
        self.write_pack("  skill demo SKILL.md")
        self.assert_passes(self.check())

    # Total description length

    def write_total(self, total):
        """Write two skills whose descriptions have `total` characters together."""
        start = "Use when demo runs. Not for other tasks. "
        for name, length in (("demo", total // 2), ("other", total - total // 2)):
            # One long non-ASCII word: under the word limit, and 2 bytes per character.
            description = start + "\u00e9" * (length - len(start))
            self.write_skill([f"description: {description}"], name=name)

    def test_total_description_length_over_limit_fails(self):
        self.write_total(13001)
        result = self.check()
        self.assert_fails(result, "all descriptions have 13001 characters, limit is 13000")
        self.assertIn("skill descriptions: 13001 characters", result.stdout)
        self.assertIn("6501 skills/other/SKILL.md", result.stdout)
        self.assertIn("6500 skills/demo/SKILL.md", result.stdout)

    def test_total_description_length_at_limit_passes(self):
        self.write_total(13000)
        result = self.check()
        self.assert_passes(result)
        self.assertIn("skill descriptions: 13000 characters", result.stdout)


if __name__ == "__main__":
    unittest.main()
