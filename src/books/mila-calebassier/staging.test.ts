import { describe, expect, it } from "vitest";
import { foregroundFoot, STAGING } from "./staging";
import LAYOUT from "./world/layout.json";
import { MASSES } from "./world/masses";

/** Half widths of beaten earth: the garden path, and the lane that runs past the gate. */
const PATH = 1.05;
const LANE = 2.1;

/** Distance from a place to the middle of the garden path. */
function toPath(x: number, z: number): number {
  const points = LAYOUT.path;
  return Math.min(
    ...points.slice(1).map(([bx, bz], i) => {
      const [ax, az] = points[i];
      const [dx, dz] = [bx - ax, bz - az];
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - ax - dx * t, z - az - dz * t);
    }),
  );
}

/** Whether a plant at this place would stand where people walk. */
function inTheWay(x: number, z: number): boolean {
  const gate = LAYOUT.gate.at[0];
  return toPath(x, z) < PATH || (x > gate && Math.abs(x - gate - 1.6) < LANE);
}

describe("the plants of the garden", () => {
  it("leave the path and the lane free on every page", () => {
    const planted = Object.entries(STAGING).flatMap(([id, page]) =>
      (["wide", "tall"] as const).flatMap((mode) =>
        page[mode].foreground.map((f) => ({ id, mode, at: foregroundFoot(page[mode], f) })),
      ),
    );
    expect(planted.filter(({ at }) => inTheWay(...at))).toEqual([]);
    expect(MASSES.filter(([, , x, z]) => inTheWay(x, z))).toEqual([]);
  });
});
