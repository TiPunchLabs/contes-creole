import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { createSkirt } from "@shared/garden/paint";
import { route, type Route } from "./pages";
import {
  applyPose,
  CHILD_STEP,
  ELDER_STEP,
  frontOf,
  restPose,
  type Dims,
  type Figure,
} from "@shared/garden/puppet";

/** Legs, hips and head without a mesh: all the walk needs. */
function createStickFigure(dims: Dims, hipsAt: number): Figure {
  const group = (parent?: THREE.Object3D): THREE.Group => {
    const g = new THREE.Group();
    parent?.add(g);
    return g;
  };
  const g = group();
  const pose = group(g);
  pose.position.y = dims.pivot;
  const inner = group(pose);
  inner.position.y = -dims.pivot;
  const body = group(inner);
  const legs = [-1, 1].map((sx) => {
    const socket = group(inner);
    socket.position.set(sx * 0.06, hipsAt, 0);
    const [hip, knee, ankle] = [new THREE.Bone(), new THREE.Bone(), new THREE.Bone()];
    socket.add(hip.add(knee.add(ankle)));
    knee.position.y = -dims.thigh;
    ankle.position.y = -dims.shin;
    return { hip, knee, ankle, sx, prevC: 0 };
  });
  return { g, pose, inner, body, head: group(body), legs, arms: [], skirt: createSkirt(0) };
}

const measures = {
  restHand: [0.2, 0.7, 0],
  clasp: [0, 0.8, 0.2],
  swing: 0.1,
  arm: [0.03, 0.02],
  radius: () => 0,
} as const;
const WALKERS: Record<string, [Dims, number]> = {
  child: [
    {
      ...measures,
      thigh: 0.245,
      shin: 0.222,
      pivot: 0.62,
      hip: 0.52,
      stride: 0.37,
      step: CHILD_STEP,
    },
    0.52,
  ],
  elder: [
    {
      ...measures,
      thigh: 0.36,
      shin: 0.335,
      pivot: 0.88,
      hip: 0.75,
      stride: 0.52,
      step: ELDER_STEP,
    },
    0.75,
  ],
};

/** Every instant of a walk along a route: feet and hips in the world. */
function walkAlong(
  trail: Route,
  [dims, hipsAt]: [Dims, number],
): { feet: THREE.Vector3[]; knees: number[]; behind: number[]; hips: number }[] {
  const figure = createStickFigure(dims, hipsAt);
  const frames = 400;
  return Array.from({ length: frames + 1 }, (_, i) => {
    const walked = (trail.length * i) / frames;
    const p = { ...restPose(), ...trail.at(walked), walked, path: trail.length, trail, pace: 0.7 };
    applyPose(figure, dims, p, 0);
    figure.g.updateMatrixWorld(true);
    return {
      feet: figure.legs.map((leg) => leg.ankle.getWorldPosition(new THREE.Vector3())),
      knees: figure.legs.map((leg) => leg.knee.rotation.x),
      behind: figure.legs.map(
        (leg) => -figure.g.worldToLocal(leg.ankle.getWorldPosition(new THREE.Vector3())).z,
      ),
      hips: figure.inner.position.y,
    };
  });
}

describe("the walk", () => {
  const bent = route([
    [0, 0],
    [1.5, 0.2],
    [2.4, 1.4],
  ]);

  it("turns through the corners of a route without a jump of heading or place", () => {
    for (let d = 0.005; d <= bent.length; d += 0.005) {
      const a = bent.at(d - 0.005);
      const b = bent.at(d);
      expect(Math.abs(b.yaw - a.yaw), `heading at ${d}`).toBeLessThan(0.02);
      expect(Math.hypot(b.x - a.x, b.z - a.z), `place at ${d}`).toBeLessThan(0.0051);
    }
  });

  it.each(Object.keys(WALKERS))(
    "keeps the %s's lower foot where it landed, round a bend too",
    (who) => {
      const frames = walkAlong(bent, WALKERS[who]);
      const floor = Math.min(...frames.flatMap((f) => f.feet.map((foot) => foot.y)));
      let planted = 0;
      for (let i = 1; i < frames.length; i++)
        frames[i].feet.forEach((foot, k) => {
          const was = frames[i - 1].feet[k];
          if (foot.y > floor + 5e-4 || was.y > floor + 5e-4) return;
          planted++;
          expect(Math.hypot(foot.x - was.x, foot.z - was.z), `frame ${i}`).toBeLessThan(5e-4);
        });
      expect(planted).toBeGreaterThan(frames.length / 3);
    },
  );

  it.each(Object.keys(WALKERS))("carries the %s's hips without a jolt", (who) => {
    const hips = walkAlong(bent, WALKERS[who]).map((f) => f.hips);
    for (let i = 2; i < hips.length; i++)
      expect(Math.abs(hips[i] - 2 * hips[i - 1] + hips[i - 2]), `frame ${i}`).toBeLessThan(0.003);
  });

  it.each(Object.keys(WALKERS))("walks the %s upright: she pushes from a straight leg", (who) => {
    const [dims] = WALKERS[who];
    const leg = dims.thigh + dims.shin;
    const frames = walkAlong(bent, WALKERS[who]);
    // In the middle of the walk, a leg well behind her is close to straight before it folds.
    const pushing = frames
      .slice(100, 300)
      .flatMap((f) => f.knees.filter((_, k) => f.behind[k] > leg * 0.2));
    expect(Math.min(...pushing)).toBeLessThan(0.35);
    // The body rises and falls by a small share of the leg: more reads as a crouch or a bounce.
    const hips = frames.map((f) => f.hips);
    expect(Math.max(...hips) - Math.min(...hips)).toBeLessThan(leg * 0.07);
  });
});

describe("a carried fruit", () => {
  /** A plain dress: a cone, wider towards its hem. */
  const cone = (y: number): number => (y > 0.45 && y < 0.93 ? 0.08 + (0.93 - y) * 0.36 : 0);
  const dims: Dims = { ...WALKERS.child[0], radius: cone };
  const R = 0.105;

  it.each([
    [0, 0],
    [0.5, 0.38],
  ])("touches the dress without entering it, leaning %f and crouching %f", (lean, crouch) => {
    const height = 0.67;
    const p = { ...restPose(), lean, crouch };
    const figure = createStickFigure(dims, dims.hip);
    applyPose(figure, dims, p, 0);
    figure.g.updateMatrixWorld(true);
    const centre = new THREE.Vector3(0, height, frontOf(dims, p, 0, height, R));
    let nearest = Infinity;
    for (let y = 0.46; y < 0.93; y += 0.005)
      nearest = Math.min(
        nearest,
        figure.body.localToWorld(new THREE.Vector3(0, y, cone(y))).distanceTo(centre),
      );
    expect(nearest).toBeGreaterThan(R);
    expect(nearest).toBeLessThan(R + 0.04);
  });
});
