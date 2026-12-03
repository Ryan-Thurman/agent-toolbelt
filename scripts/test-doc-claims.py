#!/usr/bin/env python3
"""Exercise the doc-drift claim checker against a real temporary Git repo."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HELPER = Path(__file__).resolve().parents[1] / "skills/doc-drift/scripts/doc_claims.py"

DOC = """# Guide

Run `npm run build` or `npm run deploy`. Use `make lint` and `make audit`.

```sh
./scripts/check.sh
./scripts/gone.sh
```

The `parse_config()` function reads `src/app.py`; `src/old.py` was removed.
Pass `--verbose` or `--dry-run`. The `RetryPolicy` class and `LegacyAdapter` class.
See [the design](docs/design.md) and [the old design](docs/old.md) and https://example.com/x.
Ignore `true` and `id`.
"""


class DocClaimsTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="doc-claims-")
        self.addCleanup(self.temp.cleanup)
        self.repo = Path(self.temp.name)
        self.write("README.md", DOC)
        self.write("docs/design.md", "# Design\n")
        self.write("src/app.py", "def parse_config():\n    pass\n\nclass RetryPolicy:\n    pass\n\nFLAG = '--verbose'\n")
        self.write("scripts/check.sh", "#!/bin/sh\n")
        self.write("package.json", json.dumps({"scripts": {"build": "tsc"}}))
        self.write("Makefile", "lint:\n\techo ok\n")
        subprocess.run(["git", "-C", str(self.repo), "init", "-q"], check=True)
        subprocess.run(["git", "-C", str(self.repo), "add", "."], check=True)

    def write(self, name, text):
        path = self.repo / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def scan(self, *extra):
        result = subprocess.run(
            [sys.executable, str(HELPER), "--root", str(self.repo), "--json", *extra, "README.md"],
            capture_output=True, text=True, check=True,
        )
        return {(r["kind"], r["name"]): r["status"] for r in json.loads(result.stdout)}

    def test_missing_names_are_reported(self):
        missing = self.scan()
        self.assertEqual(
            sorted(name for (_, name), status in missing.items() if status == "missing"),
            sorted(["--dry-run", "LegacyAdapter", "docs/old.md", "make audit", "npm run deploy", "src/old.py", "./scripts/gone.sh"]),
        )

    def test_found_names_are_listed_only_with_all(self):
        everything = self.scan("--all")
        for key in [("path", "src/app.py"), ("symbol", "parse_config()"), ("symbol", "RetryPolicy"), ("flag", "--verbose"),
                    ("command", "npm run build"), ("command", "make lint"), ("command", "./scripts/check.sh"), ("path", "docs/design.md")]:
            self.assertEqual(everything.get(key), "found", key)
        self.assertNotIn(("symbol", "parse_config()"), self.scan())

    def test_urls_and_common_words_are_ignored(self):
        names = {name for _, name in self.scan("--all")}
        self.assertNotIn("https://example.com/x", names)
        self.assertNotIn("true", names)
        self.assertNotIn("id", names)

    def test_doc_outside_repository_is_rejected(self):
        result = subprocess.run(
            [sys.executable, str(HELPER), "--root", str(self.repo), "../elsewhere.md"],
            capture_output=True, text=True, check=False,
        )
        self.assertNotEqual(result.returncode, 0)


if __name__ == "__main__":
    unittest.main()
