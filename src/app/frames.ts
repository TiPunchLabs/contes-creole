/** A frame drawn sooner than this after the one before it is a smooth one. */
const SMOOTH_MS = 50;

/** The next frame's time; never waits long for a page that draws none (a hidden tab). */
function nextFrame(): Promise<number> {
  return new Promise((resolve) => {
    const late = setTimeout(() => resolve(performance.now()), 120);
    requestAnimationFrame((now) => {
      clearTimeout(late);
      resolve(now);
    });
  });
}

/** Resolves once what is on the page now has been drawn, its movements started. */
export async function drawn(): Promise<void> {
  await nextFrame();
  await nextFrame();
}

/**
 * Resolves once frames follow each other smoothly (a scene's first ones compile and upload), or
 * after `limit` ms on a slow device.
 */
export async function smooth(limit: number): Promise<void> {
  let last = await nextFrame();
  const end = last + limit;
  for (let calm = 0; calm < 3 && last < end;) {
    const now = await nextFrame();
    calm = now - last < SMOOTH_MS ? calm + 1 : 0;
    last = now;
  }
}
