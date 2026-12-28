#!/usr/bin/env python3
"""Exercise the system-design SVG checker on small diagrams with known problems."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HELPER = Path(__file__).resolve().parents[1] / "skills/system-design/scripts/svg_check.py"

HEAD = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" role="img" aria-labelledby="d-title d-desc">
<title id="d-title">Order flow</title>
<desc id="d-desc">The web app calls the order service.</desc>
<defs><marker id="d-arrow" markerWidth="8" markerHeight="8" refX="8" refY="4"><path d="M0,0 L8,4 L0,8 z"/></marker></defs>
"""

GOOD = HEAD + """
<rect x="20" y="60" width="120" height="48" stroke="#333" fill="none"/>
<text x="80" y="88" text-anchor="middle" font-size="14">Web app</text>
<rect x="260" y="60" width="120" height="48" stroke="#333" fill="none"/>
<text x="320" y="88" text-anchor="middle" font-size="14">Orders</text>
<path d="M140,84 H260" stroke="#333" marker-end="url(#d-arrow)"/>
<text x="200" y="76" text-anchor="middle" font-size="12">calls</text>
</svg>
"""


def diagram(body, head=HEAD):
    return head + body + "\n</svg>\n"


def rect(x, y, width=100, height=60):
    return f'<rect x="{x}" y="{y}" width="{width}" height="{height}"/>\n'


def arrow(d):
    return f'<path d="{d}" marker-end="url(#d-arrow)"/>\n'


def apply_fix(text, fix):
    """Edit the reported line the way a reader of the finding does."""
    lines = text.split("\n")
    old = f'{fix["attribute"]}="{fix["old"]}"'
    index = fix["line"] - 1
    assert old in lines[index], (old, lines[index])
    lines[index] = lines[index].replace(old, f'{fix["attribute"]}="{fix["value"]}"', 1)
    return "\n".join(lines)


class SvgCheckTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="svg-check-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def run_check(self, text, name="d.svg", *extra):
        path = self.root / name
        path.write_text(text)
        result = subprocess.run([sys.executable, str(HELPER), "--json", *extra, str(path)],
                                capture_output=True, text=True, check=False)
        self.assertIn(result.returncode, (0, 1), result.stderr)
        return result.returncode, json.loads(result.stdout)

    def checks(self, text, *extra):
        return sorted({f["check"] for f in self.run_check(text, "d.svg", *extra)[1]})

    def test_clean_diagram_passes(self):
        code, findings = self.run_check(GOOD)
        self.assertEqual(findings, [])
        self.assertEqual(code, 0)

    def test_accessibility_contract(self):
        bare = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="1" y="1" width="50" height="30"/></svg>'
        code, findings = self.run_check(bare)
        self.assertEqual(code, 1)
        messages = " ".join(f["message"] for f in findings if f["check"] == "a11y")
        self.assertIn('role="img"', messages)
        self.assertIn("<title>", messages)
        self.assertIn("<desc>", messages)

    def test_duplicate_id_and_wrong_labelledby(self):
        head = HEAD.replace('aria-labelledby="d-title d-desc"', 'aria-labelledby="d-desc"')
        text = diagram('<rect id="d-title" x="10" y="10" width="10" height="10"/>', head)
        messages = [f["message"] for f in self.run_check(text)[1] if f["check"] == "a11y"]
        self.assertTrue(any("aria-labelledby" in m for m in messages), messages)
        self.assertTrue(any("also used on line" in m for m in messages), messages)

    def test_viewbox_overflow_proposes_a_larger_viewbox(self):
        text = diagram('<rect x="300" y="60" width="140" height="48" stroke="#333"/>')
        findings = [f for f in self.run_check(text)[1] if f["check"] == "viewbox"]
        self.assertTrue(any("40px past the right edge" in f["message"] for f in findings), findings)
        self.assertTrue(any('enlarge the viewBox to "0 0 448 200"' in f["message"] for f in findings), findings)

    def test_text_that_does_not_fit_its_node(self):
        text = diagram('<rect x="20" y="60" width="80" height="40" stroke="#333"/>'
                       '<text x="60" y="84" text-anchor="middle" font-size="14">Payment reconciliation worker</text>')
        findings = [f for f in self.run_check(text)[1] if f["check"] == "text-fit"]
        self.assertEqual(len(findings), 1)
        self.assertIn("widen the node", findings[0]["message"])

    def test_partial_overlap_is_an_error_but_nesting_is_not(self):
        overlapping = diagram('<rect x="20" y="20" width="100" height="60"/><rect x="100" y="40" width="100" height="60"/>')
        self.assertIn("overlap", self.checks(overlapping))
        nested = diagram('<rect x="10" y="10" width="300" height="150" stroke-dasharray="4"/>'
                         '<rect x="40" y="40" width="100" height="60"/>')
        self.assertNotIn("overlap", self.checks(nested))

    def test_connector_through_a_node(self):
        text = diagram('<rect x="10" y="60" width="60" height="40"/><rect x="170" y="60" width="60" height="40"/>'
                       '<rect x="330" y="60" width="60" height="40"/>'
                       '<line x1="70" y1="80" x2="330" y2="80" marker-end="url(#d-arrow)"/>')
        findings = [f for f in self.run_check(text)[1] if f["check"] == "crossing"]
        self.assertEqual(len(findings), 1)
        self.assertIn("passes through", findings[0]["message"])

    def test_diagonal_segment_gets_an_elbow_hint(self):
        text = diagram('<rect x="10" y="10" width="60" height="40"/><rect x="300" y="140" width="60" height="40"/>'
                       '<path d="M70,30 L300,160" marker-end="url(#d-arrow)"/>')
        code, findings = self.run_check(text)
        diagonal = [f for f in findings if f["check"] == "diagonal"]
        self.assertEqual(len(diagonal), 1)
        self.assertEqual(diagonal[0]["severity"], "warning")
        self.assertIn("via (300,30)", diagonal[0]["message"])
        self.assertEqual(code, 0)
        self.assertEqual(self.run_check(text, "d.svg", "--strict")[0], 1)

    def test_curves_are_not_diagonal(self):
        text = diagram('<rect x="10" y="10" width="60" height="40"/><rect x="300" y="140" width="60" height="40"/>'
                       '<path d="M70,30 C200,30 200,160 300,160" marker-end="url(#d-arrow)"/>')
        self.assertNotIn("diagonal", self.checks(text))

    def test_stacked_connectors(self):
        text = diagram('<line x1="20" y1="150" x2="200" y2="150" marker-end="url(#d-arrow)"/>'
                       '<polyline points="60,150.5 260,150.5" marker-end="url(#d-arrow)"/>')
        self.assertIn("stacked", self.checks(text))

    def test_shared_and_corner_ports(self):
        text = diagram('<rect x="150" y="80" width="100" height="60"/>'
                       '<line x1="155" y1="10" x2="155" y2="80" marker-end="url(#d-arrow)"/>'
                       '<line x1="161" y1="10" x2="161" y2="80" marker-end="url(#d-arrow)"/>')
        findings = self.run_check(text)[1]
        shared = [f for f in findings if f["check"] == "shared-port"]
        self.assertEqual(len(shared), 1)
        self.assertIn("offsets 33, 67", shared[0]["message"])
        self.assertIn("corner-port", {f["check"] for f in findings})

    def test_budget_and_no_budget(self):
        # 10 nodes of 40 x 30 laid out without overlap.
        boxes = "".join(f'<rect x="{k * 39}" y="{(k % 2) * 40 + 10}" width="40" height="30"/>' for k in range(10))
        text = diagram(boxes)
        self.assertIn("budget", self.checks(text))
        self.assertNotIn("budget", self.checks(text, "--no-budget"))

    def test_transforms_are_applied(self):
        text = diagram('<g transform="translate(300,0)"><rect x="50" y="60" width="100" height="40"/></g>')
        self.assertIn("viewbox", self.checks(text))

    def test_unreadable_input_is_reported_not_passed(self):
        code, findings = self.run_check("<svg><rect></svg>")
        self.assertEqual(code, 1)
        self.assertEqual(findings[0]["check"], "unparsed")
        text = diagram('<rect x="10" y="10" width="50%" height="40"/>')
        self.assertIn("unparsed", self.checks(text))

    def test_entities_are_refused(self):
        text = '<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY a "aaaa">]><svg>&a;</svg>'
        findings = self.run_check(text)[1]
        self.assertEqual(findings[0]["check"], "unparsed")

    def test_inline_svg_in_markdown_keeps_line_numbers(self):
        doc = "# Design\n\nSome text.\n\n" + GOOD.replace('role="img" ', "") + "\nMore text.\n"
        code, findings = self.run_check(doc, "design.md")
        self.assertEqual(code, 1)
        self.assertEqual([(f["check"], f["line"]) for f in findings], [("a11y", 5)])

    def findings_of(self, text, check, name="d.svg"):
        return [f for f in self.run_check(text, name)[1] if f["check"] == check]

    def test_overlap_fix_passes_when_applied(self):
        text = diagram(rect(20, 20) + rect(100, 40))
        (finding,) = self.findings_of(text, "overlap")
        fix = finding["fix"]
        self.assertEqual((fix["attribute"], fix["old"], fix["value"]), ("x", "100", "128"))
        self.assertEqual(self.run_check(apply_fix(text, fix)), (0, []))
        self.assertEqual((self.root / "d.svg").read_text(), apply_fix(text, fix))

    def test_overlap_fix_that_breaks_a_connector_is_not_offered(self):
        text = diagram(rect(20, 60) + rect(100, 70) + rect(300, 70, 90)
                       + arrow("M200,100 H300") + arrow("M20,90 H5"))
        (finding,) = self.findings_of(text, "overlap")
        self.assertIsNone(finding["fix"])
        self.assertIn("apart, or nest one", finding["message"])

    def test_overlap_fix_that_leaves_a_plain_line_behind_is_not_offered(self):
        text = diagram(rect(20, 60) + rect(100, 70) + rect(300, 70, 90)
                       + '<line x1="200" y1="100" x2="300" y2="100"/>\n' + '<line x1="20" y1="90" x2="5" y2="90"/>')
        self.assertIsNone(self.findings_of(text, "overlap")[0]["fix"])

    def test_overlap_fix_does_not_move_a_node_into_a_boundary(self):
        # Moving the second small node down 28px would put it inside the boundary.
        text = diagram(rect(0, 104, 300, 90) + rect(10, 150, 40, 30)
                       + rect(150, 60, 60, 40) + rect(180, 80, 60, 40))
        finding = next(f for f in self.findings_of(text, "overlap") if "(line 7)" in f["message"])
        self.assertEqual((finding["fix"]["line"], finding["fix"]["attribute"], finding["fix"]["value"]), (7, "y", "32"))

    def test_overlap_fix_skips_a_move_that_makes_a_crossing(self):
        text = diagram(rect(20, 60) + rect(100, 60) + arrow("M210,10 V190"))
        (finding,) = self.findings_of(text, "overlap")
        self.assertEqual((finding["fix"]["attribute"], finding["fix"]["value"]), ("y", "128"))
        self.assertEqual(self.run_check(apply_fix(text, finding["fix"]))[0], 0)

    def test_clipped_shape_gets_a_viewbox_that_passes(self):
        text = diagram(rect(300, 60, 140, 48))
        findings = self.findings_of(text, "viewbox")
        fixes = [f["fix"] for f in findings if f["fix"]]
        self.assertEqual([f["value"] for f in fixes], ["0 0 448 200"])
        self.assertEqual([f["fix"] for f in findings if "is clipped" in f["message"]], [None])
        self.assertEqual(self.findings_of(apply_fix(text, fixes[0]), "viewbox"), [])

    def test_no_room_means_no_fix(self):
        text = diagram(rect(4, 4, 200, 192) + rect(190, 4, 206, 192))
        self.assertIsNone(self.findings_of(text, "overlap")[0]["fix"])

    def test_text_output_shows_a_fix_only_when_one_passes(self):
        cases = ((rect(20, 20) + rect(100, 40), True), (rect(4, 4, 200, 192) + rect(190, 4, 206, 192), False))
        path = self.root / "d.svg"
        for body, fixed in cases:
            path.write_text(diagram(body))
            result = subprocess.run([sys.executable, str(HELPER), str(path)], capture_output=True, text=True, check=False)
            (line,) = [out for out in result.stdout.splitlines() if "[overlap]" in out]
            self.assertEqual(' fix: change x from "100" to "128" on <rect> (line 6)' in line, fixed, line)
            self.assertEqual("fix:" in line, fixed, line)
            self.assertEqual(path.read_text(), diagram(body))

    def test_fix_names_the_right_element_on_a_shared_line(self):
        text = diagram((rect(20, 20) + rect(100, 40)).replace("\n", ""))
        (finding,) = self.findings_of(text, "overlap")
        self.assertEqual((finding["fix"]["old"], finding["fix"]["value"]), ("100", "128"))
        doc = "# Design\n\n" + diagram(rect(20, 20) + rect(100, 40))
        (inline,) = self.findings_of(doc, "overlap", "design.md")
        self.assertEqual(inline["fix"]["line"], inline["line"])
        self.assertEqual(self.run_check(apply_fix(doc, inline["fix"]), "design.md"), (0, []))

    def test_ignore_attribute(self):
        text = diagram('<rect data-svg-check="ignore" x="300" y="60" width="140" height="48"/>')
        self.assertEqual(self.checks(text), [])


if __name__ == "__main__":
    unittest.main()
