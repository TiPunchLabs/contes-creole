"""Draws the house's emblem: an open book whose fold grows into the trunk and branches of a tree.

Run from the repository root:

    python3 art/editions/make_emblem.py

Writes public/brand/embleme.svg (ink) and embleme-clair.svg (paper, for the ink header and footer):
one colour each, a few kilobytes, legible at the size of a header.
"""

import math
from pathlib import Path

BRAND = Path(__file__).resolve().parents[2] / "public/brand"
INK = "#17432f"
PAPER = "#fffef6"

strokes: dict[float, list[str]] = {}
leaves: list[str] = []


def leaf(x: float, y: float, angle: float, size: float) -> None:
    """A full, rounded leaf growing from (x, y)."""
    dx, dy = math.cos(angle) * size, math.sin(angle) * size
    nx, ny = -dy * 0.52, dx * 0.52
    mx, my = x + dx * 0.55, y + dy * 0.55
    leaves.append(
        f"M{x:.1f} {y:.1f}Q{mx + nx:.1f} {my + ny:.1f} {x + dx:.1f} {y + dy:.1f}"
        f"Q{mx - nx:.1f} {my - ny:.1f} {x:.1f} {y:.1f}"
    )


def branch(
    start: tuple[float, float], end: tuple[float, float], bow: float, width: float, pairs: int, fork: float = 0
) -> tuple[float, float]:
    """A bowed branch, leaves in pairs along it and one at its tip; returns the point its fork leaves from."""
    (x0, y0), (x1, y1) = start, end
    cx, cy = (x0 + x1) / 2 - (y1 - y0) * bow, (y0 + y1) / 2 + (x1 - x0) * bow
    strokes.setdefault(width, []).append(f"M{x0:.1f} {y0:.1f}Q{cx:.1f} {cy:.1f} {x1:.1f} {y1:.1f}")

    def at(t: float) -> tuple[float, float, float]:
        """The point of the branch at `t`, and its direction."""
        u = 1 - t
        x = u * u * x0 + 2 * u * t * cx + t * t * x1
        y = u * u * y0 + 2 * u * t * cy + t * t * y1
        return x, y, math.atan2(u * (cy - y0) + t * (y1 - cy), u * (cx - x0) + t * (x1 - cx))

    for k in range(pairs):
        x, y, angle = at(1 - (k + 0.55) * 0.3)
        leaf(x, y, angle - 0.95, 4.9)
        leaf(x, y, angle + 0.95, 4.9)
    x, y, angle = at(1)
    leaf(x, y, angle, 5.2)
    return at(fork)[:2]


# The crown: boughs fanning out of the trunk to a dome wider than it is high, each with a fork.
for side in (-1, 1):

    def p(dx: float, y: float) -> tuple[float, float]:
        """A point given by its distance to the trunk's axis."""
        return 56 + side * dx, y

    low = branch(p(0.6, 44), p(29, 37.5), side * 0.2, 1.1, 2, fork=0.4)
    branch(low, p(18.5, 45.5), side * 0.05, 0.8, 0)
    wide = branch(p(0.6, 42), p(27.5, 25), side * 0.17, 1.3, 2, fork=0.45)
    branch(wide, p(31, 31), side * 0.1, 0.8, 1)
    high = branch(p(0.4, 39), p(19.5, 13.5), side * 0.13, 1.3, 2, fork=0.42)
    branch(high, p(25, 18.5), side * 0.1, 0.8, 1)
    top = branch(p(0.2, 35), p(8.5, 7.5), side * 0.1, 1.2, 2, fork=0.4)
    branch(top, p(14.5, 9), side * 0.08, 0.8, 1)
branch((56, 42), (56, 6), 0, 1.2, 3)

trunk = "M50.2 60.5C53.2 57.4 54 52 54.2 36L56 30L57.8 36C58 52 58.8 57.4 61.8 60.5L56 63.8Z"


def pages(side: int) -> str:
    """One half of the open book: three leaves of paper sweeping out from the fold, and the board."""

    def x(value: float) -> float:
        return round(56 + side * value, 1)

    lines = [
        f"M{x(3)} {61 + k * 2.9:.1f}C{x(12)} {54.5 + k * 3.3:.1f} {x(30)} {53.4 + k * 3.9:.1f} {x(44 + k * 2.6)} {59.2 + k * 3.4:.1f}"
        for k in range(3)
    ]
    return "".join(lines)


boughs = "".join(
    f'<path stroke-width="{width}" d="{"".join(paths)}"/>' for width, paths in sorted(strokes.items(), reverse=True)
)
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 72" fill="none" stroke="{INK}" stroke-linecap="round">'
    f"{boughs}"
    f'<path stroke-width="1.6" d="{pages(-1)}{pages(1)}"/>'
    f'<path fill="{INK}" stroke="none" d="{trunk}{"".join(leaves)}"/>'
    f'<path fill="{INK}" stroke="none" d="M2 69.8C24 63.4 44 64.6 56 70.4C68 64.6 88 63.4 110 69.8C88 66.6 68 67.6 56 72C44 67.6 24 66.6 2 69.8Z"/>'
    "</svg>\n"
)
for name, colour in (("embleme.svg", INK), ("embleme-clair.svg", PAPER)):
    (BRAND / name).write_text(svg.replace(INK, colour))
    print(BRAND / name, len(svg), "bytes")
