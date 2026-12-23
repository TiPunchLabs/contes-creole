"""Plants painted leaf by leaf, for the cut-outs of « Mila et le calebassier magique » (numpy).

`wc.Sheet` glazes transparent washes: good for skies and walls, but overlapping leaves melt into one
blotch. A `Cutout` lays each leaf over the ones behind it, as a painter does from the dark of a bush
to its lit rim: every blade has its midrib, side veins, a lit and a shaded half, pigment pooled at
its edge and the paper's grain. Seeded like the rest: the same script paints the same plant.
"""

from __future__ import annotations

import math

import numpy as np
from PIL import Image

import wc

Colour = tuple[float, float, float] | np.ndarray
Ramp = tuple[str, ...]

# Value ramps, shade to light: a leaf's place in the light picks its colour along one of them.
CALABASH: Ramp = ("#20463f", "#3a6a48", "#6c934a", "#a5bb57", "#d6d884")
BUSH: Ramp = ("#24504a", "#3f7352", "#6b9459", "#9dba6b", "#cfd88f")
BANANA: Ramp = ("#1f4a47", "#37704f", "#659a52", "#a3c063", "#dbdf96")
JADE: Ramp = ("#1b3c46", "#2a5b55", "#44805f", "#76a56c", "#b4cb8a")
SAGE: Ramp = ("#38605a", "#57806a", "#82a27a", "#adc191", "#d9dfb4")
CROTON: Ramp = ("#4b2f3f", "#8a4a3d", "#c07a43", "#d9ac55", "#efdb8d")
RED: Ramp = ("#7c2a3a", "#b53b41", "#d9574c", "#ec8064", "#f7b48c")
CORAL: Ramp = ("#a23f50", "#cf5a60", "#e47f78", "#f0a596", "#fad0be")
STRAW: Ramp = ("#5d4a3a", "#8a6d4c", "#b08f62", "#cfb283", "#e6d2a6")


def ramp(colours: Ramp, value: np.ndarray | float) -> np.ndarray:
    """Colour of a ramp at `value` (0 shade, 1 light)."""
    stops = np.stack([wc.hex_rgb(c) for c in colours])
    x = np.clip(np.asarray(value, dtype=np.float32), 0, 1) * (len(colours) - 1)
    i = np.minimum(x.astype(np.int32), len(colours) - 2)
    f = (x - i)[..., None]
    return stops[i] * (1 - f) + stops[i + 1] * f


class Cutout:
    """An RGBA picture built from back to front; with `wrap` it repeats without a seam in x."""

    def __init__(self, width: int, height: int, seed: int, wrap: bool = False):
        self.w, self.h, self.wrap = width, height, wrap
        self.rng = np.random.default_rng(seed)
        self.rgb = np.zeros((height, width, 3), dtype=np.float32)
        self.a = np.zeros((height, width), dtype=np.float32)
        noise = np.random.default_rng(seed + 7919)
        self.grain = 0.6 * wc.value_noise(height, width, 2.2, noise, wrap) + 0.4 * wc.fbm(height, width, 9, noise, 3, wrap)
        self.bloom = wc.fbm(height, width, 70, noise, 4, wrap)
        self.leafy = wc.fbm(height, width, 9, noise, 2, wrap)

    def window(self, x0: float, y0: float, x1: float, y1: float):
        """Integer window clipped vertically (and horizontally unless the picture wraps)."""
        ax, bx = int(math.floor(x0)), int(math.ceil(x1)) + 1
        ay, by = max(0, int(math.floor(y0))), min(self.h, int(math.ceil(y1)) + 1)
        if not self.wrap:
            ax, bx = max(0, ax), min(self.w, bx)
        if ax >= bx or ay >= by:
            return None
        yy, xx = np.mgrid[ay:by, ax:bx].astype(np.float32)
        cols = np.arange(ax, bx) % self.w
        return (np.arange(ay, by)[:, None], cols[None, :]), xx, yy

    def lay(self, index, mask: np.ndarray, colour: np.ndarray, opacity: float = 1.0) -> None:
        """Lays an opaque-ish touch of paint over what is there."""
        m = np.clip(mask, 0, 1) * opacity
        c = colour * (1 + (self.grain[index][..., None] - 0.5) * 0.16)
        self.rgb[index] = self.rgb[index] * (1 - m[..., None]) + c * m[..., None]
        self.a[index] = 1 - (1 - self.a[index]) * (1 - m)

    def fill(self, mask: np.ndarray, colour: np.ndarray, opacity: float = 1.0) -> None:
        """Lays paint through a mask the size of the picture."""
        index = (np.arange(self.h)[:, None], np.arange(self.w)[None, :])
        self.lay(index, mask, colour, opacity)

    def _paint_blade(self, index, u, v, half, light: float, colours: Ramp, veins: int, rib: float, lit_side: float, tears, edge: float, opacity: float, slant: float = 0.22) -> None:
        """Shades a blade given its own coordinates: `u` 0..1 along it, `v` −1..1 across, `half` its
        half width in pixels at each place."""
        av = np.abs(v)
        ragged = (self.bloom[index] - 0.5) * 0.12
        inside = np.clip((1 - av + ragged * av) * np.maximum(half, 0.6), 0, 1) * (u > 0) * (u < 1)
        for at, side, depth, gape in tears:
            # A tear follows a side vein from the edge inwards, and opens towards the edge.
            run = np.clip((av - (1 - depth)) / depth, 0, 1) * (v * side > 0)
            line = np.abs(u - slant * av - at)
            inside *= 1 - np.clip((run * gape - line) * 260, 0, 1) * (run > 0)
        if inside.max() <= 0:
            return
        bloom = self.bloom[index] - 0.5
        value = light + lit_side * 0.13 * np.sign(v) * np.clip(av * 6, 0, 1) + bloom * 0.5
        # Each half turns away from the light towards its margin, and is darkest along the rib.
        value = value + 0.07 * (1 - av) - 0.12 * np.exp(-((av / 0.13) ** 2))
        if veins:
            s = (u - slant * av) * veins
            f = np.abs(s - np.floor(s) - 0.5) * 2
            value = value + 0.05 * (f - 0.5)
            value = value + 0.16 * np.clip((f - 0.86) / 0.14, 0, 1) * (1 - av * 0.6)
        colour = ramp(colours, value)
        if rib > 0:
            width = rib * (1.1 - 0.8 * u)
            line = np.clip(width + 0.5 - av * half, 0, 1)
            colour = colour * (1 - 0.7 * line[..., None]) + ramp(colours, light + 0.42) * 0.7 * line[..., None]
        rim = np.clip((av - 0.8) / 0.2, 0, 1) * np.clip(half / 5, 0, 1)
        colour = colour * (1 - edge * rim[..., None])
        self.lay(index, inside, colour, opacity)

    def leaf(self, x: float, y: float, length: float, width: float, angle: float, light: float, colours: Ramp, bend: float = 0.0, tip: float = 0.6, veins: int = 0, rib: float = 1.0, tears=(), edge: float = 0.28, opacity: float = 1.0) -> None:
        """One leaf from its base (x, y); `bend` bows it sideways, `tip` is where it is widest."""
        ca, sa = math.cos(angle), math.sin(angle)
        ex, ey = x + (ca - bend * sa) * length, y + (sa + bend * ca) * length
        pad = width * 0.75 + abs(bend) * length * 0.3 + 3
        win = self.window(min(x, ex) - pad, min(y, ey) - pad, max(x, ex) + pad, max(y, ey) + pad)
        if win is None:
            return
        index, xx, yy = win
        u = ((xx - x) * ca + (yy - y) * sa) / length
        across = -(xx - x) * sa + (yy - y) * ca - bend * length * u * np.abs(u)
        across = across / np.sqrt(1 + (2 * bend * np.clip(u, 0, 1)) ** 2)
        uc = np.clip(u, 1e-4, 1 - 1e-4)
        k = tip / (1 - tip)
        profile = (uc**k) * (1 - uc) / ((tip**k) * (1 - tip))
        half = np.maximum(np.clip(profile, 0, 1) ** 0.8 * width / 2, 0.05)
        # Light falls from the upper left: the half of the blade that faces it is paler.
        lit = 1.0 if (-sa * -0.6 + ca * -0.8) > 0 else -1.0
        self._paint_blade(index, u, across / half, half, light, colours, veins, rib, lit, tears, edge, opacity)

    def frond(self, points, width: float, light: float, colours: Ramp, tip: float = 0.45, veins: int = 22, rib: float = 2.6, tears=(), edge: float = 0.25, blunt: float = 0.65) -> None:
        """A long blade along a freely curved midrib (banana, heliconia): `points` are its spine."""
        pts = np.array(points, dtype=np.float32)
        lengths = np.hypot(*np.diff(pts, axis=0).T)
        along = np.concatenate([[0], np.cumsum(lengths)])
        pad = width * 0.6 + 4
        win = self.window(pts[:, 0].min() - pad, pts[:, 1].min() - pad, pts[:, 0].max() + pad, pts[:, 1].max() + pad)
        if win is None:
            return
        index, xx, yy = win
        best = np.full(xx.shape, 1e9, np.float32)
        u = np.zeros_like(xx)
        d = np.zeros_like(xx)
        for i in range(len(pts) - 1):
            ax, ay = pts[i]
            dx, dy = pts[i + 1] - pts[i]
            raw = ((xx - ax) * dx + (yy - ay) * dy) / max(lengths[i] ** 2, 1e-6)
            t = np.clip(raw, 0, 1)
            dist = np.hypot(xx - ax - t * dx, yy - ay - t * dy)
            near = dist < best
            best = np.where(near, dist, best)
            u = np.where(near, (along[i] + t * lengths[i]) / along[-1], u)
            d = np.where(near, np.sign(-(xx - ax) * dy + (yy - ay) * dx) * dist, d)
        uc = np.clip(u, 1e-4, 1 - 1e-4)
        k = tip / (1 - tip)
        profile = np.clip((uc**k) * (1 - uc) / ((tip**k) * (1 - tip)), 0, 1) ** blunt
        half = np.maximum(profile * width / 2, 0.05)
        slope = pts[-1] - pts[0]
        lit = -1.0 if slope[0] > 0 else 1.0
        self._paint_blade(index, uc, d / half, half, light, colours, veins, rib, lit, tears, edge, 1.0)

    def stroke(self, points, r0: float, r1: float, light: float, colours: Ramp, opacity: float = 1.0) -> None:
        """A stem or twig through `points`, thinning from `r0` to `r1`, lit on its upper left."""
        n = len(points) - 1
        for i in range(n):
            (ax, ay), (bx, by) = points[i], points[i + 1]
            ra, rb = r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n
            pad = max(ra, rb) + 2
            win = self.window(min(ax, bx) - pad, min(ay, by) - pad, max(ax, bx) + pad, max(ay, by) + pad)
            if win is None:
                continue
            index, xx, yy = win
            dx, dy = bx - ax, by - ay
            size = max(math.hypot(dx, dy), 1e-3)
            t = np.clip(((xx - ax) * dx + (yy - ay) * dy) / size**2, 0, 1)
            ox, oy = xx - ax - t * dx, yy - ay - t * dy
            r = ra + (rb - ra) * t
            value = light - 0.3 * (ox * 0.75 + oy * 0.65) / np.maximum(r, 1) + (self.bloom[index] - 0.5) * 0.5
            self.lay(index, np.clip(r - np.hypot(ox, oy) + 0.5, 0, 1), ramp(colours, value), opacity)

    def blob(self, x: float, y: float, rx: float, ry: float, light: float, colours: Ramp, soft: float = 0.35, opacity: float = 1.0, shade: float = 0.3, leafy: float = 0.0) -> None:
        """A rounded mass with a broken edge, paler towards the upper left (far trees, bush hearts)."""
        win = self.window(x - rx * 1.2, y - ry * 1.2, x + rx * 1.2, y + ry * 1.2)
        if win is None:
            return
        index, xx, yy = win
        nx, ny = (xx - x) / rx, (yy - y) / ry
        d = np.hypot(nx, ny) + (self.bloom[index] - 0.5) * 0.55 + (self.grain[index] - 0.5) * 0.12 + (self.leafy[index] - 0.5) * leafy
        value = light - shade * (nx * 0.55 + ny * 0.8) + (self.bloom[index] - 0.5) * 0.4 + (self.leafy[index] - 0.5) * leafy * 1.1
        self.lay(index, np.clip((1 - d) / soft, 0, 1), ramp(colours, value), opacity)

    def image(self) -> Image.Image:
        """The finished cut-out; its colour is bled into the clear margin, so no fringe shows."""
        a = np.clip(self.a, 0, 1)
        out = self.rgb / np.clip(a, 1e-3, None)[..., None]
        bare = a < 0.02
        for radius in (3, 14, 60):
            weight = wc.blur(a, radius, self.wrap)
            spread = np.dstack([wc.blur(self.rgb[..., c], radius, self.wrap) for c in range(3)])
            near = bare & (weight > 0.004)
            out[near] = (spread / np.clip(weight, 1e-5, None)[..., None])[near]
            bare &= ~near
        if bare.any() and not bare.all():
            out[bare] = out[~bare].mean(axis=0)
        full = np.dstack([np.clip(out, 0, 1), a])
        return Image.fromarray((full * 255 + 0.5).astype(np.uint8), "RGBA")


# ------------------------------------------------------------------------------------------ plants


def twig_line(rng: np.random.Generator, x: float, y: float, angle: float, length: float, steps: int, wander: float = 0.18):
    """An irregular line of `steps` segments: its points and headings."""
    pts, heads = [(x, y)], []
    for _ in range(steps):
        angle += rng.normal(0, wander)
        heads.append(angle)
        px, py = pts[-1]
        pts.append((px + math.cos(angle) * length / steps, py + math.sin(angle) * length / steps))
    return pts, heads


def calabash_spray(c: Cutout, lines, size: tuple[float, float], behind: int = 16) -> None:
    """Leaves of the calabash tree (Crescentia cujete): small spoon-shaped leaves, widest near the
    tip, in tufts of three to five at the nodes of a bare twig, with the light between them."""
    rng = c.rng
    edge = size[1] * 1.05
    nodes = [(p, h) for pts, heads in lines for p, h in zip(pts[1:], heads) if edge < p[0] < c.w - edge and p[1] > edge]
    for _ in range(behind):
        (x, y), h = nodes[rng.integers(len(nodes))]
        a = h + rng.choice([-1, 1]) * rng.uniform(0.5, 1.7)
        length = rng.uniform(*size)
        c.leaf(x + rng.normal(0, 8), y + rng.normal(0, 8), length, length * 0.42, a, rng.uniform(0.02, 0.26), CALABASH, rng.uniform(-0.2, 0.2), 0.66, 7, 1.0)
    for pts, _ in lines:
        c.stroke(pts, 7.5 if pts is lines[0][0] else 4.5, 2.0, 0.42, STRAW)
    leaves = []
    for (x, y), h in nodes:
        for k in range(rng.integers(2, 5)):
            side = 1 if k % 2 else -1
            a = h + side * rng.uniform(0.35, 1.45)
            leaves.append((rng.random(), x, y, a, rng.uniform(*size)))
    for depth, x, y, a, length in sorted(leaves):
        # Leaves that reach up and left meet the light; the ones below are in the others' shade.
        light = 0.2 + 0.42 * depth - 0.13 * math.sin(a) - 0.08 * math.cos(a) + rng.normal(0, 0.13)
        c.leaf(x, y, length, length * rng.uniform(0.38, 0.5), a, float(np.clip(light, 0.1, 0.92)), CALABASH, rng.uniform(-0.22, 0.22), 0.67, 7, 1.7)


def bush(c: Cutout, base, centre, radii, count: int, size, slim: float, colours: tuple[Ramp, ...], tip: float = 0.55, droop: float = 0.25, veins: int = 6, heart: float = 0.12) -> None:
    """A round bush: a dark heart, then leaves from the back to the front, paler towards the light."""
    rng = c.rng
    cx, cy = centre
    rx, ry = radii
    for _ in range(26):
        a, r = rng.uniform(0, math.tau), math.sqrt(rng.random()) * 0.5
        c.blob(cx + math.cos(a) * r * rx, cy + math.sin(a) * r * ry, rx * 0.3, ry * 0.3, heart, colours[0], 0.3)
    spots = []
    for _ in range(count):
        a, r = rng.uniform(0, math.tau), math.sqrt(rng.random())
        spots.append((rng.random() * 0.7 + (1 - r) * 0.3, a, r))
    for depth, a, r in sorted(spots):
        x, y = cx + math.cos(a) * r * rx * 0.86, cy + math.sin(a) * r * ry * 0.86
        out = math.atan2(y - base[1], x - base[0]) + rng.normal(0, 0.55)
        length = rng.uniform(*size)
        sun = -(math.cos(a) * 0.55 + math.sin(a) * 0.8) * r
        light = 0.12 + 0.42 * depth + 0.24 * sun + rng.normal(0, 0.08)
        pick = colours[rng.integers(len(colours))] if rng.random() < 0.35 else colours[0]
        bend = droop * (1 if math.cos(out) > 0 else -1) * rng.uniform(0.3, 1.2)
        c.leaf(x, y, length, length * slim * rng.uniform(0.85, 1.15), out, float(np.clip(light, 0.04, 0.95)), pick, bend, tip, veins, 1.4)


def arch(base, angle: float, length: float, fall: float, steps: int = 22):
    """Spine of a long leaf that rises at `angle` and bows over under its weight."""
    pts = [base]
    turn = 1 if math.cos(angle) >= 0 else -1
    for i in range(steps):
        t = (i + 1) / steps
        a = angle + turn * fall * t**1.7
        x, y = pts[-1]
        pts.append((x + math.cos(a) * length / steps, y + math.sin(a) * length / steps))
    return pts


def banana(c: Cutout, base, count: int, size, fan: float, colours: Ramp = BANANA, width: float = 0.24, fall: float = 1.5, tears: int = 5, stalk: float = 0.16, trunk: float = 0.0, lean: float = 0.0) -> None:
    """A banana clump: broad blades arching from a common foot, veined, torn by the wind."""
    rng = c.rng
    order = []
    for i in range(count):
        k = (i + 0.5) / count - 0.5
        order.append((rng.random() * 0.6 + abs(k) * 0.8, k))
    if trunk > 0:
        for dx in (-0.5, 0.45, 0):
            c.stroke([(base[0] + dx * trunk * 1.6, base[1] + 6), (base[0] + dx * trunk, base[1] - size[0] * 0.3)], trunk * 0.5, trunk * 0.34, 0.45, STRAW if dx else BANANA)
    for n, (_, k) in enumerate(sorted(order)):
        a = -math.pi / 2 + lean + k * 2 * fan + rng.normal(0, 0.05)
        length = rng.uniform(*size)
        rise = base[1] - (size[0] * 0.24 if trunk > 0 else 0)
        spine = arch((base[0] + k * 26, rise), a, length, fall * rng.uniform(0.75, 1.15) * (0.35 + 1.3 * abs(k)))
        cut = max(1, int(len(spine) * stalk))
        light = 0.2 + 0.42 * n / max(1, count - 1) + rng.normal(0, 0.05) - 0.1 * k
        c.stroke(spine[: cut + 2], length * 0.016, length * 0.012, light + 0.1, colours)
        rips = [(rng.uniform(0.15, 0.85), rng.choice([-1, 1]), rng.uniform(0.35, 0.85), rng.uniform(0.008, 0.03)) for _ in range(rng.integers(max(1, tears - 2), tears + 3))] if tears else []
        c.frond(spine[cut:], length * width * rng.uniform(0.88, 1.12), float(np.clip(light, 0.1, 0.8)), colours, 0.42, int(length / 15), length * 0.0065, rips)


def hibiscus(c: Cutout, x: float, y: float, size: float, turn: float = 0.0, light: float = 0.55, colours: Ramp = CORAL, squash: float = 0.86) -> None:
    """An open hibiscus: five broad overlapping petals with fanning veins, a deep throat and the long
    stamen column with its yellow anthers."""
    rng = c.rng
    for p in range(5):
        a = turn + p * math.tau / 5 + rng.normal(0, 0.06)
        long = size * rng.uniform(0.94, 1.08) * (squash + (1 - squash) * abs(math.cos(a)))
        value = light - 0.12 * math.sin(a) * -1 * 0.5 - 0.1 * math.cos(a) + rng.normal(0, 0.05)
        c.leaf(x, y, long, size * 0.92, a, value, colours, rng.uniform(-0.12, 0.12), 0.64, 9, 1.0, (), 0.16)
    c.blob(x, y, size * 0.27, size * 0.25, 0.08, colours, 0.9, 0.85, 0)
    a = turn + 0.5
    tip = (x + math.cos(a) * size * 0.78, y + math.sin(a) * size * 0.62 - size * 0.12)
    c.stroke([(x, y), ((x + tip[0]) / 2, (y + tip[1]) / 2 - size * 0.05), tip], size * 0.034, size * 0.022, 0.85, CORAL)
    for _ in range(16):
        t = rng.uniform(0.55, 1.05)
        px, py = x + (tip[0] - x) * t + rng.normal(0, size * 0.05), y + (tip[1] - y) * t + rng.normal(0, size * 0.05)
        c.blob(px, py, size * 0.032, size * 0.032, 0.8, ("#8a5a20", "#c98f2e", "#efc24e", "#fbe28c"), 0.5)


def heliconia(c: Cutout, x: float, y: float, height: float, lean: float = 0.0, scale: float = 1.0) -> None:
    """An upright flower spike: red boat-shaped bracts, alternate, tipped with yellow, on a stalk."""
    top = (x + lean * height, y - height)
    c.stroke([(x, y), ((x + top[0]) / 2 - lean * 14, (y + top[1]) / 2), top], 5 * scale, 3.2 * scale, 0.5, BANANA)
    for k in range(8):
        t = k / 8
        px, py = top[0] - lean * height * t * 0.42, top[1] + height * t * 0.42
        side = -1 if k % 2 else 1
        long = (46 + 46 * t) * scale
        a = -math.pi / 2 + side * (0.5 + 0.35 * t)
        c.leaf(px, py + 12 * scale, long, long * 0.36, a, 0.5 + 0.12 * (side < 0) - 0.1 * t, RED, side * 0.18, 0.36, 0, 1.6 * scale)


def fern(c: Cutout, x: float, y: float, angle: float, length: float, light: float, colours: Ramp = BUSH, fall: float = 1.0) -> None:
    """A fern frond: paired leaflets shrinking to the tip along a bowed rib."""
    spine = arch((x, y), angle, length, fall, 26)
    c.stroke(spine, 2.6, 1.0, light + 0.1, colours)
    for i in range(3, len(spine) - 1):
        t = i / len(spine)
        dx, dy = spine[i][0] - spine[i - 1][0], spine[i][1] - spine[i - 1][1]
        h = math.atan2(dy, dx)
        long = length * 0.24 * math.sin(math.pi * min(1, t * 0.92 + 0.12)) ** 0.8
        for side in (-1, 1):
            c.leaf(*spine[i], long, long * 0.25, h + side * 1.05, light + 0.08 * (side < 0) + 0.1 * t, colours, side * -0.15, 0.35, 0, 0.9)


def palm(c: Cutout, x: float, y: float, height: float, light: float = 0.4, colours: Ramp = BANANA, lean: float = 0.08, fronds: int = 13, bark: Ramp = STRAW) -> None:
    """A coconut palm: a bowed slender trunk and a crown of drooping, feathered fronds."""
    rng = c.rng
    trunk = [(x + lean * height * t**1.6, y - height * 0.74 * t) for t in np.linspace(0, 1, 10)]
    c.stroke(trunk, height * 0.017, height * 0.011, light + 0.1, bark)
    cx, cy = trunk[-1]
    order = sorted(range(fronds), key=lambda _: rng.random())
    for n, i in enumerate(order):
        a = -math.pi / 2 + ((i + 0.5) / fronds - 0.5) * 4.5
        length = height * rng.uniform(0.34, 0.44)
        spine = arch((cx, cy), a, length, 1.5, 18)
        value = light - 0.16 + 0.32 * n / fronds
        c.stroke(spine, height * 0.0045, height * 0.002, value + 0.12, colours)
        for j in range(2, len(spine)):
            h = math.atan2(spine[j][1] - spine[j - 1][1], spine[j][0] - spine[j - 1][0])
            long = height * 0.13 * math.sin(math.pi * min(1, j / len(spine) * 0.8 + 0.2)) ** 0.6
            for side in (-1, 1):
                c.leaf(*spine[j], long, max(2.2, long * 0.16), h + side * 0.75, value, colours, 0.25 * side * (1 if math.cos(h) > 0 else -1), 0.35, 0, 0.0, (), 0.1)


def grass(c: Cutout, x: float, y: float, height: float, count: int, spread: float, light: float = 0.45, colours: Ramp = BUSH) -> None:
    """A tuft of grass blades fanning from the ground."""
    rng = c.rng
    for n in range(count):
        a = -math.pi / 2 + rng.normal(0, spread)
        long = height * rng.uniform(0.55, 1.0)
        c.leaf(x + rng.normal(0, height * 0.12), y, long, max(2.5, long * 0.07), a, light - 0.22 + 0.5 * n / count, colours, rng.uniform(0.1, 0.5) * (1 if math.cos(a) > 0 else -1), 0.3, 0, 0.0, (), 0.12)
