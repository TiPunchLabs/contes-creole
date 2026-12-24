/** Keeps a tale fluid on a slow machine by drawing it a step coarser when it must. */
export interface Density {
  /** Reads the time since the last frame; `busy` frames (a page turning) are not counted. */
  tick(busy: boolean): void;
}

/**
 * When a second of frames averages under 40 a second, the picture is drawn a step coarser (the
 * brush hides it), down to three quarters of a pixel. A step that gains nothing (a screen held at
 * 30 frames to save its battery) is taken back.
 */
export function createDensity(ratioNow: () => number, apply: (ratio: number) => void): Density {
  const load = { last: 0, time: 0, frames: 0, settle: 2, before: 0, from: 0, done: false };
  const set = (ratio: number): void => {
    apply(ratio);
    load.settle = 0.8;
  };
  return {
    tick(busy) {
      const now = performance.now() / 1000;
      const dt = now - load.last;
      load.last = now;
      // The first seconds (shaders, textures) and a tab coming back say nothing of the machine.
      if (load.done || busy || dt > 0.5) return;
      if ((load.settle -= dt) > 0) return;
      load.time += dt;
      load.frames++;
      if (load.time < 1.2) return;
      const mean = load.time / load.frames;
      load.time = load.frames = 0;
      if (load.before > 0 && mean > load.before * 0.92) {
        load.done = true;
        set(load.from);
        return;
      }
      const ratio = ratioNow();
      if (mean < 1 / 40 || ratio <= 0.75) {
        load.before = 0;
        return;
      }
      load.before = mean;
      load.from = ratio;
      set(Math.max(0.75, ratio * 0.8));
    },
  };
}
