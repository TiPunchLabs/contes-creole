import * as THREE from "three";
import type { Arm } from "@shared/mila/figure";

/** Radius of an arm along it (0 shoulder … 1 wrist), eased between evenly spread measures. */
export function armRadius(radii: readonly number[], t: number): number {
  const f = THREE.MathUtils.clamp(t, 0, 1) * (radii.length - 1);
  const i = Math.min(radii.length - 2, Math.floor(f));
  const u = f - i;
  return THREE.MathUtils.lerp(radii[i], radii[i + 1], u * u * (3 - 2 * u));
}

/**
 * Gives an arm one continuous skin on the bones it has: round at the shoulder, bending over a real
 * elbow's length, closed at the wrist. No ball at any joint.
 */
export function skinArm(arm: Arm, radii: readonly number[]): void {
  const mesh = arm.sh.parent;
  if (!(mesh instanceof THREE.SkinnedMesh)) throw new Error("mila-calebassier: an arm has no skin");
  const total = arm.L1 + arm.L2;
  const bend = 0.26 * Math.min(arm.L1, arm.L2);
  const first = radii[0];
  const last = radii[radii.length - 1];
  const around = 25;
  const heights = [
    ...Array.from({ length: 9 }, (_, i) => -first * Math.cos((Math.PI / 2) * (i / 9)) * 0.99999),
    ...Array.from({ length: 49 }, (_, i) => (total * i) / 48),
    ...Array.from(
      { length: 7 },
      (_, i) => total + last * Math.sin((Math.PI / 2) * ((i + 1) / 7)) * 0.99999,
    ),
  ];
  const rings = heights.map((d) => {
    const past = d < 0 ? -d / first : d > total ? (d - total) / last : 0;
    const r = armRadius(radii, d / total) * Math.sqrt(1 - past * past);
    return Array.from({ length: around }, (_, j) => {
      const angle = -(j / (around - 1)) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(angle) * r, d, Math.sin(angle) * r);
    });
  });
  const g = ringSurface(rings);
  const bones: number[] = [];
  const weights: number[] = [];
  for (const d of heights) {
    const k = THREE.MathUtils.smoothstep(d, arm.L1 - bend, arm.L1 + bend);
    for (let j = 0; j < around; j++) {
      bones.push(0, 1, 0, 0);
      weights.push(1 - k, k, 0, 0);
    }
  }
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(bones, 4));
  g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
  mesh.geometry.dispose();
  mesh.geometry = g;
}

/** A surface through rings of points, each going once round (its first and last points are one). */
export function ringSurface(rings: readonly THREE.Vector3[][]): THREE.BufferGeometry {
  const across = rings[0].length;
  const index: number[] = [];
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < across - 1; j++) {
      const a = i * across + j;
      const b = a + across;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry().setFromPoints(rings.flat());
  g.setIndex(index);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  for (let a = 0; a < n.count; a += across) {
    const b = a + across - 1;
    v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/** A shoe's measures from the ankle: its sole, and how high it comes round the heel and the instep. */
export interface Last {
  back: number;
  front: number;
  /** Half width at the ball of the foot. */
  half: number;
  /** Underside of the sole and its thickness. */
  ground: number;
  sole: number;
  heel: number;
  instep: number;
}

/** Half width of a foot along its length (0 heel … 1 toes), as a share of its widest. */
function footWidth(u: number): number {
  const heel = 0.72 * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, u / 0.16)) ** 2));
  const ball = 0.28 * THREE.MathUtils.smoothstep(u, 0.3, 0.68);
  const toes = Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.7) / 0.3) ** 2));
  return (heel + ball) * toes;
}

/** Along a foot, denser at both ends where it rounds. */
const LENGTHS = Array.from({ length: 29 }, (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / 28));

/** The upper of a low closed shoe, in one piece: round heel, instep, tapering toes. */
export function shoeUpper(last: Last): THREE.BufferGeometry {
  const base = last.ground + last.sole * 0.8;
  const rings = LENGTHS.map((u) => {
    const z = -last.back + (last.back + last.front) * u;
    const wide = last.half * 0.95 * footWidth(u);
    const over = THREE.MathUtils.smoothstep(u, 0.34, 0.95);
    const high = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(last.heel, last.instep, THREE.MathUtils.smoothstep(u, 0.1, 0.4)),
      last.instep * 0.42,
      over,
    );
    const end = Math.min(1, footWidth(u) / 0.6) ** 0.6;
    return Array.from({ length: 25 }, (_, j) => {
      const angle = (j / 24) * Math.PI * 2;
      const up = Math.sin(angle);
      return new THREE.Vector3(
        Math.cos(angle) * wide,
        base + (up > 0 ? up ** 0.8 * high * end : 0),
        z,
      );
    });
  });
  return ringSurface(rings);
}

/** A flat sole that follows the outline of the foot. */
export function shoeSole(last: Last): THREE.BufferGeometry {
  const top = last.ground + last.sole;
  // Its edge, then the middle of each face drawn in to close it.
  const levels = [
    [0.001, last.ground],
    [0.96, last.ground],
    [1, last.ground + last.sole * 0.35],
    [1, last.ground + last.sole * 0.8],
    [0.96, top],
    [0.001, top],
  ];
  const middle = (last.front - last.back) / 2;
  const reach = (last.front + last.back) / 2;
  const outline = [
    ...LENGTHS.map((u) => [last.half * footWidth(u), -reach + 2 * reach * u]),
    ...LENGTHS.slice(0, -1)
      .reverse()
      .map((u) => [-last.half * footWidth(u), -reach + 2 * reach * u]),
  ].reverse();
  return ringSurface(
    levels.map(([k, y]) => outline.map(([x, z]) => new THREE.Vector3(x * k, y, middle + z * k))),
  );
}
