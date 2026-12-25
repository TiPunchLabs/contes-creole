/** Pictures a second: a screen at 90, 120 or 144 Hz gains nothing here, and a phone keeps cool. */
export const FULL_FPS = 60;
export const EASY_FPS = 30;

/** How much of a world is seen through what the shell puts over it: `easy`, or not at all. */
export type Cover = "easy" | "hidden";

/** Tells the world drawn in `layer` what covers it; `null`: nothing any more. */
export function coverWorld(layer: Element, cover: Cover | null): void {
  if (cover) layer.setAttribute("data-cover", cover);
  else layer.removeAttribute("data-cover");
}

/**
 * Pictures a second `canvas` draws at the most, `fps` when nothing covers it: none while it is
 * hidden (its last picture stays), so that the graphics card is all to what is seen.
 */
export function coveredFps(canvas: Element, fps: number): number {
  const cover = canvas.closest("[data-cover]")?.getAttribute("data-cover");
  if (cover === "hidden") return 0;
  return cover === "easy" ? Math.min(fps, EASY_FPS) : fps;
}

/** How early (ms) a frame may come and still be drawn: screens never tick exactly. */
const TOLERANCE = 4;

/** Whether a frame coming `elapsed` ms after the last one drawn is to be drawn, at `fps` a second. */
export function isDue(elapsed: number, fps: number): boolean {
  return elapsed >= 1000 / fps - TOLERANCE;
}
