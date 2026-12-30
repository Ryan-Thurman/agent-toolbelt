#!/usr/bin/env python3
"""Exercise the sentence and paragraph length report on small texts.

The script runs as a subprocess, because an import would write __pycache__ into
the skill folder that install.sh copies.
"""

from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
HELPER = ROOT / "skills/simple-english/scripts/check_length.py"


def words(count, end="."):
    return " ".join(["word"] * count) + end


LONG = words(60)


class CheckLengthTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="check-length-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def run_helper(self, *args, stdin=""):
        return subprocess.run([sys.executable, str(HELPER), *args], input=stdin,
                              capture_output=True, text=True, check=False)

    def findings(self, text):
        result = self.run_helper(stdin=text)
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout.splitlines()[:-1]

    def starts(self, text):
        return [line.split(": ")[0] for line in self.findings(text)]

    def test_long_sentence_is_reported_with_its_line(self):
        path = self.root / "body.md"
        path.write_text("# Title\n\nShort one.\n\n" + LONG + "\n", encoding="utf-8-sig")
        result = self.run_helper(str(path))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn(f"{path}:5: sentence has 60 words (limit 25): word word", result.stdout)
        self.assertIn("summary: 1 findings", result.stdout)

    def test_line_of_a_later_sentence_in_a_wrapped_paragraph(self):
        self.assertEqual(self.starts("Short one.\nThen `a\nb` and. Also\n" + LONG), ["<stdin>:3"])

    def test_strict_changes_only_the_exit_status(self):
        self.assertEqual(self.run_helper("--strict", stdin=LONG).returncode, 1)
        self.assertEqual(self.run_helper("-", stdin=LONG).returncode, 0)
        clean = self.run_helper("--strict", stdin="Short.")
        self.assertEqual(clean.returncode, 0)
        self.assertEqual(clean.stdout, "summary: 0 findings\n")

    def test_limits(self):
        self.assertEqual(self.findings(words(25)), [])
        self.assertIn("26 words", self.findings(words(26))[0])
        self.assertEqual(self.findings("It works. " * 6), [])
        self.assertIn("paragraph has 7 sentences (limit 6)", self.findings("It works. " * 7)[0])

    def test_code_is_not_reported(self):
        cases = {
            "backtick fence": f"```\n{LONG}\n\n{LONG}\n```",
            "tilde fence": f"~~~text\n{LONG}\n~~~",
            "nested fence": f"````md\n```\n{LONG}\n```\n````",
            "other fence inside": f"```\n~~~\n{LONG}\n```",
            "unclosed fence": f"```\n{LONG}",
            "fence in a list item": f"- Run:\n\n  ```sh\n  {LONG}\n  ```",
            "fence after a marker": f"- ```\n  {LONG}\n  ```",
            "deep fence": f"1. Step\n   - Sub\n\n       ```\n       {LONG}\n       ```",
            "indented": f"Text.\n\n    {LONG}\n\n    {LONG}",
            "tab indented": f"Text.\n\n\t{LONG}",
            "indented fence inside a fence": f"```md\n    ```\n{LONG}\n```",
            "indented after a fence": f"```\ncode\n```\n    {LONG}",
            "indented after a rule": f"***\n    {LONG}",
            "indented after a heading": f"# Title\n    {LONG}",
            "indented in a list": f"- Item\n\n      {LONG}",
            "indented after marker": f"-     {LONG}",
            "inline": f"Run `{LONG}` now.",
            "double backtick": f"Run `` a ` {LONG} `` now.",
            "wrapped inline": "Run `" + words(20, "") + "\n" + words(20, "") + "` now.",
        }
        for name, text in cases.items():
            with self.subTest(name):
                self.assertEqual(self.findings(text), [])

    def test_other_skipped_text_is_not_reported(self):
        cases = {
            "table": f"| A |\n| --- |\n| {LONG} |",
            "table without outer pipes": f"{words(30, '')} | B\n--- | ---\n{LONG} | b",
            "heading": "## " + LONG,
            "setext heading": words(30, "") + "\n---",
            "quote": f"> {words(30, '')}\n{LONG}",
            "link target": "See [the page](https://example.com/" + "a/" * 40 + " \"" + LONG + "\").",
            "reference": f"[page]: https://example.com \"{LONG}\"",
            "bare URL": "Open " + " ".join(["https://example.com/a"] * 30) + " now.",
            "short items": "\n".join(["- five words in this item"] * 12),
            "task items": "\n".join(["1. [ ] It works. It is done."] * 6),
        }
        for name, text in cases.items():
            with self.subTest(name):
                self.assertEqual(self.findings(text), [])

    def test_fence_closures_use_the_container_indentation(self):
        cases = [
            f"   ```\n    ```\n{LONG}\n```",
            f"- Item\n\n     ```\n      ```\n  {LONG}\n  ```",
            f"- Item\n  - Sub\n\n       ~~~\n        ~~~\n    {LONG}\n    ~~~",
        ]
        for text in cases:
            with self.subTest(text=text):
                self.assertEqual(self.findings(text), [])

    def test_fences_resolve_list_containers(self):
        for text in [f"- Item\n```\n{LONG}\n```",
                     f"- - ```\n    {LONG}\n    ```"]:
            with self.subTest(text=text):
                self.assertEqual(self.findings(text), [])

    def test_quote_block_boundaries_end_lazy_continuation(self):
        for prefix in ["> # Heading", "> ---", "> ```\n> code\n> ```"]:
            with self.subTest(prefix=prefix):
                self.assertEqual(self.starts(f"{prefix}\n{LONG}"),
                                 [f"<stdin>:{prefix.count(chr(10)) + 2}"])

    def test_unclosed_list_fence_ends_with_its_container(self):
        cases = [
            (f"- ```\n  code\n{LONG}", 3),
            (f"- Item\n\n     ```\n  code\n\n{LONG}", 6),
            (f"-\n  - ~~~\n    code\n  {LONG}", 4),
            (f"- ```\n  code\n- {LONG}", 3),
        ]
        for text, line in cases:
            with self.subTest(text=text):
                self.assertEqual(self.starts(text), [f"<stdin>:{line}"])

    def test_each_list_item_counts_as_one_sentence(self):
        for marker in ["-", "1.", "- [ ]", "  -"]:
            with self.subTest(marker=marker):
                findings = self.findings(f"{marker} {words(15)} {words(15, '!')}")
                self.assertEqual(len(findings), 1)
                self.assertIn("sentence has 30 words", findings[0])
                self.assertEqual(self.findings(f"{marker} " + "It works. " * 7), [])
        findings = self.findings(f"- {words(15)}\n\n  {words(15)}")
        self.assertEqual(len(findings), 1)
        self.assertIn("sentence has 30 words", findings[0])
        self.assertEqual(self.findings(f"- {words(15)}\n  - {words(15)}"), [])

    def test_thematic_break_ends_table_without_blank_line(self):
        for rule in ["---", "***", "___"]:
            with self.subTest(rule=rule):
                self.assertEqual(self.starts(f"| A |\n| --- |\n| b |\n{rule}\n{LONG}"),
                                 ["<stdin>:5"])

    def test_prose_is_still_checked(self):
        cases = {
            "after code": (f"```\ncode\n```\n{LONG}", 4),
            "after a table": (f"| A |\n| - |\n| b |\n\n{LONG}", 5),
            "after a quote": (f"> quoted\n\n{LONG}", 3),
            "list item": (f"- Short\n- {LONG}", 2),
            "second paragraph of an item": (f"- Item\n\n  {LONG}", 1),
            "nested item": (f"- Item\n\n    - {LONG}", 3),
            "indented continuation": (f"Text\n    {LONG}", 1),
            "after a list": (f"- Item\n\nText.\n\n  {LONG}", 5),
            "triple backticks in a line": (f"```a``` is code.\n{LONG}", 2),
            "link text": (f"[{words(30, '')}](https://example.com).", 1),
        }
        for name, (text, line) in cases.items():
            with self.subTest(name):
                self.assertEqual(self.starts(text), [f"<stdin>:{line}"])

    def check_lines(self, cases):
        for text, lines in cases:
            with self.subTest(text=text.replace(LONG, "LONG")):
                self.assertEqual(self.starts(text), [f"<stdin>:{line}" for line in lines])

    def test_quotes_end_and_continue(self):
        self.check_lines([
            (f"> # Heading\n    {LONG}", []),
            (f">\n    {LONG}", []),
            (f"> ```\n> code\n> ```\n    {LONG}", []),
            (f">     code\n{LONG}", [2]),
            (f"> - ```\n>   code\n{LONG}", [3]),
            (f"> ```\n{LONG}", [2]),
            (f"> text\n{LONG}", []),
            (f"> - text\n{LONG}", []),
            (f"> text\n===\n{LONG}", []),
            (f"> text\n- {LONG}", [2]),
            (f"Text\n> {LONG}", []),
            (f"- > {LONG}", []),
            (f">\t\t{LONG}", []),
            (f">\n    > a\n{LONG}", [3]),
            (f">    a\n{LONG}", []),
            (f">\n>    a\n{LONG}", []),
            (f"Text.\n> a\n{LONG}", []),
        ])

    def test_link_reference_definitions(self):
        self.check_lines([
            (f'[page]: https://example.com\n  "{LONG}"', []),
            (f"[page]:\nhttps://example.com\n'{LONG}'", []),
            (f"[page]: <a b> ({LONG})", []),
            (f'[a]: /u\n[b]: /v "two\nlines"\n{LONG}', [4]),
            (f"[page]: /u_(a)\n{LONG}", [2]),
            (f'[page]: /u\n"title" {LONG}', [2]),
            (f"[page]: u)\n{LONG}", [1]),
            (f"[ ]: /u\n{LONG}", [1]),
            (f"> [page]: /u\n{LONG}", []),
            # CommonMark reads definitions when the paragraph ends, so the
            # indented line is its text and no code.
            (f"[page]: https://example.com\n    {LONG}", [2]),
            (f"[page]: /u\n===\n{LONG}", [2]),
            (f"[page]: /u\n---\n{LONG}", [3]),
        ])

    def test_headings_and_breaks(self):
        self.check_lines([
            (f"{LONG}\n===", []),
            (f"{LONG}\n    ---", [1]),
            (f"- {LONG}\n---", [1]),
            (f"#{LONG}", [1]),
            (f"####### {LONG}", [1]),
            (f"Text\n# {LONG}", []),
            (f"Text\n- - -\n{LONG}", [3]),
            (f"Text.\n\n* * *\n    {LONG}", []),
        ])

    def test_table_needs_a_matching_delimiter_row(self):
        self.check_lines([
            (f"| {LONG} |", [1]),
            (f"a | b\n|---|\n{LONG}", [1]),
            (f"a \\| b\n|---|\n{LONG}", []),
            (f"a\n:-|\n{LONG}", []),
            (f"| a |\n|---|\n{LONG}", []),
            (f"| a |\n|---|\nb\n\n{LONG}", [5]),
            (f"| a |\n|---|\n# h\n{LONG}", [4]),
            (f"| a |\n|---|\n    {LONG}", []),
            (f"> | a |\n> |---|\n{LONG}", [3]),
            (f"{LONG}\n| a |\n|---|", [1]),
            (f"{words(30, '')}\n    | a |\n|---|", [1]),
            (f"| {LONG} |\n    |---|", [1]),
            (f"a\n    {LONG} |\n|---|", [1]),
            (f"a\n    b\n\n| h |\n|---|\n{LONG}", []),
            (f"a\n:-\n{LONG}", [1]),
            (f"- {LONG} |\n|---|", [1]),
        ])

    def test_list_item_starts_and_ends(self):
        two = f"{words(15)} {words(15)}"  # one finding only as a list item
        self.check_lines([
            (f"Text\n2) {LONG}", [1]),
            (f"Text\n1. {LONG}", [2]),
            (f"Text\n*\n{LONG}", [1]),
            (f"1. a\n2. {LONG}", [2]),
            (f"- a\n\n2. {LONG}", [3]),
            (f"- a\n{LONG}", [1]),
            (f"-\n\n  {two}", []),
            (f"-\n  {two}", [2]),
            (f"- - {words(15)}\n\n  {words(15)}", []),
            (f"- a\n\n\t{LONG}", [1]),
            (f"-\t\t{LONG}", []),
            (f"- a\n\n  ```\n  b\n  ```\n\n  {LONG}", [1]),
            (f"- `a\n\n  {LONG}\n\n  b`", [1]),
            (f"- [x] {words(25)}", []),
            (f"1) {two}", [1]),
            (f"- a\n\n {two}", []),
            (f"-\n {two}", []),
            (f"- a\n\n  [x] {words(24)}", [1]),
        ])

    def test_fence_opening_and_closing_lines(self):
        self.check_lines([
            (f"```a`b\n{LONG}", [1]),
            (f"~~~ a`b\n{LONG}\n~~~", []),
            (f"```\n``` x\n{LONG}", []),
            (f"    code\n{LONG}", [2]),
        ])

    def test_escapes_and_code_spans(self):
        self.check_lines([
            (f"Escaped \\` then `{LONG}`.", []),
            (f"Escaped \\` {LONG} \\`.", [1]),
            (f"Two \\\\`{LONG}`.", []),
            (f"Three \\\\\\` {LONG} `.", [1]),
            (f"Escaped \\`` {LONG} `.", []),
            (f"A backslash in code `\\` {LONG} `x`.", [1]),
            (f"`` {LONG} `.", [1]),
            (f"<http://a/`> {LONG} `", [1]),
            (f"` {LONG} ``.", [1]),
            (f"Short.\n`a\nb` \\\n{LONG}", [4]),
        ])

    def test_link_targets_and_titles_are_hidden(self):
        hidden = [
            f'[a](/u "( {LONG}")', f"[a](/u '] [ {LONG}')", f"[a](/u ({LONG}))",
            f'[a](/a(b(c)) "{LONG}")', f'[a](/a\\)b "{LONG}")', f'[a](<a) b> "{LONG}")',
            f'[a](<a\\>b> "{LONG}")', f'[a](\n/u\n"{LONG}"\n)', f"![a](/u '{LONG}')",
            f'[a [b] c](/u "{LONG}")', f'[[a](/u)](/v "x") [b](/w "{LONG}")',
            f'[a](\\ "{LONG}")',
            f'![[a](/u)](/i "{LONG}")', f'[![a](/i)](/u "{LONG}")',
            f'[x]: /a(b(c)) "{LONG}"', f'[x]: /a\\)b "{LONG}"', f'[pa\\]ge]: /u "{LONG}"',
            f"[x]: <> '{LONG}'", f'[x]: /u "a \\" {LONG}"',
        ]
        for text in hidden:
            self.check_lines([(text, [])])

    def test_text_that_is_no_link_is_prose(self):
        self.check_lines([
            (f'[a] (/u "{LONG}")', [1]),
            (f'\\[a](/u "{LONG}")', [1]),
            (f'[a\\](/u "{LONG}")', [1]),
            (f'[a](/a(b "{LONG}")', [1]),
            (f'[a](<a b "{LONG}")', [1]),
            (f'[a](/u"{LONG}")', [1]),
            (f'[a](/u "t" {LONG})', [1]),
            (f"[a](/u {words(25, '')}).", [1]),
            (f'[a](<u>"{LONG}")', [1]),
            (f'[a](<a<b> "{LONG}")', [1]),
            (f"[a[]: /u\n{LONG}", [1]),
            (f"[a] /u\n{LONG}", [1]),
            (f"[a]:\n===\n{LONG}", [3]),
            (f'[a](/u ( ( {LONG}))', [1]),
            (f'[a [b](/u) c](/v "{LONG}")', [1]),
            (f'[a`](/u "`{LONG}")', [1]),
            (f"Short.\n[a](/u\n'{words(2, '')}').\n{LONG}", [4]),
        ])

    def test_a_title_without_a_destination_is_no_link(self):
        # `[a]( "two words")` is no link for CommonMark: `"two` is read as the destination.
        # markdown-it, micromark and GitHub show the reader all of it. An empty <> makes it a link.
        for title in (f'"{LONG}"', f"'{LONG}'", f"({LONG})"):
            for link in ("[a]( %s)", "[a](%s)", "![a]( %s)", "[a](\n%s\n)"):
                with self.subTest(link=link, title=title[0]):
                    self.check_lines([(link % title, [1])])
            self.check_lines([(f"[a](<> {title})", []), (f"![a](<>\n{title})", [])])

    def test_reference_links_need_a_definition(self):
        label = words(20, "").replace(" ", "-")  # one long word
        text = " ".join(["word"] * 20)
        full = " ".join([f"[w][{text}]"] * 2)  # two words for each defined link
        self.check_lines([
            (f"{full}\n\n[{text}]: /u", []),
            (f"{full}\n\n[{text.upper()}]: /u", []),
            (full, [1]),
            (f"> [{text}]: /u\n\n{full}", []),
            (f"[{label}]: /u\n\n{words(24, '')} [{label}].", []),
        ])
        for suffix, count in [("[x y]", 26), ("[x   y]", 26), ("[]", 26), ("", 26), ("[no no]", 27)]:
            with self.subTest(suffix=suffix):
                found = self.findings(f"[a]{suffix} {words(25)}\n\n[a]: /u\n[x y]: /v")
                self.assertIn(f"sentence has {count} words", found[0])
        # "[ ]" is no label, so the brackets before it are text.
        self.assertIn(": [a][ word", self.findings(f"[a][ ] {words(25)}\n\n[a]: /u")[0])

    def test_finding_shows_what_a_reader_sees(self):
        cases = {
            "[a](/u)": "a", "![a](/u)": "a", "[a][]": "a", "[a]": "a", "[x][a]": "x",
            "<ab:c> b": "b", "<a:c> b": "<a:c> b", "`a": "`a", "a\\b": "a\\b", "a\\#": "a#",
        }
        for text, shown in cases.items():
            with self.subTest(text=text):
                found = self.findings(f"{text} {words(25)}\n\n[a]: /u")[0]
                self.assertIn(f": {shown} word word", found)

    def test_unreadable_file_is_a_usage_error(self):
        path = self.root / "body.md"
        path.write_text(LONG)
        result = self.run_helper("--strict", str(self.root / "absent.md"), str(path))
        self.assertEqual(result.returncode, 2)
        self.assertIn("cannot read", result.stderr)
        self.assertIn("60 words", result.stdout)


if __name__ == "__main__":
    unittest.main()
