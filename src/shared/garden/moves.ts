import { clamp, lerp } from "@shared/math";
import { smooth } from "@shared/mila/noise";
import type { Mood } from "./face";
import { REST_POLE, type Pose, type Trail } from "./puppet";

/** Smooth 0 → 1 between two instants. */
export const ramp = (t: number, a: number, b: number): number => smooth(a, b, t);
/** 0 → 1 → 0: up over [a, b], down over [c, d]. */
export const pulse = (t: number, a: number, b: number, c: number, d: number): number =>
  smooth(a, b, t) * (1 - smooth(c, d, t));

/** A walked line through points (x, z): position and heading at a distance along it. */
export interface Route extends Trail {
  length: number;
  at(d: number): { x: number; z: number; yaw: number };
}

/** Distance from a corner of a route at which she leaves the straight line to round it. */
const BEND = 0.45;

/**
 * Builds a route. Its corners are rounded: near one she walks a curve and her heading follows it.
 * Distances are those of the straight lines, so a place of the route does not depend on the bends.
 */
export function route(points: readonly (readonly [number, number])[]): Route {
  const starts = [0];
  for (let i = 1; i < points.length; i++)
    starts.push(
      starts[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
    );
  const last = points.length - 1;
  const length = starts[last];
  /** A point of the straight lines. */
  const line = (i: number, d: number): [number, number] => {
    const u = (d - starts[i]) / (starts[i + 1] - starts[i]);
    return [lerp(points[i][0], points[i + 1][0], u), lerp(points[i][1], points[i + 1][1], u)];
  };
  const yawOf = (i: number): number =>
    Math.atan2(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
  return {
    length,
    at(distance) {
      const d = clamp(distance, 0, length);
      for (let i = 1; i < last; i++) {
        const r = Math.min(BEND, (starts[i] - starts[i - 1]) / 2, (starts[i + 1] - starts[i]) / 2);
        const u = (d - starts[i] + r) / (2 * r);
        if (u <= 0 || u >= 1) continue;
        const [ax, az] = line(i - 1, starts[i] - r);
        const [bx, bz] = points[i];
        const [cx, cz] = line(i, starts[i] + r);
        return {
          x: lerp(lerp(ax, bx, u), lerp(bx, cx, u), u),
          z: lerp(lerp(az, bz, u), lerp(bz, cz, u), u),
          yaw: Math.atan2(lerp(bx - ax, cx - bx, u), lerp(bz - az, cz - bz, u)),
        };
      }
      let i = 0;
      while (i < last - 1 && d > starts[i + 1]) i++;
      const [x, z] = line(i, d);
      return { x, z, yaw: yawOf(i) };
    },
  };
}

/** Interpolates two headings the short way round. */
export function turn(a: number, b: number, k: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}

/** Seconds she takes to reach her walking speed, and to stop. */
const GATHER = 0.55;

/** Constant pace with a start and a stop that take the share `a` of the move. */
function pace(k: number, a: number): number {
  if (k < a) return (k * k) / (2 * a * (1 - a));
  if (k > 1 - a) return 1 - ((1 - k) * (1 - k)) / (2 * a * (1 - a));
  return (k - a / 2) / (1 - a);
}

/** Walks a figure along `r` between two instants; outside them she stands at an end. */
export function stroll(
  p: Pose,
  r: Route,
  t: number,
  t0: number,
  t1: number,
  from = 0,
  to = r.length,
): void {
  const u = clamp((t - t0) / (t1 - t0), 0, 1);
  const start = Math.min(0.4, GATHER / (t1 - t0));
  const d = lerp(from, to, pace(u, start));
  const here = r.at(d);
  p.x = here.x;
  p.z = here.z;
  p.yaw = here.yaw;
  p.walked = d;
  p.start = from;
  p.path = Math.abs(to - from);
  p.trail = r;
  p.pace = p.path / ((1 - start) * (t1 - t0));
}

/**
 * Moves a figure a short way without turning: a side step, or a step back with something in hand.
 * It keeps the heading `yaw` and goes from one point (x, z) to another. Returns how far it has gone
 * (0..1).
 */
export function sidle(
  p: Pose,
  from: readonly [number, number],
  to: readonly [number, number],
  yaw: number,
  t: number,
  t0: number,
  t1: number,
): number {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const at = (d: number): { x: number; z: number; yaw: number } => {
    const k = clamp(d / length, 0, 1);
    return { x: lerp(from[0], to[0], k), z: lerp(from[1], to[1], k), yaw };
  };
  stroll(p, { length, at, flat: true }, t, t0, t1);
  return p.walked / length;
}

/**
 * Turns a figure on the spot between two instants, in small steps: from the heading `from` to
 * `to`. Her head goes first, the body follows (`applyPose`).
 */
export function pivot(p: Pose, from: number, to: number, t: number, t0: number, t1: number): void {
  const k = clamp((t - t0) / (t1 - t0), 0, 1);
  if (k <= 0) {
    p.yaw = from;
    return;
  }
  p.turnFrom = from;
  p.turnTo = to;
  p.turnK = k;
  p.yaw = turn(from, to, smooth(0, 1, k));
}

/** Stands a figure at a point, facing a heading. */
export function stand(p: Pose, x: number, z: number, yaw: number, y = 0): void {
  p.x = x;
  p.y = y;
  p.z = z;
  p.yaw = yaw;
}

/** Where an elbow leans as its hand leaves her side (0) for a gesture (1). */
export const armPole = (k: number): [number, number, number] => [
  lerp(REST_POLE[0], 0.3, k),
  lerp(REST_POLE[1], -0.2, k),
  lerp(REST_POLE[2], -0.12, k),
];

/** Sets what a face says; what is not given stays as it is. */
export function feel(p: Pose, mood: Partial<Mood>): void {
  Object.assign(p.mood, mood);
}

/** Heading from one point towards another. */
export const facing = (x: number, z: number, tx: number, tz: number): number =>
  Math.atan2(tx - x, tz - z);
