import { clamp, lerp } from "@shared/math";

/**
 * The ground plan of the tale, in the coordinates of the garden of « Mila et le calebassier
 * magique » (metres: x east, y up, z south). The calabash tree, the path and the gate are at the
 * places they have there; the terrace opens south of the path and the street goes down eastwards
 * from the gate, both out of the other tale's frames.
 */

/** The old calabash tree and the gate, where the other tale has them. */
export const TREE = [0, 0, -3] as const;
export const GATE = { x: 7.6, z: 1.6, width: 1.5, height: 1.15 } as const;

/** Level of the street: flat before each house, sloping between them (x, height). */
const LEVELS: readonly (readonly [number, number])[] = [
  [9.6, 0],
  [15.6, -0.7],
  [22.4, -0.7],
  [25, -1.15],
  [31.6, -1.15],
  [35.4, -1.75],
];

/** Height of the bare ground at a distance down the street. */
export function levelAt(x: number): number {
  let i = 0;
  while (i < LEVELS.length - 2 && x > LEVELS[i + 1][0]) i++;
  const [ax, ay] = LEVELS[i];
  const [bx, by] = LEVELS[i + 1];
  const u = clamp((x - ax) / (bx - ax), 0, 1);
  return lerp(ay, by, u * u * (3 - 2 * u));
}

/** Half width of the street. */
export const STREET_HALF = 1.9;
/** Where the street leaves its line and turns south, before the courtyard. */
export const BEND = 34;

/** Middle of the street (z) at a distance east: it drifts to the south as it goes down. */
export function streetAt(x: number): number {
  return 1.6 + 0.0055 * Math.max(0, x - 8) ** 2;
}

/** A flat paved area: its corners on the plan and its height over the ground. */
export interface Pad {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  rise: number;
}

/** Terrace of Man Yaya (A), covered slab of Jo (C), terrace of Lise (D), courtyard of the bend (E). */
export const PADS: Record<"A" | "C" | "D" | "E", Pad> = {
  A: { x0: -0.4, x1: 7.1, z0: 3.5, z1: 9.6, rise: 0.05 },
  C: { x0: 15.6, x1: 22.4, z0: -3.4, z1: -0.45, rise: 0.05 },
  D: { x0: 25, x1: 31.6, z0: 6.3, z1: 9, rise: 0.05 },
  E: { x0: 36.4, x1: 42, z0: 1.2, z1: 9.6, rise: 0.05 },
};

/** Height of what a foot stands on. */
export function heightAt(x: number, z: number): number {
  for (const pad of Object.values(PADS))
    if (x >= pad.x0 && x <= pad.x1 && z >= pad.z0 && z <= pad.z1) return levelAt(x) + pad.rise;
  const street = x > 8.1 && Math.abs(z - streetAt(x)) < STREET_HALF + 0.55 ? 0.03 : 0;
  return levelAt(x) + street;
}

/**
 * Ground a body rides on: never above what its feet stand on, and eased over the edges of the
 * terraces and of the street, so that nobody is lifted at once by a step.
 */
export function groundUnder(x: number, z: number): number {
  const ease = (inside: number): number => {
    const u = clamp((inside - 0.24) / 0.3, 0, 1);
    return u * u * (3 - 2 * u);
  };
  let rise =
    x > 8.1 ? 0.03 * ease(Math.min(x - 8.1, STREET_HALF + 0.55 - Math.abs(z - streetAt(x)))) : 0;
  for (const pad of Object.values(PADS))
    rise = Math.max(
      rise,
      pad.rise * ease(Math.min(x - pad.x0, pad.x1 - x, z - pad.z0, pad.z1 - z)),
    );
  return Math.min(levelAt(x - 0.24), levelAt(x + 0.24)) + rise;
}

/** The table of the terrace: its middle, its half sizes and the height of its top. */
export const TABLE = { x: 3.7, z: 5.9, halfX: 1.45, halfZ: 0.46, top: 0.8 } as const;

/** A chair: where it stands and where its sitter would look (0 faces south, π/2 east). */
export interface Seat {
  x: number;
  z: number;
  yaw: number;
}

/** The twelve chairs of those who said they would come. */
export const CHAIRS: readonly Seat[] = [
  ...[2.55, 3.15, 3.75, 4.35, 4.95].map((x) => ({ x, z: 5.0, yaw: 0 })),
  ...[2.75, 3.55].map((x) => ({ x, z: 6.85, yaw: Math.PI })),
  { x: 1.75, z: 5.9, yaw: Math.PI / 2 },
  ...[4.3, 5.05, 5.8, 6.55].map((z) => ({ x: 0.15, z, yaw: Math.PI / 2 })),
];

/**
 * The thirteenth, free, at the end of the table on the gate's side: askew before Man Yaya sets it,
 * at its place against the table, and drawn out for the child.
 */
export const FREE_CHAIR = {
  askew: { x: 6.25, z: 6.0, yaw: -1.2 },
  set: { x: 5.72, z: 5.9, yaw: -Math.PI / 2 },
  drawn: { x: 6.06, z: 5.72, yaw: -1.95 },
} as const satisfies Record<string, Seat>;
