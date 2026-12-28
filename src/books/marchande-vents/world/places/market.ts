// The covered market of Basse-Terre, after the owner's photograph (kit, raccords/marche.webp): the
// belfry at the end of the open aisle, two separate roofs, slanted white poles with a green foot, the
// gutter and the yellow kerb, and under the right roof the tiled concrete stalls with red niches.
// The aisle runs towards -z.

import * as THREE from "three";
import { painted } from "@shared/people/canvases";
import { bar, box, floor, mesh, rosette, scatter, type Kit, type P3 } from "../kit";
import { buildCrafts, CRAFT_STALLS } from "./crafts";
import { buildStreet } from "./street";
import type { Place } from "./types";

/** The height of a stall's top and the middle of the seller's. */
export const STALL = { top: 0.74, x: 3.05, z: 0, long: 1.9, deep: 0.82 } as const;
/** Where the mother weighs her pumpkin. */
export const MOTHER_AT: P3 = [2.9, 0, -2.35];

/** The one hour of the tale's three market pages. */
const HOUR = { hours: 9, minutes: 20 } as const;

function clockFace(): THREE.Texture {
  return painted(256, 256, (g, w) => {
    const c = w / 2;
    g.fillStyle = "#f7f1e0";
    g.beginPath();
    g.arc(c, c, c - 4, 0, 7);
    g.fill();
    g.strokeStyle = "#4a463f";
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = "#2b2926";
    g.font = "600 26px serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * Math.PI * 2;
      g.fillText(String(n), c + Math.sin(a) * 96, c - Math.cos(a) * 96);
    }
    const hand = (turn: number, length: number, width: number): void => {
      const a = turn * Math.PI * 2;
      g.lineWidth = width;
      g.strokeStyle = "#2b2926";
      g.beginPath();
      g.moveTo(c, c);
      g.lineTo(c + Math.sin(a) * length, c - Math.cos(a) * length);
      g.stroke();
    };
    hand((HOUR.hours + HOUR.minutes / 60) / 12, 56, 10);
    hand(HOUR.minutes / 60, 82, 6);
  });
}

export function createMarket(kit: Kit): Place {
  const group = new THREE.Group();
  const { paint, sheet, rnd } = kit;
  const tiles = (ground: string, joint: string, n: number): THREE.Texture =>
    sheet(ground, ["#ffffff", "#8a7a6a", "#c9a48a"], (g, w) => {
      g.strokeStyle = joint;
      g.lineWidth = 2;
      for (let i = 0; i <= n; i++) {
        const at = (i / n) * w;
        g.beginPath();
        g.moveTo(at, 0);
        g.lineTo(at, w);
        g.moveTo(0, at);
        g.lineTo(w, at);
        g.stroke();
      }
    });
  const paving = paint("#c9b8ae", { map: tiles("#efe4dc", "#a8958a", 6) });
  floor(group, paving, -11, 11, -40, 14, 0, 1.6);
  const yellow = paint("#e8c23e");
  const iron = paint("#55524e");
  for (const s of [-1, 1]) {
    box(group, yellow, [s * 1.9, 0, -14], [0.14, 0.012, 44]);
    box(group, iron, [s * 2.07, 0, -14], [0.16, 0.008, 44]);
    scatter(group, new THREE.BoxGeometry(0.13, 0.006, 0.035), paint("#8d8880"), 260, (i, d) => {
      d.position.set(s * 2.07, 0.012, 7.5 - i * 0.16);
    });
  }

  // Slanted poles: a green foot under a white shaft, leaning with the roof they carry.
  const white = paint("#f1efe6");
  const green = paint("#7ab83f");
  for (let z = 4; z >= -28; z -= 4) {
    for (const s of [-1, 1]) {
      // No pole in front of or behind the seller's stall: the child and the five bags stay clear.
      if (s > 0 && z > -5 && z <= 4) continue;
      const foot: P3 = [s * 2.35, 0, z - 1.2];
      const mid: P3 = [s * 2.12, 1.15, z - 1.2];
      const top: P3 = [s * 1.55, 4.3, z - 1.2];
      bar(group, green, foot, mid, 0.1, 0.095);
      bar(group, white, mid, top, 0.092, 0.075);
      bar(group, white, [s * 5.6, 0, z - 1.2], [s * 5.6, 3.9, z - 1.2], 0.07);
    }
  }
  // Two roofs apart: red-brown timbers under a dark deck, higher over the aisle.
  const timber = paint("#9a4a36");
  const deck = paint("#4c3a36", { side: THREE.DoubleSide });
  const edge = paint("#b4553c");
  for (const s of [-1, 1]) {
    // High over the aisle, down to the top of the wall behind.
    const slope = -s * 0.1;
    mesh(group, new THREE.BoxGeometry(8.2, 0.1, 36), deck, [s * 5.4, 4.14, -13], [0, 0, slope]);
    mesh(group, new THREE.BoxGeometry(0.14, 0.34, 36), edge, [s * 1.32, 4.55, -13]);
    for (let z = 4.6; z >= -30; z -= 1.6)
      mesh(group, new THREE.BoxGeometry(8.2, 0.16, 0.12), timber, [s * 5.4, 4.0, z], [0, 0, slope]);
    // The back of the hall: shops with green shutters in the shade.
    box(group, paint("#56655a"), [s * 9.4, 0, -13], [0.2, 3.7, 36]);
    for (let z = 3; z >= -28; z -= 3.2) {
      box(group, paint("#3f7a52"), [s * 9.25, 0.1, z], [0.1, 2.2, 2.2]);
      box(group, paint("#e9e2cf"), [s * 9.18, 2.45, z], [0.06, 0.45, 2.3]);
    }
  }

  // Pale tiled concrete: an even ground and a grid that reads.
  const slabs = sheet("#f4f1ea", ["#ffffff", "#e4ddd0"], (g, w) => {
    g.strokeStyle = "#a9a296";
    g.lineWidth = 3;
    for (let i = 0; i <= 6; i++) {
      const at = (i / 6) * w;
      g.beginPath();
      g.moveTo(at, 0);
      g.lineTo(at, w);
      g.moveTo(0, at);
      g.lineTo(w, at);
      g.stroke();
    }
  });
  const tile = paint("#e6e1d6", { map: slabs, gran: 0.08 });
  const red = paint("#b9473e");
  const crate = paint("#e8e4da");
  const blue = paint("#3f5f9a");
  const wicker = paint("#b98a4e");
  /** A stall: a tiled top on two tiled ends, a red niche under it, crates in the niche. */
  const stall = (x: number, z: number, crates: boolean): void => {
    const { long, deep, top } = STALL;
    box(group, tile, [x, top - 0.1, z], [long, 0.1, deep]);
    box(group, tile, [x, 0, z], [long - 0.08, 0.09, deep - 0.1]);
    for (const s of [-1, 0.12, 1])
      box(group, tile, [x + (s * (long - 0.28)) / 2, 0.09, z], [0.14, top - 0.19, deep - 0.12]);
    box(group, red, [x, 0.09, z - 0.12], [long - 0.3, top - 0.19, 0.06]);
    if (!crates) return;
    [crate, blue, wicker].forEach((m, i) =>
      box(group, m, [x - 0.55 + i * 0.52, 0.09, z + 0.14], [0.36, 0.22 + 0.04 * i, 0.3]),
    );
  };
  stall(STALL.x, STALL.z, true);
  // The seller's stool.
  box(group, wicker, [3.3, 0.36, -0.84], [0.36, 0.06, 0.28]);
  for (const [x, z] of [
    [-0.15, -0.13],
    [0.15, -0.13],
    [-0.15, 0.13],
    [0.15, 0.13],
  ])
    bar(group, iron, [3.3 + x, 0, -0.84 + z * 0.8], [3.3 + x, 0.38, -0.84 + z * 0.8], 0.02);
  // Its high back, and her madras shawl left over it: they show above the stall.
  for (const x of [-0.15, 0.15])
    bar(group, iron, [3.3 + x, 0.38, -0.94], [3.3 + x, 1.3, -0.98], 0.02);
  bar(group, iron, [3.15, 1.3, -0.98], [3.45, 1.3, -0.98], 0.02);
  const shawl = paint("#d8702c");
  box(group, shawl, [3.3, 0.98, -0.95], [0.36, 0.36, 0.03]);
  box(group, paint("#7a2d52"), [3.3, 1.08, -0.93], [0.37, 0.05, 0.02]);
  // As in the real market, the stalls stand in straight rows, side by side across the hall.
  for (let i = 1; i <= 7; i++) {
    stall(STALL.x, -3.2 * i, i < 4);
    stall(-4, -3.2 * i, i < 3);
    stall(6.2, -3.2 * i, false);
  }

  // Fruit and vegetables heaped on the stalls behind.
  const ball = new THREE.SphereGeometry(1, 12, 9);
  const heap = paint("#ffffff");
  const colors = ["#e0562f", "#e99a2a", "#6fa03a", "#f0c93c", "#8c3f5c", "#4f7a2e"];
  scatter(group, ball, heap, 620, (i, d, color) => {
    const k = Math.floor(i / 44);
    const left = k >= 7;
    const n = left ? k - 6 : k + 1;
    const x = (left ? -4 : STALL.x) + (rnd() - 0.5) * 1.5;
    const z = -3.2 * n + (rnd() - 0.5) * 0.55;
    const r = 0.05 + rnd() * 0.05;
    d.position.set(x, STALL.top + r * 0.8 + (i % 5 === 0 ? 0.08 : 0), z);
    d.scale.setScalar(r);
    color.set(colors[(k + (i % 3 === 0 ? 1 : 0)) % colors.length]);
  });

  // The belfry at the end of the axis, in the open sky between the two roofs.
  const belfry = new THREE.Group();
  belfry.position.set(0, 0, -22);
  group.add(belfry);
  const stone = paint("#d6c9ae", { map: sheet("#e8dfc8", ["#c4b99c", "#fff6df"]) });
  const cream = paint("#efe6cc");
  const dark = paint("#6b5f4a");
  box(belfry, cream, [0, 0, 0], [2.5, 2.7, 2.2]);
  for (const x of [-0.62, 0.62]) {
    box(belfry, dark, [x, 0.05, 1.11], [0.78, 1.75, 0.04]);
    mesh(belfry, new THREE.CircleGeometry(0.39, 24, 0, Math.PI), dark, [x, 1.8, 1.132]);
    for (let i = 0; i < 4; i++) {
      box(belfry, cream, [x - 0.27 + i * 0.18, 0.1, 1.14], [0.035, 1.85, 0.02]);
      box(belfry, cream, [x, 0.35 + i * 0.42, 1.145], [0.72, 0.035, 0.02]);
    }
  }
  box(belfry, stone, [0, 2.7, 0], [3.4, 0.22, 3]);
  for (let i = 0; i <= 12; i++)
    box(belfry, cream, [-1.62 + i * 0.27, 2.92, 1.42], [0.07, 0.62, 0.07]);
  box(belfry, stone, [0, 3.54, 1.42], [3.4, 0.14, 0.14]);
  box(belfry, stone, [0, 2.92, 0], [1.9, 4.2, 1.7]);
  for (const x of [-0.86, 0.86]) box(belfry, cream, [x, 2.92, 0.86], [0.2, 4.2, 0.08]);
  mesh(belfry, new THREE.CircleGeometry(0.34, 24, 0, Math.PI), dark, [0, 4.35, 0.87]);
  mesh(
    belfry,
    new THREE.CircleGeometry(0.64, 40),
    paint("#ffffff", { map: clockFace() }),
    [0, 5.85, 0.9],
  );
  mesh(belfry, new THREE.TorusGeometry(0.66, 0.06, 10, 40), stone, [0, 5.85, 0.9]);
  box(belfry, stone, [0, 7.12, 0], [2.2, 0.24, 2]);
  box(belfry, stone, [0, 7.36, 0], [1.5, 0.45, 1.35]);
  box(belfry, stone, [0, 7.81, 0], [0.8, 0.35, 0.75]);

  // The little tree in its yellow planter, in the aisle.
  const planter = paint("#e8c23e");
  box(group, planter, [-0.55, 0, -11], [1.1, 0.14, 1.1]);
  box(group, paint("#6b4a34"), [-0.55, 0.14, -11], [0.94, 0.02, 0.94]);
  // A young palm, as in front of the clock.
  bar(group, paint("#8a7a5c"), [-0.55, 0.1, -11], [-0.42, 3.1, -11], 0.09, 0.055);
  bar(group, paint("#6f8f3a"), [-0.42, 3.1, -11], [-0.4, 3.6, -11], 0.065, 0.045);
  const leaf = paint("#5f9a3a", { side: THREE.DoubleSide });
  for (const [y, long, droop] of [
    [3.55, 1.5, 0.75],
    [3.7, 1.15, 0.25],
  ])
    mesh(group, rosette(11, long, 0.22, droop, rnd), leaf, [-0.4, y, -11]);

  // Hanging lamps under the right roof.
  const shade = paint("#d9d2c0");
  for (let z = -1; z >= -20; z -= 4) {
    bar(group, iron, [3.2, 4.2, z], [3.2, 3.35, z], 0.008);
    mesh(group, new THREE.ConeGeometry(0.22, 0.18, 20, 1, true), shade, [3.2, 3.28, z]);
  }

  // The craft sellers: a few more stalls of their own, and their wares.
  for (const { x, z, own } of CRAFT_STALLS) if (own) stall(x, z, false);
  const crafts = buildCrafts(kit, group, STALL.top);

  buildStreet(kit, group);

  return { group, update: (_fx, _clock, time) => crafts.update(time) };
}
