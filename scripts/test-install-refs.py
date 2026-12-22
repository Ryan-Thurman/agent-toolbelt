#!/usr/bin/env python3
"""Run the install reference check against a small fixture repository."""

import importlib.util
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
SPEC = importlib.util.spec_from_file_location("check_install_refs", ROOT / "scripts/check-install-refs.py")
refs = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(refs)

CONTRACTS = "shared/contracts/references/"


class InstallRefsTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="toolbelt-refs-test-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        for name in ["install.sh", "install/lib.sh", "install/migrate-layout.bash", "install/stamp.py"]:
            (self.root / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(ROOT / name, self.root / name)
        self.write(".cursor-plugin/plugin.json", '{"version": "0.0.0"}')
        self.write("shared/contracts/manifest.json", "{}")
        for name in ["human-readable-output.md", "docs-writing.md", "extra.md"]:
            self.write(CONTRACTS + name, "Text.\n")
        self.write("templates/agent-toolbelt-instructions.md", "Text.\n")
        self.write("templates/cursor-rules-agent-toolbelt-router.mdc", "Text.\n")

    def write(self, name, text):
        file = self.root / name
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(text)

    def pack(self, name, text, extra="", header=""):
        self.write("skills/%s/SKILL.md" % name, text)
        self.write("skills/%s/agents/openai.yaml" % name, "name: %s\n" % name)
        self.write("install/%s.sh" % name, "%spack_%s() {\n  skill %s SKILL.md\n  %s\n}\n"
                   % (header, name, name, extra or ":"))

    def test_missing_reference_fails(self):
        # The word "installed" near the path does not exempt it.
        self.pack("broken", "The installed skill reads `%sextra.md`.\n" % CONTRACTS)
        errors, count = refs.check(self.root, [])
        self.assertEqual(count, 1)
        self.assertEqual(errors, ["skills/broken/SKILL.md:1 names %sextra.md, "
                                  "which these packs do not install: broken" % CONTRACTS])

    def test_own_reference_and_code_block_fail(self):
        self.pack("broken", "Read `references/more.md`.\n```bash\nbash skills/broken/scripts/run.sh\n```\n")
        self.write("skills/broken/references/more.md", "Text.\n")
        self.write("skills/broken/scripts/run.sh", "true\n")
        errors, _ = refs.check(self.root, [])
        self.assertEqual(len(errors), 2, errors)

    def test_clean_packs_pass(self):
        # A dependency supplies the file, and a path that names no repository file is ignored.
        self.pack("base", "Text.\n", "shared_contract references/extra.md")
        self.pack("clean", "Read `%sextra.md`. Run the project's `scripts/build.sh`.\n" % CONTRACTS,
                  header="# DEPENDS: base\n")
        self.assertEqual(refs.check(self.root, []), ([], 2))

    def test_allowlist_entry_suppresses_one_error(self):
        self.pack("broken", "When it is installed, read `%sextra.md`.\n" % CONTRACTS)
        allowlist = [("skills/broken/SKILL.md", CONTRACTS + "extra.md", "optional")]
        self.assertEqual(refs.check(self.root, allowlist), ([], 1))

    def test_stale_allowlist_entry_fails(self):
        self.pack("clean", "Text.\n")
        allowlist = [("skills/clean/SKILL.md", CONTRACTS + "extra.md", "optional")]
        errors, _ = refs.check(self.root, allowlist)
        self.assertEqual(len(errors), 1, errors)
        self.assertTrue(errors[0].startswith("stale allowlist entry:"), errors)


if __name__ == "__main__":
    unittest.main()
