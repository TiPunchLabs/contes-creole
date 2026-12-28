"""Builds mesures-avant.json and mesures-apres.json, same schema, from the raw runs.

Usage: python3 assemble.py <folder of raw runs> <out folder>
"""

import json
import statistics
import sys
from pathlib import Path

PAGE_METRICS = {
    "fps": lambda p: p["fps"],
    "intervalP95Ms": lambda p: p["intervalMs"]["p95"],
    "cpuMedianMs": lambda p: p["cpuMs"]["median"],
    "cpuP95Ms": lambda p: p["cpuMs"]["p95"],
    "gpuMedianMs": lambda p: p["gpuMs"]["median"],
    "gpuP95Ms": lambda p: p["gpuMs"]["p95"],
    "sceneCalls": lambda p: p["withoutShadows"]["calls"]["scene"],
    "sceneTriangles": lambda p: p["withoutShadows"]["triangles"]["scene"],
    "shadowCalls": lambda p: p["withShadows"]["calls"]["shadow"],
    "shadowTriangles": lambda p: p["withShadows"]["triangles"]["shadow"],
    "cpuMedianWithShadowsMs": lambda p: p["withShadows"]["cpuMs"]["median"],
    "cpuMedianWithoutShadowsMs": lambda p: p["withoutShadows"]["cpuMs"]["median"],
    "turnShownMs": lambda p: p["turn"]["shownMs"] if p["turn"] else None,
    "turnWorstFrameCpuMs": lambda p: p["turn"]["worstFrameCpuMs"] if p["turn"] else None,
    "textures": lambda p: p["memory"]["textures"],
    "buffers": lambda p: p["memory"]["buffers"],
    "programs": lambda p: p["memory"]["programs"],
    "jsHeapMB": lambda p: p["memory"]["jsHeapMB"],
}


def spread(values: list[float | None]) -> dict[str, float] | None:
    """Median, lowest and highest of the repetitions that gave a value."""
    seen = [v for v in values if v is not None]
    if not seen:
        return None
    return {
        "median": round(statistics.median(seen), 3),
        "min": min(seen),
        "max": max(seen),
    }


def aggregate(run: dict) -> dict:
    """Per profile and page, each metric across the repetitions."""
    profiles: dict[str, list] = {}
    for r in run["runs"]:
        profiles.setdefault(r["profile"], []).append(r)
    return {
        name: {
            "loadMs": spread([r["loadMs"] for r in runs]),
            "firstPictureMs": spread([r["firstPictureMs"] for r in runs]),
            "pages": {
                f"p{i + 1:02d}": {
                    key: spread([metric(r["pages"][i]) for r in runs])
                    for key, metric in PAGE_METRICS.items()
                }
                for i in range(len(runs[0]["pages"]))
            },
        }
        for name, runs in profiles.items()
    }


def main() -> None:
    """Writes the two files."""
    raw, out = Path(sys.argv[1]), Path(sys.argv[2])
    for label, key, build in (
        ("avant", "before", "59c1a2b, untouched"),
        ("apres", "after", "59c1a2b plus the uncommitted changes of this mission"),
    ):
        scenarios = {
            "normal": json.loads((raw / f"{key}-main.json").read_text()),
            "cpuThrottled4x": json.loads((raw / f"{key}-slow.json").read_text()),
        }
        document = {
            "schema": 1,
            "build": build,
            "aggregates": {n: aggregate(r) for n, r in scenarios.items()},
            "experiments": json.loads((raw / f"exp-{key}.json").read_text()),
            "unavailable": {
                "androidDevice": "no device listed by `adb devices`: every phone figure is an emulation",
                "gpuMemory": "not readable from WebGL; object counts are given instead",
                "narrativeCpuSplit": "animation and submission share one CPU figure per frame",
                "compileTime": "not separated from loading time",
            },
            "samples": scenarios,
            # Extra series: a context without WEBGL_multi_draw, and GPU times with the two builds
            # taking turns (the figures to trust for the GPU).
            "noMultiDraw4x": aggregate(json.loads((raw / f"{key}-nomd.json").read_text())),
            "gpuAlternating": [
                r
                for r in json.loads((raw / "alternate.json").read_text())
                if r["build"] == key
            ],
        }
        (out / f"mesures-{label}.json").write_text(
            json.dumps(document, separators=(",", ":"))
        )


if __name__ == "__main__":
    main()
