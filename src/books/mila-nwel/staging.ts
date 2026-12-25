// Cinematography of « Mila et le cantique oublié », keyed by story page id. World axes: x east, y up,
// z south, metres (ground plan: world/plan.ts).
//
// The terrace is filmed from the south, the old tree and the gate behind it; the gate stays on the
// right of the frame, so leaving goes left to right (p04), and coming back up the street looks the
// other way (p09). p11 takes the framing of p01 again, then draws back to show the crown.

import type { Shot } from "@shared/garden/lens";

export { fitLens, foregroundFoot, textShift } from "@shared/garden/lens";
export type { Foreground, Lens, Shot, Vec3 } from "@shared/garden/lens";

export interface PageStaging {
  /** Narrative purpose of the shot. */
  intent: string;
  /** Landscape screens: the text sits in the left column, the subject is slid right of it. */
  wide: Shot;
  /** Portrait screens: the text sits at the top, the subject is slid below it. */
  tall: Shot;
}

/** Clipping planes shared by every lens. */
export const CLIP = { near: 0.1, far: 400 } as const;

/** Staging of every page; the keys are the story page ids (checked by `books.test.ts`). */
export const STAGING: Record<string, PageStaging> = {
  p01: {
    intent: "Twelve chairs and one more: Mila counts, the free one waits on the gate's side.",
    wide: {
      from: { pos: [4.0, 1.9, 12.6], look: [5.3, 1.1, 5], fov: 40 },
      to: { pos: [5.0, 1.8, 12.2], look: [5.5, 1.1, 5], fov: 40 },
      seconds: 7,
      foreground: [],
    },
    tall: {
      from: { pos: [4.1, 1.7, 12.4], look: [5.9, 0.95, 5], fov: 56 },
      to: { pos: [4.9, 1.65, 12.1], look: [6.1, 0.95, 5], fov: 56 },
      seconds: 7,
      foreground: [],
    },
  },
  p02: {
    intent: "From the phone down to the trunk: the crooked star, the book laid on the table.",
    wide: {
      from: { pos: [4.6, 1.5, 11], look: [4.8, 1.2, 6], fov: 32 },
      to: { pos: [4.7, 1.45, 10.6], look: [4.7, 0.78, 6.9], fov: 33 },
      seconds: 3,
      foreground: [],
    },
    tall: {
      from: { pos: [4.5, 1.5, 10.8], look: [4.7, 1.15, 6], fov: 50 },
      to: { pos: [4.6, 1.5, 10.5], look: [4.55, 0.75, 6.9], fov: 53 },
      seconds: 3,
      foreground: [],
    },
  },
  p03: {
    intent: "Three turns of the wrist, three grains that leave for the gate; the lamps go out.",
    wide: {
      from: { pos: [4.4, 1.2, 9.8], look: [4.8, 1.0, 6.6], fov: 30 },
      to: { pos: [4.5, 1.35, 10.5], look: [5.1, 1.02, 5.8], fov: 35 },
      seconds: 3,
      after: 4.6,
      foreground: [],
    },
    tall: {
      from: { pos: [4.45, 1.25, 10.1], look: [4.75, 0.98, 6.6], fov: 54 },
      to: { pos: [4.5, 1.35, 10.6], look: [4.8, 1.02, 5.8], fov: 56 },
      seconds: 3,
      after: 4.6,
      foreground: [],
    },
  },
  p04: {
    intent: "A silent mouth, then the street: hand in hand towards the three lights.",
    wide: {
      from: { pos: [4.3, 1.3, 3.7], look: [7.2, 1.0, 1.5], fov: 40 },
      to: { pos: [3.9, 1.4, 4.1], look: [8.3, 0.75, 1.3], fov: 42 },
      seconds: 3.5,
      after: 3.6,
      foreground: [],
    },
    tall: {
      from: { pos: [4.0, 1.3, 3.5], look: [7.1, 0.95, 1.6], fov: 54 },
      to: { pos: [3.6, 1.4, 3.7], look: [8.2, 0.7, 1.5], fov: 56 },
      seconds: 3.5,
      after: 3.6,
      foreground: [],
    },
  },
  p05: {
    intent: "At a child's height over the low blue wall: two rhythms that become one.",
    wide: {
      from: { pos: [17.0, 0.95, 2.6], look: [18.05, 0.1, -1.6], fov: 40 },
      to: { pos: [17.2, 0.9, 2.1], look: [18.05, 0.2, -1.7], fov: 40 },
      seconds: 9,
      foreground: [],
    },
    tall: {
      from: { pos: [17.2, 0.95, 2.4], look: [17.95, 0.1, -1.6], fov: 54 },
      to: { pos: [17.3, 0.9, 1.9], look: [18.0, 0.25, -1.7], fov: 54 },
      seconds: 9,
      foreground: [],
    },
  },
  p06: {
    intent: "From the teeth of the fork up to the mouth that sings; the bay turns to honey.",
    wide: {
      from: { pos: [29.1, 0.35, 5.2], look: [27.75, -0.05, 9.0], fov: 33 },
      to: { pos: [28.7, 0.3, 4.3], look: [27.45, 0.18, 9], fov: 33 },
      seconds: 3.6,
      after: 3,
      foreground: [],
    },
    tall: {
      from: { pos: [29.2, 0.35, 5.6], look: [27.75, -0.1, 9.0], fov: 54 },
      to: { pos: [29.0, 0.4, 4.7], look: [27.75, 0.05, 9.0], fov: 56 },
      seconds: 3.6,
      after: 3,
      foreground: [],
    },
  },
  p07: {
    intent: "Two breaths of the bellows; on the second Man Yaya raises her head and sings.",
    wide: {
      from: { pos: [34.9, -0.5, 6.1], look: [39.1, -0.65, 4.75], fov: 38 },
      to: { pos: [35.1, -0.5, 5.8], look: [39.1, -0.6, 4.75], fov: 38 },
      seconds: 9,
      foreground: [],
    },
    tall: {
      // Wide enough for the children and Mila beside them, whose joy ends the page.
      from: { pos: [34.2, -0.4, 5.5], look: [38.95, -0.75, 4.0], fov: 69 },
      to: { pos: [34.4, -0.4, 5.3], look: [38.95, -0.7, 3.95], fov: 69 },
      seconds: 9,
      foreground: [],
    },
  },
  p08: {
    intent: "From where the musician stands: a question, and the answer that comes back.",
    wide: {
      from: { pos: [41.3, -0.45, 3.7], look: [37.9, -0.85, 4.75], fov: 41 },
      to: { pos: [41.1, -0.45, 3.8], look: [37.6, -0.75, 4.65], fov: 41 },
      seconds: 9,
      foreground: [],
    },
    tall: {
      from: { pos: [41.3, -0.5, 4.5], look: [37.9, -0.85, 5.3], fov: 60 },
      to: { pos: [41.2, -0.5, 4.6], look: [37.7, -0.75, 5.25], fov: 60 },
      seconds: 9,
      foreground: [],
    },
  },
  p09: {
    intent: "The way of p04 seen from below: the song goes up, one terrace is still dark.",
    wide: {
      from: { pos: [25.2, 0.6, 1.9], look: [13, 0.2, 2.0], fov: 33 },
      to: { pos: [23.9, 0.75, 2.1], look: [11, 0.55, 0.9], fov: 34 },
      seconds: 11,
      foreground: [],
    },
    tall: {
      from: { pos: [25, 0.65, 2.2], look: [13, 0.1, 2.1], fov: 46 },
      to: { pos: [23.2, 0.75, 2.2], look: [11, 0.4, 2.0], fov: 46 },
      seconds: 11,
      foreground: [],
    },
  },
  p10: {
    intent: "Down on the seam of the book: a finger, a margin, one small line.",
    wide: {
      from: { pos: [5.0, 1.95, 8.0], look: [4.75, 0.85, 6.1], fov: 34 },
      to: { pos: [4.92, 1.6, 6.95], look: [4.68, 0.82, 6.2], fov: 34 },
      seconds: 4.5,
      after: 1.4,
      foreground: [],
    },
    tall: {
      from: { pos: [4.9, 1.95, 8.0], look: [4.55, 0.85, 6.1], fov: 50 },
      to: { pos: [5.05, 1.8, 7.6], look: [4.5, 0.85, 6.2], fov: 50 },
      seconds: 4.5,
      after: 1.4,
      foreground: [],
    },
  },
  p11: {
    intent: "The framing of the first page; the answer lights the garland, then the old tree.",
    wide: {
      from: { pos: [5.0, 1.8, 12.2], look: [5.5, 1.1, 5], fov: 40 },
      to: { pos: [5.0, 1.9, 13.0], look: [5.25, 1.75, 5], fov: 43 },
      seconds: 4.5,
      after: 9.4,
      foreground: [],
    },
    tall: {
      from: { pos: [4.9, 1.65, 12.1], look: [6.1, 0.95, 5], fov: 56 },
      to: { pos: [4.9, 1.8, 13.3], look: [5.55, 1.4, 5], fov: 61 },
      seconds: 4.5,
      after: 9.4,
      foreground: [],
    },
  },
  p12: {
    intent: "From one star to the other: a leaf turned, a chair, a blank page and a pencil.",
    wide: {
      from: { pos: [5.0, 1.85, 8.0], look: [4.6, 0.85, 6.2], fov: 38 },
      to: { pos: [3.9, 1.55, 7.9], look: [6.45, 0.86, 5.8], fov: 43 },
      seconds: 2.6,
      after: 6.2,
      foreground: [],
    },
    tall: {
      // The lens waits for her to leave the book, then goes with her to the chair.
      from: { pos: [5.0, 1.85, 8.0], look: [4.5, 0.85, 6.2], fov: 50 },
      to: { pos: [3.9, 1.55, 7.9], look: [6.35, 0.86, 5.76], fov: 64 },
      seconds: 2.6,
      after: 6.2,
      foreground: [],
    },
  },
};
