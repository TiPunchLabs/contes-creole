// Head shapes and hair of the painted people, shared by the tales that draw them.

import * as THREE from "three";
import { NINON_SHAPE, type HairCut, type HeadShape } from "@shared/garden/adult-head";
import { washed, type Wash } from "@shared/garden/paint";
import { painted } from "./canvases";
import type { Random } from "./types";

const { smoothstep } = THREE.MathUtils;

/** Hair starting at the forehead and stopping at the ears and the nape. */
export const crop =
  (thick: number, crown = thick): HairCut["full"] =>
  (v) =>
    thick + (crown - thick) * smoothstep(v.y, 0.1, 0.8);

/** A child's head over the common face. */
export const child = (over: Partial<HeadShape>): HeadShape => ({
  ...NINON_SHAPE,
  // A child's face: a high forehead over low wide eyes, round cheeks, a short nose, a small chin.
  skull: { wide: 0.081, tall: 0.103, front: 0.084, back: 0.098 },
  jaw: 0.14,
  corner: 0.0012,
  chin: 0.0068,
  brow: 0.001,
  cheek: 0.0072,
  hollow: 0,
  nose: { bridge: 0.0052, tip: 0.0142, wide: 0.115, wing: 0.0062 },
  lips: 0.0052,
  plan: { eyes: -0.05, brows: 0.17, nose: -0.43, mouth: -0.63, apart: 0.43 },
  fold: 0,
  foldShade: 0,
  eyes: 1.5,
  mouth: 0.92,
  earrings: false,
  detail: 0.42,
  ...over,
});

/** A grown-up's head over the common face. */
export const adult = (over: Partial<HeadShape>): HeadShape => ({
  ...NINON_SHAPE,
  detail: 0.5,
  earrings: false,
  ...over,
});

/** A hair material whose curls are painted by `draw`. */
export function curls(
  wash: Wash,
  ramp: THREE.Texture,
  draw: (g: CanvasRenderingContext2D, size: number) => void,
): THREE.Material {
  const map = painted(256, 256, (g, w) => draw(g, w), true);
  map.repeat.set(5, 3);
  return washed(wash, ramp, { map, gran: 0.25, pool: 0.15, scale: 9, rim: 0.5 });
}

/** Black coiled hair. */
export function darkCurls(wash: Wash, ramp: THREE.Texture, rnd: Random): THREE.Material {
  return curls(wash, ramp, (g, size) => {
    g.fillStyle = "#1d1614";
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 900; i++) {
      g.strokeStyle = ["#3a2c27", "#0f0b0a", "#4a3831"][i % 3];
      g.globalAlpha = 0.5;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(rnd() * size, rnd() * size, 3 + rnd() * 5, rnd() * 6, rnd() * 6 + 3);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}
