// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { climb, createLoader, valueAt } from "./loader";

describe("the count of a tale being prepared", () => {
  // happy-dom reports a cancelled animation as an unhandled rejection; browsers do not.
  beforeEach(() => {
    vi.spyOn(Element.prototype, "animate").mockImplementation(
      () => ({ cancel: () => undefined }) as unknown as Animation,
    );
  });
  afterEach(() => vi.restoreAllMocks());

  it("goes to what is ready, then creeps on without reaching what is not", () => {
    const ticks = climb(5, 35, 70);
    const values = ticks.map(({ value }) => value);
    expect(values).toEqual(Array.from({ length: 65 }, (_, i) => i + 5));
    expect(ticks.every(({ at }, i) => i === 0 || at > ticks[i - 1].at)).toBe(true);
    expect(valueAt(ticks, 0)).toBe(5);
    expect(valueAt(ticks, 400)).toBeGreaterThanOrEqual(35);
    expect(valueAt(ticks, 1e9)).toBe(69);
  });

  it("never goes back, and ends on 100", () => {
    expect(climb(60, 35, 50)).toEqual([{ at: 0, value: 60 }]);
    expect(climb(97, 100, 100).at(-1)?.value).toBe(100);
  });

  it("speaks the reading language, and starts again from 0", () => {
    const loader = createLoader(document.body);
    const bar = document.querySelector('[role="progressbar"]');
    const own = document.querySelector<HTMLElement>(".app-loader");
    const text = document.querySelector<HTMLElement>(".app-loader-text");
    loader.start("fr");
    expect([own?.lang, text?.textContent]).toEqual(["fr", "Le conte se charge…"]);
    loader.reach(100);
    expect(bar?.getAttribute("aria-valuenow")).toBe("100");
    loader.start("gcf");
    expect([own?.lang, text?.textContent]).toEqual(["gcf", "Kont-la ka chajé…"]);
    loader.start("es");
    expect([own?.lang, text?.textContent]).toEqual(["es", "El cuento se está cargando…"]);
    expect(bar?.getAttribute("aria-valuenow")).toBe("0");
  });
});
