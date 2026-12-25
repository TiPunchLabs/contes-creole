"""Paints the clouds a tale opens and closes through (src/shared/passage/nuage-{1,2}.webp).

Run from the repository root:

    uv run --with pillow --with numpy --with scipy art/passage/make_clouds.py

Two soft heaps of round puffs, cream where the light falls, blue then lilac below, painted from the
back to the front. passage.css and passage.ts turn them over and grow them into every cloud. They
are written into the style sheets, so they must stay light.
"""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

OUT = Path(__file__).resolve().parents[2] / "src/shared/passage"
WIDTH, HEIGHT = 1440, 960
SCALE = 0.44
# From the deepest shade to the full light.
RAMP = np.array(
    [(104, 126, 184), (126, 158, 208), (160, 196, 229), (201, 224, 242), (240, 243, 243), (255, 248, 234)],
    np.float32,
)
LIGHT = np.array((-0.42, -0.78, 0.46), np.float32)

Lump = tuple[float, float, float]


def heap(rng: np.random.Generator, lumps: list[Lump], base: float) -> list[Lump]:
    """Puffs (x, y, radius) that fill the round `lumps`, from the back to the front."""
    puffs: list[Lump] = []
    for cx, cy, size in lumps:
        for _ in range(int(size / 11)):
            angle = rng.uniform(-np.pi * 1.1, np.pi * 0.1)
            away = size * rng.uniform(0.1, 0.8)
            radius = size * rng.uniform(0.34, 0.62)
            puffs.append((cx + np.cos(angle) * away, cy + np.sin(angle) * away, radius))
        # Down to the foot of the cloud, so that no sky shows through it.
        for y in np.arange(cy + size * 0.2, base - 40, 95):
            for side in (-0.5, 0.0, 0.5):
                radius = size * rng.uniform(0.4, 0.66)
                puffs.append(
                    (cx + size * (side + rng.uniform(-0.2, 0.2)), min(y, base - radius * 0.7), radius)
                )
    left, right = min(x - r for x, _, r in lumps), max(x + r for x, _, r in lumps)
    for x in np.arange(left + 50, right - 40, 90):
        near = min(x - left, right - x) / (right - left)
        radius = 38 + 130 * near * rng.uniform(0.6, 1.25)
        puffs.append((x + rng.uniform(-24, 24), base - radius * rng.uniform(0.45, 0.9), radius))
    return sorted(puffs, key=lambda puff: puff[1] + puff[2] * 0.4)


def paint(seed: int, lumps: list[Lump], base: float) -> Image.Image:
    """One cloud, see-through round it."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:HEIGHT, 0:WIDTH].astype(np.float32)
    wobble = gaussian_filter(rng.standard_normal((HEIGHT, WIDTH)), 26)
    wobble = (wobble / wobble.std()).astype(np.float32)
    grain = gaussian_filter(rng.standard_normal((HEIGHT, WIDTH)), (5, 9))
    grain = (grain / grain.std()).astype(np.float32)
    tone = np.zeros((HEIGHT, WIDTH), np.float32)
    alpha = np.zeros((HEIGHT, WIDTH), np.float32)
    top = min(cy - size for _, cy, size in lumps)
    for px, py, radius in heap(rng, lumps, base):
        dx, dy = (x - px) / radius, (y - py) / radius
        angle = np.arctan2(dy, dx)
        bumps = 5 + int(radius / 22)
        phase = rng.uniform(0, 6)
        # Rounded bumps along the edge, sharp hollows between them.
        edge = 0.9 + 0.13 * np.abs(np.sin(angle * bumps / 2 + phase)) + 0.025 * wobble
        far = np.hypot(dx, dy) / edge
        cover = np.clip((1 - far) * radius / (4 + 0.3 * radius), 0, 1)
        cover = cover * cover * (3 - 2 * cover)
        depth = np.sqrt(np.clip(1 - far * far, 0, 1))
        lit = dx * LIGHT[0] + dy * LIGHT[1] + depth * LIGHT[2]
        fall = (py - top) / (base - top)
        value = 0.56 + 0.4 * lit - 0.3 * fall + 0.022 * grain
        # The puff's own shade gathers on what stands behind it.
        shade = np.clip(1.32 - far, 0, 0.32) / 0.32 * 0.1
        tone -= shade * (1 - cover)
        tone = tone * (1 - cover) + value * cover
        alpha = np.maximum(alpha, cover)
    # Vapour: the volumes melt into one another, the edges and the foot fray into the sky.
    weight = gaussian_filter(alpha, 15) + 1e-3
    tone = 0.45 * tone + 0.55 * gaussian_filter(tone * alpha, 15) / weight
    wisps = gaussian_filter(rng.standard_normal((HEIGHT, WIDTH)), (14, 38))
    wisps = (wisps / wisps.std()).astype(np.float32)
    halo = gaussian_filter(alpha, 24)
    body = np.clip((halo - 0.3 + 0.07 * wisps) / 0.6, 0, 1)
    alpha = 0.35 * alpha * body + 0.65 * body * body * (3 - 2 * body)
    foot = np.clip((base - 10 - y + 26 * wisps) / 170, 0, 1)
    alpha *= foot * foot * (3 - 2 * foot)
    # Clear of the frame: no cut edge once grown.
    frame = np.minimum.reduce([x, WIDTH - 1 - x, y, HEIGHT - 1 - y]) / 50
    alpha *= np.clip(frame, 0, 1)
    steps = np.clip(tone, 0.24 + 0.2 * tone, 1) * (len(RAMP) - 1)
    # A hint of flat tints, as in gouache.
    low = np.floor(steps)
    part = steps - low
    part = 0.8 * part + 0.2 * np.clip((part - 0.32) / 0.36, 0, 1)
    low = low.astype(int)
    high = np.minimum(low + 1, len(RAMP) - 1)
    colour = RAMP[low] * (1 - part[..., None]) + RAMP[high] * part[..., None]
    picture = Image.fromarray(np.dstack([colour, alpha * 255]).clip(0, 255).astype(np.uint8), "RGBA")
    return picture.resize((int(WIDTH * SCALE), int(HEIGHT * SCALE)), Image.Resampling.LANCZOS)


CLOUDS: dict[str, tuple[int, list[Lump], float]] = {
    "nuage-1": (
        4,
        [
            (620, 300, 215),
            (400, 470, 190),
            (860, 440, 215),
            (1090, 600, 170),
            (275, 640, 140),
            (640, 600, 230),
            (1260, 720, 95),
        ],
        850,
    ),
    "nuage-2": (
        11,
        [
            (980, 380, 200),
            (760, 500, 190),
            (1150, 560, 170),
            (520, 600, 170),
            (290, 690, 130),
            (850, 640, 200),
        ],
        840,
    ),
}


def main() -> None:
    """Writes the pictures and tells their weight."""
    for name, (seed, lumps, base) in CLOUDS.items():
        out = OUT / f"{name}.webp"
        paint(seed, lumps, base).save(out, quality=46, alpha_quality=88, method=6)
        print(out.name, out.stat().st_size)


if __name__ == "__main__":
    main()
