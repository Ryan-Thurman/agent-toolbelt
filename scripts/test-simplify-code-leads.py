#!/usr/bin/env python3
"""Exercise the simplify-code lead collector against fixture repositories and a real install."""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "skills/simplify-code/scripts/leads.py"


def run(cmd, cwd):
    done = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if done.returncode != 0:
        raise AssertionError(f"{cmd}: {done.stdout}{done.stderr}")


def leads(repo, *args, script=SCRIPT):
    done = subprocess.run([sys.executable, str(script), "--repo", str(repo), *args], capture_output=True, text=True)
    return done.returncode, json.loads(done.stdout)


def long_function(lines, name="big"):
    body = "".join(f"  step{n}();\n" for n in range(lines - 2))
    return f"function {name}() {{\n{body}}}\n"


def names(result):
    return [lead["function"] for lead in result["leads"]]


def changed(result):
    return {f["path"]: f["changed_lines"] for f in result["files"]}


class LeadTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.temp = Path(temp.name).resolve()
        self.repo = self.temp / "repo"
        self.repo.mkdir()
        run(["git", "init", "-q", "-b", "main"], self.repo)
        run(["git", "config", "user.email", "test@example.com"], self.repo)
        run(["git", "config", "user.name", "Test"], self.repo)
        self.write("src/base.js", long_function(81, "old") + "export const base = 1;\n")
        self.commit("base")

    def write(self, name, text):
        path = self.repo / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def commit(self, message):
        run(["git", "add", "-A"], self.repo)
        run(["git", "commit", "-q", "-m", message], self.repo)

    def scan(self, *args):
        code, result = leads(self.repo, *args)
        self.assertEqual(code, 0, result)
        return result

    def test_working_diff_reports_only_changed_functions_and_untracked_files(self):
        self.write("src/base.js", long_function(81, "old") + "export const base = 2;\n")
        self.write("src/new.js", long_function(82, "added"))
        result = self.scan()
        self.assertEqual(names(result), ["added"])
        self.assertEqual(changed(result), {"src/base.js": [82], "src/new.js": "all"})
        self.assertEqual(result["leads"][0]["status"], "unverified lead")

    def test_range_reads_the_end_revision_and_paths_read_whole_files(self):
        self.write("src/next.js", long_function(81, "committed"))
        self.commit("next")
        self.write("src/next.js", "const uncommitted = 1;\n")
        self.assertEqual(names(self.scan("--range", "HEAD~1..HEAD")), ["committed"])
        whole = self.scan("src/base.js")
        self.assertEqual(names(whole), ["old"])
        self.assertEqual(whole["scope"]["mode"], "whole-files")

    def test_diff_limited_to_a_path_reports_a_path_without_changes(self):
        self.write("src/new.js", "const a = 1;\n")
        result = self.scan("--diff", "src/base.js")
        self.assertEqual(result["scope"]["paths_without_changes"], ["src/base.js"])
        self.assertEqual((result["files"], result["leads"]), ([], []))

    def test_dot_paths_name_the_folder_itself(self):
        (self.temp / "sibling").mkdir()
        (self.temp / "sibling/other.js").write_text(long_function(81, "sibling"))
        for args in ((".",), ("./",), ("src/..",)):
            with self.subTest(args=args):
                result = self.scan(*args)
                self.assertEqual([f["path"] for f in result["files"]], ["src/base.js"])
                self.assertEqual((names(result), result["skipped_files"]), (["old"], []))
        code, result = leads(self.repo / "src", "..")
        self.assertEqual((code, names(result)), (0, ["old"]))
        self.write("src/new.js", "const a = 1;\n")
        self.assertEqual(list(changed(self.scan("--diff", "."))), ["src/new.js"])

    def test_git_prefix_configuration_does_not_hide_changes(self):
        run(["git", "config", "diff.noprefix", "true"], self.repo)
        self.write("src/base.js", long_function(81, "old") + "export const base = 2;\n")
        self.assertEqual(changed(self.scan()), {"src/base.js": [82]})

    def test_function_size_and_branch_thresholds(self):
        self.write("src/size.js", long_function(80, "fits") + long_function(81, "long") + long_function(141, "huge"))
        branches = "".join(f"  if (a{n}) go();\n" for n in range(13))
        self.write("src/branch.tsx", f"export const pick = async (a: string): Promise<void> => {{\n{branches}}};\n"
                   "export function Note() {\n  return <p>Don't stop at http://example.com</p>;\n}\n")
        found = {l["function"]: (l["lines"], l["branches"], l["severity"]) for l in self.scan("src")["leads"]
                 if l["function"] != "old"}
        self.assertEqual(found, {"long": (81, 0, "normal"), "huge": (141, 0, "high"), "pick": (15, 13, "normal")})

    def test_return_types_with_braces_and_nested_generics_are_measured(self):
        body = "".join(f"  step{n}();\n" for n in range(85))
        types = ["Promise<{a: number}>", "{ a: number }", "Array<{ a: number }>", "{ a: number } | null",
                 "null | { a: { b: number }; c: () => void }", "'on' | 'off'", "(x: number) => { a: number }",
                 "value is { a: number }", "Map<string, Array<{ a: number }>>", "keyof typeof table"]
        source, expected = "", set()
        for number, kind in enumerate(types):
            source += f"export function f{number}(x: number): {kind} {{\n{body}}}\n"
            source += f"export const g{number} = async (x: number): {kind} => {{\n{body}}};\n"
            source += f"class C{number} {{\n  m{number}(x: number): {kind} {{\n{body}  }}\n}}\n"
            expected |= {f"f{number}", f"g{number}", f"m{number}"}
        source += f"function deep<T extends Array<Map<string, T>>>(x: T): T {{\n{body}}}\n"
        source += f"function shape<T extends {{ a: Array<number> }}>(x: T) {{\n{body}}}\n"
        source += f"const pick = <T extends Array<string>>(x: T) => {{\n{body}}};\n"
        source += f'class Q {{\n  get "30d"() {{\n{body}  }}\n}}\n'
        self.write("src/types.ts", source)
        result = self.scan("src/types.ts")
        found = {name for name in names(result)}
        self.assertEqual((expected | {"deep", "shape", "pick"}) - found, set())
        self.assertEqual(len(result["leads"]), len(expected) + 4)
        self.assertEqual(result["not_analyzed"], [])

    def test_type_annotations_without_a_body_are_not_functions(self):
        body = "".join(f"  step{n}();\n" for n in range(85))
        self.write("src/plain.ts", "interface A {\n  a(): { b: number }\n  c(): string\n}\n"
                   f"switch (x) {{\ncase key(): {{\n{body}}}\nbreak;\n}}\n"
                   f"const v = on ? get() : {{\n{body}}};\n")
        self.assertEqual(self.scan("src/plain.ts")["leads"], [])

    def test_local_filters_and_hooks_do_not_run(self):
        marker = self.temp / "ran"
        hook = self.temp / "hooks" / "post-index-change"
        hook.parent.mkdir()
        hook.write_text(f"#!/bin/sh\ntouch '{marker}'\ncat\n")
        hook.chmod(0o755)
        self.write(".gitattributes", "*.js filter=one\n*.ts filter=two\n")
        self.write("src/other.ts", "export const a = 1;\n")
        self.commit("attributes")
        run(["git", "config", "filter.one.clean", str(hook)], self.repo)
        run(["git", "config", "filter.one.required", "true"], self.repo)
        run(["git", "config", "filter.two.process", str(hook)], self.repo)
        run(["git", "config", "core.hooksPath", str(hook.parent)], self.repo)
        self.write("src/base.js", long_function(81, "old") + "export const base = 2;\n")
        self.write("src/other.ts", "export const a = 2;\n")
        self.assertEqual(changed(self.scan()), {"src/base.js": [82], "src/other.ts": [1]})
        self.assertFalse(marker.exists())

    @unittest.skipIf(not hasattr(os, "geteuid") or os.geteuid() == 0, "root can read every file")
    def test_an_unreadable_file_is_skipped(self):
        self.write("src/locked.js", "const a = 1;\n")
        self.write("src/open.js", long_function(81, "open"))
        self.commit("two")
        self.write("src/locked.js", "const a = 2;\n")
        self.write("src/open.js", long_function(82, "open"))
        self.write("src/fresh.js", "const b = 1;\n")
        for name in ("src/locked.js", "src/fresh.js"):
            (self.repo / name).chmod(0)
        for args in ((), ("src",)):
            with self.subTest(args=args):
                result = self.scan(*args)
                self.assertEqual({s["path"] for s in result["skipped_files"]}, {"src/locked.js", "src/fresh.js"})
                self.assertIn("open", names(result))

    def test_braces_and_branch_words_outside_code_are_ignored(self):
        noise = "  // } if\n  const a = '} if'; const b = `} ${a} if`; const c = /}|if/;\n" * 7
        self.write("src/noise.ts", f"function quiet() {{\n{noise}}}\n")
        result = self.scan("src/noise.ts")
        self.assertEqual((result["leads"], result["not_analyzed"]), ([], []))

    def test_python_uses_the_syntax_tree(self):
        branches = "".join(f"    if value == {n} and value:\n        pass\n" for n in range(10))
        self.write("tool.py", f"def pick(value):\n{branches}")
        self.assertEqual([(l["function"], l["branches"]) for l in self.scan("tool.py")["leads"]], [("pick", 20)])

    def test_files_that_cannot_be_analysed_are_listed(self):
        self.write("main.go", "package main\n")
        self.write("broken.js", "function broken() {\n")
        self.write("broken.py", "def broken(:\n")
        self.write("notes.md", "# Notes\n")
        result = self.scan("main.go", "broken.js", "broken.py", "notes.md")
        self.assertEqual(result["not_analyzed"], ["broken.js", "broken.py", "main.go"])

    def test_ignore_blocks_are_excluded_and_reported(self):
        body = long_function(81, "kept")
        self.write("src/i.js", f"// simplify-ignore-start: kept for support\n{body}// simplify-ignore-end\n"
                   "const s = '// simplify-ignore-start';\n")
        self.write("src/i.py", "# simplify-ignore-start: open\nvalue = 1\n")
        result = self.scan("src/i.js", "src/i.py")
        self.assertEqual(result["leads"], [])
        self.assertEqual([(b["file"], b["start"], b["end"], b["reason"], b.get("unclosed", False))
                          for b in result["ignored_blocks"]],
                         [("src/i.js", 1, 83, "kept for support", False), ("src/i.py", 1, 2, "open", True)])

    def test_linters_come_from_config_files_and_nothing_runs(self):
        marker = self.temp / "ran"
        self.write("web/eslint.config.mjs", f"import fs from 'fs'; fs.writeFileSync('{marker}', '');\n")
        self.write("web/app.js", "export const a = 1;\n")
        self.write("package.json", json.dumps({"knip": {}, "scripts": {"lint": f"touch {marker}"}}))
        self.write("pyproject.toml", "[tool.ruff.lint]\nselect = ['T201']\n")
        self.write("biome.json", "{}\n")
        self.commit("config")
        hook = self.temp / "hook.sh"
        hook.write_text(f"#!/bin/sh\ntouch '{marker}'\n")
        hook.chmod(0o755)
        for key in ("diff.external", "core.fsmonitor"):
            run(["git", "config", key, str(hook)], self.repo)
        self.write("web/app.js", "export const a = 2;\n")
        result = self.scan()
        self.assertEqual({l["name"]: l["configs"] for l in result["linters"]}, {
            "eslint": ["web/eslint.config.mjs"], "biome": ["biome.json"],
            "ruff": ["pyproject.toml#tool.ruff"], "knip": ["package.json#knip"]})
        self.assertFalse(marker.exists())

    def test_skipped_files_are_named(self):
        (self.temp / "outside.js").write_text("const a = 1;\n")
        self.write("src/dist/out.js", "const a = 1;\n")
        self.write("src/app.min.js", "const a = 1;\n")
        (self.repo / "src/link.js").symlink_to(self.temp / "outside.js")
        result = self.scan("src")
        self.assertEqual({s["path"] for s in result["skipped_files"]},
                         {"src/app.min.js", "src/dist/out.js", "src/link.js"})
        self.assertEqual([f["path"] for f in result["files"]], ["src/base.js"])

    def test_folder_without_git_and_errors(self):
        plain = self.temp / "plain"
        plain.mkdir()
        (plain / "a.js").write_text(long_function(81, "plain"))
        code, result = leads(plain, "a.js")
        self.assertEqual((code, names(result)), (0, ["plain"]))
        for args in ((), ("missing.js",)):
            code, result = leads(plain, *args)
            self.assertEqual(code, 2)
            self.assertIn("error", result)
        self.assertEqual(leads(self.repo, "--range", "no-such-ref")[0], 2)
        self.assertEqual(leads(self.repo, "--range=--output=x")[0], 2)

    def test_install_ships_a_working_script(self):
        target = self.temp / "target"
        target.mkdir()
        run(["git", "init", "-q"], target)
        run([str(ROOT / "install.sh"), "--harness", "codex", "simplify-code", str(target)], ROOT)
        installed = list(target.rglob("skills/simplify-code/scripts/leads.py"))
        self.assertEqual(len(installed), 1, installed)
        code, result = leads(self.repo, "src/base.js", script=installed[0])
        self.assertEqual((code, names(result)), (0, ["old"]))


if __name__ == "__main__":
    unittest.main()
