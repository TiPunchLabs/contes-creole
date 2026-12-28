import { describe, expect, it } from "vitest";
import { STAGING } from "../staging";
import { DROPS } from "./fx";
import { createFrame, PAGES, resetFrame, type Frame } from "./pages";

const ids = Object.keys(PAGES);

/** The picture of a page at an instant, after whatever `frame` held before. */
function at(id: string, t: number, frame: Frame = createFrame()): Frame {
  const f = resetFrame(frame);
  PAGES[id].run(t, f);
  return f;
}

const plain = (f: Frame): unknown =>
  JSON.parse(
    JSON.stringify(f, (key, value: unknown) => (key === "trail" ? undefined : value)),
  ) as unknown;

describe("marchande-vents: pages", () => {
  it("has the twelve pages of the story, each staged", () => {
    expect(ids).toEqual(Array.from({ length: 12 }, (_, i) => `p${String(i + 1).padStart(2, "0")}`));
    expect(Object.keys(STAGING)).toEqual(ids);
  });

  it("composes every instant of every page from numbers only", () => {
    for (const id of ids) {
      for (let t = 0; t <= PAGES[id].seconds; t += 0.25) {
        const text = JSON.stringify(at(id, t), (_key, value: unknown) =>
          typeof value === "number" && !Number.isFinite(value) ? "BAD" : value,
        );
        expect(text, `${id} at ${t}s`).not.toContain('"BAD"');
      }
    }
  });

  it("gives the same picture whatever page was read before (replay resets everything)", () => {
    const used = createFrame();
    for (const id of ids) {
      const fresh = plain(at(id, 2));
      for (const other of ids) at(other, PAGES[other].seconds, used);
      expect(plain(at(id, 2, used)), id).toEqual(fresh);
    }
  });

  it("closes every mouth once a page is over", () => {
    for (const id of ids) {
      for (const [name, open] of Object.entries(at(id, PAGES[id].seconds).voice)) {
        expect(open, `${id} ${name}`).toBeLessThan(0.01);
      }
    }
  });

  it("lets the fall come down, and sends its drops up beside it", () => {
    expect(at("p05", 3).fx.water).toBeGreaterThan(at("p05", 1).fx.water);
    expect(at("p06", 6).fx.water).toBeGreaterThan(at("p06", 4).fx.water);
    expect(at("p05", 1.1).fx.drops.length).toBeGreaterThan(8);
  });

  it("never asks for more drops than the scene holds", () => {
    for (const id of ids)
      for (let t = 0; t <= PAGES[id].seconds; t += 0.1)
        expect(at(id, t).fx.drops.length, `${id} at ${t}s`).toBeLessThanOrEqual(DROPS);
  });

  it("builds the castles of foam for one wave and lets them fall", () => {
    expect(at("p08", 0).fx.castle).toBe(0);
    expect(at("p08", 4.6).fx.castle).toBeGreaterThan(0.99);
    expect(at("p08", 9).fx.castleFall).toBeGreaterThan(0.99);
  });

  it("bows the still palm only after the child", () => {
    expect(at("p07", 3.2).fx.bow).toBe(0);
    expect(at("p07", 4.8).fx.bow).toBeGreaterThan(0.9);
  });
});
