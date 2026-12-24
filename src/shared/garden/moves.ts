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

/**
 * A route taken from another heading, or ended on another one: she turns while she walks, over the
 * first and the last `over` metres, instead of stopping to turn on the spot.
 */
export function bearing(
  r: Route,
  { from, to, over = 0.6 }: { from?: number; to?: number; over?: number },
): Route {
  return {
    length: r.length,
    at(d) {
      const here = r.at(d);
      const { length } = r;
      if (from !== undefined) here.yaw = turn(from, here.yaw, smooth(0, over, d));
      if (to !== undefined) here.yaw = turn(here.yaw, to, smooth(length - over, length, d));
      return here;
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

/** A place and the heading of who stands there. */
export interface Spot {
  x: number;
  z: number;
  yaw: number;
}

/**
 * A few steps in a curve from one place and heading to another: how somebody turns round. Nobody
 * spins on their feet; the path swings out to the side of the turn and the heading comes with it.
 */
export function curve(a: Spot, b: Spot): Route {
  const swept = turn(a.yaw, b.yaw, 1) - a.yaw;
  const apart = Math.hypot(b.x - a.x, b.z - a.z);
  const out = 0.1 + 0.3 * apart + 0.1 * Math.abs(swept);
  // The first step already goes to the side she turns to, the last comes in from the other.
  const first = a.yaw + swept * 0.3;
  const last = b.yaw - swept * 0.2;
  const xs = [a.x, a.x + Math.sin(first) * out, b.x - Math.sin(last) * out, b.x];
  const zs = [a.z, a.z + Math.cos(first) * out, b.z - Math.cos(last) * out, b.z];
  const bezier = (p: number[], u: number): number => {
    const v = 1 - u;
    return v * v * v * p[0] + 3 * v * v * u * p[1] + 3 * v * u * u * p[2] + u * u * u * p[3];
  };
  const count = 40;
  const way = [0];
  for (let i = 1; i <= count; i++) {
    const [u, w] = [(i - 1) / count, i / count];
    way.push(way[i - 1] + Math.hypot(bezier(xs, w) - bezier(xs, u), bezier(zs, w) - bezier(zs, u)));
  }
  const length = way[count];
  return {
    length,
    at(distance) {
      const d = clamp(distance, 0, length);
      let i = 1;
      while (i < count && way[i] < d) i++;
      const u = (i - 1 + (d - way[i - 1]) / Math.max(1e-6, way[i] - way[i - 1])) / count;
      return { x: bezier(xs, u), z: bezier(zs, u), yaw: a.yaw + swept * smooth(0, 1, d / length) };
    },
  };
}

/** Turns somebody round where they stand, in a few steps that come back to the same place. */
export function turnRound(
  p: Pose,
  from: number,
  to: number,
  t: number,
  t0: number,
  t1: number,
): void {
  const { x, z } = p;
  stroll(p, curve({ x, z, yaw: from }, { x, z, yaw: to }), t, t0, t1);
}

/** Two routes walked in one go. */
function join(first: Route, second: Route, from: number, to: number): Route {
  return {
    length: first.length + to - from,
    at: (d) => (d < first.length ? first.at(d) : second.at(Math.min(to, from + d - first.length))),
  };
}

/** Leaves a place where she faces `yaw`: the first `over` metres of the route are her turn. */
export function leaving(r: Route, yaw: number, over = 0.8): Route {
  const o = Math.min(over, r.length);
  return join(curve({ ...r.at(0), yaw }, r.at(o)), r, o, r.length);
}

/** Ends a route facing `yaw`: its last `over` metres are her turn. */
export function reaching(r: Route, yaw: number, over = 0.8): Route {
  const o = Math.max(0, r.length - over);
  const end = curve(r.at(o), { ...r.at(r.length), yaw });
  return {
    length: o + end.length,
    at: (d) => (d < o ? r.at(d) : end.at(d - o)),
  };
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

/** Sways a standing figure to a song of `beat` swings a second; `k` is how much it takes her. */
export function dance(p: Pose, t: number, k: number, beat = 0.7, off = 0): void {
  if (k <= 0) return;
  const at = Math.sin((t - off) * beat * Math.PI);
  p.sway = { at, k };
  p.headYaw -= 0.05 * at * k;
  p.headPitch += 0.035 * k * Math.cos((t - off) * beat * 2 * Math.PI);
}

/** Sets what a face says; what is not given stays as it is. */
export function feel(p: Pose, mood: Partial<Mood>): void {
  Object.assign(p.mood, mood);
}

/** Heading from one point towards another. */
export const facing = (x: number, z: number, tx: number, tz: number): number =>
  Math.atan2(tx - x, tz - z);
