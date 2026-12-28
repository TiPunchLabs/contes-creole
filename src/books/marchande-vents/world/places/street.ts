// The street beyond the far end of the covered market, to give the aisle its depth: a road, a row of
// Creole shop houses with shutters, balconies and tin roofs, a few parked cars and the green mornes
// behind. The shops bear no real trade names. Nothing here draws on the kit's random numbers.

import * as THREE from "three";
import { painted } from "@shared/people/canvases";
import { bar, box, floor, mesh, type Kit } from "../kit";

/** Where the facades stand, and where the road runs before them. */
const FRONT = -41;
const ROAD = [-39.2, -35.4] as const;

interface House {
  x: number;
  wide: number;
  floors: 1 | 2;
  wall: string;
  wood: string;
  roof: string;
  sign: string;
}

const HOUSES: readonly House[] = [
  { x: -15.2, wide: 4.6, floors: 2, wall: "#e7b7a0", wood: "#3f6f8a", roof: "#8a8f94", sign: "" },
  {
    x: -10.4,
    wide: 4.4,
    floors: 1,
    wall: "#9fc7bd",
    wood: "#7a3b33",
    roof: "#a84a38",
    sign: "PAIN",
  },
  {
    x: -5.8,
    wide: 4.4,
    floors: 2,
    wall: "#f0d58a",
    wood: "#3d7350",
    roof: "#a84a38",
    sign: "TISSUS",
  },
  {
    x: -1.3,
    wide: 4.2,
    floors: 2,
    wall: "#efe7d4",
    wood: "#2f6f7a",
    roof: "#8a8f94",
    sign: "ÉPICERIE",
  },
  {
    x: 3.3,
    wide: 4.6,
    floors: 1,
    wall: "#e99a7c",
    wood: "#31546f",
    roof: "#8a8f94",
    sign: "LIBRAIRIE",
  },
  {
    x: 8.1,
    wide: 4.6,
    floors: 2,
    wall: "#a9c2e0",
    wood: "#8a4b33",
    roof: "#a84a38",
    sign: "FLEURS",
  },
  { x: 13, wide: 4.8, floors: 2, wall: "#d9d0b4", wood: "#3d7350", roof: "#8a8f94", sign: "" },
];

/** A shop sign: dark letters on a pale board. */
function board(text: string): THREE.Texture {
  return painted(384, 80, (g, w, h) => {
    g.fillStyle = "#f6efdc";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#4a4038";
    g.lineWidth = 6;
    g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = "#35302b";
    g.font = "700 46px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 3);
  });
}

export function buildStreet(kit: Kit, group: THREE.Group): void {
  const { paint } = kit;
  const asphalt = paint("#6d6a68");
  const kerb = paint("#cfc8ba");
  const line = paint("#efece2");
  const glass = paint("#3d4a52");
  const trim = paint("#fbf7ec");
  const iron = paint("#4a4a4c");
  floor(group, kerb, -20, 20, FRONT - 2, -40, 0.004, 2);
  floor(group, asphalt, -20, 20, ROAD[0], ROAD[1], 0.012, 2);
  for (const z of ROAD) box(group, kerb, [0, 0, z], [40, 0.09, 0.18]);
  for (let x = -18; x <= 18; x += 2.4)
    box(group, line, [x, 0.014, (ROAD[0] + ROAD[1]) / 2], [1.1, 0.004, 0.12]);

  for (const { x, wide, floors, wall, wood, roof, sign } of HOUSES) {
    const tall = floors === 2 ? 5.6 : 3.4;
    const face = FRONT + 0.02;
    const shutter = paint(wood);
    box(group, paint(wall), [x, 0, FRONT - 1.5], [wide - 0.12, tall, 3]);
    box(group, trim, [x, tall - 0.14, FRONT - 1.45], [wide, 0.14, 3.1]);
    // The shop: a window, a door between two open shutters, an awning and its sign.
    box(group, glass, [x - wide * 0.2, 0.45, face], [wide * 0.34, 1.55, 0.05]);
    box(group, trim, [x - wide * 0.2, 0.45, face + 0.02], [0.07, 1.55, 0.04]);
    box(group, glass, [x + wide * 0.22, 0, face], [0.95, 2.15, 0.05]);
    for (const s of [-1, 1])
      box(group, shutter, [x + wide * 0.22 + s * 0.68, 0, face + 0.02], [0.36, 2.15, 0.07]);
    box(group, shutter, [x, 2.28, FRONT + 0.42], [wide - 0.5, 0.07, 0.9], [0.22, 0, 0]);
    if (sign)
      box(group, paint("#ffffff", { map: board(sign) }), [x, 2.55, face + 0.04], [2.1, 0.44, 0.04]);
    if (floors === 2) {
      // Upstairs: two shuttered windows behind a narrow balcony.
      for (const s of [-1, 1]) {
        const at = x + s * wide * 0.23;
        box(group, glass, [at, 3.45, face], [0.66, 1.4, 0.05]);
        for (const side of [-1, 1])
          box(group, shutter, [at + side * 0.5, 3.45, face + 0.02], [0.3, 1.4, 0.07]);
        box(group, trim, [at, 4.9, face + 0.02], [0.82, 0.1, 0.08]);
      }
      box(group, trim, [x, 3.16, FRONT + 0.34], [wide - 0.3, 0.12, 0.7]);
      box(group, iron, [x, 4.02, FRONT + 0.66], [wide - 0.3, 0.06, 0.05]);
      for (let k = -wide / 2 + 0.2; k <= wide / 2 - 0.2; k += 0.3)
        box(group, iron, [x + k, 3.28, FRONT + 0.66], [0.035, 0.76, 0.035]);
    }
    const tin = paint(roof);
    box(group, tin, [x, tall, FRONT - 0.7], [wide - 0.02, 0.1, 1.9], [0.42, 0, 0]);
    box(group, tin, [x, tall, FRONT - 2.3], [wide - 0.02, 0.1, 1.9], [-0.42, 0, 0]);
  }

  // Parked along the far kerb, and the lamps of the street.
  const wheel = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14);
  wheel.rotateX(Math.PI / 2);
  for (const [x, color] of [
    [-7.6, "#d8d6d0"],
    [5.6, "#b5473c"],
    [11.2, "#4a6f9c"],
  ] as const) {
    const body = paint(color);
    box(group, body, [x, 0.28, -38.4], [2.6, 0.55, 1.2]);
    box(group, body, [x - 0.15, 0.83, -38.4], [1.45, 0.48, 1.14]);
    box(group, glass, [x - 0.15, 0.88, -37.81], [1.25, 0.34, 0.03]);
    for (const dx of [-0.85, 0.85]) mesh(group, wheel, iron, [x + dx, 0.3, -37.85]);
  }
  for (const x of [-12.5, -3.6, 6.8]) {
    bar(group, iron, [x, 0, -39.6], [x, 4.3, -39.6], 0.06);
    box(group, iron, [x + 0.35, 4.25, -39.6], [0.8, 0.07, 0.07]);
    box(group, trim, [x + 0.7, 4.14, -39.6], [0.24, 0.12, 0.18]);
  }

  // The mornes above the roofs.
  const ball = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const [x, z, wide, high, color] of [
    [-17, -51, 16, 10, "#6f9150"],
    [3, -54, 19, 8, "#88a468"],
    [21, -50, 14, 11, "#5f8246"],
  ] as const)
    mesh(group, ball, paint(color), [x, -0.5, z]).scale.set(wide, high, 5);
}
