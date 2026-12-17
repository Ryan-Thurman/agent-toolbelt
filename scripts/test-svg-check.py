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

    def test_ignore_attribute(self):
        text = diagram('<rect data-svg-check="ignore" x="300" y="60" width="140" height="48"/>')
        self.assertEqual(self.checks(text), [])


if __name__ == "__main__":
    unittest.main()
