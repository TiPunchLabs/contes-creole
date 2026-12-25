import { describe, expect, it } from "vitest";
import { EASY_FPS, FULL_FPS, isDue } from "./pace";

/** Pictures drawn in a second on a screen ticking `hertz` times a second. */
function drawn(hertz: number, fps: number): number {
  let last = 0;
  let count = 0;
  for (let i = 1; i <= hertz; i++) {
    const now = (i * 1000) / hertz;
    if (!isDue(now - last, fps)) continue;
    last = now;
    count++;
  }
  return count;
}

describe("isDue", () => {
  it("draws every frame of a 60 Hz screen at full pace", () => {
    expect(drawn(60, FULL_FPS)).toBe(60);
  });

  it("draws every other frame of a 120 Hz screen at full pace", () => {
    expect(drawn(120, FULL_FPS)).toBe(60);
  });

  it.each([60, 90, 120])("holds 30 pictures a second on a %i Hz screen at easy pace", (hertz) => {
    expect(drawn(hertz, EASY_FPS)).toBe(30);
  });
});
