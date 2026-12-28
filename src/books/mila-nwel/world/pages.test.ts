import { STAGING } from "../staging";
import { heightAt, CHAIRS, FREE_CHAIR } from "@shared/quarter/plan";
import { createFrame, type Frame, PAGES, resetFrame, STATE } from "./pages";
import { LAMPS } from "@shared/quarter/set";
import { describe, expect, it } from "vitest";

const IDS = Object.keys(PAGES);

/** The frame of a page at one instant of its own clock. */
function at(id: string, t: number): Frame {
  const frame = resetFrame(createFrame());
  PAGES[id].run(t, frame);
  return frame;
}

const last = (id: string): Frame => at(id, PAGES[id].seconds);

describe("the twelve pages", () => {
  it("each have a timeline, a declared state and a staging", () => {
    expect(IDS).toHaveLength(12);
    expect(Object.keys(STATE)).toEqual(IDS);
    expect(Object.keys(STAGING)).toEqual(IDS);
  });

  it.each(IDS)("%s leaves the lights, the grains and the chacha the story says", (id) => {
    const f = last(id);
    const state = STATE[id];
    // The evening's windows are softer than those that come back in the dark.
    expect(LAMPS.filter((l) => f.lamps[l] > 0.75)).toEqual(
      LAMPS.filter((l) => state.lamps.includes(l)),
    );
    for (const lamp of LAMPS)
      if (!state.lamps.includes(lamp)) expect(f.lamps[lamp]).toBeLessThan(0.02);
    expect(f.grains.filter((g) => g.glow > 0.05)).toHaveLength(state.grains);
    expect(f.chacha === null ? "none" : "at" in f.chacha ? "table" : "hand").toBe(state.chacha);
  });

  it.each(IDS)("%s holds its last state: nothing is played again", (id) => {
    const seconds = PAGES[id].seconds;
    const end = at(id, seconds);
    for (const later of [seconds + 5, seconds + 60]) {
      const f = at(id, later);
      expect(f.lamps).toEqual(end.lamps);
      expect(f.crown).toBeCloseTo(end.crown, 5);
      expect(f.gate).toBeCloseTo(end.gate, 5);
      expect(f.chair).toEqual(end.chair);
      expect(f.book.turn).toBe(end.book.turn);
    }
  });

  it.each(IDS)("%s is the same picture however it is reached", (id) => {
    const frame = resetFrame(createFrame());
    for (const other of IDS) PAGES[other].run(3, resetFrame(frame));
    PAGES[id].run(2.5, resetFrame(frame));
    const fresh = at(id, 2.5);
    expect(frame.lamps).toEqual(fresh.lamps);
    expect(frame.grains).toEqual(fresh.grains);
    expect(frame.cast.mila.x).toBe(fresh.cast.mila.x);
    expect(frame.cast.mila.visible).toBe(fresh.cast.mila.visible);
  });

  it.each(IDS)("%s never turns a light on in one step", (id) => {
    let before = at(id, 0);
    for (let t = 1 / 30; t < PAGES[id].seconds; t += 1 / 30) {
      const now = at(id, t);
      for (const lamp of LAMPS)
        expect(Math.abs(now.lamps[lamp] - before.lamps[lamp])).toBeLessThan(0.2);
      before = now;
    }
  });

  it.each(IDS)("%s keeps everybody on the ground, and nobody jumps", (id) => {
    let before = at(id, 0);
    for (let t = 0.05; t < PAGES[id].seconds; t += 0.05) {
      const now = at(id, t);
      for (const [name, p] of Object.entries(now.cast)) {
        const q = before.cast[name as keyof typeof before.cast];
        if (!p.visible || !q.visible) continue;
        expect(Math.hypot(p.x - q.x, p.z - q.z), `${name} at ${t}`).toBeLessThan(0.15);
        expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true);
      }
      before = now;
    }
  });
});

describe("walks", () => {
  it.each(IDS)("%s moves nobody without steps", (id) => {
    let before = at(id, 0);
    for (let t = 0.05; t < PAGES[id].seconds; t += 0.05) {
      const now = at(id, t);
      for (const [name, p] of Object.entries(now.cast)) {
        const q = before.cast[name as keyof typeof before.cast];
        if (!p.visible || !q.visible || p.path > 0 || q.path > 0) continue;
        expect(Math.hypot(p.x - q.x, p.z - q.z), `${name} at ${t.toFixed(2)}`).toBeLessThan(1e-4);
      }
      before = now;
    }
  });

  it.each(IDS)("%s lets people go at a walking pace: no slow motion, no run", (id) => {
    for (let t = 0; t < PAGES[id].seconds; t += 0.1)
      for (const [name, p] of Object.entries(at(id, t).cast)) {
        // A single step, or a chair pushed along, has no cruising speed to judge.
        if (!p.visible || p.path < 1) continue;
        expect(p.pace, name).toBeGreaterThan(0.65);
        expect(p.pace, name).toBeLessThan(1.25);
      }
  });
});

describe("the story's own objects", () => {
  it.each(IDS)("%s moves the book only in somebody's hands", (id) => {
    /** Distance from the book to the nearest hand that has a task there. */
    const toHand = (f: Frame, [x, y, z]: readonly number[]): number =>
      Math.min(
        ...Object.values(f.cast).flatMap((p) =>
          p.visible
            ? [p.left, p.right].map((g) =>
                g && !g.free ? Math.hypot(g.at.x - x, g.at.y - y, g.at.z - z) : Infinity,
              )
            : [],
        ),
      );
    let before = at(id, 0);
    for (let t = 0.05; t < PAGES[id].seconds; t += 0.05) {
      const now = at(id, t);
      const [a, b] = [before.book.spot, now.book.spot];
      if (a && b && "at" in a && "at" in b) {
        const moved = Math.hypot(...a.at.map((v, i) => v - b.at[i]));
        if (moved > 0.0005) expect(toHand(now, b.at), `at ${t.toFixed(2)}`).toBeLessThan(0.21);
      }
      before = now;
    }
  });

  it("count thirteen chairs: twelve and the free one", () => {
    expect(CHAIRS.length + 1).toBe(13);
    expect(FREE_CHAIR).toBeDefined();
  });

  it("light the terrace and the garland only once the child has answered", () => {
    const before = at("p11", 0);
    expect(before.lamps.A + before.lamps.garland + before.crown).toBe(0);
    expect(last("p11").crown).toBeGreaterThan(0.95);
  });

  it("free the chair again when the reader goes back from page 11 to page 10", () => {
    expect(last("p10").chair).toEqual(FREE_CHAIR.set);
  });

  it("show a blank page after the written verse", () => {
    expect(at("p12", 0).book).toMatchObject({ spread: "verse", turn: 0 });
    expect(last("p12").book.turn).toBeCloseTo(1, 5);
  });
});

describe("the children of page 7", () => {
  /** How high the two of them ever are between two instants, `beyond` seconds after the page's end. */
  const highest = (from: number, to: number, beyond = false): number => {
    let high = 0;
    for (let t = from; t < to; t += 0.05) {
      const f = resetFrame(createFrame());
      if (beyond) f.beyond = t;
      PAGES.p07.run(beyond ? PAGES.p07.seconds : t, f);
      high = Math.max(high, f.hop.boy ?? 0, f.hop.small ?? 0);
    }
    return high;
  };

  it("jump for joy once the light is back, not before, and again while the page is read", () => {
    expect(highest(0, 8)).toBe(0);
    expect(highest(8, 12)).toBeGreaterThan(0.1);
    expect(highest(20, 28, true)).toBeGreaterThan(0.1);
  });
});
