import * as THREE from "three";
import {
  armPole,
  bearing,
  dance,
  facing,
  feel,
  pivot,
  turnRound,
  pulse,
  ramp,
  route,
  stand,
  sidle,
  stroll,
} from "@shared/garden/moves";
import { restPose, type Grip, type Pose } from "@shared/garden/puppet";
import { clamp, lerp } from "@shared/math";
import type { KeyName } from "./keys";
import { NAMES, SIZE, type Name } from "./people";
import { FREE_CHAIR, groundUnder, heightAt, TABLE, type Seat } from "@shared/quarter/plan";
import { KA, STOOL, PAGE, TRUNK, type Spread } from "@shared/quarter/props";
import { BEATS } from "./score";
import type { Lamp } from "@shared/quarter/set";
import { noTouch, type Touch } from "./touch";

type P3 = [number, number, number];

/**
 * An object's place: in someone's hand (theirs, anatomical), standing free, or passing from behind an
 * ear (`taken` 0) to the hand that takes it (1).
 */
export type Spot =
  | { by: Name; hand: Side; turn?: P3; shift?: P3 }
  | { ear: Name; hand: Side; taken: number }
  | { at: P3; turn?: P3 }
  | null;
/** A person's own right or left. */
export type Side = "right" | "left";

/** A grain of light: where it is and how bright (0 when it has settled or not yet left). */
export interface Grain {
  at: P3;
  glow: number;
}

/** A warm source of the page: place, strength, reach (metres). */
export interface Glow {
  at: P3;
  k: number;
  range: number;
}

/**
 * The whole state of the tale at one instant of one page. A page fills it from its own clock only:
 * any page can be entered directly, left, and entered again, with the lights, the objects and the
 * chair it must have.
 */
export interface Frame {
  keyFrom: KeyName;
  keyTo: KeyName;
  keyMix: number;
  cast: Record<Name, Pose>;
  /** Mouths open to sing or speak (0..1). */
  voice: Partial<Record<Name, number>>;
  /** Index fingers held out. */
  point: Partial<Record<Name, Side>>;
  lamps: Record<Lamp, number>;
  /** Calabashes in the crown lit from inside (0..1). */
  crown: number;
  stars: number;
  moon: { at: P3; glow: number };
  grains: [Grain, Grain, Grain];
  chacha: Spot;
  rattles: boolean;
  book: { spot: Spot; open: number; spread: Spread; turn: number; line: number; slip: boolean };
  phone: { spot: Spot; glow: number };
  trunk: Seat | null;
  /** The table is laid for the evening. */
  feast: boolean;
  chair: Seat;
  gate: number;
  ka: Spot;
  stool: Spot;
  /** Half width of the open bellows; null when the accordion is not there. */
  bellows: number | null;
  tray: Spot;
  baked: Spot;
  fork: Spot;
  pencil: Spot;
  glows: Glow[];
  /** Where the sun or the moon looks (middle of the shadows). */
  focus: readonly [number, number];
  /** Gestures the reader's touch adds; given after `resetFrame`, before the page runs. */
  touch: Touch;
  /**
   * Seconds the reader has stayed after the page's action; given like `touch`, 0 on a still picture.
   * Only what goes on for ever, a dance or a game, may read it.
   */
  beyond: number;
  /** How high each one is off the ground, jumping (metres). */
  hop: Partial<Record<Name, number>>;
}

/** Lights already back at the end of each page (kit, 03 and sequence.json), and what goes with them. */
export const STATE: Record<
  string,
  {
    place: "A" | "B" | "C" | "D" | "E";
    lamps: readonly Lamp[];
    chacha: "none" | "hand" | "table";
    grains: number;
  }
> = {
  p01: { place: "A", lamps: ["A", "C", "D", "E", "town"], chacha: "none", grains: 0 },
  p02: { place: "A", lamps: ["A", "C", "D", "E", "town"], chacha: "hand", grains: 0 },
  p03: { place: "A", lamps: [], chacha: "hand", grains: 3 },
  p04: { place: "B", lamps: [], chacha: "hand", grains: 3 },
  p05: { place: "C", lamps: ["C"], chacha: "hand", grains: 2 },
  p06: { place: "D", lamps: ["C", "D"], chacha: "hand", grains: 1 },
  p07: { place: "E", lamps: ["C", "D", "E"], chacha: "hand", grains: 0 },
  p08: { place: "E", lamps: ["C", "D", "E"], chacha: "hand", grains: 0 },
  p09: { place: "B", lamps: ["C", "D", "E"], chacha: "hand", grains: 0 },
  p10: { place: "A", lamps: ["C", "D", "E"], chacha: "table", grains: 0 },
  p11: {
    place: "A",
    lamps: ["A", "C", "D", "E", "garland", "town"],
    chacha: "table",
    grains: 0,
  },
  p12: { place: "A", lamps: [], chacha: "table", grains: 0 },
};

const noGrain = (): Grain => ({ at: [0, -5, 0], glow: 0 });

/** Creates a frame; `resetFrame` gives it the tale's resting state. */
export function createFrame(): Frame {
  return resetFrame({
    cast: Object.fromEntries(NAMES.map((n) => [n, restPose()])),
  } as unknown as Frame);
}

/** Puts a frame back to the resting state every page starts from. */
export function resetFrame(f: Frame): Frame {
  f.keyFrom = f.keyTo = "warm";
  f.keyMix = 0;
  for (const name of NAMES)
    Object.assign(f.cast[name], restPose(), { visible: false, sit: null, sway: undefined });
  f.voice = {};
  f.point = {};
  f.lamps = { A: 0, C: 0, D: 0, E: 0, garland: 0, town: 0 };
  f.crown = 0;
  f.stars = 0.9;
  f.moon = { at: [22, 60, -240], glow: 1 };
  f.grains = [noGrain(), noGrain(), noGrain()];
  f.chacha = null;
  f.rattles = false;
  f.book = { spot: null, open: 1, spread: "song", turn: 0, line: 0, slip: false };
  f.phone = { spot: null, glow: 0 };
  f.trunk = null;
  f.feast = true;
  f.chair = FREE_CHAIR.set;
  f.gate = 0;
  f.ka = null;
  f.stool = null;
  f.bellows = null;
  f.tray = f.baked = f.fork = f.pencil = null;
  f.glows = [];
  f.focus = [3.6, 4];
  f.touch = noTouch();
  f.beyond = 0;
  f.hop = {};
  return f;
}

/**
 * A point given from a person's middle and ground: `out` metres to their left (right negative), up
 * and forward.
 */
export function from(p: Pose, left: number, up: number, forward: number): THREE.Vector3 {
  const s = Math.sin(p.yaw);
  const c = Math.cos(p.yaw);
  return new THREE.Vector3(
    p.x + left * c + forward * s,
    groundUnder(p.x, p.z) + up,
    p.z - left * s + forward * c,
  );
}

/** How a hand takes its place: palm and fingers in the person's own directions (left, up, forward). */
interface Take {
  palm?: P3;
  fingers?: P3;
  /** 0 hanging at rest, 1 at its place. */
  k?: number;
  pole?: P3;
}

/** Sends one hand of a person to a point of the world. Figures face +z: their left arm is on +x. */
export function reach(f: Frame, name: Name, side: Side, to: THREE.Vector3, take: Take = {}): void {
  const { k = 1 } = take;
  if (k <= 0.001) return;
  const p = f.cast[name];
  const sd = side === "left" ? 1 : -1;
  const palm = take.palm ?? [-sd, 0, 0];
  const fingers = take.fingers ?? [0, 0, 1];
  const facingTo = from(p, palm[0] * 0.3, palm[1] * 0.3, palm[2] * 0.3).sub(from(p, 0, 0, 0));
  const grip: Grip = {
    at: to.clone(),
    face: facingTo.add(to),
    up: [fingers[0] * sd, fingers[1], fingers[2]],
    k,
    free: k < 0.999,
    pole: take.pole ?? armPole(1),
  };
  if (side === "left") p.right = grip;
  else p.left = grip;
}

/** How far a touch tips the wrist (radians), and how far it rolls the chacha laid on the table. */
const SHAKEN = 0.55;
const ROLLED = 0.3;

/** The chacha held upright before her in Mila's right hand; `tip` rocks it on her wrist (radians). */
function shake(f: Frame, own: number, height = 0.86, forward = 0.27, side = 0.13): void {
  const p = f.cast.mila;
  // A touch never tips the wrist further than the page's own shakes do.
  const tip = lerp(own, SHAKEN, f.touch.chacha);
  // The elbow gives a little as the wrist rebounds.
  const at = from(p, -side, height + 0.014 * tip, forward + 0.012 * tip);
  reach(f, "mila", "right", at, {
    palm: [1, 0, 0.12],
    fingers: [0, -Math.sin(tip), Math.cos(tip)],
    pole: [0.26, -0.3, -0.16],
  });
  f.chacha = { by: "mila", hand: "right", turn: STAR_OUT };
}

/** A hand laid on the heart, or lifted a little from it (`up` metres) as one listens or sings. */
function onHeart(f: Frame, name: keyof typeof SIZE, k: number, up = 0): void {
  const s = SIZE[name];
  reach(f, name, "right", from(f.cast[name], 0.035 * s, (1.1 + up) * s, (0.175 + up) * s), {
    k,
    palm: [0.25, 0, -1],
    fingers: [1, 0.35, 0],
    pole: [0.32, -0.3, -0.02],
  });
}

/** Claps before the chest: `apart` 0 when the palms meet, 1 when the hands are open. */
function claps(f: Frame, name: keyof typeof SIZE, k: number, apart: number): void {
  const s = SIZE[name];
  for (const hand of ["left", "right"] as const) {
    const sd = hand === "left" ? 1 : -1;
    const out = 0.026 + 0.075 * apart;
    reach(f, name, hand, from(f.cast[name], sd * out * s, (1.04 - 0.02 * apart) * s, 0.27 * s), {
      k,
      palm: [-sd, 0, 0.1],
      fingers: [-0.15 * sd * sd, 0.75, 1],
      pole: [0.3, -0.3, -0.08],
    });
  }
}

/** Seconds a jump lasts in the air, and how high it goes (metres of an adult). */
const JUMP = { air: 0.44, high: 0.2 } as const;

/** Jumps for joy at some instants: the knees bend, he flies, and they bend again as he lands. */
function jumps(f: Frame, name: keyof typeof SIZE, t: number, at: readonly number[]): void {
  const p = f.cast[name];
  for (const t0 of at) {
    const u = (t - t0) / JUMP.air;
    if (u > 0 && u < 1) f.hop[name] = 4 * u * (1 - u) * JUMP.high * SIZE[name];
    const [push, land] = [t0, t0 + JUMP.air];
    p.crouch = Math.max(
      p.crouch,
      0.42 * pulse(t, push - 0.26, push - 0.08, push - 0.06, push + 0.06),
      0.36 * pulse(t, land - 0.06, land + 0.07, land + 0.08, land + 0.28),
    );
  }
}

/** Both arms thrown up, the hands waving; they go up with a jump. */
function cheers(f: Frame, name: keyof typeof SIZE, k: number, t: number): void {
  const s = SIZE[name];
  const up = f.hop[name] ?? 0;
  for (const hand of ["left", "right"] as const) {
    const sd = hand === "left" ? 1 : -1;
    const wave = 0.035 * Math.sin(t * 9 + sd);
    const to = from(f.cast[name], (sd * 0.29 + wave) * s, 1.61 * s, 0.1 * s);
    to.y += up;
    reach(f, name, hand, to, {
      k,
      palm: [0, 0.1, 1],
      fingers: [0.25, 1, 0.1],
      pole: [0.34, -0.05, -0.04],
    });
  }
}

/**
 * A child's joy when the light comes back at `t0`: a look at it, jumps with both arms up, then
 * clapping, and again a jump or two every few seconds for as long as the page is read.
 */
function rejoices(
  f: Frame,
  name: "boy" | "small",
  t: number,
  t0: number,
  first: readonly number[],
): void {
  const p = f.cast[name];
  const last = first[first.length - 1];
  const claps0 = t0 + last + 0.9;
  const ROUND = 7;
  const round = t < claps0 ? 0 : (t - claps0) % ROUND;
  const again = t < claps0 ? [] : [4.75, 5.35].map((d) => t - round + d);
  jumps(f, name, t, [...first.map((d) => t0 + d), ...again]);
  const joy = pulse(t, t0 + 0.15, t0 + 0.5, t0 + last + 0.35, t0 + last + 0.85);
  const joyAgain = pulse(round, 4.25, 4.7, 5.75, 6.3);
  const clapping = pulse(round, 0, 0.5, 3.7, 4.2);
  if (clapping > 0) claps(f, name, clapping, Math.sin(t * 2.9 * Math.PI) ** 2);
  else cheers(f, name, Math.max(joy, joyAgain), t);
  p.headPitch -= 0.16 * Math.max(joy, joyAgain) + 0.1 * pulse(t, t0 - 0.5, t0, t0 + 0.4, t0 + 1);
  f.voice[name] = 0.75 * Math.max(joy, joyAgain) * (0.7 + 0.3 * Math.sin(t * 7));
  const lit = ramp(t, t0 - 0.4, t0 + 0.3);
  feel(p, { smile: lerp(0.4, 1, lit), brows: 0.9 * lit });
}

/** Joins Mila's left hand and Man Yaya's right one at the middle of the two. */
function handInHand(f: Frame, k: number, height = 0.68): void {
  const { mila, yaya } = f.cast;
  const a = from(mila, 0.2, height, 0.1);
  const b = from(yaya, -0.2, height, 0.1);
  const at = a.lerp(b, 0.5);
  reach(f, "mila", "left", at.clone().add(new THREE.Vector3(0, -0.012, 0)), {
    k,
    palm: [1, 0, 0],
    fingers: [0.2, -0.9, 0.35],
    pole: [0.2, -0.3, -0.25],
  });
  reach(f, "yaya", "right", at.clone().add(new THREE.Vector3(0, 0.016, 0)), {
    k,
    palm: [-1, 0, 0],
    fingers: [0.2, -0.95, 0.2],
    pole: [0.2, -0.3, -0.25],
  });
}

/** A figure standing at a place, shown. */
function set(f: Frame, name: Name, x: number, z: number, yaw: number): Pose {
  const p = f.cast[name];
  p.visible = true;
  stand(p, x, z, yaw);
  return p;
}

/** Eases one place of the chair into another. */
function between(a: Seat, b: Seat, k: number): Seat {
  return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), yaw: lerp(a.yaw, b.yaw, k) };
}

/** A point of a chair: across, up, and from its middle towards its front. */
export function onChair(c: Seat, across: number, up: number, ahead: number): THREE.Vector3 {
  const s = Math.sin(c.yaw);
  const k = Math.cos(c.yaw);
  return new THREE.Vector3(
    c.x + across * k + ahead * s,
    heightAt(c.x, c.z) + up,
    c.z - across * s + ahead * k,
  );
}

/** A little breath and phrase in a singing mouth: `beat` syllables a second, from `t0` to `t1`. */
const sung = (t: number, t0: number, t1: number, beat = 2.1, off = 0): number =>
  pulse(t, t0, t0 + 0.25, t1 - 0.3, t1) * (0.42 + 0.4 * Math.sin((t - off) * beat * Math.PI) ** 2);
/** What stays of a song once the page is still: a mouth just parted. */
const held = (t: number, t1: number, open = 0.45): number => open * ramp(t, t1 - 0.3, t1 + 0.2);

/** The page's shakes: how far the wrist is tipped by strikes at these instants. */
const strikes = (t: number, at: readonly number[], swing = 0.6, width = 0.16): number =>
  at.reduce(
    (sum, t0) =>
      sum +
      swing *
        (pulse(t, t0 - width, t0, t0, t0 + width * 1.5) -
          0.3 * pulse(t, t0 - width * 2.2, t0 - width, t0 - width, t0)),
    0,
  );

const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;
/** Levels of the three stops down the street. */
const LEVEL = { C: heightAt(19, -2), D: heightAt(28, 8), E: heightAt(39, 5) } as const;
/** Where each grain settles: over Jo's window, on Lise's lamp, over the bay of the courtyard. */
const SETTLED: readonly P3[] = [
  [18.65, LEVEL.C + 1.72, -3.24],
  [28.1, LEVEL.D + 2.08, 9.72],
  [41.9, LEVEL.E + 2.42, 4.8],
];

/** The lamp's light of a house, once it is lit. */
const LAMP_GLOW: Record<"C" | "D" | "E", Glow> = {
  C: { at: [18.5, LEVEL.C + 1.75, -2.5], k: 0.36, range: 6.5 },
  D: { at: [28.2, LEVEL.D + 1.95, 9.1], k: 0.42, range: 6 },
  E: { at: [40.6, LEVEL.E + 2, 5.2], k: 0.42, range: 8 },
};
/** A house's glow at a share of its strength. */
const glowOf = (house: "C" | "D" | "E", k: number): Glow => ({
  ...LAMP_GLOW[house],
  k: LAMP_GLOW[house].k * k,
});
/** The small light a grain lays round it. */
const grainGlow = (g: Grain, k = 0.13): Glow => ({ at: g.at, k: k * g.glow, range: 2.6 });

/** Moves a point along an arc between two others. */
function arcTo(a: P3, b: P3, k: number, rise: number): P3 {
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + rise * 4 * k * (1 - k), lerp(a[2], b[2], k)];
}

/** Where the songbook lies on the table, and the chacha beside it. */
export const BOOK_AT: P3 = [4.62, TABLE.top + 0.012, 6.22];
export const CHACHA_AT: P3 = [4.93, TABLE.top + 0.062, 6.33];
/** Where Man Yaya lays it when she takes it out of the trunk. */
const LAID_BOOK: P3 = [5.02, TABLE.top + 0.012, 6.26];
/** Lying on its side, the star up, its handle towards the reader. */
const LAID: P3 = [0, -1.3, Math.PI / 2];
/** The chacha on the table; a touch rolls it a little where it lies. */
const laidChacha = (f: Frame): Spot => ({
  at: CHACHA_AT,
  turn: [LAID[0] + ROLLED * f.touch.chacha, LAID[1], LAID[2]],
});
/** Height of the ear of the child of the gate. */
const EAR = 1.02;
/** Where Mila stands to read it (N10, N12). */
const READER = { x: 4.4, z: 6.58 } as const;
/** In her hand the star is turned to her right, a little back towards her. */
const STAR_OUT: P3 = [0, 1.25, 0];

/** Lights of an ordinary evening, before the blackout. */
function evening(f: Frame): void {
  f.keyFrom = f.keyTo = "evening";
  Object.assign(f.lamps, { A: 0.85, C: 0.8, D: 0.8, E: 0.8, town: 0.85 });
  f.stars = 0.04;
  f.moon.glow = 0.25;
  f.glows = [{ at: [0.9, 1.5, 6.9], k: 0.16, range: 5 }];
}

/** The two first guests: she shakes her chacha by her face, he strikes his against his palm. */
function firstGuests(f: Frame, t: number, seconds: number): void {
  const her = set(f, "neighbour", 8.9, 1.2, WEST - 0.1);
  const him = set(f, "friend", 9.1, 2.1, WEST + 0.12);
  f.rattles = true;
  const beat = 1 - ramp(t, seconds - 1.4, seconds);
  const shaken = Math.sin(t * 7.5) * beat;
  const s = SIZE.neighbour;
  reach(f, "neighbour", "right", from(her, -0.24 * s, (1.24 + 0.02 * shaken) * s, 0.24 * s), {
    palm: [1, 0, 0],
    fingers: [0, -0.4 * shaken, 1],
    pole: [0.34, -0.3, -0.05],
  });
  // Between two strokes the shell leaves his palm; once the music stops it rests there.
  const apart = Math.abs(Math.sin(t * 3.75 + 0.6)) * beat;
  const n = SIZE.friend;
  reach(f, "friend", "right", from(him, (-0.12 - 0.09 * apart) * n, 1.12 * n, 0.3 * n), {
    palm: [0.75, -0.65, 0],
    fingers: [0, 0, 1],
    pole: [0.36, -0.24, -0.05],
  });
  reach(f, "friend", "left", from(him, 0.06 * n, 1.17 * n, 0.31 * n), {
    palm: [-1, 0.25, 0],
    fingers: [-0.1, 0.35, 1],
    pole: [0.34, -0.24, -0.05],
  });
  for (const name of ["neighbour", "friend"] as const) {
    feel(f.cast[name], { smile: 0.9, brows: 0.3 });
    f.voice[name] = 0.25;
  }
}

const N01_YAYA = route([
  [6.86, 6.2],
  [6.32, 5.97],
]);
const N02_YAYA = bearing(
  route([
    [5.3, 7.4],
    [5.12, 6.7],
  ]),
  { from: WEST, to: -Math.PI, over: 0.62 },
);
const N09_MILA = route([
  [22.7, 2.4],
  [19, 1.95],
  [16.4, 1.85],
]);
const N09_YAYA = route([
  [22.8, 3.1],
  [19.1, 2.65],
  [16.5, 2.55],
]);
// Out by the opening of his low wall, once the musician has gone by.
const N09_JO = bearing(
  route([
    [16.68, -1.6],
    [16.68, 0.35],
    [15.3, 0.95],
  ]),
  { to: EAST - 0.75, over: 0.8 },
);
const N09_LISE = route([
  [22.6, 3.9],
  [19, 3.5],
  [16.2, 3.5],
]);
const N09_PLAYER = bearing(
  route([
    [19.4, 1.25],
    [13.7, 1.75],
  ]),
  { to: WEST - 0.7, over: 1 },
);
const N11_GUEST = route([
  [7.42, 1.62],
  [7.1, 2.3],
  [6.2, 4.7],
]);
const N12_GUEST = bearing(
  route([
    [7.9, 1.7],
    [6.95, 2.6],
    [6.15, 4.75],
  ]),
  { to: -0.5 },
);
const N12_MILA = bearing(
  route([
    [READER.x, READER.z],
    [4.95, 6.95],
    [6.15, 6.98],
    [6.62, 6.12],
  ]),
  { from: facing(READER.x, READER.z, 4.64, 6.1), to: -1.15, over: 0.75 },
);

export interface PageScript {
  /** Length of the page's action in seconds; after it the scene holds its last state. */
  seconds: number;
  run(t: number, f: Frame): void;
}

/** The twelve pages, in reading order. */
export const PAGES: Record<string, PageScript> = {
  // The chairs: Mila counts with her finger, Man Yaya sets the thirteenth on the gate's side.
  p01: {
    seconds: 10,
    run(t, f) {
      evening(f);
      f.gate = 1;
      firstGuests(f, t, 10);
      const k = ramp(t, 3.4, 5.2);
      f.chair = between(FREE_CHAIR.askew, FREE_CHAIR.set, k);
      const yaya = set(f, "yaya", 0, 0, WEST);
      stroll(yaya, N01_YAYA, t, 3.4, 5.2);
      const grip = 1 - ramp(t, 6.4, 7.4);
      reach(f, "yaya", "left", onChair(f.chair, 0.16, 0.95, -0.27), {
        palm: [0, -1, 0.2],
        fingers: [0, -0.2, 1],
        pole: [0.5, 0.06, -0.12],
      });
      reach(f, "yaya", "right", onChair(f.chair, -0.16, 0.95, -0.27), {
        k: grip,
        palm: [0, -1, 0.2],
        fingers: [0, -0.2, 1],
      });
      yaya.lean = 0.2 * (1 - 0.6 * ramp(t, 5.8, 7.2));
      yaya.headPitch = lerp(0.3, 0.08, ramp(t, 5.6, 7));
      yaya.headYaw = 0.42 * ramp(t, 5.8, 7.2);
      feel(yaya, { smile: lerp(0.3, 0.8, ramp(t, 5.8, 7.2)), gazeY: -0.3, brows: 0.2 });
      f.voice.yaya = sung(t, 7.2, 9.4, 1.7);

      const mila = set(f, "mila", 4.75, 7.25, 2.5);
      // She turns with the row in two goes, on small quick steps; her arm makes up the difference.
      const heading = lerp(2.9, 1.72, ramp(t, 1, 5.8));
      if (t < 3.4) pivot(mila, 2.9, 2.31, t, 1.4, 2.4);
      else pivot(mila, 2.31, 1.72, t, 4, 5);
      // One chair after another, then the last: a small stop of the finger on each.
      const count = ramp(t, 0.8, 6) * 4;
      const step = Math.floor(count) + THREE.MathUtils.smoothstep(count % 1, 0.25, 0.9);
      const aim = lerp(-0.5, 0.12, Math.min(1, step / 4)) + heading - mila.yaw;
      const up = ramp(t, 0.1, 0.8);
      reach(
        f,
        "mila",
        "right",
        from(mila, -0.12 + aim * 0.3, 0.93 + 0.012 * Math.sin(step * 6.28), 0.42),
        {
          k: up,
          palm: [0.3, -1, 0],
          fingers: [aim * -0.4, -0.06, 1],
          pole: [0.3, -0.3, 0],
        },
      );
      f.point.mila = up > 0.5 ? "right" : undefined;
      mila.headYaw = 0.12 * (1 - ramp(t, 1, 5));
      mila.headPitch = 0.04 - 0.12 * ramp(t, 6, 7);
      feel(mila, { smile: 0.5, brows: 0.5 * ramp(t, 5.6, 6.6), gazeY: 0.2 * ramp(t, 6, 7) });
      f.voice.mila = sung(t, 6, 7.2, 1.8);
    },
  },
  // The old songbook: from the cousin's phone to the trunk; her finger follows the crooked star.
  p02: {
    seconds: 13,
    run(t, f) {
      evening(f);
      f.gate = 1;
      f.trunk = { x: 4.72, z: 7.55, yaw: EAST };
      // Behind the back of a chair, not between two: they would cut him in strips.
      const cousin = set(f, "cousin", 4.36, 4.42, 0.05);
      // Elbows by his sides: raised, they part the forearms from the sleeves.
      const pole: [number, number, number] = [0.16, -0.34, -0.14];
      reach(f, "cousin", "right", from(cousin, -0.055, 1.08, 0.31), {
        palm: [0.5, 0.1, -1],
        fingers: [0.2, 1, 0.1],
        pole,
      });
      const swipe = 0.022 * Math.sin(t * 2.6) * (1 - ramp(t, 7, 8.4));
      reach(f, "cousin", "left", from(cousin, 0.055, 1.08 + swipe, 0.35), {
        palm: [-0.4, 0, 1],
        fingers: [-0.5, 1, 0],
        pole,
      });
      f.phone = { spot: { by: "cousin", hand: "right" }, glow: 1 };
      cousin.headPitch = 0.3;
      feel(cousin, { smile: 0.4, gazeY: -0.7 });

      // Man Yaya looks into the trunk, leans on its edge with one hand and takes the book with the
      // other; it comes up against her as she straightens, she looks at its cover on the way to the
      // table and lays it down. Each move begins before the one before it is over.
      const yaya = set(f, "yaya", 0, 0, WEST);
      stroll(yaya, N02_YAYA, t, 4.3, 6.3);
      const stoop = ramp(t, 0.5, 2.2) * (1 - ramp(t, 2.7, 4.7));
      const lay = ramp(t, 5.9, 7.3);
      const upright = ramp(t, 7.6, 9.1);
      yaya.crouch = 1.05 * ramp(t, 0.7, 2.3) * (1 - ramp(t, 2.6, 4.2));
      yaya.lean = 0.98 * stoop + 0.5 * ramp(t, 5.7, 7.1) * (1 - upright);
      const raised = ramp(t, 2.6, 4.4);
      // The book is drawn to her before it goes up, and rides on her steps.
      const close = ramp(t, 2.9, 4.6);
      const step = Math.sin((yaya.walked / N02_YAYA.length) * Math.PI);
      const carried = from(
        yaya,
        -0.03 * (1 - close) + 0.012 * step,
        lerp(TRUNK.linen + 0.012, 0.98, raised) + 0.01 * step,
        lerp(0.43, 0.3, close),
      );
      const middle = carried.lerp(new THREE.Vector3(...LAID_BOOK), lay);
      middle.y += 0.05 * Math.sin(Math.PI * lay);
      const kept = ramp(t, 0.9, 2.3) * (1 - ramp(t, 8, 9.3));
      bookIn(f, "yaya", middle, yaya.yaw + Math.PI, 0.55 * close * (1 - lay), 0, { k: kept });
      f.book.slip = true;
      // Her left hand: on the edge of the trunk, then under the book, last a stroke on its cover.
      const joins = ramp(t, 2.8, 3.8);
      const strokes = ramp(t, 7.4, 8);
      const rim = new THREE.Vector3(4.94, TRUNK.bench + 0.385, 7.63);
      const side = yaya.right?.at.clone() ?? rim;
      const cover = new THREE.Vector3(
        LAID_BOOK[0] - 0.02 + 0.05 * Math.sin(Math.PI * ramp(t, 7.8, 9.2)),
        LAID_BOOK[1] + 0.045,
        LAID_BOOK[2] + 0.03,
      );
      const flat = Math.max(1 - joins, strokes);
      reach(f, "yaya", "left", rim.lerp(side, joins).lerp(cover, strokes), {
        k: ramp(t, 0.6, 1.9) * (1 - ramp(t, 8.8, 10.2)),
        palm: [-1 + flat, -flat, 0],
        fingers: [-0.25 * strokes, -0.12, 1],
        pole: [0.34, -0.2, -0.1],
      });
      // Then she turns to Mila: her eyes, her head, and she follows.
      if (t > 9) turnRound(yaya, -Math.PI, WEST - 0.35, t, 9, 10.6);
      yaya.clasp = ramp(t, 9.7, 11.2);
      const toMila = ramp(t, 8.4, 9.3) * (1 - ramp(t, 9.4, 10.6));
      yaya.headYaw = 0.55 * toMila - 0.12 * pulse(t, 0, 0.5, 1, 1.8);
      yaya.headPitch =
        0.26 +
        0.12 * pulse(t, 0, 0.5, 1, 2) -
        0.24 * ramp(t, 8.4, 9.4) -
        0.05 * pulse(t, 10.4, 10.8, 11.2, 11.8);
      feel(yaya, {
        smile: 0.2 + 0.35 * ramp(t, 3.4, 4.6) + 0.35 * ramp(t, 8.4, 9.6),
        gazeX: 0.6 * toMila,
        gazeY: lerp(-0.6, -0.35, ramp(t, 8.4, 9.2)),
        brows: 0.35 * pulse(t, 3.4, 4.2, 5.4, 6.6),
      });
      f.voice.yaya = sung(t, 10.3, 12.5, 1.7);

      const mila = set(f, "mila", 3.92, 7.55, EAST - 0.12);
      const show = ramp(t, 0.2, 1.4);
      // Her other finger is on the shell: a touch only makes it tremble.
      f.touch.chacha *= 0.25;
      shake(f, -0.12, lerp(0.76, 0.86, show), 0.29, 0.1);
      // The finger goes round the cut star.
      const a = t * 1.7;
      const trace = pulse(t, 2.2, 3.2, 8.6, 9.6) * 0.017;
      const shell = from(mila, -0.1 - 0.02, 0.86 + 0.108, 0.29);
      reach(
        f,
        "mila",
        "left",
        shell.add(
          from(mila, 0.066, Math.sin(a) * trace - 0.022, 0.028 + Math.cos(a) * trace).sub(
            from(mila, 0, 0, 0),
          ),
        ),
        {
          k: ramp(t, 1.2, 2.4),
          palm: [-0.9, -0.2, 0.2],
          fingers: [-0.75, 0.35, 0.3],
          pole: [0.3, -0.25, 0.02],
        },
      );
      f.point.mila = "left";
      // She looks up at the book as it comes out, follows it to the table, and goes back to her star.
      const watch = pulse(t, 3.2, 4.2, 7.6, 9);
      mila.headPitch = 0.26 - 0.24 * watch;
      mila.headYaw = -0.12 + 0.42 * pulse(t, 4.6, 6.2, 7.6, 9);
      feel(mila, { smile: 0.6, brows: 0.6, gazeY: lerp(-0.5, 0.1, watch) });
      f.voice.mila = sung(t, 4.4, 5.6, 1.7);
      f.glows.push({ at: [4.55, 1.5, 4.85], k: 0.05, range: 1.4 });
    },
  },
  // Three little knocks: three turns of the wrist, three grains, and the quarter goes dark.
  p03: {
    seconds: 11,
    run(t, f) {
      const out = ramp(t, 5.6, 8);
      f.keyFrom = "evening";
      f.keyTo = "moonlit";
      f.keyMix = out;
      const left = 1 - out;
      Object.assign(f.lamps, {
        A: 0.85 * (1 - ramp(t, 5.6, 6.6)),
        C: 0.8 * left,
        D: 0.8 * left,
        E: 0.8 * left,
        town: 0.85 * (1 - ramp(t, 6, 7.4)),
      });
      f.stars = lerp(0.04, 0.95, ramp(t, 6.4, 9));
      f.moon.glow = lerp(0.25, 1, out);
      f.gate = lerp(1, 0.3, ramp(t, 6, 8));
      f.book = {
        spot: { at: [4.88, TABLE.top + 0.012, 6.2], turn: [0, 0.1, 0] },
        open: 1,
        spread: "song",
        turn: 0,
        line: 0,
        slip: true,
      };
      const yaya = set(f, "yaya", 5.5, 6.66, WEST - 0.3);
      reach(f, "yaya", "right", new THREE.Vector3(5.1, TABLE.top + 0.045, 6.3), {
        palm: [0, -1, 0.1],
        fingers: [0.1, -0.1, 1],
      });
      // As the lights go she straightens and looks round at the street, then back to Mila.
      yaya.lean = 0.24 - 0.1 * ramp(t, 5.8, 7);
      // She hums three notes, one breath each.
      f.voice.yaya = BEATS.p03.hum.reduce(
        (s, t0) => s + 0.34 * pulse(t, t0 - 0.12, t0, t0 + 0.24, t0 + 0.42),
        0,
      );
      yaya.headPitch = 0.14 - 0.1 * pulse(t, 0.4, 0.7, 2, 2.6);
      yaya.headYaw = 0.34 - 0.75 * pulse(t, 5.9, 6.9, 8.2, 9.6);
      feel(yaya, { smile: lerp(0.8, 0.2, out), brows: 0.7 * out, gazeY: -0.3 });
      const mila = set(f, "mila", 4.12, 7.42, EAST - 0.2);
      const beats = BEATS.p03.chacha;
      shake(f, strikes(t, beats), 0.9, 0.3, 0.12);
      mila.clasp = 0;
      mila.headPitch = 0.12 - 0.16 * ramp(t, 5, 6);
      mila.headYaw = 0.3 * ramp(t, 4.6, 6) - 0.1;
      feel(mila, { smile: lerp(0.8, 0.35, out), brows: ramp(t, 3, 5), gazeY: 0.1 });
      f.voice.mila = 0.4 * ramp(t, 5, 6);
      const head = from(mila, -0.12, 1.03, 0.36);
      beats.forEach((t0, i) => {
        const land: P3 = [4.62 + i * 0.2, TABLE.top + 0.05, 6.27 - i * 0.06];
        const wait: P3 = [5.12 + i * 0.42, 1.2 - i * 0.02, 5.5 - i * 0.75];
        const fly = ramp(t, t0, t0 + 0.75);
        const hop =
          Math.abs(Math.sin((t - t0) * 4)) * 0.05 * pulse(t, t0 + 0.6, t0 + 0.8, 5.2, 5.8);
        const go = ramp(t, 5.8 + i * 0.35, 8.4 + i * 0.4);
        const a = arcTo([head.x, head.y, head.z], land, fly, 0.24);
        const b = arcTo(a, wait, go, 0.2);
        f.grains[i] = {
          at: [b[0], b[1] + hop + 0.012 * Math.sin(t * 1.6 + i * 2) * go, b[2]],
          glow: ramp(t, t0 - 0.05, t0 + 0.12),
        };
      });
      f.glows = [
        { at: [0.9, 1.5, 6.9], k: 0.16 * (1 - ramp(t, 5.6, 6.6)), range: 5 },
        { ...grainGlow(f.grains[0], 0.17), range: 3.6 },
        { ...grainGlow(f.grains[2], 0.12), range: 3 },
      ];
    },
  },
  // The hole in the song: no one knows the rest; hand in hand, they go and ask the lights.
  p04: {
    seconds: 11,
    run(t, f) {
      f.keyFrom = f.keyTo = "moonlit";
      f.focus = [8, 2];
      f.gate = lerp(0.3, 1, ramp(t, 4.6, 6.8));
      const yaya = set(f, "yaya", 6.72, 1.2, 0);
      turnRound(yaya, -0.9, EAST - 0.1, t, 5, 6.8);
      const mila = set(f, "mila", 6.74, 2.02, 0);
      turnRound(mila, Math.PI - 0.4, EAST + 0.1, t, 5.2, 6.8);
      // Her mouth opens on nothing.
      f.voice.yaya = 0.6 * pulse(t, 1.2, 1.8, 2.6, 3.4);
      yaya.headPitch = lerp(-0.06, 0.16, ramp(t, 2.8, 4)) - 0.04 * ramp(t, 7, 8);
      yaya.headYaw = -0.62 * ramp(t, 6.6, 8.2);
      feel(yaya, {
        smile: lerp(-0.3, 0.4, ramp(t, 7, 8.6)),
        brows: lerp(-0.6, 0.2, ramp(t, 7, 8.6)),
        gazeY: -0.4,
      });
      shake(f, 0.35, 0.74, 0.2, 0.2);
      mila.headPitch = -0.2;
      mila.headYaw = 0.7 * ramp(t, 6.4, 7.8);
      feel(mila, { smile: lerp(0.1, 0.8, ramp(t, 6.4, 8)), brows: 0.5, gazeY: 0.5 });
      f.voice.mila = 0.7 * pulse(t, 0.2, 0.5, 0.9, 1.2) + sung(t, 7.4, 9.4, 1.6);
      handInHand(f, ramp(t, 6.2, 7.6), 0.7);
      // The neighbours try too, look at each other, give up.
      const neighbour = set(f, "neighbour", 5.7, -0.5, 1.1);
      const friend = set(f, "friend", 6.55, -0.95, 0.5);
      // Seen from above at the edge of the picture, an upright back looks thrown backwards.
      neighbour.lean = friend.lean = 0.07;
      neighbour.headYaw = 0.5 * ramp(t, 4, 5);
      friend.headYaw = -0.5 * ramp(t, 4.2, 5.2);
      f.voice.neighbour = sung(t, 2.6, 4, 1.8);
      f.voice.friend = sung(t, 3, 4.2, 2.1);
      // A finger on his chin: it was on the tip of his tongue.
      reach(f, "friend", "right", from(friend, -0.02, 1.27 * SIZE.friend, 0.17 * SIZE.friend), {
        k: pulse(t, 4, 5.2, 8, 9.6),
        palm: [0.4, 0.2, -1],
        fingers: [0.7, 0.8, 0],
        pole: [0.26, -0.35, 0],
      });
      feel(neighbour, { smile: -0.2, brows: -0.5 });
      feel(friend, { smile: -0.2, brows: -0.4 });
      // The cousin keeps the book.
      const cousin = set(f, "cousin", 6.5, 0.3, 0.25);
      cousin.lean = 0.07;
      cousin.headYaw = 0.3 * ramp(t, 6, 7.4);
      holdBook(f, "cousin", 1);
      f.book.spread = "song";
      f.grains.forEach((g, i) => {
        g.at = [
          8.9 + i * 0.62,
          heightAt(9, 1.6) + 0.13 + i * 0.05 + 0.018 * Math.sin(t * 1.5 + i * 2.1),
          1.42 + [0, -0.12, -0.62][i],
        ];
        g.glow = 1;
      });
      f.glows = [
        { ...grainGlow(f.grains[0], 0.24), range: 4.2 },
        { ...grainGlow(f.grains[1], 0.15), range: 3.4 },
      ];
    },
  },
  // The low blue wall: too fast, then in time; Jo's drum answers and one window lights.
  p05: {
    seconds: 12,
    run(t, f) {
      const lit = ramp(t, 9.2, 10.6);
      f.keyFrom = "moonlit";
      f.keyTo = "warm";
      f.keyMix = lit;
      f.lamps.C = lit;
      f.focus = [18, 0];
      const jo = joPlays(f, { x: 18.35, z: -1.75, yaw: WEST + 0.8 });
      const y = LEVEL.C;
      // First on his knee, then the skin: ready, touch, rebound.
      const knee = 1 - ramp(t, 4.6, 5.4);
      const answer = BEATS.p05.ka;
      const tap = strikes(t, BEATS.p05.knee, 1, 0.15);
      const hitR = strikes(
        t,
        answer.filter((_, i) => i % 2 === 0),
        1,
        0.17,
      );
      const hitL = strikes(
        t,
        answer.filter((_, i) => i % 2 === 1),
        1,
        0.17,
      );
      const rest = ramp(t, 9, 9.8);
      const high = (hit: number): number => 1 - Math.min(1, Math.max(hit, rest));
      drumHand(f, "right", high(hitR), knee, 1 - Math.max(0, Math.min(1, tap)));
      drumHand(f, "left", high(hitL));
      jo.headPitch = lerp(0.12, 0.02, ramp(t, 6, 7));
      jo.headYaw = -0.5;
      feel(jo, { smile: lerp(0.4, 1, ramp(t, 6, 7.4)), gazeY: -0.3, brows: 0.3 });

      const mila = set(f, "mila", 17.32, -1.42, EAST + 0.06);
      const fast = strikes(t, BEATS.p05.fast, 0.5, 0.09);
      // Her wrist hangs, waits for the beat, then falls with it.
      const wait = -0.32 * pulse(t, 4.4, 5, 5.8, 6.1);
      shake(f, fast + wait + strikes(t, BEATS.p05.chacha, 0.62, 0.17), 0.88, 0.29, 0.12);
      mila.headPitch = 0.26 * (1 - ramp(t, 7, 8.2));
      mila.headYaw = -0.05;
      feel(mila, {
        smile: 0.2 - 0.5 * pulse(t, 3.2, 3.7, 4.6, 5.4) + 0.8 * ramp(t, 6.6, 8),
        brows: -0.4 * pulse(t, 3.2, 3.8, 5.4, 6.2) + 0.6 * ramp(t, 7, 8.2),
        gazeY: lerp(-0.7, 0.2, ramp(t, 7, 8)),
      });
      const yaya = set(f, "yaya", 16.42, -1.75, EAST + 0.18);
      yaya.clasp = 1;
      // From Jo's hands to Mila's, then to the window.
      yaya.headPitch = 0.12 - 0.16 * ramp(t, 8.6, 10);
      yaya.headYaw = -0.16 + 0.34 * pulse(t, 2, 2.8, 4.6, 5.8);
      dance(yaya, t, 0.8 * pulse(t, 6, 7.2, 10.4, 12), 1.25, 0.1);
      feel(yaya, { smile: lerp(0.4, 0.9, ramp(t, 6.4, 8)), gazeY: -0.3 });
      const settle = ramp(t, 7.8, 9.3);
      f.grains[0] = {
        at: arcTo([18.95, y + 0.95 + 0.02 * Math.sin(t * 1.7), -0.42], SETTLED[0], settle, 0.35),
        glow: 1 - ramp(t, 9.2, 9.9),
      };
      f.grains[1] = { at: [19.6, y + 0.72 + 0.02 * Math.sin(t * 1.5 + 2), -0.4], glow: 1 };
      f.grains[2] = { at: [20.2, y + 0.66 + 0.02 * Math.sin(t * 1.6 + 4), -0.1], glow: 1 };
      f.glows = [
        glowOf("C", lit),
        { at: [17.9, y + 1.25, 0.1], k: lerp(0.17, 0.1, lit), range: 4 },
        { ...grainGlow(f.grains[1]), range: 3 },
      ];
    },
  },
  // The voice of the kitchen: the fork presses the edge, a line of the song comes back with it.
  p06: {
    seconds: 11,
    run(t, f) {
      const lit = ramp(t, 6.2, 7.8);
      f.keyFrom = "moonlit";
      f.keyTo = "warm";
      f.keyMix = lerp(0.6, 1, lit);
      f.lamps.C = 1;
      f.lamps.D = lit;
      f.focus = [28, 6];
      const y = LEVEL.D;
      const top = y + 0.91;
      const lise = set(f, "lise", 28.15, 9.52, Math.PI + 0.08);
      f.tray = { at: [28.2, top, 9.02] };
      f.baked = { at: [29.25, top, 9.02], turn: [0, 0.1, 0] };
      // Four presses along the edge of the last pasty, then the fork rests on it.
      const press = BEATS.p06.fork;
      const down = Math.min(1, Math.max(0, strikes(t, press, 1, 0.2)) + ramp(t, 4, 4.4));
      const along = ramp(t, 0.8, 3.6);
      const edge = new THREE.Vector3(
        28.33 + 0.045 * Math.cos(1.2 + along * 2),
        top + 0.024,
        8.955 + 0.036 * Math.sin(-1.2 - along * 1.4),
      );
      reach(
        f,
        "lise",
        "right",
        edge.add(new THREE.Vector3(0.012, 0.135 + 0.05 * (1 - down), 0.02)),
        {
          palm: [0.9, -0.35, 0],
          fingers: [0.35, -0.2, 1],
          pole: [0.34, -0.2, -0.15],
        },
      );
      f.fork = { by: "lise", hand: "right" };
      reach(f, "lise", "left", new THREE.Vector3(28.0, top + 0.03, 9.12), {
        palm: [0, -1, 0],
        fingers: [-0.3, -0.05, 1],
      });
      lise.lean = lerp(0.2, 0.08, ramp(t, 4, 5.4));
      lise.headPitch = lerp(0.36, 0.06, ramp(t, 4, 5.4));
      lise.headYaw = 0.34 * ramp(t, 4.4, 5.8);
      feel(lise, {
        smile: lerp(0.4, 1, ramp(t, 4, 5.4)),
        brows: 0.5 * ramp(t, 4, 5.4),
        gazeY: -0.4,
      });
      f.voice.lise = sung(t, 4.8, 8.8, 1.5) + held(t, 8.8, 0.35);
      const mila = set(f, "mila", 27.3, 8.28, 0.85);
      shake(f, 0.2, 1.02, 0.2, 0.16);
      reach(f, "mila", "left", new THREE.Vector3(27.62, top + 0.02, 8.7), {
        palm: [0, -1, 0],
        fingers: [-0.2, 0, 1],
      });
      mila.headPitch = -0.22 * ramp(t, 3.6, 5);
      mila.headYaw = -0.18;
      feel(mila, { smile: 0.8, brows: 0.6, gazeY: lerp(-0.2, 0.5, ramp(t, 3.6, 5)) });
      f.voice.mila = 0.22 * pulse(t, 7.4, 8, 10, 11);
      const yaya = set(f, "yaya", 26.5, 7.55, 0.8);
      yaya.clasp = 1;
      feel(yaya, { smile: 0.6 + 0.3 * ramp(t, 5, 6.6) });
      yaya.headPitch = 0.12 - 0.1 * ramp(t, 4.6, 6);
      yaya.headYaw = -0.1 + 0.18 * pulse(t, 6.4, 7.6, 9, 10.4);
      // The song she knew comes back to her.
      onHeart(f, "yaya", ramp(t, 5, 6.6));
      dance(lise, t, pulse(t, 4.8, 6, 8.6, 10.4), 0.75);
      dance(yaya, t, 0.7 * pulse(t, 6, 7.4, 9, 11), 0.75, 0.2);
      f.grains[1] = {
        at: arcTo(
          [28.75, top + 0.36 + 0.015 * Math.sin(t * 1.7), 8.75],
          SETTLED[1],
          ramp(t, 4.8, 6.4),
          0.2,
        ),
        glow: 1 - ramp(t, 6.3, 7),
      };
      f.grains[2] = { at: [26.95, y + 1.72 + 0.03 * Math.sin(t * 1.4), 7.5], glow: 1 };
      f.glows = [
        glowOf("D", lit),
        { at: [28.35, top + 0.55, 8.55], k: 0.19 * (1 - 0.55 * lit), range: 3 },
        grainGlow(f.grains[2]),
      ];
    },
  },
  // The breath: the bellows opens and closes twice; on the second Man Yaya sings without noticing.
  p07: {
    seconds: 12,
    run(t, f) {
      const lit = ramp(t, 8, 9.6);
      f.lamps.C = f.lamps.D = 1;
      f.lamps.E = lit;
      f.focus = [38, 4];
      const y = LEVEL.E;
      // The music, and the joy it has lit, go on for as long as the page is read.
      const on = Math.min(t, 12) + f.beyond;
      const more = ramp(f.beyond, 0, 2);
      const breath = 0.05 * more * Math.sin(f.beyond * 1.1) ** 2;
      const player = accordionist(f, 38.9, 4.62, WEST + 0.35, bellowsAt(t) + breath);
      player.headPitch = 0.12 - 0.1 * ramp(t, 6, 7.4);
      player.headYaw = -0.1 + 0.3 * ramp(t, 6.4, 7.8);
      feel(player, { smile: lerp(0.4, 1, ramp(t, 6.4, 7.8)), gazeY: -0.2 });
      const yaya = set(f, "yaya", 39.62, 5.3, WEST + 0.2);
      yaya.clasp = 1;
      const wake = ramp(t, 5.8, 7.4);
      yaya.headPitch = lerp(0.3, -0.12, wake);
      yaya.headYaw = lerp(-0.2, 0.02, wake);
      feel(yaya, {
        smile: lerp(0.1, 1, wake),
        brows: lerp(-0.2, 0.7, wake),
        gazeY: lerp(-0.7, 0.2, wake),
        lids: 0,
      });
      f.voice.yaya = sung(t, 6.4, 10.8, 1.5) + held(t, 10.8, 0.5);
      // Her hand leaves the other one by itself and rises with the tune.
      onHeart(f, "yaya", ramp(t, 6.2, 7.8), 0.05 * pulse(t, 7.4, 8.4, 9, 10.4));
      dance(yaya, on, Math.max(0.9 * pulse(t, 6.2, 7.6, 10.4, 12), 0.6 * more), 0.75);
      dance(player, on, Math.max(0.8 * pulse(t, 0, 1.2, 10.4, 12), 0.6 * more), 0.5);
      // Between the children and the musician, turned to him: in the frame of a phone too.
      const mila = set(f, "mila", 39.1, 3.75, facing(39.1, 3.75, 37.2, 4.4));
      shake(f, strikes(t, BEATS.p07.chacha, 0.35, 0.2), 0.84, 0.28, 0.14);
      mila.headYaw = 0.3 + 0.15 * ramp(t, 7.4, 8.8);
      mila.headPitch = -0.2;
      feel(mila, { smile: 0.9, brows: 0.5, gazeY: 0.5 });
      f.voice.mila = 0.7 * pulse(t, 4.3, 4.6, 5, 5.3) + 0.2 * ramp(t, 8.6, 9.4);
      const boy = set(f, "boy", 39.9, 1.95, WEST + 0.5);
      boy.headYaw = 0.2;
      const small = set(f, "small", 39.95, 2.65, WEST + 0.3);
      small.headYaw = 0.1;
      dance(boy, on, 0.8 * ramp(t, 1, 2.4), 0.75, 0.3);
      dance(small, on, ramp(t, 5.6, 6.8), 0.75);
      small.headYaw -= 0.3 * pulse(t, 6.8, 7.6, 9, 10);
      rejoices(f, "boy", on, 8.4, [0.35, 1]);
      rejoices(f, "small", on, 8.6, [0.3, 0.85, 1.4]);
      f.grains[2] = {
        at: arcTo(
          [38.4, y + 1.9 + 0.03 * Math.sin(t * 1.5), 3.6],
          SETTLED[2],
          ramp(t, 6.6, 8.2),
          0.4,
        ),
        glow: 1 - ramp(t, 8.1, 8.8),
      };
      f.glows = [
        glowOf("E", lit),
        { at: [37.6, y + 2, 5.2], k: lerp(0.15, 0.24, lit), range: 5 },
        { ...grainGlow(f.grains[2], 0.2), range: 4 },
      ];
    },
  },
  // The answer: one child leans in, two others come a little late, and Mila looks towards home.
  p08: {
    seconds: 11,
    run(t, f) {
      f.lamps.C = f.lamps.D = f.lamps.E = 1;
      f.focus = [37, 4];
      const y = LEVEL.E;
      const boy = set(f, "boy", 38.35, 4.75, 0.5);
      const bend = pulse(t, 0.3, 1.1, 2.6, 3.6);
      boy.lean = 0.24 * bend;
      boy.headPitch = -0.1 * bend;
      f.voice.boy = sung(t, 0.6, 2.6, 2) + sung(t, 4.6, 6.4, 1.6) + held(t, 6.4, 0.35);
      feel(boy, { smile: 0.9, brows: 0.6 });
      const mila = set(f, "mila", 38.35, 5.75, Math.PI - 0.65);
      f.voice.mila =
        0.95 * pulse(t, 3, 3.2, 3.8, 4.1) + 0.6 * pulse(t, 6.4, 6.8, 8, 9) + held(t, 9, 0.2);
      shake(f, strikes(t, BEATS.p08.chacha, 0.4, 0.18), 0.84, 0.27, 0.15);
      const home = ramp(t, 7.6, 9.4);
      mila.headYaw = lerp(0.05, 0.95, home);
      mila.headPitch = -0.12 * pulse(t, 6.2, 6.8, 7.8, 8.8) - 0.06 * home;
      feel(mila, { smile: 1, brows: 0.5, gazeX: 0.5 * home });
      const tall = set(f, "tall", 37.35, 4.55, 1.0);
      const small = set(f, "small", 37.45, 4.05, 0.85);
      f.voice.tall = sung(t, 4.85, 6.6, 1.6, 0.2) + held(t, 6.6, 0.35);
      f.voice.small = sung(t, 5.1, 6.8, 1.6, 0.4) + held(t, 6.8, 0.35);
      feel(tall, { smile: 0.9 });
      feel(small, { smile: 1, brows: 0.5 });
      small.headPitch = -0.08;
      tall.headYaw = -0.25 * pulse(t, 6.4, 7.2, 8.6, 9.8);
      for (const [p, off] of [
        [boy, 0],
        [tall, 0.2],
        [small, 0.4],
      ] as const)
        dance(p, t, 0.9 * pulse(t, 4.4, 5.4, 9, 10.8), 0.8, off);
      const yaya = set(f, "yaya", 37.55, 6.75, 1.7);
      yaya.clasp = 1;
      yaya.headYaw = 0.2 * pulse(t, 0.4, 1.4, 2.8, 4) - 0.15 * ramp(t, 7.8, 9.4);
      dance(yaya, t, 0.7 * pulse(t, 4.6, 6, 9, 11), 0.8, 0.1);
      feel(yaya, { smile: 0.9 });
      f.glows = [
        { at: [39.8, y + 2, 5], k: 0.42, range: 7.5 },
        { at: [28.6, LEVEL.D + 1.9, 6.6], k: 0.4, range: 6 },
        { at: [18.8, LEVEL.C + 1.8, 0], k: 0.4, range: 6 },
      ];
    },
  },
  // Back up the street, singing: two more join; only the terrace at the top is dark.
  p09: {
    seconds: 13,
    run(t, f) {
      f.lamps.C = f.lamps.D = f.lamps.E = 1;
      f.focus = [17, 2];
      f.gate = 1;
      const { mila, yaya, jo, lise, player } = f.cast;
      for (const p of [mila, yaya, jo, lise, player]) p.visible = true;
      stroll(mila, N09_MILA, t, 0, 8.8);
      stroll(yaya, N09_YAYA, t, 0, 8.8);
      stroll(jo, N09_JO, t, 1.8, 6.4);
      stroll(lise, N09_LISE, t, 2.4, 10.4);
      stroll(player, N09_PLAYER, t, 0, 7.2);
      // Ahead of the others, the musician turns round to play for them.
      if (t > 7.2) turnRound(player, N09_PLAYER.at(9).yaw, EAST + 0.05, t, 7.2, 9.4);
      shake(f, strikes(t, BEATS.p09.chacha, 0.34, 0.2), 0.84, 0.25, 0.16);
      handInHand(f, 1, 0.68);
      // The ka under Jo's arm, the tray on Lise's two hands.
      const side = from(jo, -0.2 - KA.radius, 0.85, 0.05);
      f.ka = { at: [side.x, side.y, side.z], turn: [0, jo.yaw, 0] };
      // His arm goes over the drum and holds it from outside.
      reach(f, "jo", "right", from(jo, -0.54, 0.98, 0.08), {
        palm: [0.8, -0.5, 0],
        fingers: [-0.1, -0.5, 1],
        pole: [0.5, 0.2, -0.1],
      });
      const plate = from(lise, 0, 0.98, 0.36);
      f.baked = { at: [plate.x, plate.y, plate.z], turn: [0, lise.yaw, 0] };
      for (const hand of ["left", "right"] as const) {
        const s = hand === "left" ? 1 : -1;
        reach(f, "lise", hand, from(lise, s * 0.19, 0.965, 0.33), {
          palm: [0, 1, 0],
          fingers: [0, 0.1, 1],
        });
      }
      f.bellows = 0.1 + 0.06 * Math.sin(t * 1.9) ** 2 * (1 - ramp(t, 10.6, 12));
      accordionHands(f, player);
      const song = (name: Name, off: number): void => {
        f.voice[name] = sung(t, 0.3 + off, 11.6 + off, 1.5, off) + held(t, 11.6 + off, 0.4);
      };
      song("mila", 0);
      song("yaya", 0.12);
      song("lise", 0.3);
      song("jo", 0.2);
      // They look at one another while they sing.
      mila.headYaw = 0.75 * pulse(t, 1.6, 2.6, 4.4, 5.6) + 0.55 * ramp(t, 9.6, 11);
      yaya.headYaw = -0.7 * ramp(t, 2.4, 3.6);
      jo.headYaw = 0.2 * ramp(t, 6.8, 8);
      lise.headYaw = -0.55 * ramp(t, 8, 9.6);
      player.headYaw = 0.1;
      for (const p of [mila, yaya, jo, lise, player]) feel(p, { smile: 1, brows: 0.3 });
      // Once there they go on swaying to the tune.
      const stay = 1 - ramp(t, 11.4, 13);
      dance(mila, t, ramp(t, 9, 10) * stay, 0.75);
      dance(yaya, t, 0.8 * ramp(t, 9, 10) * stay, 0.75);
      dance(jo, t, 0.7 * ramp(t, 6.8, 8) * stay, 0.75, 0.2);
      dance(lise, t, ramp(t, 10.6, 11.4) * stay, 0.75, 0.3);
      dance(player, t, 0.9 * ramp(t, 9.4, 10.4) * stay, 0.75);
      const cousin = set(f, "cousin", 8.05, 1.62, EAST);
      holdBook(f, "cousin", 1);
      lightBook(f, "cousin");
      cousin.headPitch = 0.2 - 0.14 * ramp(t, 8, 9.4);
      feel(cousin, { smile: 0.7 });
      const book = from(cousin, 0, 1.2, 0.3);
      f.glows = [
        { at: [16.3, LEVEL.C + 2.1, -0.3], k: 0.8, range: 7.5 },
        { at: [19.6, LEVEL.D + 2.4, 4], k: 0.34, range: 7 },
        { at: [book.x, book.y + 0.1, book.z], k: 0.2, range: 2.4 },
      ];
    },
  },
  // The last page: not torn, blank; a line in the fold comes out in the slanting light.
  p10: {
    seconds: 12.5,
    run(t, f) {
      f.lamps.C = f.lamps.D = f.lamps.E = 1;
      // Mila has the book: she lays it on the table with both hands and lets go of it there. Her cousin,
      // across the table, holds his phone low over the page.
      const lay = ramp(t, 0.5, 2);
      const free = ramp(t, 2.1, 2.9);
      const cousin = set(f, "cousin", 5.35, 5.22, -0.65);
      cousin.lean = 0.12 + 0.08 * ramp(t, 5.8, 7.6);
      cousin.headPitch = 0.3 - 0.12 * pulse(t, 1.2, 1.8, 2.8, 3.8);
      reach(f, "cousin", "left", new THREE.Vector3(4.98, 1.1, 5.72), {
        palm: [-0.3, -0.9, 0.3],
        fingers: [-0.4, -0.2, 1],
      });
      f.phone = { spot: { by: "cousin", hand: "left", turn: [0, 0, Math.PI / 2] }, glow: 1 };
      feel(cousin, { smile: 0.1, brows: -0.2, gazeY: -0.6 });
      f.chacha = laidChacha(f);
      const mila = set(f, "mila", BOOK_AT[0], READER.z, Math.PI);
      const reading = facing(READER.x, READER.z, 4.66, 6.12);
      // The book laid, one step to the side brings her in front of the blank page.
      sidle(mila, [BOOK_AT[0], READER.z], [READER.x, READER.z], Math.PI, t, 3.1, 4);
      if (t > 4) pivot(mila, Math.PI, reading, t, 4, 4.6);
      const held = from(mila, 0, 0.9, 0.27);
      const down = new THREE.Vector3(...BOOK_AT);
      const tilt = 0.5 * (1 - lay);
      bookIn(f, "mila", held.lerp(down, lay), 0, tilt, 1, { k: t < 3 ? 1 - free : 0 });
      Object.assign(f.book, { spread: "blank", line: ramp(t, 6.4, 8.6) });
      // One finger smooths the seam from the top to the foot of the page, and stays under the line.
      const smooth = ramp(t, 7, 8.6);
      const seam = new THREE.Vector3(
        BOOK_AT[0] + 0.03,
        BOOK_AT[1] + 0.035,
        lerp(BOOK_AT[2] - 0.05, BOOK_AT[2] + 0.075, smooth),
      );
      reach(
        f,
        "mila",
        "right",
        seam.add(from(mila, -0.012, 0.02, -0.062).sub(from(mila, 0, 0, 0))),
        {
          k: ramp(t, 4.6, 5.6),
          palm: [0.1, -1, 0.1],
          fingers: [-0.15, -0.3, 1],
          pole: [0.34, -0.2, 0],
        },
      );
      f.point.mila = "right";
      mila.lean = lerp(0.26 * lay * (1 - free), 0.3, ramp(t, 4.5, 5.5));
      mila.headPitch = 0.34;
      feel(mila, {
        smile: lerp(-0.1, 0.7, ramp(t, 8, 9.6)),
        brows: lerp(-0.2, 0.9, ramp(t, 7, 8.6)),
        gazeY: -0.6,
      });
      const yaya = set(f, "yaya", 5.5, 7.05, WEST - 0.45);
      yaya.clasp = 1;
      // The line shows: she bends to see it, a hand on her heart.
      yaya.lean = 0.2 * ramp(t, 6.4, 8.2);
      yaya.headPitch = 0.28 - 0.06 * ramp(t, 6.4, 8.2);
      yaya.headYaw = -0.2 * pulse(t, 1.2, 1.9, 2.8, 4);
      onHeart(f, "yaya", ramp(t, 8, 9.6));
      feel(yaya, { smile: 0.4 + 0.5 * ramp(t, 8, 9.6), gazeY: -0.5, brows: 0.5 * ramp(t, 7, 8.6) });
      f.voice.cousin = sung(t, 1.4, 2.8, 1.8);
      f.glows = [
        { at: [4.92, 1.14, 5.86], k: 0.4, range: 2.3 },
        { at: [8.4, 2.2, 3.2], k: 0.16, range: 6 },
      ];
    },
  },
  // The thirteenth chair: she sings the missing verse, a child answers, and everything lights.
  p11: {
    seconds: 15,
    run(t, f) {
      const answer = 9.4;
      const lit = ramp(t, answer + 0.3, answer + 3.4);
      f.keyFrom = "warm";
      f.keyTo = "feast";
      f.keyMix = lit;
      Object.assign(f.lamps, {
        C: 1,
        D: 1,
        E: 1,
        A: ramp(t, answer + 0.6, answer + 2),
        garland: ramp(t, answer + 0.2, answer + 2.6),
        town: ramp(t, answer + 1.4, answer + 3.6),
      });
      f.crown = ramp(t, answer + 1, answer + 4);
      f.gate = 1;
      f.book = { spot: { at: BOOK_AT }, open: 1, spread: "blank", turn: 0, line: 0.6, slip: false };
      f.chacha = laidChacha(f);

      // Mila draws the free chair out, turns to the gate and sings; then she turns back and opens
      // the place with her hand.
      // Two short steps back, and the chair comes with her.
      const mila = set(f, "mila", 6.23, 6.03, WEST - 0.25);
      const half = [6.43, 5.99] as const;
      const pull =
        t < 2.1
          ? sidle(mila, [6.23, 6.03], half, WEST - 0.25, t, 1.2, 2.1) / 2
          : 0.5 + sidle(mila, half, [6.63, 5.95], WEST - 0.25, t, 2.1, 3) / 2;
      f.chair = between(FREE_CHAIR.set, FREE_CHAIR.drawn, pull);
      if (t > 3.2) turnRound(mila, WEST - 0.25, -3.5, t, 3.2, 4.6);
      if (t > answer + 0.6) turnRound(mila, -3.5, -0.95, t, answer + 0.6, answer + 2.6);
      const facingChair = ramp(t, answer + 1.9, answer + 2.8);
      const back = onChair(f.chair, -0.1, 0.95, -0.27);
      const away = 1 - ramp(t, 2.9, 3.5);
      reach(f, "mila", "right", back, {
        k: t < 4 ? ramp(t, 0.2, 1.1) * away : facingChair,
        palm: [0, -1, 0.2],
        fingers: [0, -0.1, 1],
      });
      const open = ramp(t, 5.4, 6.8) * (1 - ramp(t, answer + 0.4, answer + 1.4));
      reach(f, "mila", "left", from(mila, 0.15, 0.99, 0.35), {
        k: open,
        palm: [-0.2, 0.9, 0.3],
        fingers: [0.35, 0.25, 1],
        pole: [0.3, -0.3, 0],
      });
      mila.headPitch = -0.04;
      mila.headYaw = 0.5 * ramp(t, 4.6, 6) * (1 - facingChair) - 0.3 * facingChair;
      feel(mila, { smile: 1, brows: 0.5, gazeY: 0.2 });
      f.voice.mila = sung(t, 4.4, 9, 1.5) + sung(t, 11, 14.4, 1.5) + held(t, 14.4);

      const guest = f.cast.guest;
      guest.visible = true;
      stroll(guest, N11_GUEST, t, answer - 0.7, answer + 3);
      if (t < answer - 0.7) guest.yaw = -0.5;
      if (t < answer - 0.7) guest.headPitch = 0.12 * (1 - ramp(t, 6, 7.4));
      guest.clasp = 1 - ramp(t, 8, 8.8);
      feel(guest, {
        smile: lerp(0, 1, ramp(t, 7.6, answer)),
        brows: lerp(-0.5, 0.6, ramp(t, 7.6, answer)),
      });
      f.voice.guest = 0.9 * pulse(t, answer - 0.1, answer + 0.1, answer + 0.8, answer + 1.1);

      // The others round the table: some watch the child, one her neighbour, one the words.
      const chorus = (
        name: Name,
        x: number,
        z: number,
        yaw: number,
        off: number,
        look: number,
      ): Pose => {
        const p = set(f, name, x, z, yaw);
        p.headYaw = look * ramp(t, 7 + off, 8.6 + off);
        f.voice[name] =
          sung(t, 11 + off, 14.4 + off * 0.5, 1.5, off) +
          held(t, 14.4 + off * 0.5, 0.35 + off * 0.3);
        feel(p, { smile: 0.9, brows: 0.3 });
        dance(p, t, 0.9 * pulse(t, 10.6 + off, 11.8 + off, 13.6, 15), 0.715, off * 0.3);
        return p;
      };
      chorus("yaya", 4.5, 7.2, 1.2, 0.1, 0.35);
      f.cast.yaya.clasp = 1;
      chorus("lise", 3.2, 4.3, 0.35, 0.35, 0.5).clasp = 1;
      chorus("neighbour", 2.45, 4.35, 0.5, 0.2, 0.3).clasp = 1;
      chorus("friend", 3.95, 4.22, 0.2, 0.5, 0.6);
      chorus("cousin", 4.72, 4.3, 0.12, 0.3, 0.7);
      chorus("tall", 5.35, 4.42, 0.3, 0.4, 0.9);
      chorus("boy", 2.2, 7.55, 1.9, 0.25, 0.2);
      chorus("small", 1.75, 6.75, 1.5, 0.6, 0.15);
      const jo = joPlays(f, { x: 3.05, z: 7.75, yaw: 0.55 });
      jo.headYaw = 0.5 * ramp(t, 7, 8.6);
      f.voice.jo = sung(t, 11.1, 14.4, 1.5) + held(t, 14.4, 0.3);
      feel(jo, { smile: 1 });
      const beats = BEATS.p11.ka;
      for (const [hand, odd] of [
        ["right", 0],
        ["left", 1],
      ] as const) {
        const hit = strikes(
          t,
          beats.filter((_, i) => i % 2 === odd),
          1,
          0.17,
        );
        const still = Math.max(1 - ramp(t, 10, 10.8), ramp(t, 14, 14.6));
        drumHand(f, hand, 1 - Math.min(1, Math.max(hit, still)));
      }
      // Three of them clap with the drum; the last one who joins is never quite with it.
      for (const [name, off] of [
        ["friend", 0],
        ["tall", 0.04],
        ["boy", 0.1],
      ] as const) {
        const met = strikes(t - off, beats, 1, 0.24);
        claps(f, name, pulse(t, 9.9 + off * 3, 11 + off, 14, 15), 1 - clamp(met, 0, 1));
      }
      onHeart(f, "yaya", ramp(t, 6, 7.6) * (1 - ramp(t, 10.6, 12)));
      f.baked = { at: [3.7, TABLE.top + 0.012, 5.85] };
      f.glows = [
        { at: [4.3, 2.2, 6.6], k: 0.8 * f.lamps.garland, range: 9.5 },
        lerpGlow(
          { at: [5.3, 1.35, 5.9], k: 0.2, range: 3.6 },
          { at: [0.6, 3.2, -1.6], k: 0.85, range: 9.5 },
          f.crown,
        ),
        { at: [7.9, 2, 1.8], k: lerp(0.24, 0.34, lit), range: 5.5 },
      ];
    },
  },
  // One more page: the star again, a leaf turned, the chair, and a pencil over the blank page.
  p12: {
    seconds: 15,
    run(t, f) {
      f.keyFrom = f.keyTo = "morning";
      f.stars = 0;
      // The morning after, the table has been cleared.
      f.feast = false;
      f.moon.glow = 0;
      f.gate = 1;
      const turn = ramp(t, 3.2, 5.6);
      f.book = { spot: { at: BOOK_AT }, open: 1, spread: "verse", turn, line: 0, slip: false };
      f.chacha = laidChacha(f);
      const mila = set(f, "mila", 0, 0, 0);
      stroll(mila, N12_MILA, t, 6.3, 10);
      // Her hand carries the edge of the leaf over, then goes to the chair.
      const angle = turn * Math.PI;
      const edge = new THREE.Vector3(
        BOOK_AT[0] + 0.145 * Math.cos(angle),
        BOOK_AT[1] + 0.03 + 0.14 * Math.sin(angle),
        BOOK_AT[2] + 0.075,
      );
      reach(f, "mila", "right", edge.add(new THREE.Vector3(-0.02, 0.01, 0.05)), {
        k: ramp(t, 2.2, 3.1) * (1 - ramp(t, 5.7, 6.4)),
        palm: [0.4, -0.8, 0.2],
        fingers: [0.1, -0.1, 1],
      });
      const push = ramp(t, 11.8, 13.2);
      f.chair = between({ x: 6.12, z: 5.8, yaw: -1.95 }, { x: 5.98, z: 5.74, yaw: -2.25 }, push);
      if (t > 10.8)
        reach(f, "mila", "right", onChair(f.chair, -0.1, 0.94, -0.26), {
          k: ramp(t, 11, 11.8),
          palm: [0, -1, 0.2],
          fingers: [0, -0.1, 1],
        });
      mila.lean = 0.14 * (1 - ramp(t, 5.8, 6.4)) + 0.08 * push;
      mila.headPitch = lerp(0.32, -0.04, ramp(t, 5.6, 6.6));
      mila.headYaw = -0.35 * ramp(t, 10.6, 11.6);
      feel(mila, { smile: 1, brows: 0.4, gazeY: lerp(-0.5, 0.2, ramp(t, 5.6, 6.6)) });
      f.voice.mila = sung(t, 12.8, 13.8, 1.7);
      const guest = f.cast.guest;
      guest.visible = true;
      stroll(guest, N12_GUEST, t, 5.4, 9.6);
      feel(guest, { smile: 0.9, brows: 0.4, gazeY: -0.2 });
      f.voice.guest = sung(t, 1.4, 2.8, 1.7);
      // The pencil waits behind her ear: her hand goes up to it, takes it, and holds it out.
      const up = ramp(t, 10.2, 11.2);
      const taken = ramp(t, 11.2, 11.5);
      const offer = ramp(t, 11.6, 12.8);
      const ear = from(guest, -0.15, EAR, 0.06);
      reach(f, "guest", "right", ear.lerp(from(guest, -0.08, 0.86, 0.34), offer), {
        k: up,
        palm: [lerp(1, 0.6, offer), lerp(0, -0.5, offer), 0],
        fingers: [lerp(0.1, 0.2, offer), lerp(1, 0.2, offer), lerp(0.1, 1, offer)],
        pole: [0.4, -0.05, 0.05],
      });
      f.pencil = { ear: "guest", hand: "right", taken };
      f.glows = [];
    },
  },
};

/** Blends two warm sources. */
function lerpGlow(a: Glow, b: Glow, k: number): Glow {
  return {
    at: [lerp(a.at[0], b.at[0], k), lerp(a.at[1], b.at[1], k), lerp(a.at[2], b.at[2], k)],
    k: lerp(a.k, b.k, k),
    range: lerp(a.range, b.range, k),
  };
}

/**
 * The songbook carried by both hands of a person, one on each of its sides: `open` 0 or 1, its middle
 * at a point, turned by `yaw` and raised towards the reader by `tilt`. The hands follow the book.
 */
function bookIn(
  f: Frame,
  name: Name,
  middle: THREE.Vector3,
  yaw: number,
  tilt: number,
  open: 0 | 1,
  { k }: { k: number },
): void {
  const turn = new THREE.Euler(tilt, yaw, 0, "YXZ");
  // Closed, both covers lie on the right of the seam.
  const seam = new THREE.Vector3(open ? 0 : -PAGE.width / 2, 0, 0).applyEuler(turn).add(middle);
  f.book = {
    spot: { at: [seam.x, seam.y, seam.z], turn: [tilt, yaw, 0] },
    open,
    spread: "song",
    turn: 0,
    line: 0,
    slip: false,
  };
  const half = (open ? PAGE.width : PAGE.width / 2) + 0.016;
  for (const hand of ["left", "right"] as const) {
    const s = hand === "left" ? 1 : -1;
    // The person faces the head of the page: their left is its left (-x of the book).
    const grip = new THREE.Vector3(-s * half, 0.014, open ? 0.055 : 0.02).applyEuler(turn);
    reach(f, name, hand, grip.add(middle), {
      k,
      palm: [-s, open ? 0.15 : 0, 0],
      fingers: [0, -0.12, 1],
      pole: [0.34, -0.2, -0.1],
    });
  }
}

/** The songbook held open against the chest, both hands under it. */
function holdBook(f: Frame, name: Name, k: number): void {
  const p = f.cast[name];
  const at = from(p, 0, 1.13, 0.31);
  f.book = {
    spot: { at: [at.x, at.y, at.z], turn: [0.62, p.yaw + Math.PI, 0] },
    open: 1,
    spread: "song",
    turn: 0,
    line: 0,
    slip: false,
  };
  for (const hand of ["left", "right"] as const) {
    const s = hand === "left" ? 1 : -1;
    reach(f, name, hand, from(p, s * 0.13, 1.1, 0.31), {
      k,
      palm: [-s * 0.3, 0.8, -0.3],
      fingers: [-0.4, 0.3, 1],
    });
  }
}

/** The phone in the left hand over the open book, its light turned down on the page. */
function lightBook(f: Frame, name: Name): void {
  const p = f.cast[name];
  reach(f, name, "left", from(p, 0.15, 1.36, 0.38), {
    palm: [-0.4, -0.9, 0],
    fingers: [-0.8, 0, 0.5],
  });
  f.phone = { spot: { by: name, hand: "left", turn: [0, 0, Math.PI / 2] }, glow: 1 };
}

/** The middle of the ka before Jo's: between his thighs, clear of both. */
const DRUM = 0.355;

/** Jo on a low bench: back straight, knees open, his ka upright between them. */
function joPlays(f: Frame, seat: Seat): Pose {
  const jo = set(f, "jo", seat.x, seat.z, seat.yaw);
  jo.sit = { seat: STOOL.seat, apart: 0.33, ahead: 0.27, open: true };
  jo.lean = 0.16;
  const ka = from(jo, 0, KA.length / 2, DRUM);
  f.ka = { at: [ka.x, ka.y, ka.z], turn: [-Math.PI / 2, seat.yaw, 0] };
  const bench = from(jo, 0, 0, -0.03);
  f.stool = { at: [bench.x, bench.y, bench.z], turn: [0, seat.yaw, 0] };
  return jo;
}

/**
 * One open hand of Jo flat on the skin, from above. `lift` takes it off the skin (0 on it, 1 ready
 * to fall); `knee` rests it on his thigh instead, `kneeLift` above it.
 */
function drumHand(f: Frame, side: Side, own: number, knee = 0, kneeLift = 0): void {
  const s = side === "left" ? 1 : -1;
  // A touch is answered by his left hand alone.
  const { k, lift: touched } = f.touch.ka;
  const lift = side === "left" ? lerp(own, touched, k) : own;
  const { jo } = f.cast;
  const skin = from(jo, s * 0.085, KA.length + 0.022 + 0.08 * lift, DRUM - 0.05 - 0.02 * lift);
  reach(f, "jo", side, skin.lerp(from(jo, s * 0.25, 0.578 + 0.07 * kneeLift, 0.17), knee), {
    palm: [0, -1, lerp(-0.12 - 0.35 * lift, 0, knee)],
    fingers: [lerp(-0.3, 0.5, knee), lerp(0.1 + 0.4 * lift, 0, knee), 1],
    pole: [0.42, -0.14, -0.1],
  });
}

/** Opening of the bellows on N07: two whole breaths, then a small one kept. */
export function bellowsAt(t: number): number {
  const breath = pulse(t, 0.5, 2.3, 2.5, 4) + pulse(t, 5.4, 7.6, 8, 10);
  return 0.045 + 0.125 * breath + 0.05 * ramp(t, 10, 11.4);
}

/** The accordionist standing, both hands on the boxes. */
function accordionist(f: Frame, x: number, z: number, yaw: number, half: number): Pose {
  const p = set(f, "player", x, z, yaw);
  f.bellows = half;
  accordionHands(f, p);
  return p;
}

/** Hands of the accordionist, one on the outer side of each box. */
function accordionHands(f: Frame, p: Pose): void {
  const half = f.bellows ?? 0;
  for (const hand of ["left", "right"] as const) {
    const s = hand === "left" ? 1 : -1;
    reach(f, "player", hand, from(p, s * (half + 0.118), 1.13, 0.31), {
      palm: [-s, 0, 0.1],
      fingers: [-0.1, 0.25, 1],
      pole: [0.34, -0.22, -0.1],
    });
  }
}
