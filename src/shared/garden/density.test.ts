import { afterEach, describe, expect, it, vi } from "vitest";
import { createDensity } from "./density";

/** Plays `count` frames of `ms` each and returns the pixel ratio the picture ends with. */
function play(frames: readonly [count: number, ms: number][], from: number, fps?: number): number {
  let now = 1000;
  let ratio = from;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const density = createDensity(
    () => ratio,
    (next) => (ratio = next),
  );
  density.tick(false, fps);
  for (const [count, ms] of frames)
    for (let i = 0; i < count; i++) {
      now += ms;
      density.tick(false, fps);
    }
  return ratio;
}

describe("createDensity", () => {
  afterEach(() => vi.restoreAllMocks());

  it("leaves a fluid tale alone", () => {
    expect(play([[600, 16.7]], 1.5)).toBe(1.5);
  });

  it("lightens the picture of a machine that hardly moves at all", () => {
    expect(play([[20, 700]], 1.5)).toBe(0.75);
  });

  it("ignores a tab coming back", () => {
    const back: [number, number][] = [
      [200, 16.7],
      [1, 60000],
      [200, 16.7],
    ];
    expect(play(back, 1.5)).toBe(1.5);
  });

  it("takes back a step that gains nothing on a screen held at 30 frames", () => {
    expect(play([[300, 33.3]], 1.5)).toBe(1.5);
  });

  it("does not take the easy pace for a slow machine", () => {
    expect(play([[300, 33.3]], 1, 30)).toBe(1);
  });
});
