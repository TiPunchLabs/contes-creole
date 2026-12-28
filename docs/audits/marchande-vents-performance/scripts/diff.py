"""Compares two folders of captures picture by picture.

Usage: python3 diff.py before_dir after_dir [out.json] [--sheets dir --worst N]
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

# A channel step under this is a dithering wobble, not something seen.
SEEN = 24


def compare(a: Path, b: Path) -> dict[str, float]:
    """Mean channel difference and share of pixels that visibly differ."""
    x = np.asarray(Image.open(a).convert("RGB"), dtype=np.int16)
    y = np.asarray(Image.open(b).convert("RGB"), dtype=np.int16)
    if x.shape != y.shape:
        return {"mean": 255.0, "seen": 1.0}
    d = np.abs(x - y)
    return {
        "mean": round(float(d.mean()), 4),
        "seen": round(float((d.max(axis=2) > SEEN).mean()), 6),
    }


def sheet(a: Path, b: Path, out: Path) -> None:
    """Before, after and the difference amplified, side by side."""
    x = Image.open(a).convert("RGB")
    y = Image.open(b).convert("RGB")
    d = np.abs(np.asarray(x, dtype=np.int16) - np.asarray(y, dtype=np.int16))
    heat = Image.fromarray(np.clip(d * 6, 0, 255).astype(np.uint8))
    w, h = x.size
    board = Image.new("RGB", (w * 3 + 16, h), "white")
    for i, picture in enumerate((x, y, heat)):
        board.paste(picture, (i * (w + 8), 0))
    board.save(out, quality=82)


def main() -> None:
    """Compares every picture of the first folder with its namesake."""
    parser = argparse.ArgumentParser()
    parser.add_argument("before", type=Path)
    parser.add_argument("after", type=Path)
    parser.add_argument("out", type=Path, nargs="?")
    parser.add_argument("--sheets", type=Path)
    parser.add_argument("--worst", type=int, default=6)
    args = parser.parse_args()
    rows = {
        p.name: compare(p, args.after / p.name)
        for p in sorted(args.before.glob("*.png"))
    }
    worst = sorted(rows, key=lambda n: (rows[n]["seen"], rows[n]["mean"]), reverse=True)
    for name in worst[: args.worst]:
        print(name, rows[name])
    identical = sum(r["mean"] == 0 for r in rows.values())
    seen = [r["seen"] for r in rows.values()]
    print(
        f"{len(rows)} pictures, {identical} identical, "
        f"visible share median {np.median(seen):.5f}, max {max(seen):.5f}"
    )
    if args.out:
        args.out.write_text(json.dumps(rows, indent=1))
    if args.sheets:
        args.sheets.mkdir(parents=True, exist_ok=True)
        for name in worst[: args.worst]:
            sheet(
                args.before / name,
                args.after / name,
                args.sheets / f"{Path(name).stem}.jpg",
            )


if __name__ == "__main__":
    main()
