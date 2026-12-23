"""Paints every 2D layer and material texture of « Mila et le calebassier magique ».

Usage: python3 art/mila-calebassier/scripts/paint_layers.py [--only name,name] [--no-runtime]

Masters (PNG) go to art/mila-calebassier/textures/master/, runtime exports (WebP) to
src/books/mila-calebassier/assets/tex/. Local colours are painted for daylight: the engine tints
them with each page's light key (dusk, night, darkness, dawn), so one set serves the twelve pages.
"""

from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import botany as bt  # noqa: E402
import wc  # noqa: E402

ROOT = Path(__file__).resolve().parents[3]
MASTER = ROOT / "art/mila-calebassier/textures/master"
RUNTIME = ROOT / "src/books/mila-calebassier/assets/tex"

# Palette of the brief (spec 02) plus the pigments the washes are mixed from.
LAVENDER = "#9A91B2"
OLIVE, UMBER, OCHRE = "#6f8f4a", "#6a5546", "#d9b46a"

PAINTERS: dict[str, tuple] = {}


def painter(name: str, size: tuple[int, int], runtime: tuple[int, int] | None = None, alpha: bool = True, quality: int = 86):
    """Registers a painter: master size, runtime size, RGBA cut-out or opaque sheet."""

    def register(fn):
        PAINTERS[name] = (fn, size, runtime or size, alpha, quality)
        return fn

    return register


def tiles(sheets: list[Image.Image], cols: int) -> Image.Image:
    """Packs equally sized images into an atlas, row by row."""
    w, h = sheets[0].size
    rows = math.ceil(len(sheets) / cols)
    atlas = Image.new(sheets[0].mode, (w * cols, h * rows))
    for i, img in enumerate(sheets):
        atlas.paste(img, ((i % cols) * w, (i // cols) * h))
    return atlas


# ------------------------------------------------------------------------------------------ canopy


@painter("leaves", (2048, 2048), quality=84)
def paint_leaves(size):
    """Calabash foliage cards, 2x2: spoon-shaped leaves in tufts along a forking twig (Crescentia
    cujete), each one readable, with the sky between them."""
    out = []
    for v in range(4):
        c = bt.Cutout(size[0] // 2, size[1] // 2, 100 + v)
        w, h, rng = c.w, c.h, c.rng
        main = bt.twig_line(rng, w * 0.5, h * 0.985, -math.pi / 2 + rng.normal(0, 0.08), h * 0.76, 8, 0.12)
        lines = [main]
        for n, j in enumerate((1, 3, 4, 6)):
            x, y = main[0][j]
            side = 1 if (n + v) % 2 else -1
            lines.append(bt.twig_line(rng, x, y, main[1][j] + side * rng.uniform(0.6, 0.95), h * rng.uniform(0.26, 0.36), 4, 0.14))
        bt.calabash_spray(c, lines, (h * 0.12, h * 0.175))
        out.append(c.image())
    return tiles(out, 2)


# ------------------------------------------------------------------------------------- mid garden


@painter("garden", (4096, 2048), (3072, 1536), quality=82)
def paint_garden(size):
    """Mid-garden masses, 4x2. Top: croton bush, banana clump, hibiscus bush, coconut palm. Bottom:
    heliconias, small tree, low ferns, potted plant."""
    cw, ch = size[0] // 4, size[1] // 2
    out = []
    c = bt.Cutout(cw, ch, 210)
    bt.bush(c, (cw * 0.5, ch * 1.02), (cw * 0.5, ch * 0.62), (cw * 0.42, ch * 0.36), 330, (80, 130), 0.34, (bt.BUSH, bt.CROTON, bt.CALABASH, bt.CROTON))
    out.append(c)
    c = bt.Cutout(cw, ch, 211)
    bt.banana(c, (cw * 0.5, ch * 0.985), 11, (ch * 0.48, ch * 0.62), 0.58, trunk=44, fall=1.55, width=0.25)
    out.append(c)
    c = bt.Cutout(cw, ch, 212)
    bt.bush(c, (cw * 0.5, ch * 1.02), (cw * 0.5, ch * 0.62), (cw * 0.42, ch * 0.36), 300, (74, 118), 0.56, (bt.JADE, bt.BUSH, bt.BANANA), tip=0.42)
    scatter(c, 13, (cw * 0.5, ch * 0.56), (cw * 0.36, ch * 0.28), (46, 66))
    out.append(c)
    c = bt.Cutout(cw, ch, 216)
    bt.palm(c, cw * 0.46, ch * 0.99, ch * 0.84, 0.42)
    bt.bush(c, (cw * 0.46, ch * 1.04), (cw * 0.46, ch * 0.95), (cw * 0.2, ch * 0.08), 60, (50, 90), 0.3, (bt.JADE, bt.BUSH))
    out.append(c)
    c = bt.Cutout(cw, ch, 213)
    bt.banana(c, (cw * 0.5, ch * 0.99), 9, (ch * 0.46, ch * 0.64), 0.58, bt.JADE, 0.2, 0.9, 1, 0.24)
    for i, dx in enumerate((-0.26, 0.2, -0.03, 0.34)):
        bt.heliconia(c, cw * (0.5 + dx * 0.4), ch * 0.97, ch * (0.62, 0.7, 0.84, 0.52)[i], dx * 0.55, 1.5)
    bt.banana(c, (cw * 0.5, ch * 0.995), 7, (ch * 0.34, ch * 0.5), 0.95, bt.BUSH, 0.22, 1.0, 1, 0.2)
    out.append(c)
    c = bt.Cutout(cw, ch, 214)
    trunk = [(cw * 0.5, ch * 0.99), (cw * 0.48, ch * 0.8), (cw * 0.52, ch * 0.6), (cw * 0.5, ch * 0.42)]
    c.stroke(trunk, 21, 12, 0.45, bt.STRAW)
    for dx, dy in ((-0.24, 0.42), (0.26, 0.4), (-0.12, 0.26), (0.14, 0.24)):
        c.stroke([(cw * 0.51, ch * 0.66), (cw * (0.5 + dx * 0.6), ch * (dy + 0.1)), (cw * (0.5 + dx), ch * dy)], 11, 4, 0.42, bt.STRAW)
    for x, y, rx, ry in ((0.27, 0.42, 0.21, 0.17), (0.74, 0.41, 0.21, 0.17), (0.37, 0.24, 0.2, 0.16), (0.64, 0.22, 0.21, 0.16), (0.5, 0.36, 0.2, 0.15)):
        bt.bush(c, (cw * x, ch * (y + 0.24)), (cw * x, ch * y), (cw * rx, ch * ry), 120, (44, 78), 0.44, (bt.CALABASH, bt.BUSH), tip=0.6, heart=0.1)
    out.append(c)
    c = bt.Cutout(cw, ch, 215)
    rng = c.rng
    for n in range(26):
        x = cw * (0.24 + 0.52 * rng.random())
        lean = (x / cw - 0.5) * 2.6
        bt.fern(c, x, ch * 0.99, -math.pi / 2 + lean * 0.5 + rng.normal(0, 0.25), ch * rng.uniform(0.24, 0.38), 0.2 + 0.4 * n / 26, bt.BUSH if n % 3 else bt.CALABASH, 0.9)
    for n in range(20):
        x = cw * (0.12 + 0.76 * rng.random())
        c.leaf(x, ch * 0.985, ch * rng.uniform(0.1, 0.18), ch * 0.075, -math.pi / 2 + rng.normal(0, 0.8), 0.3 + 0.35 * n / 20, bt.JADE, rng.uniform(-0.3, 0.3), 0.4, 8, 2)
    scatter(c, 5, (cw * 0.5, ch * 0.8), (cw * 0.32, ch * 0.06), (30, 40))
    out.append(c)
    c = bt.Cutout(cw, ch, 217)
    pot(c, cw * 0.5, ch * 0.985, cw * 0.36, ch * 0.3)
    bt.banana(c, (cw * 0.5, ch * 0.7), 13, (ch * 0.34, ch * 0.56), 0.95, bt.CROTON, 0.13, 1.0, 0, 0.1)
    bt.banana(c, (cw * 0.5, ch * 0.7), 11, (ch * 0.3, ch * 0.46), 1.1, bt.BUSH, 0.15, 1.1, 0, 0.1)
    out.append(c)
    return tiles([s.image() for s in out], 4)


def scatter(c: bt.Cutout, count: int, centre, radii, size, colours: bt.Ramp = bt.CORAL) -> None:
    """Hibiscus flowers spread over a bush, never one on another."""
    rng = c.rng
    placed: list[tuple[float, float]] = []
    for _ in range(count * 12):
        if len(placed) == count:
            break
        a, r = rng.uniform(0, math.tau), math.sqrt(rng.random())
        x, y = centre[0] + math.cos(a) * r * radii[0], centre[1] + math.sin(a) * r * radii[1]
        if any(math.hypot(x - px, y - py) < size[1] * 1.7 for px, py in placed):
            continue
        placed.append((x, y))
        bt.hibiscus(c, x, y, rng.uniform(*size), rng.uniform(0, math.tau), rng.uniform(0.45, 0.65), colours)


def pot(c: bt.Cutout, x: float, foot: float, width: float, height: float) -> None:
    """A terracotta flowerpot with its rim, lit from the left."""
    clay: bt.Ramp = ("#6d3b34", "#9c5946", "#c67e5e", "#dea582", "#f0cbab")
    win = c.window(x - width * 0.6, foot - height, x + width * 0.6, foot)
    if win is None:
        return
    index, xx, yy = win
    t = (foot - yy) / height
    half = width / 2 * np.where(t > 0.82, 1.0, 0.66 + 0.26 * t)
    side = (xx - x) / half
    value = 0.56 - 0.34 * side + (c.bloom[index] - 0.5) * 0.7 - 0.25 * np.exp(-(((t - 0.8) / 0.035) ** 2))
    c.lay(index, np.clip((1 - np.abs(side)) * half, 0, 1) * (t > 0), bt.ramp(clay, value))


# ------------------------------------------------------------------------------------- foreground


@painter("foreground", (2048, 2048), quality=84)
def paint_foreground(size):
    """Foreground cut-outs, 2x2, deeper values to frame a shot: arching banana leaves, heliconias,
    hibiscus corner with large flowers, hanging calabash spray."""
    cw, ch = size[0] // 2, size[1] // 2
    out = []
    deep: bt.Ramp = ("#143038", "#1f4a4c", "#33695a", "#5b8f63", "#9ab97a")
    c = bt.Cutout(cw, ch, 310)
    bt.banana(c, (cw * 0.46, ch * 1.03), 9, (ch * 0.56, ch * 0.74), 0.46, deep, 0.21, 1.5, 6, 0.2, 0, 0.06)
    bt.banana(c, (cw * 0.46, ch * 1.03), 5, (ch * 0.4, ch * 0.6), 0.8, bt.JADE, 0.26, 1.2, 3, 0.16, 0, 0.15)
    out.append(c)
    c = bt.Cutout(cw, ch, 311)
    bt.banana(c, (cw * 0.5, ch * 1.02), 9, (ch * 0.46, ch * 0.62), 0.58, deep, 0.19, 1.0, 1, 0.22)
    for dx, tall in ((-0.13, 0.74), (0.13, 0.86)):
        bt.heliconia(c, cw * (0.5 + dx * 0.5), ch, ch * tall, dx * 0.7, 2.0)
    bt.banana(c, (cw * 0.5, ch * 1.02), 7, (ch * 0.36, ch * 0.5), 1.0, bt.JADE, 0.22, 1.0, 1, 0.2)
    out.append(c)
    c = bt.Cutout(cw, ch, 312)
    bt.bush(c, (cw * 0.5, ch * 1.15), (cw * 0.5, ch * 0.76), (cw * 0.36, ch * 0.24), 130, (140, 205), 0.52, (deep, bt.JADE, deep), tip=0.42, veins=8)
    for x, y, r, turn in ((0.3, 0.62, 128, 0.2), (0.62, 0.72, 108, 0.9), (0.8, 0.6, 74, 0.5)):
        bt.hibiscus(c, cw * x, ch * y, r, turn, 0.52)
    c.leaf(cw * 0.42, ch * 0.9, 190, 100, -0.5, 0.5, bt.JADE, 0.15, 0.42, 8, 3)
    c.leaf(cw * 0.3, ch * 0.95, 180, 96, -2.4, 0.42, bt.JADE, -0.15, 0.42, 8, 3)
    out.append(c)
    c = bt.Cutout(cw, ch, 313)
    rng = c.rng
    main = bt.twig_line(rng, cw * 0.02, ch * 0.04, 0.3, cw * 0.95, 9, 0.1)
    lines = [main]
    for j in (2, 4, 6):
        lines.append(bt.twig_line(rng, *main[0][j], main[1][j] + 0.8, ch * 0.3, 4, 0.12))
    bt.calabash_spray(c, lines, (ch * 0.13, ch * 0.19))
    out.append(c)
    return tiles([s.image() for s in out], 2)


# ------------------------------------------------------------------------------- distant landscape

HILLS_W, HILLS_H = 4096, 1024
MIST: tuple[bt.Ramp, ...] = (
    ("#8f8bb0", "#a29dc0", "#b9b2cd", "#cfc6d9", "#e2d8e2"),
    ("#6f82a4", "#8497b1", "#9dadbf", "#b8c4cd", "#d2d8da"),
    ("#54737f", "#698a8c", "#86a398", "#a7bda8", "#c9d4bb"),
    ("#375c5a", "#4d7767", "#6c9472", "#94b182", "#c1cf9c"),
    ("#274a4a", "#386358", "#54805f", "#7f9f6c", "#b2c184"),
)


def ridge(level: float, amp: float, waves: tuple[int, ...], seed: int) -> np.ndarray:
    """A skyline as whole waves round the strip, plus a little wrapped noise: no seam where it joins."""
    rng = np.random.default_rng(seed)
    x = np.arange(HILLS_W, dtype=np.float32) / HILLS_W * math.tau
    line = np.zeros(HILLS_W, dtype=np.float32)
    for n in waves:
        line += np.sin(x * n + rng.uniform(0, math.tau)) * rng.uniform(0.6, 1.0) / math.sqrt(n)
    line /= np.abs(line).max()
    small = wc.fbm(4, HILLS_W, 90, rng, 4, True)[0] - 0.5
    return (level - line * amp + small * amp * 0.35) * HILLS_H


def far_houses() -> list[tuple[float, float, float, float, int]]:
    """The houses of the slope: centre, half width, half height, roof colour. Shared by the relief
    and its night windows, so every light falls on a house."""
    rng = np.random.default_rng(402)
    line = ridge(0.6, 0.05, (2, 3, 7), 44)
    out = []
    for i in range(13):
        x = (i + rng.uniform(0.15, 0.85)) * HILLS_W / 13
        y = float(line[int(x) % HILLS_W]) + rng.uniform(6, 44)
        half = rng.uniform(20, 32)
        out.append((x, y, half, half * rng.uniform(0.4, 0.5), int(rng.integers(3))))
    return out


@painter("hills", (HILLS_W, HILLS_H), (3072, 768), quality=84)
def paint_hills(size):
    """Far relief of Basse-Terre as a cut-out strip that repeats without a seam: mountains in the
    mist, wooded slopes with palms and a few contemporary masonry houses, a near line of trees."""
    c = bt.Cutout(size[0], size[1], 400, wrap=True)
    rng = c.rng
    yy = np.arange(HILLS_H, dtype=np.float32)[:, None]
    levels = (
        (0.36, 0.15, (1, 2, 3), 41),
        (0.46, 0.09, (2, 3, 5), 42),
        (0.545, 0.06, (3, 4, 7), 43),
        (0.6, 0.05, (2, 3, 7), 44),
        (0.7, 0.025, (3, 5, 8), 45),
    )
    for n, (level, amp, waves, seed) in enumerate(levels):
        line = ridge(level, amp, waves, seed)
        below = yy - line[None, :]
        mask = np.clip(below / 2.5, 0, 1)
        # Each range is darkest along its crest and dissolves into the mist at its foot.
        value = 0.24 + np.clip(below / (150 + 20 * n), 0, 1) * 0.5 + (c.bloom - 0.5) * 0.5
        c.fill(mask, bt.ramp(MIST[n], value))
        if n < 2:
            continue
        count, scale = ((900, 11), (1050, 16), (900, 25))[n - 2]
        trees = []
        for _ in range(count):
            x = rng.uniform(0, HILLS_W)
            depth = rng.random() ** 1.6
            trees.append((float(line[int(x) % HILLS_W]) + depth * (150, 170, 260)[n - 2] - scale * 0.3, x))
        for y, x in sorted(trees):
            r = scale * rng.uniform(0.7, 1.5)
            c.blob(x, y, r * 1.25, r, 0.42 + rng.normal(0, 0.1), MIST[n], 0.22, 1.0, 0.4, 0.75)
        if n == 3:
            for x, y, half, tall, roof in far_houses():
                far_house(c, x, y, half, tall, roof)
        for _ in range((0, 0, 12, 13, 11)[n]):
            x = rng.uniform(0, HILLS_W)
            y = float(line[int(x) % HILLS_W]) + rng.uniform(10, 40)
            bt.palm(c, x, y, scale * rng.uniform(4.6, 6.6), 0.2, MIST[n], rng.uniform(-0.12, 0.14), 11, MIST[n])
    return c.image()


def far_house(c: bt.Cutout, x: float, y: float, half: float, tall: float, roof: int) -> None:
    """A small rendered house: lit front, shaded gable, low pitched metal roof, dark openings."""
    win = c.window(x - half * 1.4, y - tall * 2.6, x + half * 1.4, y + tall + 2)
    if win is None:
        return
    index, xx, yy = win
    dx, dy = xx - x, yy - y
    front = np.clip(half - np.abs(dx) + 0.5, 0, 1) * np.clip(tall - np.abs(dy) + 0.5, 0, 1)
    wall = bt.ramp(("#b3a79f", "#d8cbbd", "#efe4d3", "#fbf3e4"), 0.72 - 0.35 * (dx > half * 0.45) + (c.bloom[index] - 0.5) * 0.4)
    c.lay(index, front, wall)
    rise = tall * 0.95 * np.clip(1.25 - np.abs(dx) / half, 0, 1)
    slope = np.clip(rise - (-dy - tall) + 0.5, 0, 1) * np.clip(half * 1.16 - np.abs(dx) + 0.5, 0, 1) * (dy < -tall + 1)
    shade: bt.Ramp = (("#8a4a45", "#bb6a5c", "#d58c78"), ("#77818f", "#9aa5b0", "#bcc5c9"), ("#8f4540", "#a9554c", "#c97b68"))[roof]
    c.lay(index, slope, bt.ramp(shade, 0.6 - 0.3 * (dx > 0) + (c.bloom[index] - 0.5) * 0.5))
    for wx in (-0.45, 0.2):
        pane = np.clip(half * 0.13 - np.abs(dx - wx * half) + 0.5, 0, 1) * np.clip(tall * 0.36 - np.abs(dy) + 0.5, 0, 1)
        c.lay(index, pane, np.broadcast_to(wc.hex_rgb("#5a6470"), (*xx.shape, 3)))


@painter("hills_lights", (2048, 512), (1536, 384), alpha=False)
def paint_hills_lights(size):
    """Night windows of the houses of `hills`, on the same places: warm panes on black with a little
    glow (added by the engine)."""
    w, h = size
    k = w / HILLS_W
    img = np.zeros((h, w), dtype=np.float32)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rng = np.random.default_rng(401)
    for x, y, half, _, _ in far_houses():
        for wx in (-0.45, 0.2):
            if rng.random() < 0.2:
                continue
            dx = (xx - (x + wx * half) * k + w / 2) % w - w / 2
            dy = yy - y * k
            power = rng.uniform(0.7, 1)
            img += power * np.exp(-((dx / 2.1) ** 2 + (dy / 1.9) ** 2)) + power * 0.2 * np.exp(-((dx / 7) ** 2 + (dy / 6) ** 2))
    img = np.clip(img, 0, 1)
    rgb = np.dstack([img, img * 0.76, img * 0.4])
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


@painter("sky", (2048, 1024), (1024, 512), alpha=False, quality=90)
def paint_sky(size):
    """Sky wash map (tileable both ways): R cloud wash, G backruns, B paper grain. The engine colours
    it with each page's key (apricot/lavender dusk, indigo night, peach dawn); stars are separate.

    The engine holds the top row up to the zenith and also repeats the map: clouds, backruns and
    grain all settle to an even value at the top and bottom rows, so neither shows an edge."""
    s = wc.Sheet(size[0], size[1], 500, tile=True)
    clouds = s.noise(size[0] * 0.22, 5)
    v = s.yy / s.h
    calm = wc.smoothstep(0.0, 0.3, v) * (1 - wc.smoothstep(0.93, 1.0, v))
    band = wc.smoothstep(0.42, 0.72, clouds * (0.6 + 0.8 * v))
    clouds = wc.blur(band, 6, True) * (1 + 0.6 * (s.grain - 0.5)) * calm
    back = 0.5 + (s.noise(size[0] * 0.08, 4) - 0.5) * calm
    grain = 0.5 + (s.grain - 0.5) * calm
    rgb = np.dstack([np.clip(clouds, 0, 1), back, grain])
    return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")


# ------------------------------------------------------------------------------ material textures


def tile_sheet(seed: int, n: int = 1024) -> wc.Sheet:
    """A tileable sheet for a repeating material."""
    return wc.Sheet(n, n, seed, tile=True)


@painter("bark", (1024, 1024), alpha=False, quality=84)
def paint_bark(size):
    """Calabash bark, tileable: broad lengthwise plates with a lit and a shaded flank, cracks
    between them, pale lichen and a little moss. v runs along the limb."""
    s = tile_sheet(600, size[0])
    rng = s.rng

    def along(cells: int, rows: int) -> np.ndarray:
        """Noise drawn out along the limb: `cells` ridges round it, `rows` changes along it."""
        pad = 3
        grid = np.pad(rng.random((rows, cells), dtype=np.float32), pad, mode="wrap")
        img = Image.fromarray(grid, "F").resize((s.w, s.h), Image.BICUBIC, box=(pad, pad, pad + cells, pad + rows))
        return np.asarray(img, dtype=np.float32)

    height = 0.55 * along(11, 4) + 0.3 * along(26, 9) + 0.15 * along(60, 22)
    # Light from the left: a plate's left flank is pale, its right one in shade.
    flank = np.roll(height, -5, 1) - np.roll(height, 5, 1)
    value = 0.52 + (height - 0.5) * 0.75 + flank * 1.7 + (s.noise(160, 4) - 0.5) * 0.45
    rgb = bt.ramp(("#4a3b39", "#77604f", "#a68b70", "#cdb493", "#ead9ba"), value)
    for mask, colour, strength in (
        (wc.smoothstep(0.58, 0.7, s.noise(150, 4)), "#c3cbb2", 0.5),
        (wc.smoothstep(0.64, 0.76, s.noise(110, 4)), "#8b9f6d", 0.42),
        (wc.smoothstep(0.66, 0.78, s.noise(120, 3)), "#c08a66", 0.4),
    ):
        k = (mask * strength)[..., None]
        rgb = rgb * (1 - k) + wc.hex_rgb(colour) * (0.55 + 0.8 * height[..., None]) * k
    c = bt.Cutout(s.w, s.h, 6001, wrap=True)
    c.fill(np.ones((s.h, s.w), np.float32), rgb)
    # Fissures: tapering dark strokes along the limb, each with a pale lip on its lit side. They are
    # laid again one sheet higher and lower, so the bark also repeats along the limb.
    wood: bt.Ramp = ("#33292c", "#54423b", "#8b715b", "#cbb292", "#f0dfc0")
    for _ in range(130):
        x, y = rng.uniform(0, s.w), rng.uniform(0, s.h)
        long, wide, a = rng.uniform(70, 260), rng.uniform(4, 13), math.pi / 2 + rng.normal(0, 0.1)
        bend, dark = rng.uniform(-0.12, 0.12), rng.uniform(0, 0.25)
        for shift in (-s.h, 0, s.h):
            if y + shift + long < 0 or y + shift > s.h:
                continue
            c.leaf(x - wide * 0.55, y + shift, long, wide * 0.9, a, 0.85, wood, bend, 0.45, 0, 0.0, (), 0.0, 0.45)
            c.leaf(x, y + shift, long, wide, a, dark, wood, bend, 0.45, 0, 0.0, (), 0.0, 0.5)
    return c.image().convert("RGB")


@painter("wall", (1024, 1024), (512, 512), alpha=False)
def paint_wall(size):
    """Rendered masonry: a pale wash with soft weather blooms (neutral: the engine tints each wall)."""
    s = tile_sheet(601, size[0])
    s.wash(np.ones((s.h, s.w), np.float32), "#f6efe2", 1.0, edge=0, bloom=0.25, gran=0.35, soft=0)
    s.wash(wc.smoothstep(0.45, 0.9, s.noise(420, 3)), "#e6d8c6", 0.3, edge=0.3, bloom=0.2, soft=12)
    s.wash(wc.smoothstep(0.66, 0.9, s.noise(200, 3)), LAVENDER, 0.08, edge=0.3, soft=10)
    return s.image()


@painter("roof", (1024, 1024), (512, 512), alpha=False)
def paint_roof(size):
    """Ribbed metal roofing in a worn coral red, ribs running down the slope (v)."""
    s = tile_sheet(602, size[0])
    s.wash(np.ones((s.h, s.w), np.float32), "#c0766a", 1.0, edge=0, bloom=0.7, gran=0.6, soft=0)
    ribs = (np.cos(s.xx / s.w * math.tau * 16) > 0.86).astype(np.float32)
    s.wash(ribs, "#8a4f4a", 0.6, edge=0.3, gran=0.5, soft=1.2)
    s.wash(wc.smoothstep(0.55, 0.8, s.noise(200, 4)), UMBER, 0.3, edge=0.7, soft=4)
    return s.image()


@painter("ground", (2048, 2048), alpha=False, quality=74)
def paint_ground(size):
    """Garden lawn, tileable: loose washes from sunlit to deep green under thousands of small tufts,
    a few fallen leaves."""
    n = size[0]
    c = bt.Cutout(n, n, 603, wrap=True)
    noise = np.random.default_rng(6031)
    broad = wc.fbm(n, n, 620, noise, 4, True)
    patch = wc.fbm(n, n, 210, noise, 4, True)
    lawn: bt.Ramp = ("#4e7754", "#6f935a", "#94ae66", "#b8c47c", "#d8d79a")
    value = 0.52 + (broad - 0.5) * 1.1 + (patch - 0.5) * 0.8
    c.fill(np.ones((n, n), np.float32), bt.ramp(lawn, value))
    bald = wc.smoothstep(0.63, 0.74, wc.fbm(n, n, 260, noise, 4, True))
    c.fill(bald, bt.ramp(("#a98a62", "#cfb486", "#e4d0a6"), 0.5 + (patch - 0.5)), 0.4)
    rng = c.rng
    for _ in range(3600):
        x, y = rng.uniform(0, n), rng.uniform(44, n - 2)
        here = float(value[int(y), int(x)])
        dark = rng.random() < 0.5
        for _ in range(rng.integers(3, 6)):
            a = -math.pi / 2 + rng.normal(0, 0.5)
            long = rng.uniform(16, 40)
            c.leaf(x + rng.normal(0, 5), y, long, 4.2, a, float(np.clip(here + (-0.3 if dark else 0.26), 0, 1)), lawn, rng.uniform(-0.3, 0.3), 0.3, 0, 0.0, (), 0.0, 0.8)
    for _ in range(46):
        x, y = rng.uniform(0, n), rng.uniform(40, n - 40)
        c.leaf(x, y, rng.uniform(26, 40), 15, rng.uniform(0, math.tau), rng.uniform(0.3, 0.8), bt.CROTON if rng.random() < 0.6 else bt.CALABASH, 0.2, 0.6, 5, 1.2)
    return c.image().convert("RGB")


@painter("earth", (1024, 1024), alpha=False, quality=80)
def paint_earth(size):
    """Beaten earth of the path, tileable: warm washes, darker damp pools, small gravel."""
    n = size[0]
    c = bt.Cutout(n, n, 604, wrap=True)
    noise = np.random.default_rng(6041)
    clay: bt.Ramp = ("#94694f", "#b98f69", "#d6b48a", "#e8d0a8", "#f3e4c5")
    value = 0.56 + (wc.fbm(n, n, 260, noise, 4, True) - 0.5) * 1.1 + (wc.fbm(n, n, 60, noise, 3, True) - 0.5) * 0.4
    c.fill(np.ones((n, n), np.float32), bt.ramp(clay, value))
    rng = c.rng
    for _ in range(420):
        x, y, r = rng.uniform(0, n), rng.uniform(8, n - 8), rng.uniform(2, 6)
        c.blob(x + 1.5, y + 1.8, r * 1.3, r, 0.05, clay, 0.5, 0.5, 0)
        c.blob(x, y, r * 1.25, r * 0.9, 0.7 + rng.normal(0, 0.12), clay, 0.4, 0.9, 0.3)
    return c.image().convert("RGB")


@painter("gourd", (1024, 512), (512, 256), alpha=False)
def paint_gourd(size):
    """Smooth calabash shell (u around, v stem to base): green wash, paler belly, no pits, no warts.
    The glow is not painted: the engine lights the shell from inside with a separate uniform."""
    s = wc.Sheet(size[0], size[1], 605, tile=True)
    s.wash(np.ones((s.h, s.w), np.float32), "#cfe08a", 1.0, edge=0, bloom=0.3, gran=0.2, soft=0)
    s.wash(wc.smoothstep(0.45, 0.75, s.noise(240, 3)), "#a3c765", 0.5, edge=0.5, gran=0.2, bloom=0.3, soft=6)
    s.wash(wc.smoothstep(0.0, 0.35, 1 - s.yy / s.h) * 0.8, OLIVE, 0.16, edge=0, gran=0.2, soft=8)
    s.wash(wc.smoothstep(0.6, 0.85, s.noise(120, 3)), OCHRE, 0.2, edge=0.5, soft=6)
    return s.image()


@painter("cloth", (512, 512), (256, 256), alpha=False)
def paint_cloth(size):
    """Everyday cotton for Man Ninon's dress and the table: a neutral wash with a faint weave."""
    s = tile_sheet(606, size[0])
    s.wash(np.ones((s.h, s.w), np.float32), "#efe6da", 1.0, edge=0, bloom=0.5, gran=0.6, soft=0)
    weave = ((np.sin(s.xx * 0.9) * np.sin(s.yy * 0.9)) > 0.3).astype(np.float32)
    s.wash(weave, "#cdbfae", 0.25, edge=0, gran=0.3, soft=0.8)
    s.wash(wc.smoothstep(0.55, 0.8, s.noise(120, 3)), "#c9b7a6", 0.4, edge=0.7, soft=3)
    return s.image()


@painter("grain", (512, 512), (512, 512), alpha=False, quality=92)
def paint_grain(size):
    """Paper tooth and pigment granulation, tileable and static (R fine grain, G coarse blooms)."""
    s = tile_sheet(607, size[0])
    g = np.dstack([s.grain, s.noise(70, 4), s.noise(18, 3)])
    return Image.fromarray((np.clip(g, 0, 1) * 255).astype(np.uint8), "RGB")


@painter("hedge", (2048, 512), quality=82)
def paint_hedge(size):
    """Hibiscus hedge along the fences, tileable in x: broad leaves over a dark heart, loose top."""
    c = bt.Cutout(size[0], size[1], 608, wrap=True)
    w, h, rng = c.w, c.h, c.rng
    top = (0.2 + 0.12 * (wc.fbm(4, w, w * 0.1, np.random.default_rng(6081), 3, True)[0] - 0.5) * 2) * h
    yy = np.arange(h, dtype=np.float32)[:, None]
    c.fill(np.clip((yy - top[None, :] - 26) / 8, 0, 1), bt.ramp(bt.JADE, 0.3 + (c.bloom - 0.5) * 0.4))
    leaves = []
    for _ in range(2300):
        x = rng.uniform(0, w)
        t = rng.random()
        leaves.append((rng.random(), x, top[int(x)] + 14 + t * (h - top[int(x)] - 6), t))
    for depth, x, y, t in sorted(leaves):
        long = rng.uniform(34, 58)
        a = -math.pi / 2 + rng.normal(0, 0.95)
        light = 0.24 + 0.4 * depth + 0.22 * (1 - t) + rng.normal(0, 0.07)
        c.leaf(x, min(y + long * 0.4, h - 1), long, long * 0.5, a, float(np.clip(light, 0.05, 0.92)), bt.BANANA if rng.random() < 0.3 else bt.JADE, rng.uniform(-0.25, 0.25), 0.42, 6, 1.3)
    for i in range(15):
        bt.hibiscus(c, (i + rng.uniform(0.2, 0.8)) * w / 15, rng.uniform(0.3, 0.8) * h, rng.uniform(26, 36), rng.uniform(0, 6), 0.55)
    return c.image()


@painter("tufts", (2048, 512), quality=82)
def paint_tufts(size):
    """Undergrowth cards, 4x1: lawn tuft, tall grass, fern, broad-leaved seedling."""
    cw, ch = size[0] // 4, size[1]
    out = []
    c = bt.Cutout(cw, ch, 620)
    bt.grass(c, cw * 0.5, ch * 0.99, ch * 0.42, 30, 0.42, 0.52)
    out.append(c)
    c = bt.Cutout(cw, ch, 621)
    bt.grass(c, cw * 0.5, ch * 0.99, ch * 0.8, 30, 0.17, 0.45, bt.CALABASH)
    out.append(c)
    c = bt.Cutout(cw, ch, 622)
    for i in range(7):
        bt.fern(c, cw * 0.5, ch * 0.99, -math.pi / 2 + (i - 3) * 0.24, ch * (0.56 - 0.03 * abs(i - 3)), 0.3 + 0.05 * i, bt.BUSH, 0.75)
    out.append(c)
    c = bt.Cutout(cw, ch, 623)
    bt.banana(c, (cw * 0.5, ch * 0.99), 9, (ch * 0.34, ch * 0.55), 0.55, bt.JADE, 0.3, 0.9, 0, 0.22)
    out.append(c)
    return tiles([s.image() for s in out], 4)


# Colours of Mila's bedroom: warm and quiet, taken from the garden outside.
CREAM: bt.Ramp = ("#d8cab4", "#ebe0cd", "#f7f0e2", "#fdf9ef")
CLAY: bt.Ramp = ("#8a4230", "#b45c3f", "#cd7a55", "#e2a17c", "#f1c8a8")
HONEY: bt.Ramp = ("#9a6a2c", "#c58f3c", "#dcae57", "#ecca83", "#f7e3b4")
PLUM: bt.Ramp = ("#5d3b4c", "#83566a", "#a67d8c", "#c9a8b0", "#e4ced0")
ROSE: bt.Ramp = ("#b9808a", "#d6a2a8", "#e9c0c1", "#f5dad6", "#fcece6")
MIST: bt.Ramp = ("#85839a", "#9d9cb0", "#b4b3c3", "#cbcad5")
WHITE: bt.Ramp = ("#d9d6de", "#ecebef", "#fbfaf8", "#ffffff")


def round_shape(c: bt.Cutout, x: float, y: float, rx: float, ry: float, light: float, colours: bt.Ramp, shade: float = 0.25) -> None:
    """A round cut-out with a clean, slightly hand-made edge, paler towards the upper left."""
    win = c.window(x - rx * 1.1, y - ry * 1.1, x + rx * 1.1, y + ry * 1.1)
    if win is None:
        return
    index, xx, yy = win
    dx, dy = (xx - x) / rx, (yy - y) / ry
    angle = np.arctan2(dy, dx)
    edge = 1 + 0.012 * np.sin(angle * 3 + x) + 0.008 * np.sin(angle * 5 + y)
    inside = np.clip((edge - np.hypot(dx, dy)) * min(rx, ry) / 1.6 + 0.5, 0, 1)
    c.lay(index, inside, bt.ramp(colours, light - shade * (dx + dy) * 0.5 + (c.bloom[index] - 0.5) * 0.3))


def star(c: bt.Cutout, x: float, y: float, r: float, colours: bt.Ramp) -> None:
    """A small five-pointed star."""
    for k in range(5):
        c.leaf(x, y, r, r * 0.62, -math.pi / 2 + k * math.tau / 5, 0.75, colours, 0, 0.12, 0, 0, (), 0.05)


def cloud(c: bt.Cutout, x: float, y: float, r: float, colours: bt.Ramp) -> None:
    """A plump cloud on a flat base."""
    for dx, dy, k in ((-1.05, 0.12, 0.5), (1.05, 0.14, 0.48), (-0.52, -0.22, 0.66), (0.5, -0.18, 0.62), (0, -0.4, 0.74), (0, 0.12, 0.62)):
        round_shape(c, x + dx * r, y + dy * r, r * k, r * k * 0.86, 0.8, colours, 0.0)


def sprig(c: bt.Cutout, x: float, y: float, s: float, angle: float, colours: bt.Ramp) -> None:
    """A twig with paired leaves."""
    ca, sa = math.cos(angle), math.sin(angle)
    x0, y0 = x - ca * s * 0.5, y - sa * s * 0.5
    c.stroke([(x0, y0), (x + ca * s * 0.42, y + sa * s * 0.42)], s * 0.026, s * 0.016, 0.3, colours)
    for i in range(4):
        t = 0.24 + i * 0.22
        for side in (-1, 1):
            c.leaf(x0 + ca * s * t, y0 + sa * s * t, s * (0.3 - 0.04 * i), s * 0.13, angle + side * 0.85, 0.5 + side * 0.06, colours, 0, 0.55, 0, 0.8)
    c.leaf(x0 + ca * s * 0.9, y0 + sa * s * 0.9, s * 0.24, s * 0.11, angle, 0.6, colours, 0, 0.55, 0, 0.8)


def small_tree(c: bt.Cutout, x: float, y: float, s: float, crown: bt.Ramp, fruit: bt.Ramp) -> None:
    """A round calabash tree with its fruits, as a child would print it."""
    c.stroke([(x, y + s * 0.56), (x, y + s * 0.02)], s * 0.045, s * 0.03, 0.35, PLUM)
    for side in (-1, 1):
        c.stroke([(x, y + s * 0.26), (x + side * s * 0.15, y + s * 0.06)], s * 0.024, s * 0.016, 0.35, PLUM)
    round_shape(c, x, y - s * 0.12, s * 0.42, s * 0.37, 0.5, crown)
    for dx, dy in ((-0.2, -0.2), (0.03, -0.32), (0.22, -0.16), (-0.08, -0.04), (0.14, 0.06), (-0.26, 0.02)):
        round_shape(c, x + dx * s, y + dy * s, s * 0.052, s * 0.052, 0.8, fruit)


def hummingbird(c: bt.Cutout, x: float, y: float, s: float, way: int, colours: bt.Ramp, wing: bt.Ramp) -> None:
    """A hovering hummingbird, its beak to the left (`way` -1) or to the right (1)."""
    for a, long in ((-2.05, 0.5), (-2.5, 0.42)):
        c.leaf(x, y - s * 0.02, s * long, s * 0.19, a if way > 0 else math.pi - a, 0.62, wing, 0.1 * way, 0.5, 5, 0.6)
    c.leaf(x - way * s * 0.12, y + s * 0.08, s * 0.4, s * 0.12, math.pi / 2 + way * 0.75, 0.35, colours, 0, 0.6, 0, 0.6)
    c.leaf(x - way * s * 0.22, y + s * 0.16, s * 0.46, s * 0.26, -0.55 if way > 0 else math.pi + 0.55, 0.5, colours, 0, 0.55, 0, 0)
    c.blob(x + way * s * 0.17, y - s * 0.12, s * 0.1, s * 0.09, 0.55, colours, 0.1)
    c.stroke([(x + way * s * 0.24, y - s * 0.13), (x + way * s * 0.52, y - s * 0.22)], s * 0.016, s * 0.008, 0.1, PLUM)
    c.blob(x + way * s * 0.19, y - s * 0.14, s * 0.018, s * 0.018, 0.0, PLUM, 0.1)


def crab(c: bt.Cutout, x: float, y: float, s: float) -> None:
    """A touloulou, the little red land crab."""
    for side in (-1, 1):
        for k in range(3):
            c.stroke([(x + side * s * 0.16, y + s * (0.02 + 0.05 * k)), (x + side * s * (0.36 - 0.03 * k), y + s * (0.02 + 0.1 * k)), (x + side * s * (0.42 - 0.05 * k), y + s * (0.14 + 0.1 * k))], s * 0.022, s * 0.012, 0.35, CLAY)
        c.stroke([(x + side * s * 0.18, y - s * 0.04), (x + side * s * 0.36, y - s * 0.18)], s * 0.028, s * 0.024, 0.4, CLAY)
        for turn in (-0.45, 0.35):
            c.leaf(x + side * s * 0.34, y - s * 0.16, s * 0.2, s * 0.09, -math.pi / 2 + side * (0.25 + turn), 0.5, CLAY, 0, 0.45, 0, 0)
        c.stroke([(x + side * s * 0.06, y - s * 0.12), (x + side * s * 0.07, y - s * 0.21)], s * 0.012, s * 0.012, 0.3, CLAY)
        c.blob(x + side * s * 0.07, y - s * 0.22, s * 0.022, s * 0.022, 0.0, PLUM, 0.1)
    round_shape(c, x, y, s * 0.24, s * 0.17, 0.5, CLAY)


def small_gourd(c: bt.Cutout, x: float, y: float, s: float) -> None:
    """A round calabash on its stalk, with one leaf."""
    c.stroke([(x, y - s * 0.24), (x + s * 0.03, y - s * 0.42)], s * 0.025, s * 0.02, 0.35, bt.SAGE)
    c.leaf(x + s * 0.02, y - s * 0.36, s * 0.26, s * 0.11, -0.3, 0.55, bt.SAGE, 0, 0.6, 0, 0.8)
    round_shape(c, x, y, s * 0.27, s * 0.27, 0.6, HONEY, 0.4)


def paint_quilt(n: int) -> Image.Image:
    """A pale cotton print: small trees, birds, crabs, calabashes and twigs, loosely scattered.

    The quilt runs from the pillow (left of its cell) to the foot of the bed (right): the print is
    drawn upright, then turned so that it stands with its head to the pillow."""
    c = bt.Cutout(n, n, 630)
    rng = c.rng
    c.fill(np.ones((n, n), np.float32), bt.ramp(CREAM, 0.72 + (c.bloom - 0.5) * 0.4))
    rows = 8
    step = n / rows
    order = "tshgctbsghtscbgtshbcgstcgbhst"
    for j in range(rows):
        for i in range(rows + 1):
            x = (i + 0.5 * (j % 2)) * step + rng.normal(0, step * 0.04)
            y = (j + 0.5) * step + rng.normal(0, step * 0.04)
            kind = order[(i + j * 3) % len(order)]
            s = step * 1.0
            if kind == "t":
                pairs = ((CLAY, HONEY), (HONEY, CLAY), (bt.SAGE, HONEY), (PLUM, ROSE))
                small_tree(c, x, y, s, *pairs[(i * 3 + j) % 4])
            elif kind == "s":
                sprig(c, x, y, s * 0.9, -math.pi / 2 + rng.uniform(-0.4, 0.4), (CLAY, bt.SAGE, PLUM)[(i + j) % 3])
            elif kind == "h":
                hummingbird(c, x, y, s, 1 if (i + j) % 2 else -1, bt.JADE if i % 2 else PLUM, ROSE)
            elif kind == "g":
                small_gourd(c, x, y, s * 0.9)
            elif kind == "c":
                crab(c, x, y, s * 0.95)
            else:
                bt.hibiscus(c, x, y, s * 0.27, rng.uniform(0, 6), 0.55, bt.CORAL)
            # Light seeds between the figures.
            fx, fy = x + step * 0.5, y + rng.normal(0, step * 0.1)
            for k in range(3):
                a = k * math.tau / 3 + i
                c.blob(fx + math.cos(a) * step * 0.05, fy + math.sin(a) * step * 0.05, step * 0.018, step * 0.018, 0.6, (HONEY, CLAY, bt.SAGE)[(i + j + k) % 3], 0.1)
    return c.image().convert("RGB").rotate(90)


def paint_dream(n: int) -> Image.Image:
    """First picture over her table: clouds and stars on a soft grey."""
    c = bt.Cutout(n, n, 641)
    c.fill(np.ones((n, n), np.float32), bt.ramp(MIST, 0.55 + (c.bloom - 0.5) * 0.35))
    cloud(c, n * 0.5, n * 0.4, n * 0.22, WHITE)
    cloud(c, n * 0.27, n * 0.74, n * 0.1, ROSE)
    cloud(c, n * 0.73, n * 0.82, n * 0.085, ROSE)
    for x, y, r in ((0.16, 0.16, 0.04), (0.84, 0.14, 0.05), (0.5, 0.68, 0.05), (0.86, 0.6, 0.032), (0.13, 0.56, 0.03), (0.5, 0.9, 0.035), (0.5, 0.1, 0.03)):
        star(c, n * x, n * y, n * r, WHITE)
    return c.image().convert("RGB")


def paint_sleeper(n: int) -> Image.Image:
    """Second picture: a sleeping calabash with two leaves for ears and a flower on its brow."""
    c = bt.Cutout(n, n, 642)
    c.fill(np.ones((n, n), np.float32), bt.ramp(CREAM, 0.9 + (c.bloom - 0.5) * 0.2))
    x, y, r = n * 0.5, n * 0.57, n * 0.27
    c.stroke([(x, y - r * 0.9), (x + r * 0.06, y - r * 1.5)], n * 0.014, n * 0.011, 0.4, bt.SAGE)
    for side in (-1, 1):
        c.leaf(x + side * r * 0.42, y - r * 0.78, r * 0.95, r * 0.42, -math.pi / 2 + side * 0.55, 0.55, bt.SAGE, 0, 0.5, 5, 2.4)
        c.leaf(x + side * r * 0.45, y - r * 0.84, r * 0.6, r * 0.2, -math.pi / 2 + side * 0.55, 0.75, ROSE, 0, 0.5, 0, 0)
    round_shape(c, x, y, r, r * 0.97, 0.66, HONEY, 0.3)
    for side in (-1, 1):
        ex, ey = x + side * r * 0.43, y + r * 0.08
        lid = [(ex + math.cos(a) * r * 0.2, ey + math.sin(a) * r * 0.13) for a in np.linspace(0.25, math.pi - 0.25, 9)]
        c.stroke(lid, n * 0.0075, n * 0.0075, 0.05, PLUM)
        for k in (1, 4, 7):
            px, py = lid[k]
            c.stroke([(px, py), (px + (px - ex) * 0.42, py + r * 0.1)], n * 0.0055, n * 0.004, 0.05, PLUM)
        c.blob(x + side * r * 0.62, y + r * 0.38, r * 0.14, r * 0.1, 0.5, bt.CORAL, 0.8, 0.5, 0)
    smile = [(x + math.cos(a) * r * 0.13, y + r * 0.36 + math.sin(a) * r * 0.1) for a in np.linspace(0.3, math.pi - 0.3, 7)]
    c.stroke(smile, n * 0.006, n * 0.006, 0.05, PLUM)
    bt.hibiscus(c, x, y - r * 0.74, r * 0.36, 0.3, 0.6, bt.CORAL)
    return c.image().convert("RGB")


def paint_moon(n: int) -> Image.Image:
    """Third picture: the crescent, a cloud and stars on the same grey."""
    c = bt.Cutout(n, n, 643)
    ground = bt.ramp(MIST, 0.55 + (c.bloom - 0.5) * 0.35)
    c.fill(np.ones((n, n), np.float32), ground)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)

    def disc(x: float, y: float, r: float) -> np.ndarray:
        """Soft-edged disc over the whole picture."""
        return np.clip((r - np.hypot(xx - n * x, yy - n * y) / n) * n / 2.5 + 0.5, 0, 1)

    crescent = disc(0.54, 0.36, 0.22) * (1 - disc(0.63, 0.31, 0.19))
    c.fill(crescent, bt.ramp(HONEY, 0.86 + (c.bloom - 0.5) * 0.3))
    cloud(c, n * 0.34, n * 0.7, n * 0.13, WHITE)
    cloud(c, n * 0.72, n * 0.83, n * 0.09, ROSE)
    for x, y, r in ((0.18, 0.2, 0.045), (0.7, 0.33, 0.045), (0.86, 0.52, 0.035), (0.84, 0.14, 0.03), (0.14, 0.46, 0.03), (0.6, 0.64, 0.035), (0.2, 0.89, 0.03)):
        star(c, n * x, n * y, n * r, WHITE)
    return c.image().convert("RGB")


def paint_mornes(n: int) -> Image.Image:
    """The large picture: a sun over the island's hills, in three flat washes."""
    c = bt.Cutout(n, n, 644)
    c.fill(np.ones((n, n), np.float32), bt.ramp(CREAM, 0.8 + (c.bloom - 0.5) * 0.3))
    round_shape(c, n * 0.66, n * 0.3, n * 0.12, n * 0.12, 0.58, CLAY, 0.1)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) / n
    layers = (((0.3, 0.5, 0.4), (0.86, 0.62, 0.34), HONEY, 0.72), ((0.72, 0.6, 0.38), (0.1, 0.72, 0.3), bt.SAGE, 0.55), ((0.42, 0.78, 0.5), (0.95, 0.82, 0.3), bt.JADE, 0.5))
    for first, second, colours, light in layers:
        tops = [peak + ((xx - at) / wide) ** 2 * 0.42 for at, peak, wide in (first, second)]
        top = np.minimum(*tops) + (c.bloom - 0.5) * 0.03
        mask = np.clip((yy - top) * n / 2.5, 0, 1)
        c.fill(mask, bt.ramp(colours, light + (c.bloom - 0.5) * 0.5 - (yy - top) * 0.25))
    return c.image().convert("RGB")


def paint_knit(n: int) -> Image.Image:
    """A terracotta blanket in moss stitch; it repeats."""
    c = bt.Cutout(n, n, 645)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) / n
    stitch = np.sin(xx * math.tau * 22) * np.sin(yy * math.tau * 22)
    band = np.clip(np.cos(xx * math.tau * 4) * 6 - 4.6, 0, 1)
    c.fill(np.ones((n, n), np.float32), bt.ramp(CLAY, 0.45 + stitch * 0.15 + band * 0.32 + (c.grain - 0.5) * 0.15))
    return c.image().convert("RGB")


def paint_wicker(n: int) -> Image.Image:
    """Woven rush of the baskets; it repeats."""
    c = bt.Cutout(n, n, 646)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) / n
    rows, cols = 12, 8
    row = np.floor(yy * rows)
    over = np.sin((xx * cols + (row % 2)) * math.pi)
    round_ = np.sin((yy * rows - row) * math.pi)
    c.fill(np.ones((n, n), np.float32), bt.ramp(bt.STRAW, 0.18 + round_ * 0.42 + np.abs(over) * 0.22 + (c.bloom - 0.5) * 0.25))
    return c.image().convert("RGB")


def paint_dots(n: int) -> Image.Image:
    """Sage cotton with small pale dots, for a cushion."""
    c = bt.Cutout(n, n, 647)
    c.fill(np.ones((n, n), np.float32), bt.ramp(bt.SAGE, 0.52 + (c.bloom - 0.5) * 0.3))
    for j in range(9):
        for i in range(10):
            c.blob((i + 0.5 * (j % 2)) * n / 9, (j + 0.5) * n / 9, n * 0.016, n * 0.016, 0.9, CREAM, 0.1)
    return c.image().convert("RGB")


@painter("room", (4096, 2048), (2048, 1024), alpha=False, quality=84)
def paint_room(size):
    """Everything printed, woven or framed in Mila's bedroom, in an atlas of four by two: quilt and
    the three small pictures; the large picture, blanket, basket and cushion."""
    n = size[1] // 2
    return tiles([paint(n) for paint in (paint_quilt, paint_dream, paint_sleeper, paint_moon, paint_mornes, paint_knit, paint_wicker, paint_dots)], 4)


def shrink(img: Image.Image, size: tuple[int, int]) -> Image.Image:
    """Resizes a sheet, colour and alpha apart: Pillow would blacken the colour bled under the
    transparent parts, and the engine's filtering would then draw a dark rim round every leaf."""
    if img.mode != "RGBA":
        return img.resize(size, Image.LANCZOS)
    out = img.convert("RGB").resize(size, Image.LANCZOS)
    out.putalpha(img.getchannel("A").resize(size, Image.LANCZOS))
    return out


def main() -> None:
    """Paints the requested layers and writes masters and runtime exports."""
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default="")
    parser.add_argument("--no-runtime", action="store_true")
    args = parser.parse_args()
    only = set(filter(None, args.only.split(",")))
    MASTER.mkdir(parents=True, exist_ok=True)
    RUNTIME.mkdir(parents=True, exist_ok=True)
    for name, (fn, size, runtime, alpha, quality) in PAINTERS.items():
        if only and name not in only:
            continue
        img = fn(size)
        img.save(MASTER / f"src_{name}.png", optimize=True)
        if not args.no_runtime:
            shrink(img, runtime).save(RUNTIME / f"rt_{name}.webp", quality=quality, method=6, exact=True)
        print(f"{name}: master {img.size} {img.mode}, runtime {runtime}")


if __name__ == "__main__":
    main()
