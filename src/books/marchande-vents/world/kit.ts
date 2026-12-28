import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { washed, type Wash, type WashedOptions } from "@shared/garden/paint";
import { blots, painted, type Draw } from "@shared/people/canvases";
import type { Random } from "@shared/people/types";

export type P3 = [number, number, number];

/** What every place is built with. */
export interface Kit {
  wash: Wash;
  ramp: THREE.Texture;
  rnd: Random;
  /** A painted material, one per look. */
  paint(color: string, options?: WashedOptions): THREE.MeshToonMaterial;
  /** Whether a material is one of `paint`'s: plain washes, which may be drawn in batches. */
  painted(material: THREE.Material): boolean;
  /** A colour canvas with soft blots, repeated over a surface. */
  sheet(ground: string, tones: readonly string[], draw?: Draw, size?: number): THREE.Texture;
}

export function createKit(wash: Wash, ramp: THREE.Texture, rnd: Random): Kit {
  const cache = new Map<string, THREE.MeshToonMaterial>();
  const own = new Set<THREE.Material>();
  return {
    painted: (material) => own.has(material),
    wash,
    ramp,
    rnd,
    paint(color, options = {}) {
      const key = `${color}|${options.map?.uuid ?? ""}|${options.side ?? ""}|${options.vertexColors ?? ""}`;
      let material = cache.get(key);
      if (!material) {
        material = washed(wash, ramp, { color, gran: 0.3, scale: 3, ...options });
        cache.set(key, material);
        own.add(material);
      }
      return material;
    },
    sheet(ground, tones, draw, size = 256) {
      const out = painted(
        size,
        size,
        (g, w, h) => {
          g.fillStyle = ground;
          g.fillRect(0, 0, w, h);
          blots(g, w, h, rnd, tones, 70, w / 10, 0.35);
          draw?.(g, w, h);
        },
        true,
      );
      // Mirrored, the blots meet at every edge: no seam across sand or paving.
      out.wrapS = out.wrapT = THREE.MirroredRepeatWrapping;
      return out;
    },
  };
}

/** A mesh placed, turned and added to `parent`. */
export function mesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  at: P3 = [0, 0, 0],
  turn: P3 = [0, 0, 0],
): THREE.Mesh {
  const out = new THREE.Mesh(geometry, material);
  out.position.set(...at);
  out.rotation.set(...turn);
  parent.add(out);
  return out;
}

/** A box standing on `at` (the middle of its foot). */
export function box(
  parent: THREE.Object3D,
  material: THREE.Material,
  at: P3,
  size: P3,
  turn: P3 = [0, 0, 0],
): THREE.Mesh {
  const g = new THREE.BoxGeometry(...size);
  // Textures keep their size in metres whatever the box: one repeat a metre on every face.
  const [w, h, d] = size;
  const faces = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = faces[Math.floor(i / 4)];
    uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  }
  g.translate(0, size[1] / 2, 0);
  return mesh(parent, g, material, at, turn);
}

/** A cylinder between two points. */
export function bar(
  parent: THREE.Object3D,
  material: THREE.Material,
  a: P3,
  b: P3,
  low: number,
  high = low,
  sides = 10,
): THREE.Mesh {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const g = new THREE.CylinderGeometry(high, low, from.distanceTo(to), sides);
  const out = mesh(parent, g, material);
  out.position.copy(from).add(to).multiplyScalar(0.5);
  out.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
  return out;
}

/** A flat ground plane facing up, its texture repeated every `tile` metres. */
export function floor(
  parent: THREE.Object3D,
  material: THREE.MeshToonMaterial,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y = 0,
  tile = 2,
): THREE.Mesh {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  const out = mesh(parent, g, material);
  out.receiveShadow = true;
  return out;
}

/** A lumpy solid: a sphere (or what is given) whose surface is pushed in and out. */
export function lump(radius: number, rnd: Random, rough = 0.18, detail = 2): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(radius, detail);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const seed = rnd() * 100;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n =
      Math.sin(v.x * 9.1 + seed) * Math.sin(v.y * 7.7 + seed * 2) * Math.sin(v.z * 8.3 + seed * 3);
    v.multiplyScalar(1 + rough * n * 2);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** One geometry instanced at many places: `place` sets the matrix and, if it likes, the colour. */
export function scatter(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  count: number,
  place: (i: number, dummy: THREE.Object3D, color: THREE.Color) => void,
): THREE.InstancedMesh {
  const out = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    dummy.position.set(0, 0, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    color.set("#ffffff");
    place(i, dummy, color);
    dummy.updateMatrix();
    out.setMatrixAt(i, dummy.matrix);
    out.setColorAt(i, color);
  }
  parent.add(out);
  return out;
}

/** A long leaf: a pointed blade arched along x from the origin. */
export function blade(
  length: number,
  width: number,
  droop: number,
  segments = 10,
): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(length, width, segments, 2);
  g.translate(length / 2, 0, 0);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / length;
    const narrow = Math.sin(Math.min(1, u * 0.9 + 0.08) * Math.PI) ** 0.8;
    p.setZ(i, p.getZ(i) * narrow);
    p.setY(i, Math.sin(u * 2.2) * length * 0.22 - u * u * droop - Math.abs(p.getZ(i)) * 0.35);
  }
  g.computeVertexNormals();
  return g;
}

/** A rosette of blades: a shrub's or a palm's crown. */
export function rosette(
  count: number,
  length: number,
  width: number,
  droop: number,
  rnd: Random,
  segments?: number,
): THREE.BufferGeometry {
  const parts = Array.from({ length: count }, (_, i) => {
    const long = length * (0.8 + rnd() * 0.35);
    const g = blade(long, width, droop * (0.7 + rnd() * 0.6), segments);
    g.rotateZ((rnd() - 0.35) * 0.9);
    g.rotateY((i / count) * Math.PI * 2 + rnd() * 0.5);
    return g;
  });
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  return merged;
}
