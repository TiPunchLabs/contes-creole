import { FULL_FPS } from "../three/pace";

/** Keeps a tale fluid on a slow machine by drawing it a step coarser when it must. */
export interface Density {
  /**
   * Reads the time since the last frame, `fps` being the pace asked for; `busy` frames (a page
   * turning) are not counted.
   */
  tick(busy: boolean, fps?: number): void;
}

/** Coarsest picture: the brush still hides its pixels. */
const FLOOR = 0.75;
/** Seconds a frame may last, at the full pace and at the easy one, before the picture is lightened. */
const SLOW = { full: 1 / 40, easy: 1 / 26 } as const;
/** Beyond this mean (seconds), no screen is merely held back: the machine cannot follow. */
const STRUGGLING = 1 / 20;
/** A gap (seconds) that says nothing when it comes alone: a tab coming back. */
const GAP = 0.5;

/**
 * When a second of frames is too slow, the picture is drawn a step coarser (the brush hides it), a
 * larger step if the machine struggles. A step that gains nothing (a screen held at 30 frames to
 * save its battery) is taken back.
 */
export function createDensity(ratioNow: () => number, apply: (ratio: number) => void): Density {
  const load = { last: 0, time: 0, frames: 0, settle: 2, before: 0, from: 0, done: false };
  let gap = false;
  let pace = FULL_FPS;
  const set = (ratio: number): void => {
    apply(ratio);
    load.settle = 0.8;
  };
  return {
    tick(busy, fps = FULL_FPS) {
      const now = performance.now() / 1000;
      const dt = now - load.last;
      load.last = now;
      const alone = dt > GAP && !gap;
      gap = dt > GAP;
      if (fps !== pace) {
        pace = fps;
        load.time = load.frames = load.before = 0;
        return;
      }
      if (load.done || busy || alone) return;
      // The first seconds (shaders, textures) say nothing of the machine.
      if ((load.settle -= dt) > 0) return;
      load.time += dt;
      load.frames++;
      if (load.time < 1.2) return;
      const mean = load.time / load.frames;
      load.time = load.frames = 0;
      if (load.before > 0 && mean < STRUGGLING && mean > load.before * 0.92) {
        load.done = true;
        set(load.from);
        return;
      }
      const ratio = ratioNow();
      if (mean < (pace < FULL_FPS ? SLOW.easy : SLOW.full) || ratio <= FLOOR) {
        load.before = 0;
        return;
      }
      load.before = mean;
      load.from = ratio;
      set(Math.max(FLOOR, ratio * (mean > STRUGGLING ? 0.6 : 0.8)));
    },
  };
}
