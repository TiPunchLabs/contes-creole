// A skirt on a seated child. The puppet's skirt only hangs, and is pushed out where a leg meets it:
// seated, that stretches it into a box. Here the cloth is bent instead, down from the waist, along
// the thighs and over the knees, keeping its length so that its pattern is not drawn out.

import * as THREE from "three";
import { clamp, lerp } from "@shared/math";
import type { Figure } from "@shared/garden/puppet";

/** Radius of the fold in the lap and of the one over the knees (metres). */
const LAP = 0.07;
const KNEE = 0.045;
/** How far the cloth stands off the axis of a thigh, over and under it. */
const OVER = 0.055;
const UNDER = 0.05;

const smooth = THREE.MathUtils.smoothstep;

/** Returns the function that lays the figure's skirt: 0 as it hangs, 1 on her lap. */
export function createLap(figure: Figure): (seated: number) => void {
  let garment: THREE.Mesh | undefined;
  figure.g.traverse((o) => {
    if (o instanceof THREE.Mesh && o.customDepthMaterial) garment = o;
  });
  if (!garment) return () => {};
  const geometry = garment.geometry;
  const position = geometry.attributes.position;
  const rest = Float32Array.from(position.array);
  const normal = geometry.attributes.normal;
  const light = Float32Array.from(normal.array);
  const room = figure.skirt.uLegRoom.value;
  let laid = 0;
  /** What the cloth was last bent by: bending it again the same way would only cost time. */
  const bentBy = [0, 0, 0, 0, 0];

  return (seated) => {
    const k = smooth(clamp(seated, 0, 1), 0, 1);
    figure.skirt.uLegRoom.value = room * (1 - k);
    if (k === 0 && laid === 0) return;
    laid = k;
    const [right, left] = figure.skirt.uHip.value;
    const [a, b] = figure.skirt.uKnee.value;
    const hip = { y: (right.y + left.y) / 2, z: (right.z + left.z) / 2 };
    const knee = { y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
    const by = [k, hip.y, hip.z, knee.y, knee.z];
    if (by.every((v, i) => Math.abs(v - bentBy[i]) < 1e-5)) return;
    by.forEach((v, i) => (bentBy[i] = v));
    const fold = (LAP * Math.PI) / 2;
    const thigh = Math.max(0.01, knee.z - hip.z - LAP - KNEE);
    const turn = (KNEE * Math.PI) / 2;
    const top = hip.y + LAP;
    for (let i = 0; i < position.count; i++) {
      const x = rest[i * 3];
      const y = rest[i * 3 + 1];
      const z = rest[i * 3 + 2];
      const s = top - y;
      if (s <= 0) continue;
      // The point of the fold line this far down the cloth, and the way its front side faces.
      let py: number;
      let pz: number;
      let tilt: number;
      if (s < fold) {
        tilt = s / LAP;
        py = top - LAP * Math.sin(tilt);
        pz = hip.z + LAP * (1 - Math.cos(tilt));
      } else if (s < fold + thigh) {
        const u = (s - fold) / thigh;
        tilt = Math.PI / 2;
        py = lerp(hip.y, knee.y, u);
        pz = hip.z + LAP + thigh * u;
      } else if (s < fold + thigh + turn) {
        tilt = Math.PI / 2 - (s - fold - thigh) / KNEE;
        py = knee.y - KNEE * (1 - Math.sin(tilt));
        pz = knee.z - KNEE * (1 - Math.cos(tilt));
      } else {
        tilt = 0;
        py = knee.y - KNEE - (s - fold - thigh - turn);
        pz = knee.z;
      }
      const deep = z - hip.z;
      const front = smooth(deep, -0.04, 0.04);
      const across = lerp(Math.max(deep, -UNDER), OVER + Math.max(deep, 0) * 0.25, front);
      const bent = smooth(s, 0, fold);
      const off = lerp(deep, across, bent);
      position.setXYZ(
        i,
        x * lerp(1, 0.9, k * bent),
        lerp(y, py + Math.sin(tilt) * off, k),
        lerp(z, pz + Math.cos(tilt) * off, k),
      );
    }
    position.needsUpdate = true;
    if (k > 0) geometry.computeVertexNormals();
    else {
      normal.array.set(light);
      normal.needsUpdate = true;
    }
  };
}
