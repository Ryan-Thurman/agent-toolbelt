#!/usr/bin/env python3
"""Exercise the install stamp written by install.sh."""

import hashlib
import json
import re
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STAMP = ".agents/.toolbelt-stamp.json"
PRIVATE = ".agents/.toolbelt-private-stamp.json"
GIT = ["git", "-c", "user.name=t", "-c", "user.email=t@example.com"]


class InstallStampTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="toolbelt-stamp-")
        self.addCleanup(self.temp.cleanup)
        self.target = Path(self.temp.name) / "proj"
        self.target.mkdir()

    def install(self, *args, harness="claude"):
        result = subprocess.run(
            [str(ROOT / "install.sh"), "--harness", harness, *args, str(self.target)],
            capture_output=True, text=True,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        return result

    def stamp(self, name=STAMP):
        return json.loads((self.target / name).read_text())

    def test_stamp_schema(self):
        self.install("pr-review")
        s = self.stamp()
        self.assertEqual(s["schema"], 1)
        self.assertEqual(set(s), {"schema", "toolbelt", "harnesses", "packs", "installed_at", "files", "links"})
        plugin = json.loads((ROOT / ".cursor-plugin/plugin.json").read_text())
        tb = s["toolbelt"]
        self.assertEqual(tb["version"], plugin["version"])
        self.assertEqual(tb["origin"], "public")
        self.assertEqual(set(tb), {"version", "tag", "commit", "dirty", "origin"})
        self.assertIsInstance(tb["dirty"], bool)
        self.assertEqual(s["harnesses"], ["claude"])
        self.assertEqual(s["packs"], sorted(s["packs"]))
        self.assertIn("pr-review", s["packs"])
        self.assertRegex(s["installed_at"], r"^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$")
        self.assertIn(".agents/skills/pr-review/SKILL.md", s["files"])
        for key, digest in s["files"].items():
            if "#" in key:
                continue
            want = "sha256:" + hashlib.sha256((self.target / key).read_bytes()).hexdigest()
            self.assertEqual(digest, want, key)
        block = (self.target / "CLAUDE.md").read_text()
        inner = re.search(r"<!-- BEGIN agent-toolbelt -->\n(.*?)<!-- END agent-toolbelt -->", block, re.S).group(1)
        self.assertEqual(s["files"]["CLAUDE.md#agent-toolbelt"],
                         "sha256:" + hashlib.sha256(inner.encode()).hexdigest())

    def test_dependencies_are_resolved_into_packs(self):
        self.install("ship-it", "phased-delivery")
        deps = ""
        for p in ("ship-it", "phased-delivery"):
            m = re.search(r"^# DEPENDS: (.+)$", (ROOT / f"install/{p}.sh").read_text(), re.M)
            deps += (m.group(1) if m else "") + " "
        for dep in deps.split():
            self.assertIn(dep, self.stamp()["packs"])

    def test_rerun_is_byte_identical_except_installed_at(self):
        self.install("pr-review")
        first = (self.target / STAMP).read_text()
        self.install("pr-review")
        second = (self.target / STAMP).read_text()
        strip = lambda t: re.sub(r'"installed_at": "[^"]*"', "", t)
        self.assertEqual(strip(first), strip(second))
        self.install("--force", "pr-review")
        self.assertEqual(strip(first), strip((self.target / STAMP).read_text()))

    def test_dry_run_writes_nothing(self):
        subprocess.run(["git", "init", "-q", str(self.target)], check=True)
        result = self.install("--dry-run", "pr-review")
        self.assertIn("would write stamp", result.stdout)
        status = subprocess.run(["git", "-C", str(self.target), "status", "--porcelain"],
                                capture_output=True, text=True).stdout
        self.assertEqual(status, "")

    def test_second_install_merges(self):
        self.install("pr-review")
        before = self.stamp()
        self.install("simplify-code", harness="codex")
        after = self.stamp()
        self.assertEqual(after["harnesses"], ["claude", "codex"])
        self.assertIn("pr-review", after["packs"])
        self.assertIn("simplify-code", after["packs"])
        for key in before["files"]:
            self.assertIn(key, after["files"])
        self.assertIn("AGENTS.md#agent-toolbelt", after["files"])
        self.assertIn("CLAUDE.md#agent-toolbelt", after["files"])

    def test_every_harness_writes_a_stamp(self):
        for harness in ("cursor", "claude", "codex", "all"):
            with self.subTest(harness=harness):
                self.target = Path(self.temp.name) / f"h-{harness}"
                self.install("simplify-code", harness=harness)
                self.assertTrue(self.stamp()["files"])

    def test_private_pack_goes_to_private_stamp(self):
        result = self.install("pr-review", "auto-agent-contract")
        self.assertIn("untracked", result.stderr)
        pub, priv = self.stamp(), self.stamp(PRIVATE)
        self.assertNotIn("auto-agent-contract", pub["packs"])
        self.assertEqual(priv["packs"], ["auto-agent-contract"])
        self.assertEqual(priv["toolbelt"]["origin"], "private")
        self.assertIn("pr-review", pub["packs"])
        self.assertTrue(any("auto-agent" in k for k in priv["files"]))
        self.assertFalse(any("auto-agent" in k for k in pub["files"]))
        self.assertNotIn("auto-agent", (self.target / STAMP).read_text())

    def test_public_install_writes_no_private_stamp(self):
        self.install("pr-review")
        self.assertFalse((self.target / PRIVATE).exists())


if __name__ == "__main__":
    unittest.main()
