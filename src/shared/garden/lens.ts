// Lenses shared by the tales of the garden: framings, foreground cut-outs, and how a frame gives way
// to the reading text.

/** A point or a direction: x, y, z. */
export type Vec3 = readonly [number, number, number];

/** A camera position: perspective lens, vertical field of view in degrees. */
export interface Lens {
  pos: Vec3;
  look: Vec3;
  fov: number;
}

/**
 * A painted foreground cut-out placed for one shot, relative to its reading lens: `forward` metres
 * ahead of the lens, `right` metres to the right of its axis, foot at height `foot`. It then stays
 * where it is in the garden, so the entry move slides it across the frame (parallax).
 */
export interface Foreground {
  /** Atlas cell: column, row. */
  cell: readonly [number, number];
  forward: number;
  right: number;
  foot: number;
  height: number;
  flip?: boolean;
}

/** Where a foreground cut-out of a shot stands in the garden: x and z of its foot. */
export function foregroundFoot(shot: Shot, f: Foreground): [number, number] {
  const [px, , pz] = shot.to.pos;
  const dx = shot.to.look[0] - px;
  const dz = shot.to.look[2] - pz;
  const d = Math.hypot(dx, dz);
  const ax = dx / d;
  const az = dz / d;
  return [px + ax * f.forward - az * f.right, pz + az * f.forward + ax * f.right];
}

/** One framing of a page: the camera eases from `from` to `to`, then holds for the reading. */
export interface Shot {
  from: Lens;
  to: Lens;
  /** Duration of the entry move (cosine ease in and out); 0 is a fixed camera. */
  seconds: number;
  /** Seconds the lens holds `from` before it moves (default 0): a move that follows a late action. */
  after?: number;
  foreground: Foreground[];
}

/**
 * Room the reading text takes on the screen, as the tales' `theme.css` lay it out (pixels): in portrait the
 * text starts under the top buttons and runs to about 294 px (46 % of a short phone, where a longer
 * passage scrolls) and the reader's buttons take the bottom; in landscape the text is a left column.
 */
const TEXT = {
  top: 70,
  block: 294,
  shortBlock: 0.46,
  shortHeight: 700,
  controls: 92,
  column: { width: 496, share: 0.4, shortWidth: 448, shortShare: 0.5, shortHeight: 500 },
} as const;

/**
 * Share of the screen the framed subject is slid by, away from the reading text (camera view
 * offset; the lens itself is unchanged): downwards on a portrait screen, to the middle of the band
 * left between the text and the reader's buttons; to the right on a landscape one, to the middle of
 * what the text column leaves. The text is laid out in pixels, so the share follows the screen.
 */
export function textShift(width: number, height: number): { x: number; y: number } {
  if (width < height) {
    const block = height <= TEXT.shortHeight ? TEXT.shortBlock * height : TEXT.block;
    const middle = (TEXT.top + Math.min(TEXT.block, block) + height - TEXT.controls) / 2;
    return { x: 0, y: Math.min(0.24, Math.max(0.1, middle / height - 0.5)) };
  }
  const c = TEXT.column;
  const short = height <= c.shortHeight;
  const column = Math.min(short ? c.shortWidth : c.width, (short ? c.shortShare : c.share) * width);
  const edge = (Math.max(24, 0.06 * width) + column) / width;
  return { x: Math.min(0.3, Math.max(0.15, edge / 2)), y: 0 };
}

/**
 * Screen shapes the lenses were composed for: 16:10 landscape, 9:16 portrait. A narrower screen of
 * the same kind keeps the horizontal view of its design frame and sees more above and below.
 */
export const DESIGN_ASPECT = { wide: 1.6, tall: 9 / 16 } as const;

/**
 * Vertical field of view (degrees) that shows on a screen of `aspect` (width / height) the width a
 * lens of `fov` shows on its design frame; wider screens keep `fov` and see more to the sides.
 */
export function fitLens(fov: number, aspect: number, tall: boolean): number {
  const design = tall ? DESIGN_ASPECT.tall : DESIGN_ASPECT.wide;
  if (aspect >= design) return fov;
  return (Math.atan((Math.tan((fov * Math.PI) / 360) * design) / aspect) * 360) / Math.PI;
}
