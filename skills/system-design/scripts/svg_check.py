#!/usr/bin/env python3
"""Check the layout and accessibility of an agent-drawn SVG diagram without rendering it.

Read-only and standard library only. It reads `.svg` files, or each inline `<svg>`
element in an HTML or Markdown file, and reports problems that an agent can fix
from the message alone:

  viewbox       painted content outside the viewBox (it is clipped)
  text-fit      text that does not fit inside its node (estimated width)
  overlap       two nodes that partly overlap
  crossing      a connector that passes through a node that is not its end
  diagonal      a straight connector segment that is not horizontal or vertical
  stacked       two connectors that run on top of each other
  shared-port   two connector ends too close together on one node side
  corner-port   a connector end too near a node corner
  a11y          missing role, title, desc, or aria-labelledby; duplicate ids
  budget        more than 9 nodes or 12 connectors
  unparsed      a shape the checker cannot measure (never passed silently)

Conventions: a node is a `rect` of at least 40 x 24 px. A rect that contains
another node is a container (a boundary or zone). A connector is a `line`,
`polyline`, or `path` with a marker (`marker-start`, `marker-end`, or
`marker-mid`) or with `data-role="connector"`. Put `data-svg-check="ignore"` on
an element to leave it and its children out of every check.

A `fix:` part, or the `fix` field with --json, is one new `viewBox`, `x`, or
`y` value. The script tried it alone on a copy in memory: the finding was gone
and no new error appeared. The script never writes a file.

Text width is an estimate: 0.60 em for each character of a sans-serif font,
0.62 em for a monospace font. Render the diagram for a final check.

Exit status: 0 when no check reports an error, 1 when one does (or when a
warning does with --strict), 2 for a usage error.
"""

import argparse
import collections
import itertools
import json
import math
import re
import sys
import xml.parsers.expat
from pathlib import Path

NODE_MIN_W, NODE_MIN_H = 40.0, 24.0
VIEWBOX_TOLERANCE = 2.0
TEXT_TOLERANCE_EM = 0.3
ATTACH_TOLERANCE = 8.0
AXIS_TOLERANCE = 0.5
STACK_DISTANCE, STACK_MIN_RUN = 1.0, 4.0
PORT_GAP, PORT_GAP_SHORT, SHORT_EDGE = 12.0, 8.0, 48.0
CORNER_CLEARANCE = 8.0
NODE_BUDGET, CONNECTOR_BUDGET = 9, 12
NAME_MAX = 40
SANS_EM, MONO_EM = 0.60, 0.62
DEFAULT_FONT_SIZE = 16.0
MOVE_GAP = 8.0
FIX_LIMIT = 10  # overlap findings per diagram; each try repeats every check
NON_RENDERED = {"defs", "marker", "pattern", "clipPath", "mask", "symbol", "linearGradient",
                "radialGradient", "filter", "title", "desc", "metadata", "style", "script"}
SHAPES = {"rect", "circle", "ellipse", "line", "polyline", "polygon", "path", "text", "image", "use"}
INHERITED = {"font-size", "font-family", "marker-start", "marker-end", "marker-mid", "data-role"}
NUMBER_RE = re.compile(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")
SVG_BLOCK_RE = re.compile(r"<svg\b.*?</svg\s*>", re.S | re.I)


# ---- Parsing -------------------------------------------------------------------

class Element:
    __slots__ = ("tag", "attrs", "children", "parent", "text", "line", "order")

    def __init__(self, tag, attrs, parent, line, order):
        self.tag = tag.split(":")[-1]
        self.attrs = dict(attrs)
        self.children = []
        self.parent = parent
        self.text = []
        self.line = line
        self.order = order  # document order; finds this element again in a second parse

    def style(self):
        out = {}
        for part in self.attrs.get("style", "").split(";"):
            if ":" in part:
                key, value = part.split(":", 1)
                out[key.strip()] = value.strip()
        return out

    def prop(self, name, inherit=True):
        """Return a presentation property from style or attribute, inheriting when allowed."""
        node = self
        while node is not None:
            value = node.style().get(name, node.attrs.get(name))
            if value is not None:
                return value
            if not inherit:
                return None
            node = node.parent
        return None

    def all_text(self):
        parts = list(self.text)
        for child in self.children:
            parts.append(child.all_text())
        return "".join(parts)


class ParseError(Exception):
    pass


def parse_svg(text, line_offset=0):
    parser = xml.parsers.expat.ParserCreate()
    root, stack = [], []
    order = itertools.count(1)

    def start(tag, attrs):
        parent = stack[-1] if stack else None
        element = Element(tag, attrs, parent, parser.CurrentLineNumber + line_offset, next(order))
        if parent is not None:
            parent.children.append(element)
        else:
            root.append(element)
        stack.append(element)

    def end(_tag):
        stack.pop()

    def chars(data):
        if stack:
            stack[-1].text.append(data)

    def refuse_entity(*_args):
        raise ParseError("entity declarations are not allowed")

    parser.StartElementHandler = start
    parser.EndElementHandler = end
    parser.CharacterDataHandler = chars
    parser.EntityDeclHandler = refuse_entity
    try:
        parser.Parse(text, True)
    except xml.parsers.expat.ExpatError as error:
        raise ParseError(f"not well-formed XML: {error}") from error
    if not root or root[0].tag != "svg":
        raise ParseError("the root element is not <svg>")
    return root[0]


def number(value, default=None):
    if value is None:
        return default
    match = NUMBER_RE.match(str(value).strip())
    if not match:
        return default
    rest = str(value).strip()[match.end():].strip()
    if rest in ("", "px"):
        return float(match.group())
    if rest in ("em", "rem"):
        return float(match.group()) * DEFAULT_FONT_SIZE
    return default


def numbers(value):
    return [float(n) for n in NUMBER_RE.findall(value or "")]


# ---- Geometry ------------------------------------------------------------------

IDENTITY = (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)


def multiply(m, n):
    a, b, c, d, e, f = m
    a2, b2, c2, d2, e2, f2 = n
    return (a * a2 + c * b2, b * a2 + d * b2, a * c2 + c * d2, b * c2 + d * d2,
            a * e2 + c * f2 + e, b * e2 + d * f2 + f)


def parse_transform(value):
    matrix = IDENTITY
    for name, args in re.findall(r"(\w+)\s*\(([^)]*)\)", value or ""):
        v = numbers(args)
        if name == "translate" and v:
            step = (1, 0, 0, 1, v[0], v[1] if len(v) > 1 else 0)
        elif name == "scale" and v:
            step = (v[0], 0, 0, v[1] if len(v) > 1 else v[0], 0, 0)
        elif name == "rotate" and v:
            r = math.radians(v[0])
            step = (math.cos(r), math.sin(r), -math.sin(r), math.cos(r), 0, 0)
            if len(v) == 3:
                step = multiply(multiply((1, 0, 0, 1, v[1], v[2]), step), (1, 0, 0, 1, -v[1], -v[2]))
        elif name == "matrix" and len(v) == 6:
            step = tuple(v)
        elif name == "skewX" and v:
            step = (1, 0, math.tan(math.radians(v[0])), 1, 0, 0)
        elif name == "skewY" and v:
            step = (1, math.tan(math.radians(v[0])), 0, 1, 0, 0)
        else:
            continue
        matrix = multiply(matrix, step)
    return matrix


def apply(m, point):
    x, y = point
    return (m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5])


def ctm(element):
    chain = []
    node = element
    while node is not None and node.tag != "svg":
        chain.append(parse_transform(node.attrs.get("transform")))
        node = node.parent
    matrix = IDENTITY
    for step in reversed(chain):
        matrix = multiply(matrix, step)
    return matrix


def bbox(points):
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    return (min(xs), min(ys), max(xs), max(ys))


def union(a, b):
    if a is None:
        return b
    return (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))


def contains(outer, inner, tolerance=0.0):
    return (inner[0] >= outer[0] - tolerance and inner[1] >= outer[1] - tolerance
            and inner[2] <= outer[2] + tolerance and inner[3] <= outer[3] + tolerance)


def point_in(box, point, tolerance=0.0):
    return (box[0] - tolerance <= point[0] <= box[2] + tolerance
            and box[1] - tolerance <= point[1] <= box[3] + tolerance)


def overlap_area(a, b):
    w = min(a[2], b[2]) - max(a[0], b[0])
    h = min(a[3], b[3]) - max(a[1], b[1])
    return w * h if w > 0 and h > 0 else 0.0


def clip_length(p, q, box):
    """Length of segment p-q inside box (Liang-Barsky)."""
    x0, y0 = p
    dx, dy = q[0] - x0, q[1] - y0
    t0, t1 = 0.0, 1.0
    for pk, qk in ((-dx, x0 - box[0]), (dx, box[2] - x0), (-dy, y0 - box[1]), (dy, box[3] - y0)):
        if pk == 0:
            if qk < 0:
                return 0.0
            continue
        t = qk / pk
        if pk < 0:
            t0 = max(t0, t)
        else:
            t1 = min(t1, t)
        if t0 > t1:
            return 0.0
    return (t1 - t0) * math.hypot(dx, dy)


def fmt(value):
    return f"{value:.0f}" if abs(value - round(value)) < 0.05 else f"{value:.1f}"


def flatten_curve(points, steps=8):
    """Sample a quadratic (3 points) or cubic (4 points) Bezier curve."""
    out = []
    for i in range(1, steps + 1):
        t = i / steps
        if len(points) == 3:
            p0, p1, p2 = points
            out.append(tuple((1 - t) ** 2 * p0[k] + 2 * (1 - t) * t * p1[k] + t * t * p2[k] for k in (0, 1)))
        else:
            p0, p1, p2, p3 = points
            out.append(tuple((1 - t) ** 3 * p0[k] + 3 * (1 - t) ** 2 * t * p1[k]
                             + 3 * (1 - t) * t * t * p2[k] + t ** 3 * p3[k] for k in (0, 1)))
    return out


def parse_path(d):
    """Return (subpaths, notes). Each subpath is a list of (point, straight) where
    straight says whether the segment that ends at point is a straight line."""
    tokens = re.findall(r"[MmLlHhVvCcSsQqTtAaZz]|" + NUMBER_RE.pattern, d or "")
    subpaths, notes = [], []
    current, start = (0.0, 0.0), (0.0, 0.0)
    last_control, last_cmd = None, ""
    cmd, i = None, 0

    def take(n):
        nonlocal i
        values = tokens[i:i + n]
        if len(values) < n or any(v.isalpha() for v in values):
            raise ValueError("missing numbers")
        i += n
        return [float(v) for v in values]

    while i < len(tokens):
        if tokens[i].isalpha():
            cmd = tokens[i]
            i += 1
            if cmd in "Zz":
                if subpaths and subpaths[-1]:
                    subpaths[-1].append((start, True))
                current = start
                last_cmd = cmd
                continue
        elif cmd is None:
            raise ValueError("path data does not start with a command")
        rel = cmd.islower()
        base = current if rel else (0.0, 0.0)
        c = cmd.upper()
        if c == "M":
            x, y = take(2)
            current = start = (base[0] + x, base[1] + y)
            subpaths.append([(current, True)])
            cmd = "l" if rel else "L"
        elif c in "LHV":
            if c == "L":
                x, y = take(2)
                target = (base[0] + x, base[1] + y)
            elif c == "H":
                (x,) = take(1)
                target = ((current[0] if rel else 0.0) + x, current[1])
            else:
                (y,) = take(1)
                target = (current[0], (current[1] if rel else 0.0) + y)
            current = target
            subpaths[-1].append((current, True))
        elif c in "CSQT":
            if c == "C":
                v = take(6)
                c1, c2, end = (base[0] + v[0], base[1] + v[1]), (base[0] + v[2], base[1] + v[3]), (base[0] + v[4], base[1] + v[5])
                ctrl = [current, c1, c2, end]
            elif c == "S":
                v = take(4)
                c1 = current if last_cmd.upper() not in "CS" or last_control is None else (2 * current[0] - last_control[0], 2 * current[1] - last_control[1])
                c2, end = (base[0] + v[0], base[1] + v[1]), (base[0] + v[2], base[1] + v[3])
                ctrl = [current, c1, c2, end]
            elif c == "Q":
                v = take(4)
                c1, end = (base[0] + v[0], base[1] + v[1]), (base[0] + v[2], base[1] + v[3])
                ctrl = [current, c1, end]
            else:
                v = take(2)
                c1 = current if last_cmd.upper() not in "QT" or last_control is None else (2 * current[0] - last_control[0], 2 * current[1] - last_control[1])
                end = (base[0] + v[0], base[1] + v[1])
                ctrl = [current, c1, end]
            for point in flatten_curve(ctrl):
                subpaths[-1].append((point, False))
            last_control = ctrl[-2]
            current = end
            last_cmd = cmd
            continue
        elif c == "A":
            v = take(7)
            current = (base[0] + v[5], base[1] + v[6])
            subpaths[-1].append((current, False))
            notes.append("an arc command is measured as a straight chord")
        last_cmd = cmd
        last_control = None
    return subpaths, notes


# ---- Model ---------------------------------------------------------------------

class Item:
    def __init__(self, kind, element, box=None):
        self.kind = kind
        self.element = element
        self.box = box
        self.name = ""
        self.points = []       # connector: list of polylines [(point, straight), ...]
        self.container = False


def ignored(element):
    node = element
    while node is not None:
        if node.attrs.get("data-svg-check") == "ignore" or node.tag in NON_RENDERED:
            return True
        node = node.parent
    return False


def walk(element):
    yield element
    for child in element.children:
        yield from walk(child)


def short(text):
    text = " ".join(text.split())
    return text if len(text) <= NAME_MAX else text[:NAME_MAX - 1] + "…"


def font_size(element):
    value = element.prop("font-size")
    return number(value, DEFAULT_FONT_SIZE) if value else DEFAULT_FONT_SIZE


def text_runs(element):
    """Yield (anchor element, text, x, y) for each separately positioned line of a text element."""
    x = numbers(element.attrs.get("x"))
    y = numbers(element.attrs.get("y"))
    x0 = x[0] if x else 0.0
    y0 = y[0] if y else 0.0
    positioned = [c for c in element.children if c.tag == "tspan" and ("x" in c.attrs or "y" in c.attrs or "dy" in c.attrs)]
    if not positioned:
        yield element, element.all_text(), x0, y0
        return
    own = "".join(element.text)
    if own.strip():
        yield element, own, x0, y0
    cx, cy = x0, y0
    for child in element.children:
        if child.tag != "tspan":
            continue
        tx = numbers(child.attrs.get("x"))
        ty = numbers(child.attrs.get("y"))
        cx = tx[0] if tx else cx
        cy = ty[0] if ty else cy
        cy += (number(child.attrs.get("dy"), 0.0) or 0.0) if "dy" in child.attrs else 0.0
        yield child, child.all_text(), cx, cy


def text_box(run, content, x, y):
    size = font_size(run)
    family = (run.prop("font-family") or "").lower()
    em = MONO_EM if any(k in family for k in ("mono", "courier", "consol", "menlo")) else SANS_EM
    width = len(" ".join(content.split())) * size * em
    anchor = run.prop("text-anchor") or "start"
    left = x - width / 2 if anchor == "middle" else x - width if anchor == "end" else x
    baseline = run.prop("dominant-baseline") or ""
    if baseline in ("middle", "central"):
        top = y - size * 0.5
    elif baseline in ("hanging", "text-before-edge"):
        top = y
    else:
        top = y - size * 0.8
    return (left, top, left + width, top + size), size


def build(svg):
    nodes, connectors, texts, painted, notes, strokes = [], [], [], [], [], []
    for element in walk(svg):
        if element.tag not in SHAPES or ignored(element):
            continue
        m = ctm(element)
        a = element.attrs
        try:
            if element.tag == "rect":
                x, y = number(a.get("x"), 0.0), number(a.get("y"), 0.0)
                w, h = number(a.get("width")), number(a.get("height"))
                if w is None or h is None:
                    raise ValueError("width or height is missing or not in px")
                box = bbox([apply(m, p) for p in ((x, y), (x + w, y), (x, y + h), (x + w, y + h))])
                painted.append((element, box))
                if box[2] - box[0] >= NODE_MIN_W and box[3] - box[1] >= NODE_MIN_H:
                    nodes.append(Item("node", element, box))
            elif element.tag in ("circle", "ellipse"):
                cx, cy = number(a.get("cx"), 0.0), number(a.get("cy"), 0.0)
                rx = number(a.get("r") if element.tag == "circle" else a.get("rx"))
                ry = number(a.get("r") if element.tag == "circle" else a.get("ry"))
                if rx is None or ry is None:
                    raise ValueError("radius is missing or not in px")
                painted.append((element, bbox([apply(m, p) for p in ((cx - rx, cy - ry), (cx + rx, cy + ry), (cx - rx, cy + ry), (cx + rx, cy - ry))])))
            elif element.tag in ("line", "polyline", "polygon", "path"):
                if element.tag == "line":
                    lines = [[((number(a.get("x1"), 0.0), number(a.get("y1"), 0.0)), True),
                              ((number(a.get("x2"), 0.0), number(a.get("y2"), 0.0)), True)]]
                elif element.tag in ("polyline", "polygon"):
                    v = numbers(a.get("points"))
                    if len(v) < 4 or len(v) % 2:
                        raise ValueError("points list is incomplete")
                    pts = [((v[k], v[k + 1]), True) for k in range(0, len(v), 2)]
                    if element.tag == "polygon":
                        pts.append((pts[0][0], True))
                    lines = [pts]
                else:
                    lines, path_notes = parse_path(a.get("d"))
                    for note in path_notes:
                        notes.append((element, note))
                lines = [[(apply(m, p), s) for p, s in line] for line in lines if line]
                if not lines:
                    raise ValueError("no drawable segment")
                painted.append((element, bbox([p for line in lines for p, _ in line])))
                if element.tag != "polygon":
                    strokes.append((element, lines))
                is_connector = element.tag != "polygon" and (
                    element.prop("data-role") == "connector"
                    or any(element.prop(k) not in (None, "none") for k in ("marker-start", "marker-end", "marker-mid")))
                if is_connector:
                    item = Item("connector", element, painted[-1][1])
                    item.points = lines
                    connectors.append(item)
            elif element.tag == "text":
                for run, content, x, y in text_runs(element):
                    if not content.strip():
                        continue
                    box, size = text_box(run, content, *apply(m, (x, y)))
                    item = Item("text", run, box)
                    item.name = short(content)
                    item.size = size
                    texts.append(item)
                    painted.append((run, box))
            elif element.tag in ("image", "use"):
                x, y = number(a.get("x"), 0.0), number(a.get("y"), 0.0)
                w, h = number(a.get("width")), number(a.get("height"))
                if w is not None and h is not None:
                    painted.append((element, bbox([apply(m, p) for p in ((x, y), (x + w, y + h))])))
        except (ValueError, TypeError) as error:
            notes.append((element, f"cannot measure <{element.tag}>: {error}"))
    # Backgrounds and containers.
    vb = viewbox(svg)
    if vb:
        vb_area = (vb[2] - vb[0]) * (vb[3] - vb[1])
        nodes = [n for n in nodes if (n.box[2] - n.box[0]) * (n.box[3] - n.box[1]) < 0.9 * vb_area]
    for node in nodes:
        node.container = any(other is not node and contains(node.box, other.box) and node.box != other.box for other in nodes)
    # Name each node by the first text inside it.
    for node in nodes:
        inside = [t for t in texts if point_in(node.box, center(t.box))]
        smallest = [t for t in inside if smallest_node(nodes, center(t.box)) is node]
        node.name = (smallest or inside or [None])[0].name if (smallest or inside) else ""
    return nodes, connectors, texts, painted, notes, strokes


def center(box):
    return ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2)


def smallest_node(nodes, point):
    holding = [n for n in nodes if point_in(n.box, point)]
    if not holding:
        return None
    return min(holding, key=lambda n: (n.box[2] - n.box[0]) * (n.box[3] - n.box[1]))


def viewbox(svg):
    v = numbers(svg.attrs.get("viewBox"))
    if len(v) == 4 and v[2] > 0 and v[3] > 0:
        return (v[0], v[1], v[0] + v[2], v[1] + v[3])
    return None


def label(item):
    if item.kind == "node":
        what = f'node "{item.name}"' if item.name else "unlabeled node"
    elif item.kind == "connector":
        what = f"connector <{item.element.tag}>"
    else:
        what = f'text "{item.name}"'
    return f"{what} (line {item.element.line})"


def box_text(box):
    return f"x {fmt(box[0])}..{fmt(box[2])}, y {fmt(box[1])}..{fmt(box[3])}"


# ---- Checks --------------------------------------------------------------------

def check_a11y(svg, report):
    if svg.attrs.get("role") != "img":
        report("error", "a11y", svg, 'set role="img" on the <svg> element')
    elements = [c for c in svg.children]
    first = elements[0] if elements else None
    title = next((c for c in elements if c.tag == "title"), None)
    desc = next((c for c in elements if c.tag == "desc"), None)
    if title is None or not title.all_text().strip():
        report("error", "a11y", svg, "add a non-empty <title> as the first child of <svg>; it names the diagram")
    elif first is not title:
        report("error", "a11y", title, "move <title> so that it is the first child of <svg>")
    if desc is None or not desc.all_text().strip():
        report("error", "a11y", svg, "add a non-empty <desc> after <title>; it says what the diagram shows in one or two sentences")
    wanted = [e.attrs.get("id") for e in (title, desc) if e is not None]
    labelled = svg.attrs.get("aria-labelledby", "").split()
    if title is not None and desc is not None:
        if not all(wanted):
            report("error", "a11y", svg, 'give <title> and <desc> ids, then set aria-labelledby="<title-id> <desc-id>" on <svg>')
        elif labelled != wanted:
            report("error", "a11y", svg, f'set aria-labelledby="{" ".join(wanted)}" on <svg> (title id, then desc id); found "{" ".join(labelled)}"')
    seen = {}
    for element in walk(svg):
        ident = element.attrs.get("id")
        if ident is None:
            continue
        if ident in seen:
            report("error", "a11y", element, f'id "{ident}" is also used on line {seen[ident]}; ids must be unique, and a diagram prefix keeps them unique on a page with several SVGs')
        else:
            seen[ident] = element.line


def check_viewbox(svg, painted, report):
    vb = viewbox(svg)
    if vb is None:
        report("error", "viewbox", svg, 'add a viewBox, for example viewBox="0 0 <width> <height>", so the diagram scales without clipping')
        return
    content = None
    for element, box in painted:
        if not contains(vb, box, VIEWBOX_TOLERANCE):
            content = union(content, box)
            out = []
            if box[0] < vb[0] - VIEWBOX_TOLERANCE:
                out.append(f"{fmt(vb[0] - box[0])}px past the left edge")
            if box[2] > vb[2] + VIEWBOX_TOLERANCE:
                out.append(f"{fmt(box[2] - vb[2])}px past the right edge")
            if box[1] < vb[1] - VIEWBOX_TOLERANCE:
                out.append(f"{fmt(vb[1] - box[1])}px past the top edge")
            if box[3] > vb[3] + VIEWBOX_TOLERANCE:
                out.append(f"{fmt(box[3] - vb[3])}px past the bottom edge")
            what = f'text "{short(element.all_text())}"' if element.tag in ("text", "tspan") else f"<{element.tag}>"
            report("error", "viewbox", element, f"{what} is clipped: {', '.join(out)} ({box_text(box)})")
    if content is not None:
        grown = union(vb, content)
        x0 = math.floor((grown[0] - 8) / 4) * 4 if grown[0] < vb[0] else vb[0]
        y0 = math.floor((grown[1] - 8) / 4) * 4 if grown[1] < vb[1] else vb[1]
        x1 = math.ceil((grown[2] + 8) / 4) * 4 if grown[2] > vb[2] else vb[2]
        y1 = math.ceil((grown[3] + 8) / 4) * 4 if grown[3] > vb[3] else vb[3]
        value = f"{fmt(x0)} {fmt(y0)} {fmt(x1 - x0)} {fmt(y1 - y0)}"
        report("error", "viewbox", svg, f'enlarge the viewBox to "{value}", or move the clipped parts inside it',
               tries=((svg, "viewBox", value),))


def check_text_fit(nodes, texts, report):
    for text in texts:
        node = smallest_node(nodes, center(text.box))
        if node is None:
            continue
        tolerance = TEXT_TOLERANCE_EM * text.size
        over_left = node.box[0] - text.box[0]
        over_right = text.box[2] - node.box[2]
        if over_left > tolerance or over_right > tolerance:
            need = (text.box[2] - text.box[0]) + text.size
            report("error", "text-fit", text.element,
                   f'text "{text.name}" is about {fmt(text.box[2] - text.box[0])}px wide but {label(node)} is '
                   f"{fmt(node.box[2] - node.box[0])}px wide; widen the node to at least {fmt(math.ceil(need))}px, "
                   "shorten the text, or break it into two lines", other=node.element)
        elif text.box[1] < node.box[1] - tolerance or text.box[3] > node.box[3] + tolerance:
            report("error", "text-fit", text.element,
                   f'text "{text.name}" sticks out of the top or bottom of {label(node)} ({box_text(text.box)} against {box_text(node.box)}); '
                   "make the node taller or move the text", other=node.element)


def overlap_moves(a, b):
    """Return (element, attribute, value) moves that part two rects, the shortest first."""
    moves = []
    for moved, other in ((b, a), (a, b)):
        element = moved.element
        if ctm(element)[:4] != IDENTITY[:4]:
            continue
        for axis, name in enumerate(("x", "y")):
            old = number(element.attrs.get(name)) if name in element.attrs else 0.0
            if old is None:
                continue
            before = old + other.box[axis] - MOVE_GAP - moved.box[axis + 2]
            after = old + other.box[axis + 2] + MOVE_GAP - moved.box[axis]
            for value in (math.floor(round(before, 6)), math.ceil(round(after, 6))):
                moves.append((abs(value - old), (element, name, str(value))))
    return [move for _, move in sorted(moves, key=lambda item: item[0])]


def check_overlap(nodes, report):
    for i, a in enumerate(nodes):
        for b in nodes[i + 1:]:
            area = overlap_area(a.box, b.box)
            if area <= 1.0 or contains(a.box, b.box) or contains(b.box, a.box):
                continue
            dx = min(a.box[2], b.box[2]) - max(a.box[0], b.box[0])
            dy = min(a.box[3], b.box[3]) - max(a.box[1], b.box[1])
            report("error", "overlap", b.element,
                   f"{label(a)} and {label(b)} overlap by {fmt(dx)} x {fmt(dy)}px; move one of them "
                   f"{fmt(math.ceil(min(dx, dy)) + 8)}px apart, or nest one fully inside the other if it is a boundary",
                   other=a.element, tries=overlap_moves(a, b))


def endpoints(connector):
    first = connector.points[0][0][0]
    last = connector.points[-1][-1][0]
    return first, last


def end_nodes(nodes, point):
    return [n for n in nodes if point_in(n.box, point, ATTACH_TOLERANCE)]


def segments(connector):
    for line in connector.points:
        for (p, _), (q, straight) in zip(line, line[1:]):
            if math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-9:
                yield p, q, straight


def check_crossing(nodes, connectors, report):
    leaves = [n for n in nodes if not n.container]
    for connector in connectors:
        start, end = endpoints(connector)
        exempt = set(map(id, end_nodes(leaves, start) + end_nodes(leaves, end)))
        for node in leaves:
            if id(node) in exempt:
                continue
            inner = (node.box[0] + 2, node.box[1] + 2, node.box[2] - 2, node.box[3] - 2)
            run = sum(clip_length(p, q, inner) for p, q, _ in segments(connector))
            if run > 1.0:
                report("error", "crossing", connector.element,
                       f"{label(connector)} passes through {label(node)} for {fmt(run)}px, and that node is not "
                       "its start or end; reroute it around the node, or split the diagram", other=node.element)


def check_diagonal(connectors, report):
    for connector in connectors:
        for p, q, straight in segments(connector):
            if not straight:
                continue
            dx, dy = q[0] - p[0], q[1] - p[1]
            if abs(dx) > AXIS_TOLERANCE and abs(dy) > AXIS_TOLERANCE:
                report("warning", "diagonal", connector.element,
                       f"{label(connector)} has a diagonal segment from ({fmt(p[0])},{fmt(p[1])}) to ({fmt(q[0])},{fmt(q[1])}); "
                       f"use an elbow instead, for example via ({fmt(q[0])},{fmt(p[1])})")
                break


def check_stacked(connectors, report):
    flat = [(c, p, q) for c in connectors for p, q, _ in segments(c)]
    flagged = set()
    for i, (ca, p1, q1) in enumerate(flat):
        for cb, p2, q2 in flat[i + 1:]:
            if ca is cb or (id(ca), id(cb)) in flagged:
                continue
            length = math.hypot(q1[0] - p1[0], q1[1] - p1[1])
            ux, uy = (q1[0] - p1[0]) / length, (q1[1] - p1[1]) / length
            # Both ends of the second segment must be within STACK_DISTANCE of the first line.
            d1 = abs((p2[0] - p1[0]) * uy - (p2[1] - p1[1]) * ux)
            d2 = abs((q2[0] - p1[0]) * uy - (q2[1] - p1[1]) * ux)
            if d1 > STACK_DISTANCE or d2 > STACK_DISTANCE:
                continue
            s1 = (p2[0] - p1[0]) * ux + (p2[1] - p1[1]) * uy
            s2 = (q2[0] - p1[0]) * ux + (q2[1] - p1[1]) * uy
            run = min(length, max(s1, s2)) - max(0.0, min(s1, s2))
            if run > STACK_MIN_RUN:
                flagged.add((id(ca), id(cb)))
                report("error", "stacked", cb.element,
                       f"{label(ca)} and {label(cb)} run on top of each other for {fmt(run)}px near "
                       f"({fmt(p2[0])},{fmt(p2[1])}); offset one of them by at least 8px so that each line stays visible",
                       other=ca.element)


def side_of(box, point):
    distances = {"left": abs(point[0] - box[0]), "right": abs(point[0] - box[2]),
                 "top": abs(point[1] - box[1]), "bottom": abs(point[1] - box[3])}
    side = min(distances, key=distances.get)
    return side, distances[side]


def check_ports(nodes, connectors, report):
    leaves = [n for n in nodes if not n.container]
    ports = {}
    for connector in connectors:
        for point in endpoints(connector):
            near = end_nodes(leaves, point)
            if not near:
                continue
            node = min(near, key=lambda n: side_of(n.box, point)[1])
            side, distance = side_of(node.box, point)
            if distance > ATTACH_TOLERANCE:
                continue
            along = point[0] if side in ("top", "bottom") else point[1]
            low, high = (node.box[0], node.box[2]) if side in ("top", "bottom") else (node.box[1], node.box[3])
            if min(along - low, high - along) < CORNER_CLEARANCE:
                report("warning", "corner-port", connector.element,
                       f"{label(connector)} meets the {side} side of {label(node)} {fmt(min(along - low, high - along))}px "
                       f"from a corner; move the end at least {fmt(CORNER_CLEARANCE)}px from the corner so the side is clear")
            ports.setdefault((id(node), side), (node, side, high - low, []))[3].append((along, connector))
    for node, side, edge, items in ports.values():
        gap = PORT_GAP_SHORT if edge < SHORT_EDGE else PORT_GAP
        items.sort(key=lambda item: item[0])
        for (a, ca), (b, cb) in zip(items, items[1:]):
            if ca is not cb and b - a < gap:
                count = len(items)
                spread = ", ".join(fmt(round(edge * k / (count + 1))) for k in range(1, count + 1))
                report("warning", "shared-port", cb.element,
                       f"{label(ca)} and {label(cb)} meet the {side} side of {label(node)} only {fmt(b - a)}px apart "
                       f"(minimum {fmt(gap)}px); spread the {count} ends along the side at offsets {spread}")
                break


def check_budget(nodes, connectors, report, svg):
    leaves = [n for n in nodes if not n.container]
    if len(leaves) > NODE_BUDGET or len(connectors) > CONNECTOR_BUDGET:
        report("warning", "budget", svg,
               f"the diagram has {len(leaves)} nodes and {len(connectors)} connectors; a structural view keeps to "
               f"{NODE_BUDGET} nodes and {CONNECTOR_BUDGET} arrows; split it by boundary or by level, or move detail into a table")


# ---- Driver --------------------------------------------------------------------

def links(nodes, strokes, painted):
    """Return what belongs to what: nested nodes, the parts on a node, and the line ends at a node.

    No check reports a label or a connector that a moved rect leaves behind, so a
    move must keep this set.
    """
    node_orders = {n.element.order for n in nodes}
    found = set()
    for node in nodes:
        order = node.element.order
        found.update(("holds", order, inner.element.order) for inner in nodes
                     if inner is not node and contains(node.box, inner.box))
        # A part that covers the whole node is a background, not a part of the node.
        found.update(("part", order, element.order) for element, box in painted
                     if element.order not in node_orders and point_in(node.box, center(box))
                     and not contains(box, node.box))
        for element, lines in strokes:
            ends = [point for line in lines for point, _ in (line[0], line[-1])]
            for index, point in enumerate(ends):
                if point_in(node.box, point, ATTACH_TOLERANCE):
                    side, distance = side_of(node.box, point)
                    found.add(("end", order, element.order, index, side, round(distance)))
    return found


def run_checks(svg, budget):
    """Run every check on a parsed diagram. Return the findings and the links."""
    findings = []

    def report(severity, check, element, message, other=None, tries=()):
        key = (check, element.order, other.order if other is not None else 0, message)
        findings.append({"severity": severity, "check": check, "element": element, "message": message,
                         "key": key, "tries": tries})

    nodes, connectors, texts, painted, notes, strokes = build(svg)
    for element, note in notes:
        report("warning", "unparsed", element, f"{note}; this shape is not fully checked")
    check_a11y(svg, report)
    check_viewbox(svg, painted, report)
    check_text_fit(nodes, texts, report)
    check_overlap(nodes, report)
    check_crossing(nodes, connectors, report)
    check_diagonal(connectors, report)
    check_stacked(connectors, report)
    check_ports(nodes, connectors, report)
    if budget:
        check_budget(nodes, connectors, report, svg)
    findings.sort(key=lambda f: (f["element"].line, f["check"]))
    return findings, links(nodes, strokes, painted)


def error_keys(findings):
    return collections.Counter(f["key"] for f in findings if f["severity"] == "error")


def checked_fix(text, line_offset, budget, finding, findings, linked):
    """Return the first candidate that clears the finding and adds no error, or None."""
    errors = error_keys(findings)
    for element, attribute, value in finding["tries"]:
        old = element.attrs.get(attribute)
        root = element
        while root.parent is not None:
            root = root.parent
        # The reader finds the element by tag, line, and old value, so these must name one element.
        if sum((e.tag, e.line, e.attrs.get(attribute)) == (element.tag, element.line, old) for e in walk(root)) > 1:
            continue
        copy = parse_svg(text, line_offset)
        next(e for e in walk(copy) if e.order == element.order).attrs[attribute] = value
        after, after_linked = run_checks(copy, budget)
        after_errors = error_keys(after)
        if finding["key"] in after_errors or after_errors - errors:
            continue
        # A larger viewBox moves nothing, but it can change which rect counts as background.
        if attribute != "viewBox" and after_linked != linked:
            continue
        return {"element": element.tag, "line": element.line, "attribute": attribute, "old": old, "value": value}
    return None


def check_svg(text, source, line_offset=0, budget=True):
    try:
        svg = parse_svg(text, line_offset)
    except ParseError as error:
        return [{"file": source, "line": line_offset + 1, "severity": "error", "check": "unparsed",
                 "message": f"cannot read the SVG: {error}", "fix": None}]
    findings, linked = run_checks(svg, budget)
    out, overlaps = [], 0
    for finding in findings:
        overlaps += finding["check"] == "overlap"
        skip = finding["check"] == "overlap" and overlaps > FIX_LIMIT
        fix = None if skip else checked_fix(text, line_offset, budget, finding, findings, linked)
        out.append({"file": source, "line": finding["element"].line, "severity": finding["severity"],
                    "check": finding["check"], "message": finding["message"], "fix": fix})
    return out


def fix_text(fix):
    if fix is None:
        return ""
    old, value, attribute = fix["old"], fix["value"], fix["attribute"]
    change = f'set {attribute}="{value}"' if old is None else f'change {attribute} from "{old}" to "{value}"'
    return f" fix: {change} on <{fix['element']}> (line {fix['line']})"


def check_file(path, budget=True):
    text = Path(path).read_text(encoding="utf-8", errors="replace")
    if Path(path).suffix.lower() == ".svg":
        return check_svg(text, str(path), budget=budget), 1
    findings, count = [], 0
    for match in SVG_BLOCK_RE.finditer(text):
        count += 1
        offset = text.count("\n", 0, match.start())
        findings.extend(check_svg(match.group(), str(path), offset, budget))
    return findings, count


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("files", nargs="+", help=".svg files, or HTML or Markdown files with inline <svg> elements")
    parser.add_argument("--json", action="store_true", help="print the findings as a JSON list")
    parser.add_argument("--strict", action="store_true", help="exit 1 on warnings too")
    parser.add_argument("--no-budget", action="store_true",
                        help="skip the node and connector budget, for example for a sequence diagram")
    args = parser.parse_args(argv)
    findings, diagrams = [], 0
    for name in args.files:
        if not Path(name).is_file():
            print(f"svg_check: no such file: {name}", file=sys.stderr)
            return 2
        found, count = check_file(name, budget=not args.no_budget)
        findings.extend(found)
        diagrams += count
    errors = sum(f["severity"] == "error" for f in findings)
    warnings = len(findings) - errors
    if args.json:
        print(json.dumps(findings, indent=2))
    else:
        for f in findings:
            print(f"{f['file']}:{f['line']}: {f['severity']} [{f['check']}] {f['message']}{fix_text(f['fix'])}")
        print(f"svg_check: {diagrams} diagram(s), {errors} error(s), {warnings} warning(s)")
    return 1 if errors or (args.strict and warnings) else 0


if __name__ == "__main__":
    sys.exit(main())
