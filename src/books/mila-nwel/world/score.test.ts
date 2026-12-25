import { describe, expect, it } from "vitest";
import { createFrame, PAGES, resetFrame, type Frame } from "./pages";
import { BEATS, SCORE, SONG } from "./score";
import { ANSWERS, noTouch, TOUCH_SECONDS, touchAt, TOUCHABLES } from "./touch";

const IDS = Object.keys(PAGES);
const NEVER = { chacha: Infinity, ka: Infinity };

/** The frame of a page at one instant, `since` seconds after its instruments were touched. */
function at(id: string, t: number, since?: number): Frame {
  const frame = resetFrame(createFrame());
  if (since !== undefined) touchAt({ chacha: since, ka: since }, frame.touch);
  PAGES[id].run(t, frame);
  return frame;
}

describe("the score", () => {
  it("has every page, and each sound within its page", () => {
    expect(Object.keys(SCORE)).toEqual(IDS);
    for (const id of IDS)
      for (const cue of SCORE[id]) {
        expect(cue.t, id).toBeGreaterThanOrEqual(0);
        expect(cue.t + (cue.length ?? 0), id).toBeLessThanOrEqual(PAGES[id].seconds);
      }
  });

  it("leaves the hole in the song: nobody hums on page 4", () => {
    expect(SCORE.p04.some((cue) => cue.play === "hum")).toBe(false);
  });

  it("gives Man Yaya's three notes back as the beginning of the carol", () => {
    const hummed = SCORE.p03.filter((cue) => cue.play === "hum").map((cue) => cue.pitch);
    expect(hummed).toEqual(SONG.night.slice(0, 3).map(([pitch]) => pitch));
  });

  it("opens the mouth of whoever hums", () => {
    for (const id of IDS)
      for (const cue of SCORE[id]) {
        if (cue.play !== "hum" || !cue.singer) continue;
        const who =
          cue.singer === "child"
            ? (["boy", "tall", "small", "guest"] as const)
            : ([cue.singer] as const);
        const { voice } = at(id, cue.t + 0.2);
        expect(Math.max(...who.map((n) => voice[n] ?? 0)), `${id} ${cue.t}`).toBeGreaterThan(0.1);
      }
  });

  it("sounds the chacha when the wrist has fallen", () => {
    const still = at("p03", 2.4).cast.mila.left?.at.y ?? 0;
    for (const t of BEATS.p03.chacha)
      expect(at("p03", t).cast.mila.left?.at.y).toBeGreaterThan(still + 0.005);
  });
});

describe("a touch", () => {
  it("is nothing at rest, and over when it says", () => {
    expect(touchAt({ ...NEVER }, noTouch())).toEqual(noTouch());
    expect(touchAt({ ...TOUCH_SECONDS }, noTouch())).toEqual(noTouch());
    for (const name of TOUCHABLES)
      for (const answer of ANSWERS[name]) expect(answer.t).toBeLessThan(TOUCH_SECONDS[name]);
  });

  it("moves the hand that holds the instrument, a little", () => {
    const hand = (since?: number) => at("p05", 12, since).cast.jo.right?.at;
    expect(hand(0.11)?.distanceTo(hand()!)).toBeGreaterThan(0.05);
    expect(hand(0.24)?.distanceTo(hand()!)).toBeLessThan(0.01);
    for (let s = 0; s < 1.4; s += 0.05) {
      expect(hand(s)?.distanceTo(hand()!)).toBeLessThan(0.12);
    }
  });

  it.each(IDS)("%s keeps its lights and its people where they are", (id) => {
    const seconds = PAGES[id].seconds;
    const [calm, stirred] = [at(id, seconds), at(id, seconds, 0.4)];
    expect(stirred.lamps).toEqual(calm.lamps);
    expect(stirred.grains).toEqual(calm.grains);
    expect(stirred.cast.mila.x).toBe(calm.cast.mila.x);
  });
});
