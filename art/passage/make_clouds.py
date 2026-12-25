"""Paints the clouds a tale opens and closes through (src/shared/passage/nuage-{1,2}.webp).

Run from the repository root:

    uv run --with pillow --with numpy --with scipy art/passage/make_clouds.py

Two drifts of mist: a few wide volumes drawn out and frayed by slow noises, lit from the upper left
through their own thickness; the sky shows through them, and no edge is anywhere to be seen. passage.css and passage.ts turn them
over and grow them into every cloud. They are written into the style sheets, so they must stay
light.
"""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, shift, zoom

OUT = Path(__file__).resolve().parents[2] / "src/shared/passage"
WIDTH, HEIGHT = 960, 640
SCALE = 0.6
# How far the edges spread, how much of the sky the heart hides, and how much the wisps thin it.
DIFFUSE = 1.25
HEART = 0.74
WISPS = 0.35
# From the deepest shade to the full light.
RAMP = np.array(
    [(192, 210, 233), (208, 223, 240), (225, 235, 246), (241, 245, 249), (253, 250, 245)], np.float64
)

Field = np.ndarray
Lump = tuple[float, float, float, float]


def smooth(share: Field) -> Field:
    """Eases a share of 1 in and out."""
    share = np.clip(share, 0, 1)
    return share * share * (3 - 2 * share)


def noise(rng: np.random.Generator, cell: int, octaves: int, drawn: int = 1) -> Field:
    """A slow noise, `cell` px high and `drawn` times as wide, with finer and fainter ones on it."""
    total = np.zeros((HEIGHT, WIDTH))
    for octave in range(octaves):
        size = cell >> octave
        wide = size * drawn
        grid = rng.standard_normal((HEIGHT // size + 5, WIDTH // wide + 5))
        layer = zoom(grid, (size, wide), order=3)[size : size + HEIGHT, wide : wide + WIDTH]
        total += layer / layer.std() * 0.46**octave
    return total / total.std()


def paint(seed: int, lumps: list[Lump]) -> Image.Image:
    """One cloud, see-through round it, from its volumes (x, y, half width, half height)."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:HEIGHT, 0:WIDTH].astype(np.float64)
    clear = np.ones((HEIGHT, WIDTH))
    for cx, cy, rx, ry in lumps:
        clear *= 1 - np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))
    volume = 1 - clear
    curl_x, curl_y = noise(rng, 160, 3) * 40, noise(rng, 160, 3) * 40
    frayed = map_coordinates(noise(rng, 140, 3), [y + curl_y, x + curl_x], order=1, mode="reflect")
    vapour = smooth((volume - 0.2 + 0.15 * frayed * (0.3 + 0.7 * volume)) / DIFFUSE)
    wisps = map_coordinates(noise(rng, 100, 2, 3), [y + curl_y / 2, x + curl_x / 2], order=1, mode="reflect")
    vapour *= 1 - WISPS * smooth(0.5 + 0.4 * wisps)
    # Clear of the frame: no cut edge once grown.
    vapour *= smooth(np.minimum.reduce([x, WIDTH - 1 - x, y, HEIGHT - 1 - y]) / 150)
    vapour = gaussian_filter(vapour, 11)
    alpha = 1 - np.exp(-1.6 * vapour)
    alpha *= HEART / alpha.max()
    # What the light goes through before it comes here.
    veil = gaussian_filter(vapour, 7)
    crossed = sum(shift(veil, (step * 13, step * 7), order=1) for step in range(1, 9))
    light = gaussian_filter(np.exp(-0.09 * crossed), 3)
    seen = light[alpha > 0.2]
    steps = np.clip((light - seen.min()) / np.ptp(seen), 0, 1) ** 0.85 * (len(RAMP) - 1)
    low = np.minimum(steps.astype(int), len(RAMP) - 2)
    part = (steps - low)[..., None]
    colour = RAMP[low] * (1 - part) + RAMP[low + 1] * part
    picture = Image.fromarray(np.dstack([colour, alpha * 255]).clip(0, 255).astype(np.uint8), "RGBA")
    return picture.resize((int(WIDTH * SCALE), int(HEIGHT * SCALE)), Image.Resampling.LANCZOS)


CLOUDS: dict[str, tuple[int, list[Lump]]] = {
    "nuage-1": (
        4,
        [
            (450, 240, 150, 105),
            (320, 330, 130, 95),
            (620, 290, 155, 105),
            (205, 405, 110, 65),
            (755, 395, 125, 70),
            (480, 390, 300, 90),
        ],
    ),
    "nuage-2": (
        11,
        [
            (570, 255, 150, 100),
            (420, 295, 140, 95),
            (710, 335, 125, 85),
            (290, 380, 135, 78),
            (805, 415, 90, 50),
            (550, 400, 290, 85),
        ],
    ),
}


def main() -> None:
    """Writes the pictures and tells their weight."""
    for name, (seed, lumps) in CLOUDS.items():
        out = OUT / f"{name}.webp"
        paint(seed, lumps).save(out, quality=52, alpha_quality=80, method=6)
        print(out.name, out.stat().st_size)


if __name__ == "__main__":
    main()
