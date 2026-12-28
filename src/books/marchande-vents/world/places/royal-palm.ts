// The parts of a royal palm (Roystonea): a tall ringed grey trunk, swollen a little above its foot,
// a smooth green crownshaft, and a head of feathered fronds. Geometries are shared between the palms
// of the avenue, so that a long double row stays light to draw.

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Random } from "@shared/people/types";

/** Height of the crownshaft, and length of a frond, of a grown palm. */
export const SHAFT = 1.35;
const FROND = 3.3;

/** A turned solid from [radius, height] pairs, its points evenly spaced for an even texture. */
function turned(profile: [number, number][], sides: number, steps: number): THREE.BufferGeometry {
  const top = profile[profile.length - 1][1];
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const y = (i / steps) * top;
    const k = Math.max(
      1,
      profile.findIndex(([, h]) => h >= y),
    );
    const [r0, h0] = profile[k - 1];
    const [r1, h1] = profile[k];
    return new THREE.Vector2(r0 + ((r1 - r0) * (y - h0)) / (h1 - h0), y);
  });
  return new THREE.LatheGeometry(points, sides);
}

/** A trunk one metre high, to be stretched to the palm's height. */
export function trunkGeometry(): THREE.BufferGeometry {
  return turned(
    [
      [0.33, 0],
      [0.25, 0.025],
      [0.2, 0.08],
      [0.225, 0.28],
      [0.23, 0.45],
      [0.19, 0.72],
      [0.15, 1],
    ],
    14,
    28,
  );
}

/** The smooth green sleeve of the leaf bases, on top of the trunk. */
export function shaftGeometry(): THREE.BufferGeometry {
  return turned(
    [
      [0.155, 0],
      [0.2, 0.18],
      [0.18, 0.5],
      [0.115, 1.05],
      [0.075, SHAFT],
    ],
    12,
    14,
  );
}

/** Triangles with one colour each, built one leaflet at a time. */
function leaves(): {
  add(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, color: THREE.Color): void;
  build(): THREE.BufferGeometry;
} {
  const position: number[] = [];
  const colors: number[] = [];
  const side = new THREE.Vector3();
  const other = new THREE.Vector3();
  return {
    add(a, b, c, color) {
      // Wound so that every face looks up: the underside takes the shade.
      const up = side.subVectors(b, a).cross(other.subVectors(c, a)).y >= 0;
      for (const v of up ? [a, b, c] : [a, c, b]) {
        position.push(v.x, v.y, v.z);
        colors.push(color.r, color.g, color.b);
      }
    },
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
      return g;
    },
  };
}

/**
 * One frond along x from the origin: a rachis that rises then falls, and leaflets on both sides that
 * hang from it.
 */
function frond(
  rnd: Random,
  length: number,
  droop: number,
  young: THREE.Color,
  old: THREE.Color,
): THREE.BufferGeometry {
  const out = leaves();
  const spine = (u: number): THREE.Vector3 =>
    new THREE.Vector3(length * u, length * (0.3 * u - droop * u * u), 0);
  const stem = young.clone().offsetHSL(-0.02, 0, 0.06);
  for (let i = 0; i < 10; i++) {
    const [a, b] = [spine(i / 10), spine((i + 1) / 10)];
    const w = new THREE.Vector3(0, 0, 0.045 * (1 - i / 11));
    out.add(a.clone().sub(w), a.clone().add(w), b.clone().add(w), stem);
    out.add(a.clone().sub(w), b.clone().add(w), b.clone().sub(w), stem);
  }
  const pairs = 30;
  for (let i = 0; i < pairs; i++) {
    const u = 0.07 + (i / pairs) * 0.93;
    const base = spine(u);
    const along = spine(Math.min(1, u + 0.02))
      .sub(spine(u - 0.02))
      .normalize();
    const reach = length * 0.27 * Math.sin(Math.PI * Math.min(1, u * 0.82 + 0.12)) ** 0.7;
    for (const s of [-1, 1]) {
      const long = reach * (0.85 + rnd() * 0.3);
      const way = new THREE.Vector3(0, -0.45 - rnd() * 0.5, s)
        .addScaledVector(along, 0.55 + u * 0.7)
        .normalize();
      const mid = base.clone().addScaledVector(way, long * 0.55);
      const tip = base.clone().addScaledVector(way, long);
      tip.y -= long * 0.2;
      const half = along.clone().multiplyScalar(0.05);
      const color = old.clone().lerp(young, rnd());
      out.add(base.clone().sub(half), base.clone().add(half), mid.clone().add(half), color);
      out.add(base.clone().sub(half), mid.clone().add(half), mid.clone().sub(half), color);
      out.add(mid.clone().sub(half), mid.clone().add(half), tip, color);
    }
  }
  return out.build();
}

/** A whole head: young fronds upright, grown ones arched, the oldest hanging, and the spear. */
export function crownGeometry(rnd: Random, dead: boolean): THREE.BufferGeometry {
  const count = 14;
  const parts = Array.from({ length: count }, (_, i) => {
    const age = i / (count - 1);
    const browned = dead && i === count - 1;
    const g = frond(
      rnd,
      FROND * (0.82 + Math.sin(age * Math.PI) * 0.22 + rnd() * 0.1),
      0.32 + age * 0.34,
      new THREE.Color(browned ? "#b08a4c" : age < 0.35 ? "#84a834" : "#527c30"),
      new THREE.Color(browned ? "#8a6a3a" : age < 0.35 ? "#47782a" : "#24501f"),
    );
    g.rotateZ(1.2 - age * 1.75 + (rnd() - 0.5) * 0.2);
    // The golden angle keeps the fronds apart all round.
    g.rotateY(i * 2.4 + rnd() * 0.3);
    return g;
  });
  const spear = leaves();
  const green = new THREE.Color("#84a834");
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const b = a + Math.PI * (2 / 3);
    spear.add(
      new THREE.Vector3(Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07),
      new THREE.Vector3(Math.cos(b) * 0.07, 0, Math.sin(b) * 0.07),
      new THREE.Vector3(0.08, 1.9, 0),
      green,
    );
  }
  parts.push(spear.build());
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  return merged;
}
