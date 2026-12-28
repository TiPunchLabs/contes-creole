"""Builds the measure files of Ti Kannot, same schema as the other tale's, for three builds.

Usage: python3 assemble.py <folder of raw runs> <out folder>
"""

import json
import sys
from pathlib import Path

sys.path.insert(
    0, str(Path(__file__).parents[2] / "marchande-vents-performance" / "scripts")
)
from assemble import PAGE_METRICS, aggregate  # noqa: E402


def scene(page: dict, key: str) -> float:
    """Scene figures of the frames that redraw the shadows, where there are such frames."""
    side = "withShadows" if page["withShadows"]["frames"] else "withoutShadows"
    return page[side][key]["scene"]


# This tale redraws its shadow map at every frame, when it has one.
PAGE_METRICS["sceneCalls"] = lambda p: scene(p, "calls")
PAGE_METRICS["sceneTriangles"] = lambda p: scene(p, "triangles")

BUILDS = {
    "avant": ("main at 43450e4, as published", "before-main", "before-slow", None),
    "reference-sonde": (
        "as published, with only the speed trial fixed",
        "base-full",
        "base-slow4",
        "exp-probe",
    ),
    "apres": ("the changes of this mission", "final-full", "final-slow4", "exp-final"),
}


def main() -> None:
    """Writes one file a build."""
    raw, out = Path(sys.argv[1]), Path(sys.argv[2])
    read = lambda name: json.loads((raw / f"{name}.json").read_text())  # noqa: E731
    for label, (build, normal, throttled, experiments) in BUILDS.items():
        scenarios = {"normal": read(normal), "cpuThrottled4x": read(throttled)}
        document = {
            "schema": 1,
            "build": build,
            "aggregates": {n: aggregate(r) for n, r in scenarios.items()},
            "experiments": read(experiments) if experiments else None,
            "unavailable": {
                "androidDevice": "no device listed by `adb devices`: every phone figure is an emulation",
                "gpuMemory": "not readable from WebGL; object counts are given instead",
                "narrativeCpuSplit": "animation and submission share one CPU figure per frame",
                "compileTime": "not separated from loading time",
                "shadowFigures": "null where the build draws no shadow pass (published, on phones)",
                **(
                    {}
                    if experiments
                    else {"experiments": "passes not timed on the published build"}
                ),
            },
            "samples": scenarios,
            # GPU times with two builds taking turns: the figures to trust for the GPU.
            "gpuAlternating": {
                "publishedThenFinal": read("alt-orig-final"),
                "probeReferenceThenFinal": read("alt-base-final"),
            },
        }
        (out / f"mesures-{label}.json").write_text(
            json.dumps(document, separators=(",", ":"))
        )


if __name__ == "__main__":
    main()
