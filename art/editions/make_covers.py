"""Draws the covers of the published tales (4:5, no lettering) from nothing but this file.

Run from the repository root:

    uv run --with pillow --with numpy --with scipy art/editions/make_covers.py [ti-kannot|mila|mila-calebassier|mila-nwel ...]

Writes src/books/<id>/cover/{360,720}.webp. The title is not in the picture: the site sets it over
the cover as text, in the reader's language (`cover` in each book.ts). Provisional art, waiting for
the owner's illustrations: replace the two files of a book and keep their names and ratio.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parents[2]
W, H = 1440, 1800
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)


def rgb(code: str) -> np.ndarray:
    """A "#rrggbb" colour as three floats, 0 to 255."""
    return np.array([int(code[i : i + 2], 16) for i in (1, 3, 5)], np.float32)


def noise(rng: np.random.Generator, sigma: float | tuple[float, float]) -> np.ndarray:
    """Smooth noise over the cover, mean 0 and spread 1."""
    field = gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), sigma, mode="wrap")
    return (field - field.mean()) / field.std()


def cloth(color: str, rng: np.random.Generator, strength: float) -> np.ndarray:
    """Book cloth: crossed threads, uneven, over faint stains."""
    warp = noise(rng, (14, 1.1))
    weft = noise(rng, (1.1, 14))
    weave = 0.55 * warp + 0.55 * weft + 0.35 * noise(rng, 1.0) + 0.5 * noise(rng, 160)
    return rgb(color) * (1 + strength * weave)[..., None]


def spline(points: list[tuple[float, float]], closed: bool = False, steps: int = 24) -> np.ndarray:
    """A Catmull-Rom curve through `points`."""
    p = np.array(points, np.float32)
    p = np.vstack([p[-1], p, p[0], p[1]]) if closed else np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    t = np.linspace(0, 1, steps, endpoint=False)[:, None]
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    curve = np.vstack(out)
    return curve if closed else np.vstack([curve, p[-2]])


class Ink:
    """A coverage layer drawn with a dry brush: strokes of changing width, broken by the paper."""

    def __init__(self, rng: np.random.Generator) -> None:
        """An empty layer."""
        self.rng = rng
        self.image = Image.new("L", (W, H), 0)
        self.draw = ImageDraw.Draw(self.image)

    def stroke(self, points: np.ndarray, width: float, wobble: float = 1.6, tone: int = 255, taper: float = 0.75) -> None:
        """One line, thinner at its ends, a little unsteady."""
        n = len(points)
        drift = gaussian_filter(self.rng.standard_normal((n, 2)), (6, 0), mode="nearest") * wobble * 5
        line = points + drift
        t = np.linspace(0, 1, n)
        widths = width * (1 - taper + taper * np.sin(np.pi * np.clip(t, 0.03, 0.97)) ** 0.5)
        widths *= 1 + 0.18 * gaussian_filter(self.rng.standard_normal(n), 4) * 3
        for (x0, y0), (x1, y1), w in zip(line, line[1:], widths):
            r = max(w, 1) / 2
            self.draw.line((x0, y0, x1, y1), fill=tone, width=max(1, round(w)))
            self.draw.ellipse((x1 - r, y1 - r, x1 + r, y1 + r), fill=tone)

    def hatch(self, shape: np.ndarray, angle: float, gap: float, width: float, tone: int = 255, bend: float = 0, keep: float = 0.9) -> None:
        """Parallel strokes inside a closed shape."""
        mask = Image.new("L", (W, H), 0)
        ImageDraw.Draw(mask).polygon([tuple(p) for p in shape], fill=255)
        layer = Ink(self.rng)
        center = (shape.min(0) + shape.max(0)) / 2
        reach = np.linalg.norm(shape.max(0) - shape.min(0)) / 2
        along = np.array([np.cos(angle), np.sin(angle)])
        across = np.array([-along[1], along[0]])
        for offset in np.arange(-reach, reach, gap):
            if self.rng.random() > keep:
                continue
            a, b = np.sort(self.rng.uniform(-1, 1, 2) * 0.35 + [-0.8, 0.8])
            s = np.linspace(a, b, 30)[:, None]
            at = center + across * (offset + self.rng.normal(0, gap * 0.25))
            layer.stroke(at + along * s * reach + across * bend * (s**2 - 0.4) * reach, width, 1.2, tone)
        self.image.paste(255, mask=Image.fromarray((np.array(layer.image) * (np.array(mask) / 255.0)).astype(np.uint8)))
        self.draw = ImageDraw.Draw(self.image)

    def coverage(self, dryness: float = 0.35) -> np.ndarray:
        """Where the ink is, 0 to 1, worn by the grain of the cloth."""
        grain = noise(self.rng, 1.3)
        ink = np.array(self.image.filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255
        return ink * np.clip(1.05 - dryness * np.clip(grain - 0.15, 0, None), 0, 1)


def lay(base: np.ndarray, color: str, alpha: np.ndarray) -> np.ndarray:
    """`color` over `base`, by coverage."""
    return base + (rgb(color) - base) * alpha[..., None]


def fill(shape: np.ndarray, blur: float = 2) -> np.ndarray:
    """The inside of a closed shape, 0 to 1."""
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).polygon([tuple(p) for p in shape], fill=255)
    return np.array(mask.filter(ImageFilter.GaussianBlur(blur)), np.float32) / 255


def ti_kannot() -> np.ndarray:
    """Ti Kannot, a bananaquit, and Gwo Rako, a crab, face to face at the water's edge: ink on linen."""
    rng = np.random.default_rng(7)
    page = cloth("#ecdfcd", rng, 0.028)

    # ---- The bird, facing left.
    def b(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
        return [(1052 + 122 * x, 1235 + 122 * y) for x, y in points]

    body = spline(b([(-1.52, -1.12), (-1.3, -1.5), (-0.9, -1.68), (-0.45, -1.5), (-0.1, -1.12), (0.5, -0.72), (1.1, -0.22), (1.35, 0.1), (1.0, 0.42), (0.4, 0.82), (-0.3, 0.86), (-0.95, 0.5), (-1.3, -0.1), (-1.36, -0.72)]), True)
    breast = spline(b([(-1.22, -0.5), (-0.75, -0.45), (-0.3, 0.05), (0.35, 0.42), (0.95, 0.38), (0.4, 0.78), (-0.3, 0.82), (-0.92, 0.46), (-1.26, -0.1)]), True)
    throat = spline(b([(-1.45, -1.02), (-1.0, -0.98), (-0.72, -0.62), (-0.85, -0.44), (-1.24, -0.5)]), True)
    cap = spline(b([(-1.5, -1.16), (-1.28, -1.48), (-0.9, -1.65), (-0.45, -1.47), (-0.12, -1.1), (-0.3, -1.0), (-0.72, -1.36), (-1.1, -1.4)]), True)
    mask = spline(b([(-1.5, -1.12), (-1.15, -1.22), (-0.72, -1.15), (-0.25, -0.85), (-0.55, -0.72), (-1.0, -0.96)]), True)
    wing = spline(b([(-0.42, -0.62), (0.05, -0.85), (0.6, -0.55), (1.15, -0.1), (1.72, 0.3), (1.05, 0.3), (0.3, 0.2), (-0.25, -0.12)]), True)
    tail = spline(b([(1.0, -0.12), (1.6, 0.14), (2.2, 0.42), (2.12, 0.62), (1.5, 0.42), (1.0, 0.26)]), True)
    page = lay(page, "#f8f1e2", fill(body) * 0.75)
    page = lay(page, "#efb92f", fill(breast, 9) * np.clip(0.8 + 0.09 * noise(rng, 9), 0, 1))
    page = lay(page, "#a9a39c", fill(throat, 7) * 0.55)

    ink = Ink(rng)
    ink.hatch(cap, 0.55, 7, 6)
    ink.hatch(cap, 0.75, 9, 6)
    ink.hatch(mask, 0.3, 7, 6.5)
    ink.hatch(mask, 0.5, 9, 5)
    for angle, gap in ((0.52, 9), (0.66, 13), (0.4, 17)):
        ink.hatch(wing, angle, gap, 6)
    ink.hatch(tail, 0.42, 8, 6)
    ink.hatch(breast, 0.9, 30, 3, bend=0.12, keep=0.7)
    ink.stroke(body, 5.5)
    ink.stroke(wing, 6)
    ink.stroke(tail, 5)
    for k in range(5):
        ink.stroke(spline(b([(-0.1 + 0.18 * k, -0.42 + 0.08 * k), (0.5 + 0.17 * k, -0.12 + 0.07 * k), (1.1 + 0.12 * k, 0.12 + 0.05 * k)])), 5)
    # The slender bill, curved down.
    ink.stroke(spline(b([(-1.48, -1.16), (-1.85, -1.14), (-2.14, -0.98), (-2.3, -0.76)])), 11)
    ink.stroke(spline(b([(-1.46, -1.02), (-1.82, -1.03), (-2.1, -0.92), (-2.3, -0.76)])), 7)
    for foot in (-0.32, 0.18):
        ink.stroke(spline(b([(foot, 0.82), (foot - 0.06, 1.2), (foot + 0.08, 1.4), (foot - 0.02, 1.78)])), 10, 1)
        for toe in (-0.34, -0.2, 0.24):
            ink.stroke(spline(b([(foot - 0.02, 1.78), (foot + toe * 0.6, 1.83), (foot + toe, 1.86)])), 7, 0.8)
    page = lay(page, "#2b2a2f", ink.coverage())
    # White brow, then the eye.
    brow = Ink(rng)
    brow.stroke(spline(b([(-1.42, -1.27), (-1.05, -1.33), (-0.65, -1.24), (-0.22, -0.93)])), 15, 0.8)
    page = lay(page, "#fbf5e8", brow.coverage(0.15))
    ex, ey = b([(-1.1, -1.12)])[0]
    d = np.hypot(XX - ex, YY - ey)
    page = lay(page, "#fbf5e8", np.clip(19 - d, 0, 1))
    page = lay(page, "#141318", np.clip(14.5 - d, 0, 1))
    page = lay(page, "#ffffff", np.clip(4.5 - np.hypot(XX - ex + 5, YY - ey + 5), 0, 1))

    # ---- The crab.
    def c(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
        return [(462 + 112 * x, 1290 + 112 * y) for x, y in points]

    shell = spline(c([(-1.55, -0.12), (-1.2, -0.58), (-0.5, -0.86), (0.4, -0.86), (1.1, -0.6), (1.5, -0.12), (1.12, 0.42), (0.4, 0.66), (-0.5, 0.66), (-1.2, 0.4)]), True)
    legs = [
        [(-1.2, 0.1), (-1.85, -0.28), (-2.3, 0.3), (-2.5, 1.12)],
        [(-1.05, 0.3), (-1.6, 0.16), (-1.95, 0.7), (-2.0, 1.4)],
        [(-0.75, 0.48), (-1.2, 0.56), (-1.42, 0.98), (-1.38, 1.5)],
        [(0.72, 0.5), (1.05, 0.62), (1.2, 1.0), (1.12, 1.5)],
        [(1.0, 0.34), (1.45, 0.3), (1.72, 0.78), (1.72, 1.42)],
    ]
    right_arm = spline(c([(1.2, -0.2), (1.7, -0.42), (2.02, -0.16)]))
    left_arm = spline(c([(-1.3, -0.3), (-1.72, -0.78), (-1.5, -1.12)]))
    big = spline(c([(1.85, -0.26), (2.15, -0.72), (2.62, -0.82), (3.02, -0.42), (3.12, 0.12), (2.86, -0.1), (2.62, -0.2), (2.68, 0.06), (2.82, 0.42), (2.4, 0.26), (2.0, 0.06)]), True)
    small = spline(c([(-1.68, -1.02), (-1.86, -1.45), (-1.6, -1.86), (-1.18, -1.98), (-1.36, -1.7), (-1.4, -1.5), (-1.2, -1.58), (-0.98, -1.74), (-1.06, -1.32), (-1.32, -1.02)]), True)
    under = Ink(rng)
    for leg in legs:
        under.stroke(spline(c(leg)), 25, 1, taper=0.6)
    under.stroke(right_arm, 38, 1, taper=0.3)
    under.stroke(left_arm, 32, 1, taper=0.3)
    for x in (-0.42, 0.42):
        under.stroke(spline(c([(x, -0.75), (x * 1.12, -1.1), (x * 1.3, -1.36)])), 13, 0.6, taper=0.2)
    page = lay(page, "#cf4a2c", under.coverage(0.2) * 0.95)
    for shape in (shell, big, small):
        page = lay(page, "#cf4a2c", fill(shape, 3) * np.clip(0.93 + 0.05 * noise(rng, 5), 0, 1))
    glow = np.exp(-(((XX - 430) / 120) ** 2 + ((YY - 1228) / 34) ** 2))
    page = lay(page, "#ee8a5c", glow * 0.6 * fill(shell))
    red = Ink(rng)
    red.hatch(shell, 0.1, 15, 5, bend=-0.28)
    red.hatch(shell, 0.9, 27, 4, bend=0.2, keep=0.7)
    red.hatch(big, 0.9, 14, 5)
    red.hatch(small, 1.2, 13, 5)
    for shape in (shell, big, small):
        red.stroke(shape, 7)
    for leg in legs:
        line = spline(c(leg))
        red.stroke(line + [8, 5], 5)
        red.stroke(line - [7, 3], 4)
    red.stroke(spline(c([(-0.62, 0.3), (-0.2, 0.42), (0.2, 0.42), (0.62, 0.26)])), 6)
    for x, y in ((-0.7, -0.38), (-0.3, -0.52), (0.18, -0.5), (0.68, -0.36)):
        red.stroke(spline(c([(x - 0.07, y), (x + 0.02, y + 0.05), (x + 0.08, y)])), 9, 0.4)
    page = lay(page, "#8d2415", red.coverage(0.3))
    for x in (-0.55, 0.55):
        ex, ey = c([(x, -1.46)])[0]
        d = np.hypot(XX - ex, (YY - ey) * 0.88)
        page = lay(page, "#2a1512", np.clip(27 - d, 0, 1))
        page = lay(page, "#fbf5e8", np.clip(22 - d, 0, 1))
        page = lay(page, "#1b1113", np.clip(12.5 - np.hypot(XX - ex - 7, YY - ey - 1), 0, 1))

    # ---- The water's edge and what it mirrors.
    water = Ink(rng)
    for y, x0, x1, w in ((1462, 60, 1400, 5), (1474, 560, 1330, 4), (1452, 700, 1420, 3.5)):
        xs = np.linspace(x0, x1, 80)
        water.stroke(np.stack([xs, y + 5 * np.sin(xs / 90) + 3 * np.sin(xs / 37)], 1), w, 1.4)
    for _ in range(46):
        y = rng.uniform(1492, 1716)
        half = rng.uniform(40, 190) * (0.5 + (y - 1470) / 330)
        x = rng.uniform(150, 1340)
        xs = np.linspace(max(70, x - half), min(1410, x + half), 40)
        water.stroke(np.stack([xs, y + 6 * np.sin(xs / 60 + y) + 4 * np.sin(xs / 23)], 1), rng.uniform(2.5, 5), 1.5)
    for k in range(26):
        y = 1486 + k * 7
        x = 1035 + rng.normal(0, 26)
        half = rng.uniform(24, 92) * (1 - k / 34)
        xs = np.linspace(x - half, x + half, 24)
        water.stroke(np.stack([xs, y + 3 * np.sin(xs / 16)], 1), rng.uniform(4, 8), 1)
    page = lay(page, "#4a4a50", water.coverage(0.6) * 0.62)
    mirror = Ink(rng)
    for k in range(34):
        y = 1488 + k * 5.4
        x = 462 + rng.normal(0, 40)
        half = rng.uniform(60, 215) * (1 - k / 44)
        xs = np.linspace(x - half, x + half, 30)
        mirror.stroke(np.stack([xs, y + 4 * np.sin(xs / 19)], 1), rng.uniform(5, 10), 1)
    return lay(page, "#c4472c", mirror.coverage(0.6) * 0.6)


def even(points: list[tuple[float, float]], count: int) -> np.ndarray:
    """`count` points at equal distances along the curve through `points`."""
    line = spline(points)
    way = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
    at = np.linspace(0, way[-1], count)
    return np.stack([np.interp(at, way, line[:, 0]), np.interp(at, way, line[:, 1])], 1)


def patch(left: np.ndarray, right: np.ndarray, top: np.ndarray, bottom: np.ndarray) -> np.ndarray:
    """The surface stretched between four edges (Coons): [across, down, xy]."""
    u = np.linspace(0, 1, len(top))[:, None, None]
    v = np.linspace(0, 1, len(left))[None, :, None]
    sides = (1 - u) * left[None] + u * right[None]
    ends = (1 - v) * top[:, None] + v * bottom[:, None]
    corners = (1 - u) * ((1 - v) * top[0] + v * bottom[0]) + u * ((1 - v) * top[-1] + v * bottom[-1])
    return sides + ends - corners


def engrave(ink: Ink, lines: np.ndarray, shade: np.ndarray, widest: float) -> None:
    """One engraved line per row of `lines`, swelling with the shade, lifted where it is light."""
    for line, dark in zip(lines, shade):
        drift = gaussian_filter(ink.rng.standard_normal(len(line)), 9) * 1.2
        for i in range(len(line) - 1):
            w = widest * dark[i] + drift[i]
            if w > 0.9:
                ink.draw.line((*line[i], *line[i + 1]), fill=255, width=max(1, round(w)))


def conch(page: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """A queen conch, engraved: spire to the left, its flared lip open to the right."""
    n = 150

    def at(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
        return [((x - 562) * 3.62 - 25, (y - 228) * 3.62 - 62) for x, y in points]

    # Edges between the whorls, each from the shell's back to its belly, then the outline between them.
    edges = [
        [(622, 611), (624, 613), (626, 616)],
        [(641, 583), (651, 598), (650, 617)],
        [(664, 541), (684, 576), (681, 614)],
        [(698, 492), (729, 552), (716, 611)],
        [(894, 446), (826, 494), (770, 566), (730, 640)],
    ]
    backs = [
        [(622, 611), (629, 594), (634, 582), (641, 583)],
        [(641, 583), (646, 560), (655, 540), (664, 541)],
        [(664, 541), (669, 512), (682, 489), (698, 492)],
        [(698, 492), (704, 466), (722, 450), (742, 462), (762, 448), (784, 461), (806, 450), (828, 460), (852, 450), (872, 454), (894, 446)],
    ]
    bellies = [
        [(626, 616), (638, 620), (650, 617)],
        [(650, 617), (666, 620), (681, 614)],
        [(681, 614), (699, 618), (716, 611)],
        [(716, 611), (720, 624), (730, 640)],
    ]
    rim = [(894, 446), (924, 436), (931, 462), (917, 524), (893, 582), (858, 612), (806, 616), (762, 630), (730, 640)]
    base = np.zeros((H, W), np.float32)
    ink = Ink(rng)
    v = np.linspace(0, 1, n)[None, :]
    faces = [
        patch(even(at(edges[k]), n), even(at(edges[k + 1]), n), even(at(backs[k]), n), even(at(bellies[k]), n))
        for k in range(4)
    ]
    # The opening: from the shell's axis to the rim of the lip.
    axis, lip = even(at(edges[4]), n), even(at(rim), n)
    bow = 0.12 * np.sin(np.linspace(0, np.pi, n))[:, None, None] * np.array([0.5, 1.0]) * 190 * np.sin(np.pi * v)[..., None]
    t = np.linspace(0, 1, n)[:, None, None]
    opening = axis[None] * (1 - t) + lip[None] * t + bow

    def outline(face: np.ndarray) -> np.ndarray:
        return np.vstack([face[:, 0], face[-1], face[::-1, -1], face[0][::-1]])

    for face in [*faces, opening]:
        base = np.maximum(base, fill(outline(face), 1.2))
    u = np.linspace(0, 1, n)[:, None]
    for k, face in enumerate(faces):
        count = (7, 11, 15, 40)[k]
        rows = np.linspace(2, n - 1, count).astype(int)
        # Round: dark towards the belly and in the groove beside the next whorl, light on the back.
        knobs = np.cos(u * np.pi * (2 if k < 3 else 9)) * np.exp(-((v / 0.3) ** 2))
        shade = 0.16 + 0.95 * v**1.5 + 0.7 * np.exp(-((u / 0.16) ** 2)) + 0.42 * np.exp(-(((1 - u) / 0.07) ** 2)) + 0.3 * knobs
        shade = np.clip(shade - 0.55 * np.exp(-(((v - 0.33) / 0.17) ** 2)), 0, 1.15)
        engrave(ink, face[rows], shade[rows], (6, 7, 8, 8.5)[k])
        if k:
            cols = np.linspace(8, n - 3, 13 + 5 * k).astype(int)
            engrave(ink, face.swapaxes(0, 1)[cols], np.clip(shade.T[cols] - 0.72, 0, 1), 8)
        for edge in (face[0], face[:, 0], face[:, -1]):
            ink.stroke(edge, 5, 0.3, taper=0.2)
    cols = np.linspace(2, n - 3, 62).astype(int)
    depth = np.clip(1.25 * np.exp(-((u / 0.42) ** 2)) + 0.2 * np.exp(-(((u - 0.72) / 0.1) ** 2)) - 0.12, 0, 1.2) * np.ones_like(v)
    engrave(ink, opening.swapaxes(0, 1)[cols], depth.T[cols], 11)
    engrave(ink, opening[4:52:5], np.clip(depth[4:52:5] - 0.3, 0, 1), 6)
    ink.stroke(axis, 8, 0.3, taper=0.3)
    ink.stroke(opening[int(n * 0.9)], 3.5, 0.6, taper=0.8)
    ink.stroke(lip, 5, 0.4, taper=0.2)
    halo = np.clip(gaussian_filter(base, 15) * 0.85, 0, 1) * (1 - base)
    page = lay(page, "#0f2c4d", halo)
    page = lay(page, "#f3e8d3", base * np.clip(0.985 + 0.02 * noise(rng, 2), 0, 1))
    return lay(page, "#183a5e", ink.coverage(0.12) * base)


def mila() -> np.ndarray:
    """The conch that lost its song, on a sea of engraved lines: ivory on deep blue cloth."""
    rng = np.random.default_rng(3)
    sea = "#143a63"
    page = cloth(sea, rng, 0.05)
    ivory = "#f1e6d0"

    def swell(page: np.ndarray, top: np.ndarray, bottom: np.ndarray, count: int, width: float) -> np.ndarray:
        """One wave: its own blue, then `count` lines passing from its crest to its foot."""
        xs = np.arange(W, dtype=np.float32)
        inside = np.clip(YY - top[None, :], 0, 1) * np.clip(bottom[None, :] - YY, 0, 1)
        page = page + (cloth(sea, rng, 0.05) - page) * inside[..., None]
        ink = Ink(rng)
        for k in range(count):
            t = k / (count - 1)
            y = top + (bottom - top) * t**1.12
            y = y + 5 * np.sin(xs / 83 + k * 0.7) * np.sin(np.pi * t)
            step = np.stack([xs, y], 1)[::9]
            ink.stroke(step, width * (1.5 if k == 0 else 1), 0.25, taper=0.1)
        return lay(page, ivory, ink.coverage(0.22) * inside.clip(0.0, 1) ** 0.5 * 0.92)

    xs = np.arange(W, dtype=np.float32)

    def curve(points: list[tuple[float, float]]) -> np.ndarray:
        line = spline(points, steps=60)
        return np.interp(xs, line[:, 0], line[:, 1])

    far = curve([(-80, 930), (120, 800), (330, 760), (560, 850), (800, 960), (1060, 930), (1300, 820), (1520, 850)])
    page = swell(page, far, curve([(-80, 1180), (300, 1010), (700, 1150), (1100, 1090), (1520, 1060)]), 15, 3.6)
    mid = curve([(-80, 1120), (160, 1030), (380, 1050), (620, 1170), (900, 1220), (1180, 1090), (1520, 980)])
    page = swell(page, mid, curve([(-80, 1480), (400, 1330), (900, 1450), (1520, 1330)]), 19, 3.6)

    page = conch(page, rng)

    near = curve([(-80, 1300), (130, 1260), (380, 1330), (640, 1450), (880, 1440), (1100, 1330), (1290, 1270), (1520, 1330)])
    page = swell(page, near, curve([(-80, 1690), (350, 1600), (800, 1690), (1520, 1560)]), 25, 3.7)
    front = curve([(-80, 1640), (200, 1500), (470, 1490), (760, 1600), (1080, 1610), (1330, 1500), (1520, 1450)])
    return swell(page, front, curve([(-80, 2000), (500, 1900), (1520, 1900)]), 26, 3.9)


Passes = tuple[tuple[int, float, float, float, tuple[int, ...]], ...]


def brushed(base: np.ndarray, flow: np.ndarray, zone: np.ndarray, passes: Passes, rng: np.random.Generator) -> np.ndarray:
    """`base` painted over in strokes that follow `flow` and stay inside their own `zone`."""
    canvas = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))
    source = np.array(canvas.filter(ImageFilter.GaussianBlur(3)), np.float32)
    draw = ImageDraw.Draw(canvas)
    for count, length, width, change, zones in passes:
        placed = 0
        while placed < count:
            x, y = rng.uniform(0, W), rng.uniform(0, H)
            here = zone[int(y), int(x)]
            if here not in zones:
                if rng.random() < 0.004:
                    placed += 1
                continue
            placed += 1
            color = source[int(y), int(x)] + rng.normal(0, change) + rng.normal(0, change * 0.3, 3)
            path = [(x, y)]
            size = length * rng.uniform(0.5, 1.2)
            for _ in range(7):
                a = flow[min(H - 1, max(0, int(y))), min(W - 1, max(0, int(x)))]
                x, y = x + np.cos(a) * size / 7, y + np.sin(a) * size / 7
                if not (0 <= x < W and 0 <= y < H) or zone[int(y), int(x)] != here:
                    break
                path.append((x, y))
            if len(path) < 3:
                continue
            # A flat brush: a few hairs side by side, each its own shade.
            a = np.arctan2(path[-1][1] - path[0][1], path[-1][0] - path[0][0]) + np.pi / 2
            hairs = max(2, round(width / 4))
            for h in range(hairs):
                off = (h / (hairs - 1) - 0.5) * width * rng.uniform(0.8, 1)
                tint = tuple(int(v) for v in np.clip(color + rng.normal(0, 3.5), 0, 255))
                draw.line([(px + np.cos(a) * off, py + np.sin(a) * off) for px, py in path], fill=tint, width=5, joint="curve")
    page = np.array(canvas.filter(ImageFilter.GaussianBlur(0.7)), np.float32)
    return page * (1 + 0.012 * noise(rng, (1.1, 10)) + 0.012 * noise(rng, (10, 1.1)))[..., None]


def calebassier() -> np.ndarray:
    """Calabashes on the old trunk, against the green of the garden: broad brush strokes."""
    rng = np.random.default_rng(5)
    base = rgb("#aebd8e") * (1 + 0.045 * noise(rng, 170) + 0.02 * (YY / H - 0.5))[..., None]
    flow = -0.55 + 0.35 * noise(rng, 130)
    zone = np.zeros((H, W), np.int8)

    def limb(points: list[tuple[float, float]], widths: list[float]) -> None:
        """A trunk or a branch: lit from the left, its bark running along it."""
        nonlocal base
        line = spline(points, steps=40)
        size = np.interp(np.linspace(0, 1, len(line)), np.linspace(0, 1, len(widths)), widths)
        near = np.full((H, W), np.inf, np.float32)
        side = np.zeros((H, W), np.float32)
        angle = np.zeros((H, W), np.float32)
        for i in range(len(line) - 1):
            (x, y), step = line[i], line[i + 1] - line[i]
            length = np.hypot(*step) + 1e-6
            ux, uy = step / length
            along = np.clip((XX - x) * ux + (YY - y) * uy, 0, length)
            off = np.hypot(XX - x - ux * along, YY - y - uy * along) / size[i]
            closer = off < near
            near[closer] = off[closer]
            side[closer] = (((XX - x) * -uy + (YY - y) * ux) / size[i])[closer]
            angle[closer] = np.arctan2(uy, ux)
        edge = 1 + 0.06 * noise(rng, 22)
        inside = near < edge
        across = np.clip(side, -1, 1)
        light = np.clip(0.62 - 0.62 * across, 0, 1)
        bark = 0.5 * np.sin(across * 9 + 2.2 * noise(rng, 45)) + 0.5 * noise(rng, 16)
        tone = np.clip(light + 0.2 * bark, 0, 1)[..., None]
        color = rgb("#4b3021") + (rgb("#a67f59") - rgb("#4b3021")) * np.clip(tone * 1.7, 0, 1)
        color = color + (rgb("#dcc4a0") - color) * np.clip(tone * 2.2 - 1.25, 0, 1)
        base[inside] = color[inside]
        flow[inside] = angle[inside]
        zone[inside] = 1

    limb([(1330, 520), (1385, 330), (1500, 150)], [70, 60, 52])
    limb([(1290, 560), (1190, 330), (1050, 130), (960, -60)], [84, 66, 54, 44])
    limb([(640, 1900), (850, 1560), (1040, 1230), (1190, 880), (1280, 600), (1400, 420)], [215, 178, 150, 128, 112, 70])

    def gourd(x: float, y: float, r: float) -> None:
        """One calabash, its short stem and its green cap."""
        nonlocal base
        dx, dy = (XX - x) / r, (YY - y) / (r * 1.03)
        d = np.hypot(dx, dy)
        shadow = np.exp(-((np.hypot((XX - x - r * 0.3) / r, (YY - y - r * 0.32) / r) / 0.98) ** 6))
        base = base * (1 - 0.42 * shadow * (d >= 1))[..., None]
        inside = d < 1
        nz = np.sqrt(np.clip(1 - d**2, 0, 1))
        lit = np.clip(-0.52 * dx - 0.55 * dy + 0.65 * nz, 0, 1)
        color = rgb("#9c6417") + (rgb("#e8b23f") - rgb("#9c6417")) * np.clip(lit * 1.75, 0, 1)[..., None]
        color = color + (rgb("#fbe08c") - color) * np.clip(lit * 2.6 - 1.75, 0, 1)[..., None]
        base[inside] = color[inside]
        flow[inside] = np.arctan2(dy, dx)[inside] + np.pi / 2
        zone[inside] = 2
        cap = (np.hypot((XX - x) / (r * 0.3), (YY - y + r * 0.94) / (r * 0.15))) < 1 + 0.25 * np.sin(np.arctan2(YY - y + r, XX - x) * 5)
        base[cap] = rgb("#5f7434")
        zone[cap] = 3

    gourd(1175, 705, 128)
    gourd(845, 975, 146)
    gourd(1130, 1395, 206)

    # (strokes, length, width, colour change, zones): from the broad ground to the last touches.
    passes = ((5200, 150, 26, 5, (0,)), (4200, 90, 17, 15, (1,)), (2600, 74, 17, 9, (2,)), (5200, 58, 9, 20, (1,)), (1500, 48, 9, 11, (2,)), (260, 30, 8, 14, (3,)))
    return brushed(base, flow, zone, passes, rng)


def nwel() -> np.ndarray:
    """The thirteenth chair under the garland, a chacha waiting on its cushion: brush strokes at night."""
    rng = np.random.default_rng(11)
    down = (YY / H)[..., None]
    night = rgb("#23264f") + (rgb("#5b4274") - rgb("#23264f")) * np.clip(down * 1.5, 0, 1)
    base = night * (1 + 0.05 * noise(rng, 150))[..., None]
    flow = 0.12 + 0.3 * noise(rng, 170)
    zone = np.zeros((H, W), np.int8)

    def shape(points: list[tuple[float, float]], dark: str, light: str, angle: float, group: int, lit: np.ndarray) -> None:
        """A closed flat shape, from `dark` to `light` where `lit` goes from 0 to 1."""
        inside = fill(np.array(points, np.float32), 0) > 0.5
        color = rgb(dark) + (rgb(light) - rgb(dark)) * np.clip(lit, 0, 1)[..., None]
        base[inside] = color[inside]
        flow[inside] = angle
        zone[inside] = group

    # ---- The terrace, warm where the light falls.
    pool = np.exp(-(((XX - 760) / 560) ** 2 + ((YY - 1560) / 190) ** 2))
    floor = 1385 + 10 * np.sin(XX / 210)
    ground = YY > floor
    slab = rgb("#4a3a5c") + (rgb("#d99a63") - rgb("#4a3a5c")) * pool[..., None]
    base[ground] = slab[ground]
    flow[ground] = 0.02
    zone[ground] = 1
    for x in (-420, 60, 520, 980, 1440, 1900):
        seam = np.abs(XX - (760 + (x - 760) * (1 + (YY - 1385) / 620))) < 4
        base[seam & ground] *= 0.72
    base[(np.abs(YY - 1545) < 4) & ground] *= 0.75
    shade = np.exp(-((((XX - 850) / 330) ** 2 + ((YY - 1600) / 62) ** 2) ** 2))
    base *= (1 - 0.5 * shade * ground)[..., None]

    # ---- The chair of the terrace, seen from the front: pale metal tubes, a grey mesh stretched on them.
    glow = np.clip(1.15 - (YY - 780) / 900 + 0.1 * noise(rng, 30), 0, 1)

    def tube(points: list[tuple[float, float]], width: float, lit: np.ndarray) -> None:
        """A bent metal tube through `points`: its body, then the light along its left side."""
        line = spline(points)
        way = np.gradient(line, axis=0)
        way /= np.hypot(*way.T)[:, None]
        side = np.stack([-way[:, 1], way[:, 0]], 1)
        side *= np.where(side[:, :1] + side[:, 1:] > 0, -1, 1)
        for middle, half, dark, light in ((0, 0.5, "#575063", "#c9b7a2"), (0.17, 0.2, "#8d8590", "#fff0d6")):
            edge = line + side * width * middle
            for k in range(0, len(line) - 1, 6):
                part = slice(k, min(k + 8, len(line)))
                run = way[part].mean(0)
                outline = np.vstack([edge[part] + side[part] * width * half, (edge[part] - side[part] * width * half)[::-1]])
                shape([tuple(p) for p in outline], dark, light, float(np.arctan2(run[1], run[0])), 2, lit)

    for side in (-1, 1):
        tube([(785 + side * 212, 1250), (785 + side * 222, 1370), (785 + side * 246, 1500)], 30, glow * 0.7)
    mesh = 0.72 * glow + 0.16 * np.sin(XX / 9) * np.sin(YY / 9) - 0.22 * np.exp(-(((XX - 785) / 150) ** 2))
    shape([(562, 806), (785, 818), (1008, 806), (990, 1262), (580, 1262)], "#3f4158", "#b9b4ae", 1.57, 5, mesh)
    for side in (-1, 1):
        tube([(785 + side * 226, 786), (785 + side * 220, 1000), (785 + side * 208, 1268)], 32, glow + 0.1)
    shape([(566, 1262), (1004, 1262), (1092, 1366), (478, 1366)], "#3f4158", "#a9a4a0", 0.02, 5, 0.8 * glow)
    tube([(462, 1392), (785, 1396), (1108, 1392)], 32, glow + 0.1)
    for side in (-1, 1):
        # The arm comes forward from the back, turns down, and is the front leg.
        tube(
            [
                (785 + side * 222, 1030),
                (785 + side * 280, 1050),
                (785 + side * 326, 1078),
                (785 + side * 343, 1122),
                (785 + side * 342, 1300),
                (785 + side * 336, 1480),
                (785 + side * 330, 1672),
            ],
            36,
            glow + 0.2,
        )
    cushion = spline([(500, 1318), (560, 1248), (780, 1226), (1010, 1248), (1070, 1318), (1000, 1366), (780, 1378), (560, 1366)], True)
    shape([tuple(p) for p in cushion], "#a5392f", "#f08a68", 0.05, 3, 1.1 - (YY - 1226) / 150 + 0.08 * noise(rng, 20))

    # ---- The chacha: handle, then gourd.
    shape([(872, 1236), (900, 1206), (1046, 1306), (1026, 1340)], "#5a2f1d", "#a8653a", 0.62, 4, 1.2 - (YY - 1200) / 130)
    x, y, r = 770, 1132, 136
    dx, dy = (XX - x) / r, (YY - y) / r
    inside = np.hypot(dx, dy) < 1
    nz = np.sqrt(np.clip(1 - dx**2 - dy**2, 0, 1))
    lit = np.clip(-0.42 * dx - 0.62 * dy + 0.65 * nz, 0, 1)
    gourd = rgb("#8a5216") + (rgb("#e5ab3c") - rgb("#8a5216")) * np.clip(lit * 1.7, 0, 1)[..., None]
    gourd = gourd + (rgb("#fbe08c") - gourd) * np.clip(lit * 2.6 - 1.75, 0, 1)[..., None]
    base[inside] = gourd[inside]
    flow[inside] = np.arctan2(dy, dx)[inside] + np.pi / 2
    zone[inside] = 4

    passes = ((5600, 150, 26, 5, (0,)), (3000, 130, 20, 6, (1,)), (2600, 90, 13, 9, (2,)), (900, 70, 13, 8, (3,)), (1500, 56, 11, 8, (4,)), (2200, 46, 7, 13, (2, 3)))
    page = brushed(base, flow, zone, passes, rng)

    # ---- The crooked star cut in the gourd.
    star = Ink(rng)
    tips = [(x - 8 + s * np.cos(a), y - 4 + s * np.sin(a)) for a, s in zip(np.radians([-98, -22, 58, 124, 196]), (84, 70, 82, 72, 76))]
    for k in range(5):
        a, b = np.array(tips[k * 2 % 5]), np.array(tips[(k + 1) * 2 % 5])
        star.stroke(a + (b - a) * np.linspace(0, 1, 24)[:, None], 11, 0.5, taper=0.3)
    page = lay(page, "#fff1cf", star.coverage(0.2))

    # ---- The garland and the three grains of light.
    def light(page: np.ndarray, x: float, y: float, r: float, halo: float) -> np.ndarray:
        """One warm light: its halo on the night, then its bright body."""
        d = np.hypot(XX - x, YY - y)
        page = page + (rgb("#ffc25e") - page) * (0.62 * np.exp(-((d / halo) ** 1.3)))[..., None]
        page = lay(page, "#ffdf8e", np.clip(r - d, 0, 1))
        return lay(page, "#fffbe6", np.clip(r * 0.62 - d, 0, 1))

    wires = [
        spline([(-60, 640), (300, 742), (760, 760), (1180, 690), (1500, 560)], steps=60),
        spline([(-60, 560), (420, 655), (900, 640), (1500, 470)], steps=60),
    ]
    wire = Ink(rng)
    for line in wires:
        wire.stroke(line, 5, 0.3, taper=0)
    page = lay(page, "#171732", wire.coverage(0.1))
    for line, count in zip(wires, (10, 8)):
        for at in np.linspace(12, len(line) - 13, count):
            bx, by = line[int(at)]
            page = light(page, bx, by + 17, 17, 46)
    for bx, by, r in ((1180, 1010, 15), (1262, 1118, 11), (1150, 1172, 9)):
        page = light(page, bx, by, r, 60)
    return page


COVERS = {"ti-kannot": ti_kannot, "mila": mila, "mila-calebassier": calebassier, "mila-nwel": nwel}


def main() -> None:
    """Draws the covers asked for, or all of them."""
    for name in sys.argv[1:] or COVERS:
        picture = Image.fromarray(np.clip(COVERS[name](), 0, 255).astype(np.uint8))
        folder = ROOT / "src/books" / name / "cover"
        folder.mkdir(parents=True, exist_ok=True)
        for width in (360, 720):
            small = picture.resize((width, width * 5 // 4), Image.LANCZOS)
            small.save(folder / f"{width}.webp", quality=80, method=6)
        print(name, [(folder / f"{w}.webp").stat().st_size for w in (360, 720)])


if __name__ == "__main__":
    main()
