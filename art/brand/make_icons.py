"""Builds the site's icons and share image.

Run from the repository root:

    uv run --with pillow --with numpy art/brand/make_icons.py [path/to/owner-logo.png]

Without an argument the committed master (art/brand/tipunchlabs-mark.png) is used as it is. With
the owner's export as argument, the master is made again from it first: the export's shapes are
almost opaque (alpha 250 to 254) over a faint haze (alpha 1 to 15), so the alpha is stretched to
plain 0 and 255 with the edges kept smooth, the mark is cropped and centred on a square.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
MASTER = ROOT / "art/brand/tipunchlabs-mark.png"
PUBLIC = ROOT / "public"
HERO = PUBLIC / "hero/tree-wide-1920.webp"

MASTER_SIZE = 1024
# Alpha below LOW becomes transparent, above HIGH opaque, linear between.
LOW, HIGH = 24, 240
# Share of the square left empty around the mark.
MARGIN = 0.04
# The site's cream paper (tokens.css --creme): behind the mark where a platform wants no alpha.
CREAM = (249, 246, 236)
SHARE_SIZE = (1200, 630)


def clean_master(source: Path) -> Image.Image:
    """The owner's export with a clean alpha, cropped to the mark and centred on a square."""
    pixels = np.array(Image.open(source).convert("RGBA")).astype(np.float32)
    alpha = np.clip((pixels[..., 3] - LOW) / (HIGH - LOW), 0, 1)
    pixels[..., 3] = np.round(alpha * 255)
    mark = Image.fromarray(pixels.astype(np.uint8), "RGBA")
    mark = mark.crop(mark.getchannel("A").getbbox())
    inner = round(MASTER_SIZE * (1 - 2 * MARGIN))
    mark.thumbnail((inner, inner), Image.LANCZOS)
    square = Image.new("RGBA", (MASTER_SIZE, MASTER_SIZE), (0, 0, 0, 0))
    square.alpha_composite(
        mark, ((MASTER_SIZE - mark.width) // 2, (MASTER_SIZE - mark.height) // 2)
    )
    return square


def sized(master: Image.Image, size: int) -> Image.Image:
    """The mark at one size, transparent background."""
    return master.resize((size, size), Image.LANCZOS)


def on_cream(master: Image.Image, size: int, inset: float) -> Image.Image:
    """The mark on the cream paper, `inset` of the side left around it: no alpha."""
    tile = Image.new("RGBA", (size, size), (*CREAM, 255))
    inner = round(size * (1 - 2 * inset))
    tile.alpha_composite(sized(master, inner), ((size - inner) // 2,) * 2)
    return tile.convert("RGB")


def share_image() -> Image.Image:
    """The tree scene's still picture cut to the 1200 x 630 of a link preview."""
    width, height = SHARE_SIZE
    still = Image.open(HERO).convert("RGB")
    scaled = still.resize((width, round(still.height * width / still.width)), Image.LANCZOS)
    top = (scaled.height - height) // 2
    return scaled.crop((0, top, width, top + height))


def main() -> None:
    """Writes the master when a source is given, then every icon and the share image."""
    if len(sys.argv) > 1:
        clean_master(Path(sys.argv[1])).save(MASTER, optimize=True)
    master = Image.open(MASTER).convert("RGBA")
    sized(master, 48).save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    sized(master, 32).save(PUBLIC / "favicon-32.png", optimize=True)
    sized(master, 192).save(PUBLIC / "icon-192.png", optimize=True)
    sized(master, 512).save(PUBLIC / "icon-512.png", optimize=True)
    on_cream(master, 180, 0.1).save(PUBLIC / "apple-touch-icon.png", optimize=True)
    (PUBLIC / "og").mkdir(exist_ok=True)
    share_image().save(PUBLIC / "og/pyebwa-a-konesans.jpg", quality=86, optimize=True, progressive=True)


if __name__ == "__main__":
    main()
