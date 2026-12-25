"""Halves the largest painted textures for smartphones (rt_<name>.phone.webp, beside each original).

Run from the repository root, after paint_layers.py:

    uv run --with pillow --with numpy art/mila-calebassier/scripts/phone_textures.py

A phone draws these tales on about 540 x 1110 pixels: the full sheets cost it four times the memory
and three times the download for nothing the eye can see. The engine picks them by itself
(src/shared/garden/assets.ts).
"""

from pathlib import Path

from PIL import Image

TEXTURES = Path(__file__).resolve().parents[3] / "src/shared/garden/assets/tex"
NAMES = ("foreground", "garden", "ground", "hedge", "hills", "leaves", "room", "tufts")
QUALITY = 80


def halve(image: Image.Image) -> Image.Image:
    """Half the size; each channel by itself, so the colour bled under the cut-outs is kept."""
    size = (image.width // 2, image.height // 2)
    bands = [band.resize(size, Image.Resampling.LANCZOS) for band in image.split()]
    return Image.merge(image.mode, bands)


def main() -> None:
    """Writes every phone sheet and tells its weight."""
    for name in NAMES:
        source = TEXTURES / f"rt_{name}.webp"
        out = TEXTURES / f"rt_{name}.phone.webp"
        with Image.open(source) as image:
            halve(image).save(out, quality=QUALITY, method=6, exact=True)
        print(f"{name}: {source.stat().st_size // 1024} -> {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
