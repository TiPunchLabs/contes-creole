// Rock worn smooth by the sea: a rounded mass with gentle swellings, its colours in soft bands, dark
// where the water wets it.

import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { clamp } from "@shared/math";
import type { Random } from "@shared/people/types";

const WET = new THREE.Color("#6e6656");
const STONE = new THREE.Color("#a6987a");
const PALE = new THREE.Color("#c3b596");

/** A mass of radius one; `taper` narrows it towards its head. */
export function weathered(rnd: Random, rough: number, taper: number): THREE.BufferGeometry {
  const ball = new THREE.IcosahedronGeometry(1, 5);
  // Welded, so that the normals run smoothly from face to face.
  ball.deleteAttribute("normal");
  ball.deleteAttribute("uv");
  const g = mergeVertices(ball);
  ball.dispose();
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  const color = new THREE.Color();
  const seed = rnd() * 100;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const swell =
      Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 2.7 + seed * 2) * Math.sin(v.z * 2.9 + seed * 3) +
      0.4 * Math.sin(v.x * 6.3 + v.y * 5.1 + v.z * 5.7 + seed);
    v.multiplyScalar(1 + rough * swell);
    const narrow = 1 - taper * clamp((v.y + 0.4) / 1.4, 0, 1);
    p.setXYZ(i, v.x * narrow, v.y, v.z * narrow);
    color.copy(STONE).lerp(PALE, 0.5 + 0.5 * Math.sin(v.y * 7 + swell * 3 + seed));
    color.lerp(WET, clamp((-v.y - 0.02) * 4, 0, 1));
    colors.set([color.r, color.g, color.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
