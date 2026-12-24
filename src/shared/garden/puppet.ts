import * as THREE from "three";
import { solveArm, type Arm, type Leg } from "@shared/mila/figure";
import { restMood, type Mood } from "./face";
import { armRadius } from "./joints";
import type { Skirt } from "./paint";
import { highestUnderSole, SOLE_MARGIN, type Sole, type Terrain } from "./terrain";

/** What the puppet code needs of a figure: Mila's shared build, and Man Ninon's on the same plan. */
export interface Figure {
  g: THREE.Group;
  pose: THREE.Group;
  inner: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  legs: Leg[];
  arms: Arm[];
  /** What her dress follows. */
  skirt: Skirt;
}

/** A figure's measures (body space, metres). */
export interface Dims {
  thigh: number;
  shin: number;
  /** Height of the hips' pivot (`pose`). */
  pivot: number;
  /** Height of her hips, where her trunk bends. */
  hip: number;
  /** Ground covered by one step at one metre a second. */
  stride: number;
  /** Resting hand of the right side (mirrored for the left). */
  restHand: readonly [number, number, number];
  /** How far the arms swing when walking. */
  swing: number;
  /** Radii of her arms from the shoulder to the wrist, evenly spread. */
  arm: readonly number[];
  /** Her hands joined in front of her (right side). */
  clasp: readonly [number, number, number];
  /** How she walks and stands. */
  step: Step;
  /** Her shoe's sole from the ankle: what the ground is asked about when a foot is placed. */
  sole?: Sole;
  /**
   * Radius of the clothes at a height, towards (x, z) (body space, 0 where there is none): arms are
   * kept outside it along their whole length, not only at the hand.
   */
  radius(y: number, x: number, z: number): number;
}

/** A hand's task: where it goes (world), what its palm faces (world) and where its fingers point. */
export interface Grip {
  at: THREE.Vector3;
  face: THREE.Vector3;
  /** Direction of the fingers, body space. */
  up?: readonly [number, number, number];
  /** The hand is still on its way to its task: it may be moved out of the clothes like a free hand. */
  free?: boolean;
  /** Where the elbow leans, body space offset from the shoulder. */
  pole?: readonly [number, number, number];
}

/** A walked line: place and heading at a distance along it. */
export interface Trail {
  /** A step taken sideways or backwards: the foot is set down flat, without rolling heel to toe. */
  flat?: boolean;
  at(d: number): { x: number; z: number; yaw: number };
}

/** Everything a figure does at one instant; a page's timeline fills it, nothing is kept between frames. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Heading: 0 faces +z (south), π/2 faces +x (east). */
  yaw: number;
  /** Distance walked so far along the current move (drives the step phase). */
  walked: number;
  /** Where the current move began along its route, and its whole length (0 when standing). */
  start: number;
  path: number;
  /** The route walked: places and headings by distance (null when she has not walked). */
  trail: Trail | null;
  /** Steady speed of the move (metres a second): sets the length of her steps. */
  pace: number;
  /** A turn on the spot: its two headings and how far it has gone (0..1, no turn at either end). */
  turnFrom: number;
  turnTo: number;
  turnK: number;
  /** Free hands joined in front of her (0..1). */
  clasp: number;
  /** Knees bent (0..1): stooping, catching herself. */
  crouch: number;
  /** Whole body tipped forward (radians). */
  lean: number;
  headYaw: number;
  headPitch: number;
  /** What her face says: gaze, smile, brows. */
  mood: Mood;
  left: Grip | null;
  right: Grip | null;
  visible: boolean;
  /** Seated: height of the seat, and where each foot rests (sideways and in front, body space). */
  sit?: { seat: number; apart: number; ahead: number } | null;
}

/** A neutral pose at the origin. */
export function restPose(): Pose {
  return {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    walked: 0,
    start: 0,
    path: 0,
    trail: null,
    pace: 0,
    turnFrom: 0,
    turnTo: 0,
    turnK: 0,
    clasp: 0,
    crouch: 0,
    lean: 0,
    headYaw: 0,
    headPitch: 0,
    mood: restMood(),
    left: null,
    right: null,
    visible: true,
  };
}

/** How a figure steps and stands, as shares of one cycle (two steps), metres and radians. */
export interface Step {
  /**
   * Where a foot lands in front of the hips and where it leaves the ground behind them, as shares
   * of a step: it lands close and pushes from far (over 1 together: both feet are down for a while).
   */
  front: number;
  back: number;
  /** Clearance of the swinging foot, over the height its own roll gives it. */
  lift: number;
  /** Foot pitch when the heel lands (toes up, negative) and when the toes leave (positive). */
  strike: number;
  off: number;
  /** Ankle to the front of the sole, and to the back of the heel. */
  ball: number;
  heel: number;
  /** How far the hips sink while walking: her knees stay soft. */
  sink: number;
  /** The hips pass over the standing foot: how far, walking and at rest. */
  sway: number;
  rest: number;
  /** Lean of the trunk over the standing leg, twist of the shoulders against the hips. */
  lean: number;
  twist: number;
  /** Trunk tipped forward by the walk. */
  forward: number;
  /** Toes turned out. */
  out: number;
  /** At rest, how far the free foot stands in front of the one that carries her. */
  stagger: number;
}

/**
 * An older woman's step: both feet are long on the ground, the swinging foot stays low, the heel
 * lands first and the toes leave last, her weight goes unhurried from one side to the other.
 */
export const ELDER_STEP: Step = {
  front: 0.47,
  back: 0.69,
  lift: 0.014,
  strike: -0.27,
  off: 0.72,
  ball: 0.13,
  heel: 0.055,
  sink: 0.002,
  sway: 0.02,
  rest: 0.022,
  lean: 0.03,
  twist: 0.055,
  forward: 0.035,
  out: 0.16,
  stagger: 0.045,
};

/** A child's step: quicker and springier, the feet lifted higher. */
export const CHILD_STEP: Step = {
  front: 0.44,
  back: 0.66,
  lift: 0.02,
  strike: -0.32,
  off: 0.85,
  ball: 0.105,
  heel: 0.042,
  sink: 0.0015,
  sway: 0.011,
  rest: 0.014,
  lean: 0.03,
  twist: 0.06,
  forward: 0.05,
  out: 0.12,
  stagger: 0.035,
};

/** The highest thing a foot steps onto or over; anything taller is not a step. */
export const MAX_STEP = 0.3;

const TAU = 2 * Math.PI;
const ease = (v: number): number => v * v * (3 - 2 * v);
/** The lower of two values, rounded where they cross (never above either). */
const softMin = (a: number, b: number, k: number): number => {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};

/** How the body goes along a walk: what the arms, the head and the skirt follow. */
interface Gait {
  /** 0 standing, 1 walking. */
  walk: number;
  /** Phase of the cycle, 0 when the hips pass over her right foot. */
  phase: number;
}

/** A foot's place on the ground (world) and its heading. */
interface Print {
  x: number;
  z: number;
  yaw: number;
}

const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const turnBy = new THREE.Quaternion();
const hinge = new THREE.Vector3();

/**
 * Walks a figure on planted feet. Every footprint is a fixed place of the route: a foot stays where
 * it landed, along a curve too, until its next swing takes it to the next print, so it never slides
 * or swivels. The walk leaves from her standing feet and comes back to them. Turning on the spot
 * takes small steps as well. Each leg is then solved (hip and knee, forward and sideways) to reach
 * its foot, the hips pass over the standing foot and stay low enough for it to reach the ground.
 */
function plantedWalk(
  figure: Figure,
  dims: Dims,
  own: Step,
  p: Pose,
  time: number,
  terrain: Terrain | undefined,
): Gait {
  const { inner, body, legs } = figure;
  const sinYaw = Math.sin(p.yaw);
  const cosYaw = Math.cos(p.yaw);
  const { trail } = p;
  const STEP = trail?.flat ? { ...own, strike: own.strike * 0.1, off: own.off * 0.3 } : own;
  const path = trail ? p.path : 0;
  // A quicker walk takes longer steps, not only more of them. The move is cut into a whole number
  // of steps; it starts and ends with one foot joining the other.
  const wanted = dims.stride * Math.min(1.12, Math.max(0.7, Math.sqrt(p.pace)));
  const steps = Math.max(1, Math.round(path / wanted));
  const stride = path > 0 ? path / steps : dims.stride;
  const gone = Math.min(path, Math.abs(p.walked - p.start));
  const moving = path > 0 && gone > 0 && gone < path;
  const phase = (gone / (2 * stride)) * TAU;
  const front = STEP.front * stride;
  const back = STEP.back * stride;
  // Wholly walking by the time the first foot lands, and until the last one has left.
  const walk =
    path > 0
      ? ease(clamp01(Math.min(gone / (stride - front), (path - gone) / (stride - back))))
      : 0;

  // Everything about the legs is measured from the hips' pivot. The hips ride a low wave, highest
  // over the standing leg, just deep enough for the leg that lands, straight, to reach the ground.
  const waist = legs[0].hip.parent?.position.y ?? dims.pivot;
  const full = dims.thigh + dims.shin;
  const longest = full - 0.0008;
  const gap = dims.pivot - waist;
  const ground = -gap - 0.006 - full;
  const far = front + 0.7 * STEP.stagger;
  const dip =
    longest - Math.sqrt(longest * longest - far * far) + STEP.heel * Math.sin(STEP.strike);
  const wave =
    ground +
    longest -
    walk * (STEP.sink + Math.max(0.008, dip * 1.05) * Math.sin(phase) ** 2) -
    p.crouch * 0.22 * full;
  /**
   * How far the heel must rise for a leg `z` behind the hips to stay on the ground without pulling
   * them down: the straight leg pushes, the foot rolls onto its ball.
   */
  const push = (z: number): number => {
    let low = 0;
    let high: number = STEP.off;
    for (let i = 0; i < 12; i++) {
      const pitch = (low + high) / 2;
      const down = wave - ground - STEP.ball * Math.sin(pitch);
      const away = z + STEP.ball * (1 - Math.cos(pitch));
      if (Math.hypot(down, away) > longest - 0.0005) low = pitch;
      else high = pitch;
    }
    return z < 0 ? high : 0;
  };

  /** The print of a leg for a place of the body; `rest` 1 for the feet of a standing figure. */
  const printAt = (leg: Leg, at: Print, rest: number): Print => {
    const across = leg.hip.parent?.position.x ?? 0;
    const along = STEP.stagger * (leg.sx > 0 ? 0.7 : -0.3) * rest;
    const s = Math.sin(at.yaw);
    const c = Math.cos(at.yaw);
    return {
      x: at.x + across * c + along * s,
      z: at.z - across * s + along * c,
      yaw: at.yaw + leg.sx * STEP.out,
    };
  };
  const onRoute = (leg: Leg, d: number): Print => {
    const inside = d > 1e-6 && d < path - 1e-6;
    const at = trail?.at(p.start + Math.min(path, Math.max(0, d))) ?? p;
    return printAt(leg, at, inside ? 0 : 1);
  };

  const feet = legs.map((leg) => {
    let print: Print;
    let lift = 0;
    let pitch = 0;
    let swinging = false;
    /** How far through its swing the foot is (0 and 1 on the ground). */
    let through = 0;
    if (moving) {
      // Prints are two steps apart, the left ones half way between the right ones.
      const shift = leg.sx > 0 ? -stride : 0;
      const n = Math.floor((gone - shift + front) / (2 * stride));
      const at = shift + n * 2 * stride;
      const since = gone - at;
      if (since < back || at >= path - 1e-6) {
        print = onRoute(leg, at);
        // Rolls from the heel to the toes; a standing foot has nothing to roll from.
        const u = (since + front) / (front + back);
        if (u < 0.2) pitch = STEP.strike * (1 - ease(u / 0.2));
        else if (at < path - 1e-6 && since > 0) {
          const late = clamp01((u - 0.74) / 0.26);
          pitch = Math.max(push(-since), STEP.off * late * late);
        }
      } else {
        swinging = true;
        const next = at + 2 * stride;
        const leaves = Math.max(0, at + back);
        const lands = Math.min(path, next - front);
        const v = clamp01((gone - leaves) / Math.max(1e-6, lands - leaves));
        const a = onRoute(leg, at);
        const b = onRoute(leg, next);
        // It leaves briskly and is laid down gently.
        const brisk = at + back > 0 ? 0.8 : 0;
        const k = ease(v) + brisk * v * (1 - v) * (1 - v);
        print = {
          x: a.x + (b.x - a.x) * k,
          z: a.z + (b.z - a.z) * k,
          yaw: turnTo(a.yaw, b.yaw, k),
        };
        lift = STEP.lift * Math.sin(Math.PI * v);
        // The toes trail as the knee folds, are level again as the foot passes the other one, and
        // come up for the heel to land. Leaving from a standstill the foot peels off the ground too.
        const from = at + back > 0 ? STEP.off : STEP.off * 0.7 * ease(clamp01(v / 0.3));
        const to = next - front < path ? STEP.strike : 0;
        pitch = from * (1 - ease(clamp01(v / 0.62))) + to * ease(clamp01((v - 0.55) / 0.45));
        through = v;
      }
    } else if (p.turnK > 0 && p.turnK < 1) {
      // On the spot: the foot on the side she turns to opens the way, the other follows.
      const swept = turnTo(p.turnFrom, p.turnTo, 1) - p.turnFrom;
      const moves = Math.max(1, Math.ceil(Math.abs(swept) / 1.1));
      const slot = p.turnK * moves * 2 - (Math.sign(swept) * leg.sx > 0 ? 0 : 1);
      const done = Math.min(moves, Math.max(0, Math.floor(slot / 2)));
      const v = slot > 0 && done < moves ? clamp01(slot - done * 2) : 0;
      swinging = v > 0 && v < 1;
      const yaw = p.turnFrom + (swept * (done + ease(v))) / moves;
      print = printAt(leg, { x: p.x, z: p.z, yaw }, 1);
      lift = STEP.lift * 0.6 * Math.sin(Math.PI * v) ** 2;
      through = v;
      pitch = 0.16 * Math.sin(Math.PI * v) ** 2;
    } else print = printAt(leg, p, 1);

    // The foot turns about its heel when it lands and about its ball when it leaves.
    let rise = lift + (pitch > 0 ? STEP.ball * Math.sin(pitch) : STEP.heel * Math.sin(-pitch));
    // A root or a step under any part of the shoe (heel, toe, sides): the foot stands on it, or is
    // lifted clear of it as it swings.
    const over =
      terrain && dims.sole
        ? highestUnderSole(
            terrain,
            dims.sole,
            print.x,
            print.z,
            Math.sin(print.yaw),
            Math.cos(print.yaw),
            p.y,
            swinging ? SOLE_MARGIN.swing : SOLE_MARGIN.planted,
          )
        : 0;
    const step = over > 0 && over <= MAX_STEP ? over : 0;
    // In the air the toes or the heel hang below the ankle: they clear the solid too.
    if (!swinging) rise += step;
    else if (step > 0) rise = Math.max(rise, step + 0.02 + STEP.ball * Math.abs(Math.sin(pitch)));
    const dx = print.x - p.x;
    const dz = print.z - p.z;
    return {
      x: dx * cosYaw - dz * sinYaw,
      z: dx * sinYaw + dz * cosYaw + (pitch > 0 ? STEP.ball * (1 - Math.cos(pitch)) : 0),
      yaw: print.yaw - p.yaw,
      rise,
      pitch,
      slack: 0.2 * Math.sin(Math.PI * through),
    };
  });

  // Her weight: over each standing foot in turn; at rest on her right leg, never quite still.
  const idle = 1 + 0.25 * Math.sin(time * 0.37);
  const over = STEP.sway * Math.cos(phase) * walk + STEP.rest * idle * (1 - walk);
  inner.position.x = -over;
  // The shoulders tip and turn against the hips. The trunk bends from the hips, not from the floor.
  const roll = STEP.lean * (Math.cos(phase - 0.3) * walk + 0.75 * idle * (1 - walk));
  body.rotation.x = p.lean + STEP.forward * walk;
  body.rotation.z = -roll * 0.6;
  body.rotation.y = STEP.twist * (Math.sin(phase) * walk - 0.7 * (1 - walk));
  body.position.set(0, waist, 0).sub(hinge.set(0, waist, 0).applyEuler(body.rotation));

  const ankles = feet.map((foot, i) => ({
    x: foot.x + over - (legs[i].hip.parent?.position.x ?? 0),
    y: ground + foot.rise,
    z: foot.z,
  }));
  // Uneven ground and stoops: never out of a leg's reach.
  let hips = wave;
  feet.forEach((foot, i) => {
    const { x, y, z } = ankles[i];
    // A foot in the air holds the hips back less and less, then again as it comes to land: they are
    // already down when it touches the ground.
    hips = softMin(hips, y + Math.sqrt(longest * longest - z * z - x * x) + foot.slack, 0.003);
  });
  inner.position.y = hips + gap - dims.pivot;
  const a = dims.thigh;
  const b = dims.shin;
  legs.forEach((leg, i) => {
    const foot = feet[i];
    const { x, y, z } = ankles[i];
    // The leg works in its own plane, tipped sideways to its foot.
    const down = Math.hypot(hips - y, x);
    const tip = Math.atan2(x, hips - y);
    const d = Math.min(Math.hypot(z, down), longest);
    const hip = Math.atan2(-z, down) - Math.acos(clampUnit((a * a + d * d - b * b) / (2 * a * d)));
    const bent = Math.PI - Math.acos(clampUnit((a * a + b * b - d * d) / (2 * a * b)));
    leg.hip.rotation.set(hip, 0, tip, "ZXY");
    leg.knee.rotation.x = bent;
    // The shoe keeps its own heading and pitch on the ground, whatever the leg above it does.
    leg.ankle.quaternion
      .setFromAxisAngle(X_AXIS, -(hip + bent))
      .multiply(turnBy.setFromAxisAngle(Z_AXIS, -tip))
      .multiply(turnBy.setFromAxisAngle(Y_AXIS, foot.yaw))
      .multiply(turnBy.setFromAxisAngle(X_AXIS, foot.pitch));
  });
  return { walk, phase };
}

/** Room between a seat and the pivot of the hips resting on it (metres). */
const SEATED = 0.075;

/** Seats a figure: hips on the seat, both feet flat on the ground in front, knees over them. */
function seated(figure: Figure, dims: Dims, p: Pose, time: number): Gait {
  const { inner, body, legs } = figure;
  const { seat, apart, ahead } = p.sit ?? { seat: 0.45, apart: 0.12, ahead: 0.35 };
  const waist = legs[0].hip.parent?.position.y ?? dims.hip;
  const hips = seat + SEATED;
  inner.position.set(0, hips - waist - dims.pivot, 0);
  body.rotation.set(p.lean, 0, 0.012 * Math.sin(time * 0.37));
  body.position.set(0, waist, 0).sub(hinge.set(0, waist, 0).applyEuler(body.rotation));
  const a = dims.thigh;
  const b = dims.shin;
  const ankle = waist - a - b - 0.006;
  for (const leg of legs) {
    const x = leg.sx * apart - (leg.hip.parent?.position.x ?? 0);
    const drop = hips - ankle;
    const down = Math.hypot(drop, x);
    const tip = Math.atan2(x, drop);
    const d = Math.min(Math.hypot(ahead, down), a + b - 0.001);
    const hip =
      Math.atan2(-ahead, down) - Math.acos(clampUnit((a * a + d * d - b * b) / (2 * a * d)));
    const bent = Math.PI - Math.acos(clampUnit((a * a + b * b - d * d) / (2 * a * b)));
    leg.hip.rotation.set(hip, 0, tip, "ZXY");
    leg.knee.rotation.x = bent;
    leg.ankle.quaternion
      .setFromAxisAngle(X_AXIS, -(hip + bent))
      .multiply(turnBy.setFromAxisAngle(Z_AXIS, -tip))
      .multiply(turnBy.setFromAxisAngle(Y_AXIS, leg.sx * 0.3));
  }
  return { walk: 0, phase: 0 };
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** Interpolates two headings the short way round. */
function turnTo(a: number, b: number, k: number): number {
  const d = b - a;
  return a + (d - TAU * Math.round(d / TAU)) * k;
}
const clampUnit = (v: number): number => Math.min(1, Math.max(-1, v));

/** Where the elbow of a hanging arm leans, from the shoulder: behind her, not out to the side. */
export const REST_POLE = [0.1, -0.12, -0.35] as const;

const hand = new THREE.Vector3();
const pole = new THREE.Vector3();
const look = new THREE.Vector3();
const up = new THREE.Vector3();

/**
 * Puts a figure in a pose: place, steps, stoop, head and two-bone arm IK towards the hands' tasks.
 * `time` only feeds the breath and the slow shift of weight at rest. `terrain` tells the walk what
 * stands on the ground under each foot.
 */
export function applyPose(
  figure: Figure,
  dims: Dims,
  p: Pose,
  time: number,
  terrain?: Terrain,
): void {
  const { g, body, head, arms } = figure;
  g.visible = p.visible;
  if (!p.visible) return;
  g.position.set(p.x, p.y, p.z);
  g.rotation.y = p.yaw;
  const { walk, phase } = p.sit
    ? seated(figure, dims, p, time)
    : plantedWalk(figure, dims, dims.step, p, time, terrain);
  // Turning on the spot, the head leads.
  const swept = turnTo(p.turnFrom, p.turnTo, 1) - p.turnFrom;
  const glance = 0.7 * clampUnit(swept) * Math.sin(Math.PI * p.turnK) * (1 - p.turnK);
  // The head stays level over the moving trunk and looks where she goes, with a small nod per step.
  head.rotation.set(
    p.headPitch -
      body.rotation.x * 0.5 +
      Math.sin(time * 0.45) * 0.015 +
      0.018 * Math.cos(2 * phase - 0.8) * walk,
    p.headYaw - body.rotation.y * 0.8 + glance,
    -body.rotation.z * 0.6,
  );
  // Standing still she breathes: the chest fills, the head follows a little late.
  const breath = Math.sin(time * 1.5);
  body.scale.set(1 + 0.006 * breath, 1 + 0.004 * breath, 1 + 0.012 * breath);
  head.rotation.z += Math.sin(time * 0.31) * 0.02 * (1 - walk);
  g.updateMatrixWorld(true);
  // The skirt goes with the legs, and its hem comes a little late.
  const { skirt } = figure;
  figure.legs.forEach((leg, i) => {
    body.worldToLocal(leg.hip.getWorldPosition(skirt.uHip.value[i]));
    body.worldToLocal(leg.knee.getWorldPosition(skirt.uKnee.value[i]));
    body.worldToLocal(leg.ankle.getWorldPosition(skirt.uAnkle.value[i]));
  });
  const whirl = swept * p.turnK * (1 - p.turnK);
  skirt.uTrail.value.set(
    dims.step.sway * 2.2 * Math.cos(phase - 0.9) * walk,
    (0.016 * Math.sin(2 * phase - 0.6) - 0.018) * walk,
    -body.rotation.y * 1.4 * walk - whirl * 0.5,
  );
  for (const arm of arms) {
    const sd = arm.sd;
    const grip = sd > 0 ? p.right : p.left;
    if (grip) {
      body.worldToLocal(hand.copy(grip.at));
      body.worldToLocal(look.copy(grip.face));
      const pl = grip.pole ?? [0.3, -0.2, -0.12];
      pole.set(arm.S.x + sd * pl[0], arm.S.y + pl[1], arm.S.z + pl[2]);
      const u = grip.up ?? [0, 0.4, 1];
      up.set(u[0] * sd, u[1], u[2]);
    } else {
      // Free arms hang and swing against the legs, a little late; the hand comes up and in as it
      // goes forward, the elbow folding with it.
      const [rx, ry, rz] = dims.restHand;
      const swung = -sd * Math.sin(phase - 0.35) * walk;
      const ahead = Math.max(0, swung);
      hand.set(
        sd * (rx - ahead * 0.02),
        ry + dims.swing * (0.32 * ahead * ahead + 0.1 * swung * swung),
        rz + dims.swing * (swung > 0 ? 0.9 : 1) * swung,
      );
      if (p.clasp > 0) {
        const [cx, cy, cz] = dims.clasp;
        const k = ease(p.clasp);
        // Round the front of the dress, not through it.
        const round = Math.sin(Math.PI * k) * 0.06;
        hand.set(
          hand.x + (sd * cx - hand.x) * k + sd * round,
          hand.y + (cy + sd * 0.012 - hand.y) * k,
          hand.z + (cz + sd * 0.012 - hand.z) * k + round,
        );
      }
      // Elbows hang behind the hands, not out to the sides; joined hands open them a little.
      const [px, py, pz] = REST_POLE;
      pole.set(arm.S.x + sd * (px + 0.22 * p.clasp), arm.S.y + py, arm.S.z + pz + 0.2 * p.clasp);
      look.set(hand.x - sd * 0.2, hand.y, hand.z);
      up.set(0, -1, 0);
      if (p.clasp > 0) {
        const k = ease(p.clasp);
        up.set(-sd * k, -1 + 0.8 * k, 0.15 * k);
        look.set(hand.x - sd * 0.2 * (1 - k), hand.y, hand.z - 0.2 * k);
      }
    }
    // Solve, measure how deep the arm sits in the clothes, open it and solve again: a free hand
    // moves out with its elbow, a hand with a task stays on it and only the elbow swings out.
    for (let pass = 0; pass < 8; pass++) {
      solveArm(arm, hand, pole, look, up);
      const fixed = grip ? grip.free !== true : p.clasp > 0.6;
      const depth = armDepth(arm, dims, fixed);
      if (depth <= 0) break;
      pole.x += sd * (0.14 + depth * 2);
      pole.z += 0.04;
      if (!fixed) {
        const r = Math.hypot(hand.x, hand.z) || 1e-6;
        const out = depth * 1.25;
        hand.x += (hand.x / r) * out;
        hand.z += (hand.z / r) * out;
        look.set(hand.x - sd * 0.2, hand.y, hand.z);
      }
    }
  }
}

/** Air that must show between an arm's skin and the clothes. */
const ARM_AIR = 0.012;
const elbow = new THREE.Vector3();
const sample = new THREE.Vector3();

/**
 * How deep a solved arm comes into the clothes, with the air it needs (metres, 0 or less when
 * clear): the worst point of its skin from under the shoulder to the wrist. A hand with a task is
 * not counted: its place is given.
 */
export function armDepth(arm: Arm, dims: Dims, held: boolean): number {
  elbow.set(0, arm.L1, 0).applyQuaternion(arm.sh.quaternion).add(arm.S);
  const bend = arm.L1 / (arm.L1 + arm.L2);
  let worst = -Infinity;
  const probe = (a: THREE.Vector3, b: THREE.Vector3, t: number, along: number): void => {
    sample.lerpVectors(a, b, t);
    const cloth = dims.radius(sample.y, sample.x, sample.z);
    if (cloth > 0)
      worst = Math.max(
        worst,
        cloth + armRadius(dims.arm, along) + ARM_AIR - Math.hypot(sample.x, sample.z),
      );
  };
  for (const t of [0.35, 0.5, 0.75, 1]) probe(arm.S, elbow, t, t * bend);
  for (const t of held ? [0.25, 0.5, 0.7] : [0.25, 0.5, 0.75, 1])
    probe(elbow, arm.hand.position, t, bend + t * (1 - bend));
  return worst;
}

/** Air between the clothes and a fruit carried against them. */
const FRUIT_AIR = 0.014;

/**
 * How far in front of a figure the centre of a fruit of radius `r` must be, at a height above her
 * feet and `side` metres off her middle, to touch her clothes without entering them, however she
 * leans and bends her knees.
 */
export function frontOf(dims: Dims, p: Pose, side: number, height: number, r: number): number {
  const waist = dims.hip - p.crouch * 0.22 * (dims.thigh + dims.shin);
  const lean = p.lean + (p.path > 0 ? dims.step.forward : 0);
  const s = Math.sin(lean);
  const c = Math.cos(lean);
  let front = 0;
  // Slices of the fruit against the front of her clothes at each height, both leaning with her.
  for (let y = dims.hip - 0.1; y <= dims.hip + 0.5; y += 0.01) {
    const cloth = dims.radius(y, side, 0.2);
    if (cloth <= Math.abs(side)) continue;
    const z = Math.sqrt(cloth * cloth - side * side);
    const up = waist + (y - dims.hip) * c - z * s - height;
    if (Math.abs(up) >= r) continue;
    front = Math.max(front, (y - dims.hip) * s + z * c + Math.sqrt(r * r - up * up));
  }
  return front > 0 ? front + FRUIT_AIR : 0;
}
