// Cinematography of « La marchande mystérieuse », keyed by story page id. Metres, y up. Every place is
// built around its own origin and filmed towards -z, except the courtyard, which keeps the frame of
// « Mila et le cantique oublié ».

import type { Shot } from "@shared/garden/lens";

export { fitLens, textShift } from "@shared/garden/lens";
export type { Lens, Shot, Vec3 } from "@shared/garden/lens";

/** A further leg of a camera move: from wherever it stands to `to`. */
export interface Step {
  to: Shot["to"];
  seconds: number;
  after: number;
}

export interface PageStaging {
  intent: string;
  wide: Shot;
  tall: Shot;
  thenWide?: Step[];
  thenTall?: Step[];
}

export const CLIP = { near: 0.1, far: 400 } as const;

type P3 = [number, number, number];

/** A move from one lens to another; `seconds` 0 keeps the second. */
const shot = (from: [P3, P3, number], to: [P3, P3, number], seconds = 0, after = 0): Shot => ({
  from: { pos: from[0], look: from[1], fov: from[2] },
  to: { pos: to[0], look: to[1], fov: to[2] },
  seconds,
  after,
  foreground: [],
});
const then = (pos: P3, look: P3, fov: number, seconds: number, after: number): Step => ({
  to: { pos, look, fov },
  seconds,
  after,
});
const still = (pos: P3, look: P3, fov: number): Shot => shot([pos, look, fov], [pos, look, fov]);

/** The end frame of page 1, taken up again on page 11. */
const STALL_WIDE: [P3, P3, number] = [[1.1, 1.55, 5.1], [3.05, 0.93, -0.8], 45];
const STALL_TALL: [P3, P3, number] = [[1.9, 1.55, 4.9], [2.62, 0.82, -0.2], 54];

export const STAGING: Record<string, PageStaging> = {
  p01: {
    intent: "From the aisle and its belfry, slide right to the child's eyes on the bags.",
    wide: shot([[-0.2, 1.6, 6.4], [-0.1, 1.6, -5], 44], STALL_WIDE, 3.4, 1.2),
    tall: shot([[-0.2, 1.7, 7], [-0.1, 1.9, -5], 60], STALL_TALL, 3.4, 1.2),
  },
  p02: {
    intent: "Close on the five ties, the child's hands and the seller's ear.",
    wide: still([1.95, 1.5, 3.7], [3.35, 0.98, -0.6], 47),
    tall: still([2.3, 1.6, 4.0], [2.7, 0.98, -0.3], 57),
  },
  p03: {
    intent: "From the path up to the crest, the child small at the foot of the mountain.",
    wide: shot(
      [[0.2, 1.5, 6.2], [0.6, 0.9, -12], 44],
      [[0.2, 1.6, 6.6], [1.0, 6.4, -40], 44],
      5,
      0.8,
    ),
    tall: shot(
      [[-0.3, 1.5, 6.6], [-0.4, 0.9, -10], 58],
      [[-0.3, 1.7, 7.4], [0, 8.2, -40], 62],
      5,
      0.8,
    ),
  },
  p04: {
    intent: "Waist shot: the gust, the laugh, the blue tie; the summit behind.",
    wide: still([-0.2, 0.92, 3.55], [-0.45, 1.35, -2], 37),
    tall: still([-0.55, 0.95, 4.0], [-0.65, 1.45, -2], 52),
  },
  p05: {
    intent: "Up along the fall with the climbing drops, down to her finger.",
    wide: shot(
      [[0.4, 1.2, 4.6], [0.2, 1.0, -9], 44],
      [[-0.1, 1.4, 3.1], [-0.45, 1.9, -9], 48],
      4,
      0.3,
    ),
    tall: shot(
      [[-0.3, 1.3, 5], [-0.4, 1.0, -9], 58],
      [[-0.5, 1.5, 3.9], [-0.65, 2.3, -9], 66],
      4,
      0.3,
    ),
  },
  p06: {
    intent: "Close on her breath and the drop, the fall behind.",
    wide: still([-0.55, 1.12, 2.0], [-0.75, 0.9, -1.2], 40),
    tall: still([-0.85, 1.15, 2.6], [-0.9, 0.9, -0.8], 54),
  },
  p07: {
    intent: "The vanishing point of the avenue; the still palm behind the child.",
    wide: still([-1.2, 1.15, 1.6], [-0.9, 2.9, -12], 56),
    tall: still([-3.15, 1.3, 2.8], [-3.0, 3.1, -12], 70),
  },
  p08: {
    intent: "A fixed frame on the beach: the needles, the headland, the wave.",
    wide: still([0.2, 1.3, 4.6], [-3, 1.5, -9], 54),
    tall: still([-0.6, 1.5, 8], [-3.2, 1.7, -10], 66),
  },
  p09: {
    intent: "From behind the memorial, the whole site; then down to the child before the stairs.",
    wide: shot(
      [[4.2, 3.8, 21], [2.2, 2.6, -2], 42],
      [[0.7, 1.15, 6.1], [1.55, 1.6, -5], 60],
      3,
      1.4,
    ),
    tall: shot(
      [[4.4, 4.2, 22], [3.2, 2.8, -2], 54],
      [[0.35, 1.15, 6.6], [0.65, 1.7, -5], 66],
      3,
      1.4,
    ),
    // Once she is seated, nearer, to read her listening.
    thenWide: [then([1.25, 1.1, 4.1], [1.15, 0.8, -0.6], 47, 4, 8.2)],
    thenTall: [then([1.0, 1.15, 4.5], [0.95, 1.0, -0.6], 60, 4, 8.2)],
  },
  p10: {
    intent: "Behind her as she reads the pillar, then across the road to the memorial.",
    wide: shot(
      [[1.3, 1.2, 4.4], [1.55, 0.8, -0.2], 39],
      [[0.5, 1.8, 4.3], [2.3, 0.9, 0.6], 44],
      3,
      5,
    ),
    tall: shot(
      [[1.15, 1.25, 4.9], [1.4, 0.85, -0.2], 52],
      [[0.6, 1.9, 4.7], [2.2, 0.9, 0.6], 56],
      3,
      5,
    ),
    // It rises and follows from behind, then settles before the memorial.
    thenWide: [
      then([0.2, 2.3, -0.4], [3.6, 0.8, 4.8], 48, 2.2, 9.6),
      then([3.1, 1.7, 3.6], [5.8, 1.75, 9.6], 54, 3.4, 12.2),
    ],
    thenTall: [
      then([0.1, 2.5, -0.8], [3.5, 0.9, 4.8], 60, 2.2, 10.4),
      then([3.4, 1.7, 3.8], [5.6, 1.3, 9.6], 60, 3.4, 12.6),
    ],
  },
  p11: {
    intent: "Page 1's frame, then closer to the empty stool and the bag left behind.",
    wide: shot(STALL_WIDE, [[0.7, 1.55, 2.9], [2.55, 0.98, -0.5], 40], 2.6, 2.4),
    tall: shot(STALL_TALL, [[0.9, 1.65, 3.8], [2.4, 0.98, -0.4], 55], 2.6, 2.4),
  },
  p12: {
    intent: "Over Mila's shoulder, then beside the two friends to see her shut her eyes.",
    wide: still([4.25, 1.9, 7.05], [6.95, 0.8, 3.9], 40),
    tall: still([4.3, 1.95, 7.1], [6.5, 0.75, 3.75], 53),
    thenWide: [
      then([3.0, 1.7, 4.6], [6.45, 0.8, 3.8], 46, 1.8, 5),
      then([3.9, 1.35, 1.7], [6.45, 0.8, 4.05], 42, 1.8, 6.6),
    ],
    thenTall: [
      then([1.9, 1.9, 3.8], [6.4, 0.8, 3.8], 56, 1.8, 5),
      then([3.0, 1.5, 0.9], [6.4, 0.85, 4.05], 52, 1.8, 6.6),
    ],
  },
};
