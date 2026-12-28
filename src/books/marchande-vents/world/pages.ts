// What happens on each page, as a function of its own clock only: any page can be entered directly,
// left, and entered again. Figures face +z at yaw 0; their left arm is on +x.

import * as THREE from "three";
import {
  armPole,
  bearing,
  dance,
  facing,
  feel,
  pulse,
  ramp,
  route,
  stand,
  stroll,
} from "@shared/garden/moves";
import { restPose, type Grip, type Pose } from "@shared/garden/puppet";
import { clamp, lerp } from "@shared/math";
import { heightAt as yardHeight } from "@shared/quarter/plan";
import { NAMES, SIZE, type Name } from "./cast";
import { restFx, type Fx } from "./fx";
import type { KeyName } from "./keys";
import type { P3 } from "./kit";
import { MOTHER_AT, STALL } from "./places/market";
import { SHOWN } from "./places/crafts";
import { MEMORIAL } from "./places/memorial";
import { PLAQUE } from "./places/canal";
import { STILL } from "./places/dumanoir";
import { TIES } from "./sachets";
import type { Thread } from "./threads";

export type PlaceName =
  "market" | "soufriere" | "carbet" | "dumanoir" | "pointe" | "canal" | "portal";
export type Side = "right" | "left";

/**
 * Where a bag of wind is: standing free, or held by its neck in a hand, on its way there from `from`
 * while `k` is under 1.
 */
export type Spot =
  | { at: P3; tip?: number; size?: number }
  | { by: Name; hand: Side; tip?: number; size?: number; from?: P3; k?: number }
  | null;

export interface SachetState {
  spot: Spot;
  untie: number;
  puff: number;
}

export interface Frame {
  place: PlaceName;
  key: KeyName;
  cast: Record<Name, Pose>;
  voice: Partial<Record<Name, number>>;
  point: Partial<Record<Name, Side>>;
  hop: Partial<Record<Name, number>>;
  /** How far someone has sat down (0 standing, 1 seated), for those whose pose is a seated one. */
  settling: Partial<Record<Name, number>>;
  /** The six bags, in the order of `TIES`. */
  sachets: SachetState[];
  /** The mother's two pumpkins. */
  pumpkins: (P3 | null)[];
  fx: Fx;
  threads: Thread[];
  /** Seconds the reader has stayed after the page's action (0 on a still picture). */
  beyond: number;
  /** Where the voice the child hears comes from, and how much she turns to it (0..1). */
  heed: { from: P3; w: number } | null;
}

export function createFrame(): Frame {
  return resetFrame({
    cast: Object.fromEntries(NAMES.map((n) => [n, restPose()])),
  } as unknown as Frame);
}

export function resetFrame(f: Frame): Frame {
  f.place = "market";
  f.key = "market";
  for (const name of NAMES)
    Object.assign(f.cast[name], restPose(), { visible: false, sit: null, sway: undefined });
  f.voice = {};
  f.point = {};
  f.hop = {};
  f.settling = {};
  f.sachets = TIES.map(() => ({ spot: null, untie: 0, puff: 0 }));
  f.pumpkins = [null, null];
  f.fx = restFx();
  f.threads = [];
  f.beyond = 0;
  f.heed = null;
  return f;
}

/** Height of the ground of each place under a point. */
export function groundOf(place: PlaceName, x: number, z: number): number {
  if (place === "portal") return yardHeight(x, z);
  if (place === "canal" && Math.abs(x) < 1.66 && z < -0.05) {
    if (z < -3.45) return 1.28;
    return 0.16 * clamp(Math.floor((-0.05 - z) / 0.4) + 1, 1, 8);
  }
  return 0;
}

/** A point given from a person's middle and ground: metres to their left, up and forward. */
function from(f: Frame, p: Pose, left: number, up: number, forward: number): THREE.Vector3 {
  const s = Math.sin(p.yaw);
  const c = Math.cos(p.yaw);
  return new THREE.Vector3(
    p.x + left * c + forward * s,
    groundOf(f.place, p.x, p.z) + up,
    p.z - left * s + forward * c,
  );
}

const list = (v: THREE.Vector3): P3 => [v.x, v.y, v.z];

interface Take {
  palm?: P3;
  fingers?: P3;
  k?: number;
  pole?: P3;
}

/** Sends one hand of a person to a point of the world. */
function reach(f: Frame, name: Name, side: Side, to: THREE.Vector3, take: Take = {}): void {
  const { k = 1 } = take;
  if (k <= 0.001) return;
  const p = f.cast[name];
  const sd = side === "left" ? 1 : -1;
  const palm = take.palm ?? [-sd, 0, 0];
  const fingers = take.fingers ?? [0, 0, 1];
  const towards = from(f, p, palm[0] * 0.3, palm[1] * 0.3, palm[2] * 0.3).sub(from(f, p, 0, 0, 0));
  const grip: Grip = {
    at: to.clone(),
    face: towards.add(to),
    up: [fingers[0] * sd, fingers[1], fingers[2]],
    k,
    free: k < 0.999,
    pole: take.pole ?? armPole(1),
  };
  if (side === "left") p.right = grip;
  else p.left = grip;
}

function set(f: Frame, name: Name, x: number, z: number, yaw: number): Pose {
  const p = f.cast[name];
  p.visible = true;
  stand(p, x, z, yaw);
  return p;
}

/** Turns of the mouth while someone speaks, between two instants. */
const speaks = (t: number, a: number, b: number): number =>
  t > a && t < b ? 0.25 + 0.3 * Math.abs(Math.sin((t - a) * 11)) : 0;

/** Both hands joined behind the back. */
function handsBehind(f: Frame, name: Name, k = 1): void {
  const s = SIZE[name as keyof typeof SIZE] ?? 0.71;
  const p = f.cast[name];
  for (const [hand, sd] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    reach(f, name, hand, from(f, p, sd * 0.035 * s, 0.78 * s, -0.17 * s), {
      k,
      palm: [0, 0, -1],
      fingers: [-0.6, -0.8, 0],
      pole: [0.34, -0.2, -0.3],
    });
}

/** A hand cupped behind the ear, to listen; `up` is the height of the ear. */
function listens(f: Frame, name: Name, side: Side, up: number, k: number): void {
  const sd = side === "left" ? 1 : -1;
  const s = SIZE[name as keyof typeof SIZE] ?? 0.71;
  const p = f.cast[name];
  const wide = name === "naila" ? 0.13 : 0.14;
  reach(f, name, side, from(f, p, sd * wide, up, 0.02), {
    k,
    palm: [-sd * 0.4, 0, 1],
    fingers: [0, 1, -0.2],
    pole: [0.45 * s, -0.4, -0.05],
  });
}

/** The voice from the market: a golden thread that comes to the child's ear and goes. */
function voiceTo(f: Frame, ear: THREE.Vector3, from_: P3, k: number): void {
  if (k <= 0 || k >= 2) return;
  f.threads.push({ from: from_, to: list(ear), k, color: "#f4d27a", wave: 0.07 });
  f.heed = { from: from_, w: Math.sin((Math.PI * k) / 2) };
}

/** How far round someone would turn their head to look at a point of the ground plan. */
function towards(p: Pose, x: number, z: number, most: number): number {
  const rel = facing(p.x, p.z, x, z) - p.yaw;
  return clamp(Math.atan2(Math.sin(rel), Math.cos(rel)), -most, most);
}

/** Drops of water that climb beside the fall, and a few from the river close to the child. */
function rising(time: number, fallen = 0): Fx["drops"] {
  const drops: Fx["drops"] = [];
  for (let i = 0; i < 30; i++) {
    const near = i >= 22;
    const k = (time / (near ? 2.6 + (i % 3) * 0.5 : 3.2 + (i % 4) * 0.6) + i * 0.618) % 1;
    const x = near ? 0.1 + ((i * 7) % 5) * 0.24 : -0.15 - ((i * 37) % 11) * 0.14;
    const y = (near ? 0.1 + k * 3.4 : 0.25 + k * 10.5) - fallen;
    if (y < 0.05) continue;
    drops.push({
      at: [x + Math.sin(k * 9 + i) * 0.12, y, near ? -3.4 - (i % 4) * 0.7 : -15 + (i % 5) * 0.45],
      r: near ? 0.035 + (i % 3) * 0.012 : 0.07 + (i % 3) * 0.045,
    });
  }
  return drops;
}

/** A bag held in a hand, at a point before its holder. */
function holds(
  f: Frame,
  name: Name,
  side: Side,
  n: number,
  at: THREE.Vector3,
  untie: number,
  k = 1,
  puff = 0,
): void {
  const sd = side === "left" ? 1 : -1;
  reach(f, name, side, at, {
    k,
    palm: [-sd, 0.1, 0],
    fingers: [0, 0.15, 1],
    pole: [0.3, -0.3, -0.1],
  });
  f.sachets[n] = { spot: { by: name, hand: side }, untie, puff };
}

/** Where the five bags stand on the stall. */
export const onStall = (n: number): P3 => [2.3 + n * 0.25, STALL.top, 0.2];

/** The five on the stall, those in `gone` taken away. */
function stallBags(f: Frame, gone: number): void {
  for (let n = gone; n < 5; n++) f.sachets[n] = { spot: { at: onStall(n) }, untie: 0, puff: 0.1 };
}

/** The seller on her chair behind the stall. */
function sellerSits(f: Frame, yaw: number): Pose {
  const p = set(f, "seller", 3.3, -0.78, yaw);
  p.sit = { seat: 0.46, apart: 0.14, ahead: 0.34 };
  p.lean = 0.12;
  feel(p, { smile: 0.8, brows: 0.2 });
  return p;
}

/** Where the child sits on the first step of Petit-Canal, and the way she faces there. */
const SEAT = [0.45, 0.14] as const;
const SEATED_YAW = 0.55;

/** The bag stays in her right hand, from standing before the step (`down` 0) to sitting on it. */
function carries(f: Frame, girl: Pose, down: number, k: number, untie: number): void {
  // The paving or the step under her is already in `hop`: take it out of the hand's height.
  const height = lerp(0.62, 0.5, down) - groundOf("canal", girl.x, girl.z);
  holds(f, "naila", "right", 4, from(f, girl, -0.19, height, lerp(0.06, 0.2, down)), untie, k);
}

/** `down` of the way from standing before the step to sitting on it, the given hands on her lap. */
function sits(f: Frame, girl: Pose, down: number, hands: readonly Side[]): void {
  // Hips over the front of the first step, far enough forward for both shins to clear its edge.
  girl.z = lerp(SEAT[1], -0.1, down);
  girl.sit = { seat: 0.19, apart: 0.09, ahead: 0.3 };
  girl.lean = 0.08 * down;
  f.settling.naila = down;
  const ground = groundOf("canal", girl.x, girl.z);
  f.hop.naila = -ground;
  for (const hand of hands) {
    const sd = hand === "left" ? 1 : -1;
    reach(f, "naila", hand, from(f, girl, sd * 0.07, 0.42 - ground, 0.19), {
      k: down,
      palm: [0, -1, 0],
      fingers: [-sd * 0.3, -0.2, 1],
    });
  }
}

/** The mother, the sellers and the passers-by: the same people on the three market pages. */
function crowd(f: Frame, t: number): void {
  const mother = set(f, "mother", MOTHER_AT[0] + 0.05, MOTHER_AT[2] + 0.02, 1.25);
  mother.headPitch = 0.22;
  feel(mother, { smile: 0.4 });
  const a = set(f, "vendorA", -4.1, -7.15, 0.5);
  a.headYaw = 0.3 + 0.25 * Math.sin(t * 0.7);
  const b = set(f, "vendorB", 3.3, -7.15, -0.4);
  b.headYaw = 0.35 * Math.sin(t * 0.9 + 1);
  const c = set(f, "vendorC", -4.2, -3.95, 1.1);
  f.voice.vendorC = speaks(t % 8, 0.5, 2) + speaks(t % 8, 3.5, 5);
  // The sellers talk with their hands.
  calls(f, "vendorA", a, t, 0);
  calls(f, "vendorC", c, t, 2.2);
  const punch = set(f, "artisanA", 6.0, -0.75, -0.9);
  punch.headYaw = 0.2 * Math.sin(t * 0.8);
  // Her hands stay by her bottles, elbows bent.
  for (const [hand, sd] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    reach(f, "artisanA", hand, from(f, punch, sd * 0.13, 0.93, 0.24), {
      palm: [0, -1, 0],
      fingers: [-sd * 0.3, -0.1, 1],
      pole: [sd * 0.3, -0.6, -0.3],
    });
  // He holds a necklace out to his customer.
  const at = [5.1, -3.9] as const;
  const beads = set(f, "artisanB", at[0], at[1], facing(at[0], at[1], 5.75, -2.6));
  beads.lean = 0.16;
  beads.headPitch = 0.06 * Math.sin(t * 1.3);
  f.voice.artisanB = speaks(t % 8, 0.6, 1.8) + speaks(t % 8, 3, 4.4);
  for (const [hand, sd] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    reach(f, "artisanB", hand, new THREE.Vector3(SHOWN[0] + sd * 0.09, SHOWN[1], SHOWN[2]), {
      palm: [-sd, 0.2, 0],
      fingers: [0, 0.1, 1],
      pole: [sd * 0.3, -0.6, -0.2],
    });
  // Passers-by, going both ways.
  const walk = (name: Name, from_: [number, number], to: [number, number]): void => {
    const yaw = facing(from_[0], from_[1], to[0], to[1]);
    stroll(set(f, name, from_[0], from_[1], yaw), route([from_, to]), t, 0, 9);
  };
  walk("walkerA", [-1.66, -10], [-1.66, -4]);
  walk("walkerB", [0.3, -4.6], [0.5, -10.2]);
  walk("shopper", [-0.9, -18], [-1.0, -12.6]);
}

/** One hand raised and moving, as a seller does to call a customer. */
function calls(f: Frame, name: Name, p: Pose, t: number, offset: number): void {
  const beat = Math.sin(t * 2.2 + offset);
  reach(f, name, "right", from(f, p, -0.34 + 0.03 * beat, 1.02 + 0.05 * beat, 0.3), {
    palm: [0, 0.5, 1],
    fingers: [-0.2, 0.6, 1],
    pole: [-0.5, -0.3, -0.2],
  });
}

/** The same visitors on the three market pages: one photographs the clock, two look over the fruit, one the necklaces. */
function tourists(f: Frame, t: number): void {
  browses(f, t);
  for (const [name, x, z, yaw] of [["touristB", 0.95, -9.2, -2.75]] as const) {
    const snap = set(f, name, x, z, yaw);
    snap.headPitch = -0.14;
    feel(snap, { smile: 0.5 });
    for (const [hand, sd] of [
      ["left", 1],
      ["right", -1],
    ] as const)
      reach(f, name, hand, from(f, snap, sd * 0.085, 1.4, 0.17), {
        palm: [-sd, 0, 0],
        fingers: [0, 0.5, 1],
        pole: [sd * 0.25, -0.35, 0],
      });
  }
  // At the end of a stall, one on each side of the aisle, a hand among the fruit.
  for (const [name, x, z, side, offset] of [
    ["touristC", -2.72, -6.25, -1, 0],
    ["touristD", 1.74, -6.4, 1, 2],
  ] as const) {
    const look = set(f, name, x, z, facing(x, z, x + side, z - 0.15));
    look.lean = 0.16;
    look.headPitch = 0.3;
    look.headYaw = 0.12 * Math.sin(t * 0.8 + offset);
    feel(look, { smile: 0.5, brows: 0.4 });
    const pick = 0.04 * Math.sin(t * 1.6 + offset);
    reach(f, name, "right", new THREE.Vector3(x + side * 0.42, 0.9 + pick, z - side * 0.12), {
      palm: [0, -1, 0],
      fingers: [side, -0.2, 0],
    });
  }
}

/** A visitor in shorts, facing the seller, considers the necklace he holds out. */
function browses(f: Frame, t: number): void {
  const look = set(f, "touristE", 5.75, -2.55, facing(5.75, -2.55, SHOWN[0], SHOWN[2]));
  look.lean = 0.1;
  look.headPitch = 0.1 + 0.04 * Math.sin(t * 1.1);
  feel(look, { smile: 0.8, brows: 0.5 });
  reach(f, "touristE", "right", from(f, look, -0.06, 1.14, 0.24), {
    palm: [0.3, 0, -1],
    fingers: [0.2, 1, 0],
    pole: [-0.2, -0.7, 0],
  });
}

/** One pumpkin weighed in the mother's two hands. */
function weighs(f: Frame, t: number, n: 0 | 1, offset: number): void {
  const mother = f.cast.mother;
  const up = 0.98 + 0.045 * Math.sin(t * 2.4 + offset);
  const at = from(f, mother, 0, up, 0.3);
  f.pumpkins[n] = list(at);
  for (const [hand, sd] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    reach(f, "mother", hand, from(f, mother, sd * 0.11, up - 0.03, 0.3), {
      palm: [-sd, 0.5, 0],
      fingers: [0, 0, 1],
    });
}

export interface Page {
  /** Seconds the page's action lasts; the picture then settles. */
  seconds: number;
  /** People go on moving while the reader stays: the frame rate is not eased. */
  lively?: boolean;
  /** The instant shown to a reader who asked for less motion, when it is not the last. */
  rest?: number;
  run(t: number, f: Frame): void;
}

/** The basin the drop goes back to, and where the child stands before the falls. */
const AT_FALLS = { x: -1.35, z: -0.4 } as const;
/** Speed of the water (metres of the fall a second). */
const WATER = 3.4;

/** The drop on the child's finger: before her, at the height of her lips. */
const fingertip = (f: Frame): THREE.Vector3 => from(f, f.cast.naila, -0.05, 0.99, 0.33);

/** Composes a page at an instant: its own timeline, then the child turning to the voice she hears. */
export function play(page: Page, t: number, f: Frame): void {
  page.run(t, f);
  if (!f.heed || !f.cast.naila.visible) return;
  const girl = f.cast.naila;
  const [x, , z] = f.heed.from;
  girl.headYaw = clamp(girl.headYaw + towards(girl, x, z, 0.7) * 0.6 * f.heed.w, -1, 1);
}

export const PAGES: Record<string, Page> = {
  p01: {
    seconds: 6,
    lively: true,
    run(t, f) {
      const market = t + f.beyond;
      crowd(f, market);
      tourists(f, market);
      weighs(f, market, 0, 0);
      f.pumpkins[1] = [3.1, STALL.top + 0.11, -3.05];
      stallBags(f, 0);
      const girl = set(f, "naila", 1.86, 0.28, 1.25);
      const lean = ramp(t, 1.6, 3.4);
      girl.lean = 0.3 * lean;
      girl.headPitch = -0.12 * lean;
      girl.headYaw = -0.25 * pulse(t, 0, 0.5, 2.4, 3.4) + 0.12 * lean;
      handsBehind(f, "naila");
      feel(girl, { smile: 0.5, brows: 0.6 * lean, gazeY: 0.1 });
      f.voice.naila = speaks(t, 3.4, 4.4);
      // Mother and daughter catch each other's eye.
      const glance = pulse(t, 0.6, 1.1, 1.8, 2.3);
      const mother = f.cast.mother;
      mother.headYaw = towards(mother, girl.x, girl.z, 0.9) * glance;
      mother.headPitch = lerp(0.22, 0.02, glance);
      feel(mother, { smile: 0.4 + 0.6 * glance });
      girl.headYaw = lerp(girl.headYaw, towards(girl, mother.x, mother.z, 0.9), glance);
      const seller = sellerSits(f, -0.75);
      seller.headYaw = -0.2;
      const open = ramp(t, 3.8, 4.8);
      reach(f, "seller", "right", new THREE.Vector3(3.03, 0.93, -0.28), {
        k: open,
        palm: [0, 1, 0.2],
        fingers: [-0.6, 0.1, 0.6],
      });
      reach(f, "seller", "left", new THREE.Vector3(3.5, STALL.top + 0.04, -0.2), {
        palm: [0, -1, 0],
        fingers: [-0.5, 0, 0.8],
      });
      f.voice.seller = speaks(t, 4.5, 5.6);
      // Only the end of a tie stirs.
      f.sachets[1].untie = 0.06 * Math.max(0, Math.sin(t * 2.1));
    },
  },
  p02: {
    seconds: 6,
    lively: true,
    rest: 3.9,
    run(t, f) {
      const market = t + f.beyond + 9;
      crowd(f, market);
      tourists(f, market);
      weighs(f, market, 0, 0);
      stallBags(f, 0);
      const girl = set(f, "naila", 1.9, 0.3, 1.35);
      girl.lean = 0.3;
      girl.headYaw = lerp(0.1, -0.25, ramp(t, 3.6, 4.4));
      const bag = onStall(0);
      const pull = ramp(t, 2.6, 3.8);
      const at = ramp(t, 0.7, 2);
      // The hands come down from above the stall's edge.
      const over = 0.26 * (1 - ramp(t, 1.5, 2.4));
      reach(
        f,
        "naila",
        "left",
        new THREE.Vector3(
          bag[0] - 0.02 - over * 0.7,
          bag[1] + 0.17 + over,
          bag[2] - 0.05 - 0.15 * pull,
        ),
        {
          k: at,
          palm: [0, -0.6, -0.4],
          fingers: [0.8, 0, -0.2],
        },
      );
      reach(
        f,
        "naila",
        "right",
        new THREE.Vector3(bag[0] - 0.03, bag[1] + 0.16 + over, bag[2] + 0.06 + 0.15 * pull),
        {
          k: at,
          palm: [0, -0.6, 0.4],
          fingers: [0.8, 0, 0.2],
        },
      );
      f.sachets[0].untie = pull;
      f.sachets[0].puff = 0.1 + 0.5 * pull;
      feel(girl, { smile: 0.8, brows: 0.3, gazeY: -0.3 });
      f.voice.naila = speaks(t, 0.4, 1.4);
      const seller = sellerSits(f, -0.55);
      seller.lean = 0.2;
      seller.headYaw = -0.3;
      // A hand cupped behind her ear, the elbow low and forward, as on the dossier's page 02.
      reach(f, "seller", "left", new THREE.Vector3(3.35, 1.17, -0.62), {
        k: ramp(t, 1.1, 3),
        palm: [-0.5, 0, 1],
        fingers: [-0.15, 1, -0.1],
        pole: [0.18, -0.6, 0.3],
      });
      reach(f, "seller", "right", new THREE.Vector3(3.2, STALL.top + 0.04, -0.16), {
        palm: [0, -1, 0],
        fingers: [-0.7, 0, 0.6],
      });
      f.voice.seller = speaks(t, 1.8, 2.8);
      // The film lets the wind out: a grey thread, then the mist over the stall.
      const out = ramp(t, 3.4, 5);
      f.threads.push({
        from: [bag[0], bag[1] + 0.22, bag[2]],
        // Up between the child's face and the seller's.
        to: [2.68, 1.85, 0.05],
        k: out * 1.4,
        color: "#e6ebee",
      });
      // The mist comes over, then settles low enough to read through.
      f.fx.mist = 0.75 * ramp(t, 3.8, 4.8) * (1 - 0.78 * ramp(t, 5, 6));
    },
  },
  p03: {
    seconds: 7,
    run(t, f) {
      f.place = "soufriere";
      f.key = "summit";
      f.fx.mist = 1 - ramp(t, 0, 2.6);
      const girl = set(f, "naila", -0.95, 0.4, 2.35);
      girl.headPitch = -0.2;
      girl.headYaw = lerp(-0.5, 0, ramp(t, 3, 4));
      feel(girl, { smile: 0.3, brows: 0.6, gazeY: 0.5 });
      holds(f, "naila", "left", 0, from(f, girl, 0.13, 0.66, 0.14), 1);
      listens(f, "naila", "right", 1.0, ramp(t, 2.2, 3.2));
      f.voice.naila = speaks(t, 2.2, 3.2);
      voiceTo(f, from(f, girl, -0.1, 1.02, 0), [3.5, 2.6, -6], ramp(t, 3, 4.2) * 2);
      // One great breath of the mountain, then nothing.
      f.fx.breath = ramp(t, 4.2, 5.8);
      f.fx.wind = 1 + 3 * pulse(t, 4.2, 4.9, 5.5, 6) - 0.9 * ramp(t, 5.9, 6.4);
    },
  },
  p04: {
    seconds: 6,
    run(t, f) {
      f.place = "soufriere";
      f.key = "summit";
      f.fx.gust = ramp(t, 0.2, 2.2);
      const blast = pulse(t, 0.3, 0.8, 2, 3.2);
      f.fx.lock = ramp(t, 0.6, 1.1) * (1 + 0.9 * blast);
      f.fx.wind = 1 + 3.5 * blast;
      f.fx.clear = ramp(t, 2.8, 4.4);
      const girl = set(f, "naila", -0.7, 1.4, 0.35);
      const hit = pulse(t, 0.5, 0.9, 1.6, 2.8);
      girl.lean = -0.2 * hit;
      girl.crouch = 0.25 * hit;
      girl.headPitch = -0.15 * hit;
      girl.headYaw = -0.25 * hit + 0.12 * ramp(t, 3, 4);
      const shield = pulse(t, 0.4, 0.9, 2.2, 3);
      reach(f, "naila", "left", from(f, girl, 0.15, 1.08, 0.13), {
        k: shield,
        palm: [-0.2, 0, 1],
        fingers: [-0.5, 1, 0],
        pole: [0.4, -0.1, 0.05],
      });
      const laugh = ramp(t, 1.8, 2.4);
      feel(girl, { smile: lerp(0.1, 1, laugh), brows: 0.5, gazeY: 0 });
      f.voice.naila = speaks(t, 2.2, 3.6) + 0.2 * pulse(t, 0.5, 0.8, 1.4, 1.8);
      // The blue bag comes to nestle in her hand, then lets one drop out.
      const hand = from(f, girl, -0.08, 0.72, 0.24);
      const come = ramp(t, 2, 3.4);
      reach(f, "naila", "right", hand, {
        k: ramp(t, 2.4, 3.2),
        palm: [0.2, 0.9, 0],
        fingers: [0.2, 0, 1],
      });
      const untie = ramp(t, 4.2, 5);
      f.sachets[1] = {
        spot: { by: "naila", hand: "right", from: [2.4, 1.9, 0.4], k: come, tip: (1 - come) * 1.6 },
        untie,
        puff: 0.3,
      };
      // Its drop drifts away and is gone.
      const fly = ramp(t, 4.7, 6);
      if (t > 4.7 && fly < 1)
        f.fx.drops.push({
          at: [hand.x + fly * 0.75, hand.y + 0.22 + Math.sin(fly * 2.4) * 0.3, hand.z + 0.1],
          r: 0.028 * (1 - ramp(fly, 0.6, 1)),
        });
      voiceTo(f, from(f, girl, -0.1, 1.02, 0), [3.5, 2.6, -6], ramp(t, 3, 4) * 2);
    },
  },
  p05: {
    seconds: 6,
    run(t, f) {
      f.place = "carbet";
      f.key = "gorge";
      // The fall comes down as a fall does; the magic is in the drops that leave it upwards.
      f.fx.water = WATER * (t + f.beyond);
      const girl = set(f, "naila", AT_FALLS.x, AT_FALLS.z, 2.0);
      girl.headPitch = lerp(-0.3, -0.05, ramp(t, 3.6, 5));
      girl.headYaw = lerp(0.1, -0.1, ramp(t, 3.6, 5));
      const up = ramp(t, 0.6, 2.2);
      reach(
        f,
        "naila",
        "right",
        fingertip(f).add(new THREE.Vector3(0, lerp(0.12, 0, ramp(t, 3.6, 5)), 0)),
        {
          k: up,
          palm: [0.4, -0.9, 0],
          fingers: [0, 0.2, 1],
          pole: [0.36, -0.35, -0.1],
        },
      );
      f.point.naila = "right";
      feel(girl, { smile: 0.6, brows: 0.8, gazeY: 0.3 });
      f.voice.naila = speaks(t, 0.6, 2) + speaks(t, 3, 3.9);
      // Drops to follow, rising beside the fall and from the river.
      f.fx.drops.push(...rising(t + f.beyond));
      // And one that comes down against the current, to her finger.
      const down = ramp(t, 1.2, 5.2);
      const tip = fingertip(f).add(new THREE.Vector3(0, 0.045, 0));
      const at = new THREE.Vector3(0.1, 9.5, -14.5).lerp(tip, down);
      at.x -= Math.sin(down * Math.PI) * 0.6;
      if (t > 1.2)
        f.fx.drops.push({
          at: list(at),
          r: lerp(0.16, 0.028, down),
          to: { by: "naila", hand: "right", k: ramp(down, 0.6, 1) },
        });
      voiceTo(f, from(f, girl, -0.1, 1.02, 0), [-4, 2.4, -3], ramp(t, 2.2, 3) * 2);
    },
  },
  p06: {
    seconds: 7,
    run(t, f) {
      f.place = "carbet";
      f.key = "gorge";
      // The great crash: all at once the water pours faster and bursts at its foot.
      f.fx.water = WATER * (t + f.beyond) + 6 * ramp(t, 3.4, 5.4);
      f.fx.splash = pulse(t, 3.4, 3.8, 4.8, 6.4);
      const girl = set(f, "naila", AT_FALLS.x, AT_FALLS.z, 1.75);
      const breathe = pulse(t, 0.6, 1.4, 1.6, 2);
      const blow = pulse(t, 1.6, 2, 2.8, 3.3);
      girl.lean = 0.2 - 0.1 * breathe + 0.08 * blow;
      girl.headPitch = -0.08 * breathe + 0.25 * ramp(t, 2.8, 3.4) * (1 - ramp(t, 4.4, 5));
      girl.headYaw = -0.3 * ramp(t, 3, 3.8) * (1 - ramp(t, 4.4, 5));
      f.voice.naila = 0.22 * blow + speaks(t, 3.6, 4.5);
      feel(girl, { smile: lerp(0.2, 0.9, ramp(t, 3.6, 4.2)), brows: 0.4 });
      const start = pulse(t, 3.5, 3.8, 4.1, 4.5);
      girl.lean -= 0.22 * start;
      feel(girl, { brows: 0.4 + 0.6 * start });
      // Every drop that was climbing falls back.
      if (t < 4.6) {
        const fallen = Math.max(0, t - 3.4);
        f.fx.drops.push(...rising(Math.min(t, 3.4) + 6, 11 * fallen * fallen));
      }
      const down = ramp(t, 4.6, 5.4);
      reach(f, "naila", "right", fingertip(f), {
        k: 1 - down,
        palm: [0.4, -0.9, 0],
        fingers: [0, 0.2, 1],
        pole: [0.36, -0.35, -0.1],
      });
      f.point.naila = "right";
      // The drop leaves her finger, curves to the river, and the river takes it.
      const go = ramp(t, 2.1, 3.5);
      const tip = fingertip(f).add(new THREE.Vector3(0, 0.045, 0));
      const at = tip.clone().lerp(new THREE.Vector3(0.7, 0.06, -5.5), go);
      at.y += Math.sin(go * Math.PI) * 0.55;
      if (go < 0.99)
        f.fx.drops.push({
          at: list(at),
          r: 0.028,
          to: { by: "naila", hand: "right", k: 1 - ramp(go, 0, 0.35) },
        });
      voiceTo(f, from(f, girl, 0.1, 1.02, 0), [-4, 2.2, -1], ramp(t, 0, 0.9) * 2);
      // The green thread comes to tickle her nose; she takes its bag and unties it.
      const tickle = ramp(t, 4.4, 5.3);
      const nose = from(f, girl, 0, 0.98, 0.16);
      const hand = from(f, girl, -0.06, 0.78, 0.27);
      if (t > 4.4) {
        f.threads.push({
          from: [1.2, 1.5, -2.5],
          to: list(nose),
          k: tickle + ramp(t, 5.6, 6.6),
          color: "#57b765",
          wave: 0.05,
        });
        reach(f, "naila", "left", hand, {
          k: ramp(t, 5, 5.8),
          palm: [-0.3, 0.9, 0],
          fingers: [0, 0, 1],
        });
        const come = ramp(t, 4.8, 5.8);
        // Her other hand takes the tie and draws it.
        const pull = 0.05 * ramp(t, 6, 6.9);
        reach(f, "naila", "right", hand.clone().add(new THREE.Vector3(0.01 + pull, 0.015, 0.035)), {
          k: ramp(t, 5.5, 6),
          palm: [1, 0, 0],
          fingers: [0, 0.2, 1],
          pole: [0.3, -0.3, -0.1],
        });
        f.sachets[2] = {
          spot: { by: "naila", hand: "left", from: [0.3, 1.5, -1.5], k: come, tip: 1 - come },
          untie: ramp(t, 6, 6.9),
          puff: 0.3,
        };
      }
    },
  },
  p07: {
    seconds: 8,
    lively: true,
    run(t, f) {
      f.place = "dumanoir";
      f.key = "avenue";
      f.fx.dance = ramp(t, 0, 1.2);
      // In profile, facing the palm that waits.
      const girl = set(f, "naila", -2.75, -2.9, facing(-2.75, -2.9, STILL.x, STILL.z));
      const turn = ramp(t, 1.6, 2.4) * (1 - ramp(t, 4.4, 5.2));
      girl.headYaw = 0.5 * turn;
      // She bows; the palm that waited answers just after.
      const bow = pulse(t, 2.6, 3.4, 4, 4.8);
      girl.lean = 0.55 * bow;
      girl.headPitch = 0.25 * bow;
      f.fx.bow = pulse(t, 3.6, 4.6, 5.2, 6.2);
      const joy = ramp(t, 5.4, 6.4);
      for (const [hand, sd] of [
        ["left", 1],
        ["right", -1],
      ] as const)
        reach(f, "naila", hand, from(f, girl, sd * 0.36, 0.83 + 0.04 * sd, 0.08), {
          k: joy,
          palm: [0, 1, 0.2],
          fingers: [sd * 0.9, 0.3, 0.3],
          pole: [0.3, -0.3, -0.1],
        });
      if (t > 5.4) dance(girl, t + f.beyond, joy, 0.8);
      feel(girl, { smile: lerp(0.3, 1, joy), brows: 0.5 });
      f.voice.naila = speaks(t, 1.6, 2.5) + speaks(t, 5.6, 6.6);
      voiceTo(f, from(f, girl, 0.1, 1.02, 0), [1, 2.4, -2], ramp(t, 6.6, 7.4) * 2);
      // The white thread passes in the dance, round the palm, then comes to her.
      const by = ramp(t, 3.8, 5.4);
      f.threads.push({
        from: [2.4, 3.4, -7],
        to: [STILL.x, 2.2, STILL.z + 0.6],
        k: by * 2,
        color: "#ffffff",
        wave: 0.35,
      });
      const come = ramp(t, 6, 7.4);
      if (t > 6)
        f.sachets[3] = {
          spot: { by: "naila", hand: "left", from: [-1, 2.2, -2], k: come, tip: 1 - come },
          untie: 0,
          puff: 0.3,
        };
    },
  },
  p08: {
    seconds: 9,
    // Less motion: the castle stands.
    rest: 4.6,
    run(t, f) {
      f.place = "pointe";
      f.key = "shore";
      const girl = set(f, "naila", 0.55, 0.3, -2.0);
      const bag = from(f, girl, 0.16, 0.72, 0.2);
      // The white tie comes undone at once; she looks for the castles.
      holds(f, "naila", "left", 3, bag, ramp(t, 0, 0.5), 1 - ramp(t, 7, 8));
      // Empty, it leaves after the white thread.
      const gone = ramp(t, 7, 7.9);
      if (gone >= 1) f.sachets[3].spot = null;
      else if (gone > 0)
        f.sachets[3].spot = {
          by: "naila",
          hand: "left",
          from: [-1.6, 2.4, -3],
          k: 1 - gone,
          size: 1 - ramp(gone, 0.4, 1),
        };
      f.threads.push({
        from: list(bag.clone().add(new THREE.Vector3(0, 0.2, 0))),
        to: [-5, 1.7, -9],
        k: ramp(t, 0.2, 1.6) * 2,
        color: "#ffffff",
      });
      girl.headYaw = 0.9 * pulse(t, 0.4, 0.9, 1, 1.5) - 0.6 * pulse(t, 1.3, 1.8, 2, 2.6);
      f.voice.naila = speaks(t, 0.8, 1.8) + speaks(t, 6, 7);
      f.fx.swell = ramp(t, 1.8, 3.4) * (1 - 0.85 * ramp(t, 5.4, 7.2));
      f.fx.castle = ramp(t, 3.2, 4.2);
      f.fx.castleFall = ramp(t, 5.2, 6.6);
      const amazed = pulse(t, 3.4, 3.9, 5.6, 6.4);
      girl.headPitch = -0.15 * amazed;
      feel(girl, {
        smile: lerp(0.2, 1, ramp(t, 3.6, 4.2)),
        brows: 0.7 * amazed + 0.2,
        gazeY: 0.15,
      });
      reach(f, "naila", "right", from(f, girl, -0.34, 0.86, 0.12), {
        k: amazed,
        palm: [0, 0.2, 1],
        fingers: [-1, 0.2, 0.3],
        pole: [0.3, -0.3, -0.1],
      });
      f.hop.naila = t > 6 && t < 7.2 ? 0.07 * Math.abs(Math.sin((t - 6) * Math.PI * 1.7)) : 0;
      voiceTo(f, from(f, girl, -0.1, 1.02, 0), [4, 2, 1], ramp(t, 2, 2.8) * 2);
      // The sea calms before the last bag comes.
      const come = ramp(t, 7.4, 8.8);
      if (t > 7.4) {
        const hand = from(f, girl, -0.14, 0.72, 0.2);
        reach(f, "naila", "right", hand, { k: come, palm: [0.3, 0.9, 0], fingers: [0, 0, 1] });
        f.sachets[4] = {
          spot: { by: "naila", hand: "right", from: [2.2, 1.8, -0.5], k: come, tip: 1 - come },
          untie: 0,
          puff: 0.3,
        };
      }
    },
  },
  p09: {
    seconds: 13,
    run(t, f) {
      f.place = "canal";
      f.key = "stones";
      // Nothing moves here.
      f.fx.wind = 0.08;
      const girl = set(f, "naila", -0.2, 1.3, 3.05);
      // Three seconds without a movement, then her eyes stop on the side of the stairs.
      const look = ramp(t, 3, 3.8) * (1 - ramp(t, 4.2, 4.8));
      girl.headYaw = -0.75 * look;
      girl.headPitch = -0.08 * (1 - look);
      feel(girl, { smile: 0.05, brows: 0.3 * look, gazeX: 0, gazeY: 0.2 * (1 - look) });
      // Invited, she goes to the foot of the stairs, turns and sits on the first step.
      if (t > 4.6) {
        const way = route([[-0.2, 1.3], SEAT]);
        stroll(girl, bearing(way, { from: 3.05, to: SEATED_YAW, over: 0.5 }), t, 4.6, 7);
      }
      const down = ramp(t, 7, 8.1);
      if (down > 0) sits(f, girl, down, ["left"]);
      // Her left hand takes the tie and draws it.
      const untie = ramp(t, 1.1, 1.9);
      reach(f, "naila", "left", from(f, girl, -0.14 + 0.1 * untie, 0.66, 0.11), {
        k: pulse(t, 0.4, 1, 1.9, 2.5),
        palm: [-1, 0, 0],
        fingers: [-1, 0, 0.3],
      });
      carries(f, girl, down, ramp(t, 0.2, 0.9), untie);
      voiceTo(f, from(f, girl, 0.1, 1.02, 0), [-3, 1.8, 1], ramp(t, 3.6, 4.6) * 2);
      f.voice.naila = speaks(t, 1.2, 1.7) + speaks(t, 2.4, 3.2);
      // Seated, she turns to the voice and listens to the story.
      const listening = ramp(t, 8.1, 9);
      if (listening > 0) {
        girl.headYaw = -0.4 * listening;
        girl.headPitch = 0.04 * listening + 0.04 * Math.sin(t * 2.2) * listening;
        voiceTo(f, from(f, girl, -0.1, 0.8, 0), [-3, 1.8, 1], ramp(t, 8.3, 9.3) * 2);
      }
    },
  },
  p10: {
    seconds: 18,
    run(t, f) {
      f.place = "canal";
      f.key = "stones";
      // The breeze stirs one lock.
      f.fx.lock = 1;
      const read = [2.1, 1.35] as const;
      const stop = [5.25, 6.85] as const;
      const toPlaque = facing(read[0], read[1], PLAQUE[0], PLAQUE[2]);
      const toMemorial = facing(stop[0], stop[1], MEMORIAL[0], MEMORIAL[2]);
      const girl = set(f, "naila", SEAT[0], SEAT[1], SEATED_YAW);
      // Still seated while she is invited to go and read the plaque: the walk starts after.
      const s = t - 4;
      // From the step to the face of the pillar; there she stops and reads, then crosses.
      if (s > 2.1 && s <= 6) {
        const way = route([SEAT, [1.25, 1.5], read]);
        stroll(girl, bearing(way, { from: SEATED_YAW, to: toPlaque, over: 0.45 }), s, 2.1, 4.6);
      } else if (s > 6) {
        const way = route([read, [2.9, 3.1], stop]);
        const heading = bearing(way, { to: toMemorial, over: 0.6 });
        stroll(girl, heading, s, 6.6, 12);
        // She first turns on the spot, away from the plaque.
        const leaving = facing(read[0], read[1], 2.9, 3.1);
        const turn = ramp(s, 6, 6.7);
        if (s < 6.7) girl.yaw = lerp(toPlaque, leaving + 2 * Math.PI, turn);
      }
      const down = 1 - ramp(s, 0.8, 2);
      if (down > 0) sits(f, girl, down, ["left"]);
      carries(f, girl, down, 1, 1);
      // Invited, she looks across to the memorial before she moves.
      const invited = pulse(t, 2.6, 3.4, 4.2, 5);
      if (s < 0.8) girl.headYaw = lerp(-0.4, 0.45, ramp(t, 2.6, 3.4)) * (1 - ramp(s, 0, 0.8));
      const reading = pulse(s, 4.3, 4.9, 5.7, 6.2);
      const there = ramp(s, 10.7, 11.6);
      girl.lean = down > 0 ? 0.08 * down : 0;
      girl.headPitch = -0.04 - 0.14 * reading - 0.2 * there;
      // The breeze on her cheek: she turns her face to it and touches the place.
      const touched = ramp(s, 12.6, 13.6);
      girl.headYaw += towards(girl, 2.4, 6.2, 1) * touched;
      girl.headPitch += 0.12 * touched;
      reach(f, "naila", "left", from(f, girl, 0.1, 0.94, 0.07), {
        k: ramp(s, 12.6, 13.6),
        palm: [-1, 0, 0],
        fingers: [-0.2, 1, 0],
        pole: [0.4, -0.4, 0],
      });
      f.voice.naila = speaks(s, 11.2, 12.2) + speaks(s, 12.9, 13.6);
      feel(girl, { smile: 0.4 * touched, brows: 0.2 + 0.2 * invited, gazeY: 0.2 * there });
      voiceTo(f, from(f, girl, -0.1, 0.8, 0), [-3, 1.8, 1], (1 - ramp(t, 3.2, 4.2)) * 2);
      f.threads.push({
        from: [2.4, 1.4, 6.2],
        to: list(from(f, girl, 0.08, 0.95, 0.05)),
        k: ramp(s, 12, 14) * 1.6,
        color: "#eef4f4",
        wave: 0.04,
      });
    },
  },
  p11: {
    seconds: 8,
    lively: true,
    run(t, f) {
      const market = t + f.beyond + 22;
      crowd(f, market);
      tourists(f, market);
      weighs(f, market, 0, 0);
      // Her mother hesitates between two pumpkins.
      f.pumpkins[1] = [f.pumpkins[0]![0] - 0.05, STALL.top + 0.12, -3.0];
      // The seller is gone: her stool is empty, and one bag waits on the stall.
      const way = bearing(
        route([
          [0.9, 1.3],
          [1.9, 0.3],
        ]),
        { from: 2.3, to: 1.35, over: 0.5 },
      );
      const girl = set(f, "naila", 0.9, 1.3, 2.3);
      stroll(girl, way, t, 0.2, 2.4);
      girl.headYaw = 0.55 * pulse(t, 2.4, 2.8, 3, 3.4) - 0.45 * pulse(t, 3.2, 3.5, 3.6, 4);
      const lifted = ramp(t, 4.6, 5.8);
      girl.yaw = lerp(girl.yaw, 0.4, ramp(t, 6, 7.4));
      girl.lean = 0.2 * pulse(t, 3.8, 4.5, 4.7, 5.6);
      feel(girl, { smile: lerp(0.2, 1, lifted), brows: 0.6 });
      f.voice.naila = speaks(t, 2.4, 3.4) + speaks(t, 6.4, 7.6);
      const [x, y, z] = onStall(0);
      // Straight up off the stall, then towards her: its bottom never cuts through the counter.
      const up = ramp(t, 4.55, 5.1);
      const back = ramp(t, 5.1, 6.2);
      // Once clear of the stall she lowers it, away from her face.
      const low = ramp(t, 6.3, 7.4);
      const rest = from(f, girl, -0.08 - 0.04 * low, lerp(0.95, 0.88, low), 0.12 + 0.09 * low);
      const grip = new THREE.Vector3(
        lerp(x, rest.x, back),
        lerp(y + 0.17, rest.y, up) + 0.08 * up * (1 - back),
        lerp(z, rest.z, back),
      );
      if (t < 4.5) {
        // The hand comes down on the bag from above, clear of the stall.
        grip.y += 0.22 * (1 - ramp(t, 4.1, 4.5));
        reach(f, "naila", "right", grip, {
          k: ramp(t, 3.55, 4.5),
          palm: [1, 0.1, 0],
          fingers: [0, 0.15, 1],
          pole: [0.3, -0.3, -0.1],
        });
        f.sachets[5] = { spot: { at: onStall(0) }, untie: 0, puff: 0.6 };
      } else {
        holds(f, "naila", "right", 5, grip, 0, 1, 0.6);
        f.sachets[5].spot = { by: "naila", hand: "right", from: onStall(0), k: ramp(t, 4.5, 5) };
      }
      // Her voice still comes, on its golden thread, from the empty stool.
      voiceTo(f, from(f, girl, 0.1, 1.02, 0), [3.3, 1.25, -0.8], ramp(t, 3.2, 4.4) * 2);
    },
  },
  p12: {
    seconds: 9,
    run(t, f) {
      f.place = "portal";
      f.key = "yard";
      const meet = [6.35, 2.9] as const;
      const mila = set(f, "mila", 6.45, 4.7, facing(6.45, 4.7, meet[0], meet[1]));
      const girl = set(f, "naila", meet[0], meet[1], facing(meet[0], meet[1], 6.45, 4.7));
      const friend = facing(meet[0], meet[1], 6.45, 4.7);
      const way = route([[7.55, 1.75], [7.05, 2.25], meet]);
      stroll(girl, bearing(way, { to: friend }), t, 0, 2.6);
      // Her hands hold the bag against her; she takes the seller's look.
      const at = from(f, girl, 0, 0.79, 0.23);
      holds(
        f,
        "naila",
        "right",
        5,
        at.clone().add(new THREE.Vector3(0, -0.04, 0)),
        ramp(t, 6.4, 7.2),
        1,
        0.6,
      );
      const untying = ramp(t, 5.8, 6.4);
      reach(
        f,
        "naila",
        "left",
        at.clone().add(new THREE.Vector3(0.035, 0.015 + 0.04 * ramp(t, 6.4, 7.2), 0.01)),
        {
          k: 1,
          palm: [-1, 0, 0],
          fingers: [-0.7, 0.1 * untying, 0.5],
        },
      );
      const sly = pulse(t, 3.6, 4.4, 7, 7.6);
      girl.headPitch = 0.08 * sly;
      girl.headYaw = 0.14 * sly;
      feel(girl, { smile: 0.8 + 0.2 * ramp(t, 7.4, 8), brows: 0.7 * sly, gazeY: 0.15 });
      f.voice.naila = speaks(t, 2.3, 3.3) + speaks(t, 4.8, 6);
      // Mila tilts her head.
      const puzzled = pulse(t, 2.8, 3.6, 7.2, 7.8);
      mila.headYaw = -0.18 * puzzled;
      mila.headPitch = 0.05 + 0.06 * puzzled;
      feel(mila, { smile: lerp(0.5, 1, ramp(t, 7.4, 8)), brows: 0.6 * puzzled });
      f.voice.mila = speaks(t, 3.4, 4.3);
      // The wind that tells: each of the winds she met comes out in its own colour, and Mila shuts
      // her eyes to travel with them.
      const out = at.clone().add(new THREE.Vector3(0, 0.15, 0));
      for (const [i, color] of ["#ffffff", "#f4d27a", "#57b765", "#7fc4e8", "#c3cad8"].entries())
        f.threads.push({
          from: list(out),
          // Each ends by the friend: they ring her head.
          to: [6.0 + (i % 2) * 0.9, 2.05 - i * 0.08, 4.3 + (i % 3) * 0.4],
          k: ramp(t, 6.4 + i * 0.22, 7.8 + i * 0.22) * 1.35,
          color,
          wave: 0.2,
        });
      const dream = ramp(t, 7.6, 8.4);
      mila.headPitch -= 0.12 * dream;
      mila.headYaw += towards(mila, 4.1, 3.5, 0.5) * dream;
      f.fx.wind = 1 + 3 * ramp(t, 6.4, 7.4);
      feel(mila, { lids: dream });
      f.voice.naila += speaks(t, 6.8, 8.8);
    },
  },
};
