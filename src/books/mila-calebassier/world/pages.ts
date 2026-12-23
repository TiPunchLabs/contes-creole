import * as THREE from "three";
import { clamp, lerp } from "@shared/math";
import { smooth } from "@shared/mila/noise";
import type { KeyName } from "./keys";
import type { Mood } from "./face";
import { MILA_DIMS } from "./mila";
import { NINON_DIMS } from "./ninon";
import { REST_POLE, restPose, type Pose } from "./puppet";

/** Where the hero calabash can be: on its branch, in Mila's hands, on her bedside table. */
export type Anchor = "branch" | "carry" | "table";

/** How a figure carries a fruit: its centre in her body space (x to her left, z forward). */
export interface Carry {
  side: number;
  height: number;
  forward: number;
}

/**
 * The whole state of the tale at one instant of one page. A page's timeline fills it from the
 * page's own clock only, so any page can be entered directly, left and entered again.
 */
export interface Frame {
  keyFrom: KeyName;
  keyTo: KeyName;
  keyMix: number;
  mila: Pose;
  ninon: Pose;
  /** Hero calabash: it sits at `from`, moves to `to` as `k` goes 0 → 1; never two of it. */
  gourd: { from: Anchor; to: Anchor; k: number; glow: number };
  /** Mila's hands on the hero calabash (0 free, 1 holding). */
  hold: number;
  carry: Carry;
  /** Bend of the low branches (0 at rest, 1 offering the fruit). */
  branchA: number;
  branchB: number;
  /** The fruit the tree gives at dawn: 0 on branch B, 1 in Man Ninon's hands; her hands on it. */
  gift: { k: number; hold: number };
  /** Bedroom shutters: 0 closed, 1 open; Mila's hands on them (0..1). */
  shutters: number;
  shut: number;
  /** Golden reflections on the bedroom walls (0..1). */
  shimmer: number;
  /** Calabashes in the branches: share that is lit, and their look (0 green, 1 lit gold). */
  lit: number;
  gold: number;
  /** Share of the stars that shine. */
  stars: number;
  /** The light running up the trunk (page 11). */
  treeGlow: number;
  /** The light running through the wood: its front (metres from the roots) and its strength. */
  run: number;
  runK: number;
  /** Lamps lit inside the houses (0..1). */
  home: number;
  /** Fireflies out in the garden (0..1); lights leaping from the crown to the stars (0 → 1). */
  flies: number;
  leap: number;
  /** Man Ninon's lantern (0 absent, else its brightness). */
  lamp: number;
  /** Rooster clips, as progress 0..1 (−1 when not playing). */
  stir: number;
  crow: number;
  /** Sparks dancing on the calabash's shell (page 5). */
  sparks: number;
  breakfast: boolean;
}

/** Fixed places of the garden the timelines refer to (the world measures them once at mount). */
export interface Places {
  /** Centre of the hero calabash when branch A offers it, and of the gift when branch B does. */
  giveA: THREE.Vector3;
  giveB: THREE.Vector3;
  /** Floor height of Mila's house. */
  floor: number;
  /** Mila's house local point (x along the façade, z out of it) to world x, z. */
  house(x: number, z: number): [number, number];
  /** Heading of the façade's outward normal. */
  houseYaw: number;
  /** Where the page-9 root crosses the path, as distance along `P9`. */
  root: [number, number];
}

/** Creates a frame; `resetFrame` gives it the tale's resting state. */
export function createFrame(): Frame {
  return resetFrame({ mila: restPose(), ninon: restPose() } as Frame);
}

/** Puts a frame back to the resting state every page starts from. */
export function resetFrame(f: Frame): Frame {
  f.keyFrom = "night";
  f.keyTo = "night";
  f.keyMix = 0;
  Object.assign(f.mila, restPose());
  Object.assign(f.ninon, restPose(), { visible: false });
  f.gourd = { from: "branch", to: "branch", k: 0, glow: 1 };
  f.hold = 0;
  f.carry = { side: 0, height: 0.85, forward: 0.24 };
  f.branchA = 0;
  f.branchB = 0;
  f.gift = { k: 0, hold: 0 };
  f.shutters = 1;
  f.shut = 0;
  f.shimmer = 0;
  f.lit = 1;
  f.gold = 1;
  f.stars = 1;
  f.treeGlow = 0;
  f.run = 0;
  f.runK = 0;
  f.home = 0.8;
  f.flies = 1;
  f.leap = 0;
  f.lamp = 0;
  f.stir = -1;
  f.crow = -1;
  f.sparks = 0;
  f.breakfast = false;
  return f;
}

/** Smooth 0 → 1 between two instants. */
const ramp = (t: number, a: number, b: number): number => smooth(a, b, t);
/** 0 → 1 → 0: up over [a, b], down over [c, d]. */
const pulse = (t: number, a: number, b: number, c: number, d: number): number =>
  smooth(a, b, t) * (1 - smooth(c, d, t));

/** A walked line through points (x, z): position and heading at a distance along it. */
export interface Route {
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
function stroll(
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
 * Turns a figure on the spot between two instants, in small steps: from the heading `from` to
 * `to`. Her head goes first, the body follows (`applyPose`).
 */
function pivot(p: Pose, from: number, to: number, t: number, t0: number, t1: number): void {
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
function stand(p: Pose, x: number, z: number, yaw: number, y = 0): void {
  p.x = x;
  p.y = y;
  p.z = z;
  p.yaw = yaw;
}

/** Where an elbow leans as its hand leaves her side (0) for a gesture (1). */
const armPole = (k: number): [number, number, number] => [
  lerp(REST_POLE[0], 0.3, k),
  lerp(REST_POLE[1], -0.2, k),
  lerp(REST_POLE[2], -0.12, k),
];

/** Sets what a face says; what is not given stays as it is. */
function feel(p: Pose, mood: Partial<Mood>): void {
  Object.assign(p.mood, mood);
}

const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;
/** Heading from one point towards another. */
const facing = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);

// Routes of the garden (x, z), all on the stepping-stone path of the master layout.
// She stops in the gate's opening as both lenses see it, not behind its post.
const P1_COME = route([
  [4.7, 1.7],
  [6.9, 1.2],
]);
const P1_GO = route([
  [6.9, 1.2],
  [5.4, 1.68],
  [4.5, 1.7],
]);
const P2 = route([
  [1.7, 1.5],
  [-0.7, 0.95],
  [-1.55, 0.05],
]);
const P4_MILA = route([
  [7.15, 1.75],
  [8.3, 1.8],
  [9.6, 1.45],
  [10.55, 0.75],
]);
const P4_NINON = route([
  [8.35, 1.2],
  [9.9, 0.75],
  [11.05, -0.05],
]);
const P5_COME = route([
  [2.5, 1.6],
  [0.75, 1.45],
]);
// A few steps the way she faces at the end of page 5 (heading WEST + 0.4): feet that stay where
// they land cannot walk one way while the body faces another.
const P5_GO = route([
  [0.75, 1.45],
  [0.474, 1.567],
]);
export const P9 = route([
  [-0.7, 1.0],
  [0.5, 1.28],
  [1.2, 1.45],
  [2.4, 1.66],
]);
const P10_NINON = route([
  [7.3, 1.6],
  [4.75, 1.72],
]);
const P10_BACK_MILA = route([
  [3.5, 1.65],
  [2.3, 1.58],
]);
const P10_BACK_NINON = route([
  [4.75, 1.72],
  [3.5, 1.95],
]);

export interface PageScript {
  /** Length of the page's action in seconds; after it the scene holds its last state. */
  seconds: number;
  run(t: number, f: Frame, at: Places): void;
}

/** Mila's standing spot under branch A, facing the fruit (pages 3 and 11). */
function underBranchA(f: Frame, at: Places): void {
  stand(f.mila, at.giveA.x - 0.34, at.giveA.z, EAST);
}

/**
 * Held against her (pages 8 to 11): the fruit sits in front of her belly, just outside the dress,
 * at 0.68 m and 0.3 m forward. Nearer or higher and it would sink into the flounces or rise to her
 * shoulder, and her hands, kept clear of the dress, would leave the shell.
 */
/** The carry that puts the fruit exactly where the bent branch holds it. */
const OFFER: Carry = { side: 0, height: 1.0, forward: 0.34 };

/** The twelve pages, in reading order. */
export const PAGES: Record<string, PageScript> = {
  // Dusk at the gate: Man Ninon hesitates, Mila comes, promises a light and sets off for the tree.
  p01: {
    seconds: 10,
    run(t, f) {
      f.keyFrom = f.keyTo = "dusk";
      f.lit = 0.14;
      f.stars = 0.08;
      f.ninon.visible = true;
      stand(f.ninon, 8.5, 1.9, 1.9);
      pivot(f.ninon, 1.9, WEST + 0.25, t, 2.8, 4.4);
      // Hands joined while she hesitates; they part as the child speaks to her.
      f.ninon.clasp = 1 - ramp(t, 4.4, 5.4);
      f.ninon.headYaw = pulse(t, 0.3, 1.2, 1.8, 2.8) * 0.5 - pulse(t, 1.8, 2.8, 3.2, 4) * 0.3;
      f.ninon.headPitch = 0.12 + 0.1 * ramp(t, 3.4, 4.6);
      const eased = ramp(t, 4.4, 5.6);
      feel(f.ninon, { smile: lerp(-0.5, 0.7, eased), brows: lerp(-0.8, 0.2, eased), gazeY: -0.4 });
      feel(f.mila, { smile: 0.8, brows: 0.4, gazeY: 0.5 });
      if (t < 6.2) {
        stroll(f.mila, P1_COME, t, 0.4, 3.6);
        f.mila.headPitch = -0.2 * ramp(t, 2.6, 3.8);
        // "Attendez-moi": an open hand raised towards her.
        const wave = pulse(t, 4.1, 4.8, 5.5, 6.2);
        if (wave > 0) {
          // From where her arm hangs, and back to it.
          const [rx, ry, rz] = MILA_DIMS.restHand;
          const { x, z } = f.mila;
          const s = Math.sin(f.mila.yaw);
          const c = Math.cos(f.mila.yaw);
          const here = new THREE.Vector3(x + rx * c + rz * s, ry, z - rx * s + rz * c);
          const palm = here.clone().add(new THREE.Vector3(-0.2 * c, 0, 0.2 * s));
          here.lerp(new THREE.Vector3(x + 0.24, 1.02, z - 0.13), wave);
          f.mila.right = {
            at: here,
            face: palm.lerp(new THREE.Vector3(x + 0.7, 1.12, z), wave),
            up: [0, lerp(-1, 1, wave), Math.sin(Math.PI * wave) + 0.2 * wave],
            pole: armPole(wave),
            free: true,
          };
        }
      } else {
        stroll(f.mila, P1_GO, t, 7.1, 10);
        pivot(f.mila, P1_COME.at(P1_COME.length).yaw, f.mila.yaw, t, 6.2, 7.1);
      }
    },
  },
  // The tree at nightfall: Mila walks under it while its calabashes light up one group at a time.
  p02: {
    seconds: 9,
    run(t, f) {
      f.keyFrom = "dusk";
      f.keyTo = "night";
      f.keyMix = ramp(t, 1, 7.5);
      f.lit = lerp(0.14, 1, ramp(t, 1.5, 7));
      f.stars = lerp(0.08, 1, ramp(t, 3, 8.5));
      stroll(f.mila, P2, t, 0, 5);
      if (t > 5) pivot(f.mila, f.mila.yaw, facing(-1.55, 0.05, 1.4, -1.1), t, 5, 6.2);
      // The light has reached the crown: her hands come together.
      f.mila.clasp = ramp(t, 6.4, 7.6);
      f.mila.headPitch = -0.55 * ramp(t, 2.6, 5);
      f.mila.headYaw = 0.35 * pulse(t, 5.8, 6.6, 7.2, 8.4);
      const wonder = ramp(t, 2.4, 4.6);
      feel(f.mila, { smile: lerp(0.3, 1, wonder), brows: wonder, gazeY: 0.8 * wonder });
    },
  },
  // The promise: branch A bends to her hands, she takes the fruit, the branch goes back up.
  p03: {
    seconds: 11,
    run(t, f, at) {
      underBranchA(f, at);
      const back = 0.45 * ramp(t, 5.6, 8.2);
      f.branchA = ramp(t, 0.6, 3.2) * (1 - back);
      f.hold = ramp(t, 2.6, 3.8);
      const k = ramp(t, 4.4, 5.8);
      f.gourd = { from: "branch", to: "carry", k, glow: 1 };
      // Her hands meet the fruit where the branch holds it, then bring it to her chest.
      f.carry = {
        side: 0,
        height: lerp(OFFER.height, 0.9, ramp(t, 5.8, 7.2)),
        forward: lerp(OFFER.forward, 0.24, ramp(t, 5.8, 7.2)),
      };
      f.mila.headPitch =
        lerp(-0.42, 0.1, ramp(t, 2.2, 3.6)) -
        0.4 * pulse(t, 6.6, 7.6, 8.8, 9.4) +
        0.16 * pulse(t, 9.6, 10, 10.3, 10.8);
      // She turns her face a little out of profile as she answers the tree.
      f.mila.headYaw = -0.3 * ramp(t, 6.4, 8);
      feel(f.mila, {
        smile: lerp(0.5, 1, ramp(t, 3.4, 5)) - 0.5 * pulse(t, 6.8, 7.4, 8.8, 9.4),
        brows: 1 - 0.6 * ramp(t, 8.8, 10),
        gazeY: lerp(0.8, -0.3, ramp(t, 2.2, 3.6)) + pulse(t, 6.6, 7.4, 8.8, 9.4),
      });
    },
  },
  // A light for two: from the gate to Man Ninon's house, at the old lady's pace.
  p04: {
    seconds: 12,
    run(t, f) {
      f.ninon.visible = true;
      f.gourd = { from: "carry", to: "carry", k: 1, glow: 1 };
      f.hold = 1;
      f.carry = { side: 0.1, height: 0.9, forward: 0.22 };
      stroll(f.mila, P4_MILA, t, 2.4, 9.4);
      stroll(f.ninon, P4_NINON, t, 2.6, 9.6);
      if (t < 2.6) pivot(f.ninon, WEST + 0.3, f.ninon.yaw, t, 1.2, 2.6);
      f.ninon.clasp = 1 - ramp(t, 0.6, 1.4) + ramp(t, 10.6, 11.6);
      f.mila.headYaw = 0.35 * (1 - ramp(t, 2, 3.2)) + 0.4 * ramp(t, 8.6, 9.8);
      f.mila.headPitch = -0.22 * (1 - ramp(t, 2, 3.2)) - 0.25 * ramp(t, 8.6, 9.8);
      f.ninon.headYaw = -0.5 * ramp(t, 7.6, 9.4);
      f.ninon.headPitch = 0.22 * ramp(t, 3, 4) * (1 - ramp(t, 7.6, 9)) + 0.2 * ramp(t, 8, 9.6);
      // At her step they stop and turn to each other over the light: "Quelle belle lumière".
      const met = ramp(t, 9.6, 11);
      if (t > 9.6) pivot(f.ninon, f.ninon.yaw, -0.35, t, 9.6, 11);
      f.ninon.headYaw *= 1 - met;
      if (t > 9.6) pivot(f.mila, f.mila.yaw, 1.95, t, 9.7, 10.9);
      f.mila.headYaw = lerp(f.mila.headYaw, 0.1, met);
      feel(f.mila, { smile: 0.9, brows: 0.4, gazeY: 0.5 * ramp(t, 8.4, 9.6) });
      feel(f.ninon, { smile: 0.8, brows: 0.4, gazeY: -0.5 });
    },
  },
  // Just for tonight: she stops, watches the sparks on the shell, glances at the tree, turns home.
  p05: {
    seconds: 10,
    run(t, f) {
      f.gourd = { from: "carry", to: "carry", k: 1, glow: 1 };
      f.hold = 1;
      f.sparks = ramp(t, 2.4, 4);
      if (t < 7.8) {
        stroll(f.mila, P5_COME, t, 0, 2.6);
        pivot(f.mila, f.mila.yaw, WEST + 0.6, t, 2.6, 3.5);
        f.carry = { side: 0, height: lerp(0.9, 0.97, ramp(t, 2.4, 3.6)), forward: 0.25 };
        f.mila.headPitch = 0.34 * ramp(t, 2.6, 3.6) - 0.5 * pulse(t, 4.8, 5.6, 6.2, 7);
        f.mila.headYaw = 0.22 * ramp(t, 2.6, 3.6) - 1.1 * pulse(t, 4.8, 5.6, 6.2, 7);
        feel(f.mila, {
          smile: lerp(0.5, 0.95, ramp(t, 2.6, 3.8)) - 1.1 * pulse(t, 4.7, 5.4, 6.2, 7),
          brows: 0.8 * ramp(t, 2.6, 3.6) - 1.3 * pulse(t, 4.7, 5.4, 6.2, 7),
          gazeY: -0.6 * ramp(t, 2.6, 3.6) + 0.8 * pulse(t, 4.8, 5.6, 6.2, 7),
          gazeX: -0.7 * pulse(t, 4.6, 5.1, 6.4, 7),
        });
      } else {
        stroll(f.mila, P5_GO, t, 8.4, 10);
        pivot(f.mila, WEST + 0.6, f.mila.yaw, t, 7.8, 8.4);
        f.carry = { side: 0, height: 0.97, forward: 0.25 };
        f.mila.headPitch = 0.3;
        f.mila.headYaw = 0.22;
        feel(f.mila, { smile: 0.95, brows: 0.8, gazeY: -0.6 });
      }
    },
  },
  // Her bedroom: the calabash by the bed, the walls turning gold, the shutters pulled closed.
  p06: {
    seconds: 11,
    run(t, f, at) {
      f.keyFrom = f.keyTo = "inside";
      const yaw = at.houseYaw;
      const side = route([at.house(-1.55, 1.25), at.house(-2.5, 1.1)]);
      const toWindow = route([at.house(-2.5, 1.1), at.house(-2.45, 1.92)]);
      f.mila.y = at.floor;
      if (t < 4.6) {
        stroll(f.mila, side, t, 0, 1.9);
        pivot(f.mila, f.mila.yaw, yaw + WEST, t, 1.9, 2.4);
      } else {
        stroll(f.mila, toWindow, t, 5.4, 6.7);
        pivot(f.mila, yaw + WEST, f.mila.yaw, t, 4.6, 5.4);
        if (t > 9) pivot(f.mila, f.mila.yaw, yaw - 2.1, t, 9.1, 10.3);
      }
      f.gourd = { from: "carry", to: "table", k: ramp(t, 2.3, 3.7), glow: 1 };
      f.hold = 1 - ramp(t, 3.5, 4.3);
      f.carry = { side: 0, height: 0.88, forward: lerp(0.24, 0.36, ramp(t, 2, 3)) };
      f.shutters = 1 - ramp(t, 6.9, 8.8);
      // She leans out, takes the two leaves as they come round and draws them together.
      f.shut = pulse(t, 7.5, 8.2, 8.9, 9.4);
      f.mila.lean = 0.2 * pulse(t, 6.6, 7.4, 8.8, 9.4);
      f.shimmer = ramp(t, 3.3, 5.2);
      f.mila.headPitch = 0.3 * pulse(t, 2, 3, 4, 4.6) + 0.2 * ramp(t, 9.4, 10.4);
      feel(f.mila, { smile: 0.9, brows: 0.3, gazeY: -0.4 });
      f.home = 0;
      f.stars = 1 - 0.08 * ramp(t, 9.6, 10.6);
    },
  },
  // The night without paths: stars, calabashes, flowers and gate go out, group after group.
  p07: {
    seconds: 10,
    run(t, f) {
      f.keyFrom = "night";
      f.keyTo = "dark";
      f.keyMix = ramp(t, 1, 8.5);
      f.stars = lerp(0.92, 0.1, ramp(t, 0.4, 7));
      f.lit = lerp(1, 0.06, ramp(t, 1.4, 8.6));
      f.home = 0.8 * (1 - ramp(t, 2, 6.5));
      f.mila.visible = false;
      f.shutters = 0;
      // Her little moon trembles behind the closed shutters.
      const tremble = 0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 2.3);
      f.gourd = {
        from: "table",
        to: "table",
        k: 1,
        glow: lerp(0.95, 0.4 + 0.25 * tremble, ramp(t, 5, 8.5)),
      };
    },
  },
  // What Mila had kept: she opens the shutters on an emptied night, then takes the calabash back.
  p08: {
    seconds: 12,
    run(t, f, at) {
      f.keyFrom = f.keyTo = "inside";
      f.stars = 0.1;
      f.lit = 0.06;
      const yaw = at.houseYaw;
      f.home = 0;
      const back = route([at.house(-2.45, 1.92), at.house(-2.52, 1.12)]);
      f.mila.y = at.floor;
      stroll(f.mila, back, t, 7.8, 8.9);
      pivot(f.mila, yaw, f.mila.yaw, t, 6.8, 7.8);
      if (t > 8.9) pivot(f.mila, f.mila.yaw, yaw + WEST, t, 8.9, 9.6);
      f.shutters = ramp(t, 0.8, 2.8);
      // Both hands push the leaves apart, then she leans on the sill to look out.
      f.shut = pulse(t, 0.2, 0.7, 1.3, 1.9);
      f.shimmer = 0.45;
      f.mila.lean = 0.2 * pulse(t, 0.2, 0.8, 1.5, 2.2) + 0.16 * pulse(t, 2.8, 3.6, 6.4, 7);
      f.mila.headYaw = -0.6 * pulse(t, 3.2, 4, 4.4, 5) + 0.6 * pulse(t, 4.6, 5.4, 5.8, 6.4);
      f.mila.headPitch = -0.38 * pulse(t, 5.8, 6.4, 6.8, 7.2) + 0.3 * ramp(t, 9, 10);
      const tremble = 0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 2.3);
      feel(f.mila, {
        smile: lerp(0.2, -0.7, ramp(t, 2.6, 4)) + 0.5 * ramp(t, 10.4, 11.6),
        brows: lerp(0.4, -0.9, ramp(t, 3, 5)),
        gazeY: -0.5 * ramp(t, 9, 10),
      });
      f.hold = ramp(t, 9, 9.8);
      f.gourd = { from: "table", to: "carry", k: ramp(t, 9.8, 10.9), glow: 0.5 + 0.2 * tremble };
      f.carry = {
        side: 0,
        height: lerp(0.86, 0.68, ramp(t, 10.2, 11.2)),
        forward: lerp(0.34, 0.3, ramp(t, 10.2, 11.2)),
      };
    },
  },
  // One step after another: she trips on the root, holds the fruit against her, goes on slowly.
  p09: {
    seconds: 11,
    run(t, f, at) {
      f.keyFrom = f.keyTo = "dark";
      f.stars = 0.1;
      f.lit = 0.05;
      f.gourd = { from: "carry", to: "carry", k: 1, glow: 0.42 };
      f.hold = 1;
      const [before, after] = at.root;
      if (t < 3.4) stroll(f.mila, P9, t, 0, 3.4, 0, before);
      else if (t < 4.4) stroll(f.mila, P9, t, 3.4, 4.4, before, after);
      else stroll(f.mila, P9, t, 5.8, 10.6, after, after + 0.85);
      // The foot catches: she pitches forward, bends, and draws the calabash in.
      const trip = pulse(t, 3.3, 3.75, 4.3, 5.4);
      f.mila.lean = 0.5 * trip;
      f.mila.crouch = 0.38 * trip;
      f.carry = {
        side: 0,
        height: lerp(0.68, 0.66, trip),
        forward: lerp(0.3, 0.28, ramp(t, 3.3, 4)),
      };
      f.mila.headPitch = 0.24 + 0.2 * trip;
      // She searches the dark on both sides before she trusts the next stone.
      f.mila.headYaw =
        0.4 * pulse(t, 0.8, 1.4, 2, 2.6) -
        0.35 * pulse(t, 7, 7.6, 8.4, 9) +
        0.12 * ramp(t, 9.4, 10.6);
      feel(f.mila, { smile: -0.5 + 0.4 * ramp(t, 9, 10.6), brows: -0.9, gazeY: -0.4 });
      f.home = 0;
    },
  },
  // The light given back: Man Ninon comes from the gate with her lamp, and they turn to the tree.
  p10: {
    seconds: 11.5,
    run(t, f) {
      f.keyFrom = f.keyTo = "dark";
      f.stars = 0.1;
      f.lit = 0.05;
      f.ninon.visible = true;
      f.lamp = 1;
      f.gourd = { from: "carry", to: "carry", k: 1, glow: 0.42 };
      f.hold = 1;
      f.carry = { side: 0, height: 0.68, forward: 0.3 };
      if (t < 8.6) {
        stand(f.mila, 3.5, 1.65, EAST);
        stroll(f.ninon, P10_NINON, t, 0.6, 5);
        f.mila.headPitch = lerp(0.3, -0.2, ramp(t, 1.4, 2.6)) + 0.5 * pulse(t, 5.8, 6.6, 7.4, 8.2);
        f.ninon.headPitch = 0.22 * ramp(t, 4, 5.2);
        // "À mon tour": her free hand opens towards the child.
        const open = pulse(t, 5.2, 6.1, 7.6, 8.5);
        if (open > 0) {
          // From where her arm hangs, so the hand neither leaves nor comes back in a jump.
          const [rx, ry, rz] = NINON_DIMS.restHand;
          const s = Math.sin(f.ninon.yaw);
          const c = Math.cos(f.ninon.yaw);
          const reach = new THREE.Vector3(
            f.ninon.x - rx * c + rz * s,
            f.ninon.y + ry,
            f.ninon.z + rx * s + rz * c,
          );
          const palm = new THREE.Vector3(0.2 * c, 0, -0.2 * s);
          reach.lerp(new THREE.Vector3(f.ninon.x - 0.46, 1.06, f.ninon.z - 0.18), open);
          palm.lerp(new THREE.Vector3(-0.1, 0.5, 0.3), open);
          f.ninon.left = {
            at: reach,
            face: palm.add(reach),
            up: [0, lerp(-1, 0.1, open), open],
            pole: armPole(open),
            free: true,
          };
        }
      } else {
        stroll(f.mila, P10_BACK_MILA, t, 9.5, 11.5);
        pivot(f.mila, EAST, f.mila.yaw, t, 8.6, 9.5);
        stroll(f.ninon, P10_BACK_NINON, t, 9.3, 11.5);
        pivot(f.ninon, WEST, f.ninon.yaw, t, 8.9, 9.3);
        f.ninon.headPitch = 0.15;
      }
      const comfort = ramp(t, 6.6, 8.6);
      feel(f.mila, {
        smile: lerp(-0.7, 0.5, comfort),
        brows: lerp(-1, 0.2, comfort),
        gazeY: lerp(-0.3, 0.6, ramp(t, 1.6, 2.6)) - 1.1 * pulse(t, 5.8, 6.6, 7.4, 8.2),
      });
      feel(f.ninon, { smile: 0.8, brows: 0.3, gazeY: -0.6 });
      f.home = 0;
    },
  },
  // Before the rooster crows: the fruit goes back, light runs up the trunk and out to the stars.
  p11: {
    seconds: 14,
    run(t, f, at) {
      f.keyFrom = "dark";
      f.keyTo = "night";
      f.keyMix = ramp(t, 7.4, 10.5);
      underBranchA(f, at);
      f.ninon.visible = true;
      f.lamp = 1 - 0.5 * ramp(t, 8, 10);
      stand(f.ninon, at.giveA.x - 1.2, at.giveA.z + 1.0, facing(-1.2, 1.0, 0.5, 0));
      f.ninon.headPitch = -0.3 * ramp(t, 7, 9);
      f.stir = t > 0.3 && t < 1.8 ? (t - 0.3) / 1.5 : -1;
      f.crow = t > 11.6 ? clamp((t - 11.6) / 2.4, 0, 1) : -1;
      const up = ramp(t, 6.8, 9.2);
      f.branchA = ramp(t, 2.4, 5) * (1 - up);
      const k = ramp(t, 5, 6.2);
      f.gourd = { from: "carry", to: "branch", k, glow: lerp(0.42, 1, ramp(t, 6, 7.2)) };
      f.hold = 1 - ramp(t, 6.2, 7);
      f.carry = {
        side: 0,
        height: lerp(0.68, OFFER.height, ramp(t, 1.4, 3)),
        forward: lerp(0.3, OFFER.forward, ramp(t, 1.4, 3)),
      };
      f.treeGlow = pulse(t, 6.8, 7.8, 9, 10.5);
      // Trunk first, then the limbs, then the crown; from there the lights leap to the stars.
      f.run = lerp(-0.6, 9.5, ramp(t, 6.4, 9.8));
      // A glow stays in the wood once the light has gone up to the stars.
      f.runK = ramp(t, 6.4, 6.9) * (1 - 0.65 * ramp(t, 9.4, 11.4));
      f.leap = clamp((t - 8.4) / 4.4, 0, 1);
      f.home = 0.8 * ramp(t, 9.5, 12);
      const joy = ramp(t, 6.6, 8.4);
      feel(f.mila, {
        smile: lerp(-0.3, 1, joy),
        brows: lerp(-0.6, 1, joy),
        gazeY: lerp(0, 0.8, joy),
      });
      feel(f.ninon, { smile: lerp(0.3, 1, joy), brows: joy, gazeY: 0.7 * joy });
      f.lit = lerp(0.05, 1, ramp(t, 7.6, 10));
      f.stars = lerp(0.1, 1, ramp(t, 9, 11.6));
      // From the fruit she turns to the trunk as the light runs up it.
      f.mila.headYaw = -0.25 * ramp(t, 1.6, 3) + 0.45 * ramp(t, 7, 8.4);
      f.mila.headPitch = lerp(0.2, -0.1, ramp(t, 1.4, 3)) - 0.42 * ramp(t, 6.6, 8.6);
    },
  },
  // What stays in the hands: at dawn the tree lowers a green calabash to Man Ninon.
  p12: {
    seconds: 13,
    run(t, f, at) {
      f.keyFrom = f.keyTo = "dawn";
      f.gold = 0;
      f.lit = 0;
      f.stars = 0;
      f.breakfast = true;
      f.gourd = { from: "branch", to: "branch", k: 1, glow: 0 };
      f.ninon.visible = true;
      const nx = at.giveB.x - 0.47;
      const nz = at.giveB.z;
      // Beyond the long root, which lies between the two of them.
      const mx = nx - 0.96;
      const mz = nz + 0.8;
      const up = ramp(t, 5.4, 7.8);
      f.branchB = ramp(t, 0.8, 3.4) * (1 - up);
      f.gift = { k: ramp(t, 4.4, 5.6), hold: ramp(t, 2.8, 4) };
      // The fruit received, she turns to the child, both faces and the calabash open to the lens:
      // the two of them stay there, over the green fruit, with the set table behind them.
      const turned = ramp(t, 6.8, 8.6);
      stand(f.ninon, nx, nz, EAST);
      pivot(f.ninon, EAST, 0.15, t, 6.8, 8.6);
      const fx = nx + 0.3 * Math.sin(f.ninon.yaw);
      const fz = nz + 0.3 * Math.cos(f.ninon.yaw);
      stand(
        f.mila,
        mx,
        mz,
        facing(mx, mz, lerp(at.giveB.x, fx, turned), lerp(at.giveB.z, fz, turned)),
      );
      f.ninon.headPitch =
        lerp(-0.32, 0.12, ramp(t, 2.4, 3.6)) + 0.14 * turned - 0.1 * ramp(t, 10.6, 11.6);
      f.ninon.headYaw = -0.55 * ramp(t, 8.2, 9.4);
      f.mila.headPitch = lerp(-0.34, 0.12, ramp(t, 4.4, 6.4)) - 0.34 * ramp(t, 8.6, 9.8);
      f.mila.headYaw = -0.2 * turned;
      feel(f.ninon, { smile: 0.9, brows: 0.4, gazeY: lerp(0.4, -0.6, ramp(t, 2.4, 3.6)) });
      feel(f.mila, { smile: 1, brows: 0.6, gazeY: lerp(0.6, 0.3, turned) });
      f.home = 0;
      f.flies = 0;
    },
  },
};
