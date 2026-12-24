import { describe, expect, it } from "vitest";

import { groundUnder } from "./plan";

describe("groundUnder", () => {
  it("never lifts or drops a walker at once at the edge of a terrace or of the street", () => {
    const step = 0.02;
    for (let z = -2; z <= 9; z += 0.5)
      for (let x = 0; x < 40; x += step)
        expect(Math.abs(groundUnder(x + step, z) - groundUnder(x, z))).toBeLessThan(0.04);
  });
});
