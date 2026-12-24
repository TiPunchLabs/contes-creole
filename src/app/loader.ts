import type { ReadingLang } from "./languages";
import { READER_STRINGS } from "./strings";

/** One moment of the count: `value` (0 to 100) is shown from `at` ms on. */
export interface Tick {
  at: number;
  value: number;
}

/** Time to catch up with what is done, then how slowly the count creeps on through what is not. */
const CATCH_UP_MS = 350;
const CREEP_MS = 2500;

/**
 * The count from `from`: quickly to `done`, what is known to be ready, then slower and slower
 * towards `next`, the share of the step under way, which it never reaches by itself. It never goes back.
 */
export function climb(from: number, done: number, next: number): Tick[] {
  const floor = Math.max(from, done);
  const ticks: Tick[] = [{ at: 0, value: from }];
  for (let value = from + 1; value <= floor; value += 1)
    ticks.push({ at: (CATCH_UP_MS * (value - from)) / (floor - from), value });
  const start = floor > from ? CATCH_UP_MS : 0;
  for (let value = floor + 1; value < next; value += 1)
    ticks.push({ at: start - CREEP_MS * Math.log(1 - (value - floor) / (next - floor)), value });
  return ticks;
}

/** The value shown `elapsed` ms after the count started. */
export const valueAt = (ticks: readonly Tick[], elapsed: number): number =>
  ticks.reduce((shown, { at, value }) => (at <= elapsed ? value : shown), ticks[0].value);

export interface Loader {
  /** Starts again from 0, in the reading language. */
  start(lang: ReadingLang): void;
  /** `done` of 100 are ready; the count creeps towards `next` until told more. */
  reach(done: number, next?: number): void;
  hide(): void;
}

/**
 * The sign of waiting while a tale is prepared: a sentence, a bar and a percentage. Building a
 * world holds the page's scripts for seconds, so the count is played ahead as transform animations,
 * which the browser goes on drawing meanwhile: the number is a strip of figures behind a window.
 */
export function createLoader(parent: HTMLElement): Loader {
  const el = document.createElement("div");
  el.className = "app-loader";
  el.hidden = true;
  const figures = Array.from({ length: 101 }, (_, value) => value).join("\n");
  el.innerHTML = `
    <p class="app-loader-text" role="status"></p>
    <p class="app-loader-count" aria-hidden="true"><span class="app-loader-window"><span class="app-loader-figures">${figures}</span></span>&nbsp;%</p>
    <div class="app-loader-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span class="app-loader-fill"></span></div>`;
  parent.append(el);
  const part = (name: string): HTMLElement =>
    el.querySelector<HTMLElement>(`.app-loader-${name}`) as HTMLElement;
  const [text, strip, bar, fill] = ["text", "figures", "bar", "fill"].map(part);
  let ticks: Tick[] = [{ at: 0, value: 0 }];
  let since = 0;
  let playing: Animation[] = [];

  /** Plays `next` on the strip and the bar, both holding each value until the following one. */
  function play(next: Tick[]): void {
    playing.forEach((animation) => animation.cancel());
    playing = [];
    ticks = next;
    since = performance.now();
    const poses = [
      { on: strip, pose: (value: number) => `translateY(${(-value * 100) / 101}%)` },
      { on: fill, pose: (value: number) => `scaleX(${value / 100})` },
    ];
    const duration = ticks[ticks.length - 1].at;
    for (const { on, pose } of poses) {
      on.style.transform = pose(ticks[ticks.length - 1].value);
      if (!duration || typeof on.animate !== "function") continue;
      const frames = ticks.map(({ at, value }) => ({
        transform: pose(value),
        offset: at / duration,
        easing: "step-end",
      }));
      playing.push(on.animate(frames, { duration }));
    }
  }

  return {
    start(lang) {
      const said = READER_STRINGS[lang].loading;
      el.lang = lang;
      text.textContent = said;
      bar.setAttribute("aria-label", said);
      bar.setAttribute("aria-valuenow", "0");
      play([{ at: 0, value: 0 }]);
      el.hidden = false;
    },
    reach(done, next = done) {
      const from = valueAt(ticks, performance.now() - since);
      play(climb(from, Math.round(done), next));
      bar.setAttribute("aria-valuenow", String(Math.max(from, Math.round(done))));
    },
    hide() {
      el.hidden = true;
    },
  };
}
