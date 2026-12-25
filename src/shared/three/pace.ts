/** Pictures a second: a screen at 90, 120 or 144 Hz gains nothing here, and a phone keeps cool. */
export const FULL_FPS = 60;
export const EASY_FPS = 30;

/** How early (ms) a frame may come and still be drawn: screens never tick exactly. */
const TOLERANCE = 4;

/** Whether a frame coming `elapsed` ms after the last one drawn is to be drawn, at `fps` a second. */
export function isDue(elapsed: number, fps: number): boolean {
  return elapsed >= 1000 / fps - TOLERANCE;
}
