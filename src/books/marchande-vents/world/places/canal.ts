// The stone stairs of Petit-Canal, after the commune's photographs: a wide lower flight, a narrower
// upper one between low walls, and at the foot on the right a pillar of old stone with the small
// plaque « CONGOS ». Daylight, stillness, no reconstitution.

import * as THREE from "three";
import { painted } from "@shared/people/canvases";
import { bar, box, floor, lump, mesh, rosette, scatter, type Kit, type P3 } from "../kit";
import { furnishCanal } from "./canal-site";
import { bushes, puffSprite, puffTexture } from "./land";
import type { Place } from "./types";

const PILLAR = { x: 2.1, z: 0, wide: 0.9, deep: 0.62, tall: 2.05 } as const;
/** Centred on the face of the pillar, where the child can read it. */
export const PLAQUE: P3 = [PILLAR.x, 1.22, 0.33];

function plaque(): THREE.Texture {
  return painted(512, 200, (g, w, h) => {
    g.fillStyle = "#e9e7de";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#7c7a72";
    g.lineWidth = 8;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#26252a";
    g.font = "700 96px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("CONGOS", w / 2, h / 2 + 4);
    g.fillStyle = "#55524c";
    for (const x of [34, w - 34]) {
      g.beginPath();
      g.arc(x, h / 2, 9, 0, 7);
      g.fill();
    }
  });
}

export function createCanal(kit: Kit): Place {
  const group = new THREE.Group();
  const { paint, sheet, rnd } = kit;
  const grain = sheet("#d8d4c8", ["#55534a", "#ffffff", "#8a8270", "#3a3a34"], (g, w) => {
    g.fillStyle = "#4a473e";
    for (let i = 0; i < 260; i++) {
      g.globalAlpha = 0.25 + rnd() * 0.4;
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * w, 1 + rnd() * 4, 1 + rnd() * 3, rnd() * 3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  });
  // The treads are worn smooth: a quieter grain than the walls'.
  const worn = sheet("#e4e0d4", ["#a8a290", "#ffffff", "#c2bcaa"]);
  const stone = paint("#a7a090", { map: worn });
  const riser = paint("#7c7566", { map: worn });
  // The pale, pitted limestone of the walls and the pillar.
  const pale = paint("#d3ccb8", { map: grain });
  const moss = paint("#66743a");
  floor(
    group,
    paint("#ffffff", { map: sheet("#a9a089", ["#6a6250", "#d8d0b4", "#788048"]) }),
    -20,
    20,
    -6,
    14,
    0,
    3,
  );
  const step = (i: number, wide: number, y: number, z: number): void => {
    box(group, riser, [0, y, z], [wide, 0.11, 0.4]);
    box(group, stone, [(rnd() - 0.5) * 0.03, y + 0.11, z + 0.02], [wide + 0.02, 0.05, 0.44]);
    for (let k = 0; k < 3; k++)
      mesh(group, lump(0.02 + rnd() * 0.02, rnd, 0.3, 0), riser, [
        (rnd() - 0.5) * wide,
        y + 0.15,
        z + 0.2 - (i % 2) * 0.1,
      ]);
    // Moss gathers where nobody treads, at the ends of the steps.
    for (let k = 0; k < 4; k++) {
      const s = k % 2 ? 1 : -1;
      const tuft = mesh(group, lump(0.03 + rnd() * 0.04, rnd, 0.35, 0), moss, [
        s * (wide / 2 - 0.08 - rnd() * 0.3),
        y + 0.155,
        z + rnd() * 0.16,
      ]);
      tuft.scale.set(1.6, 0.28, 0.9);
    }
  };
  // Eight wide steps, a landing, then the long narrow flight.
  for (let i = 0; i < 8; i++) {
    step(i, 3.3, i * 0.16, -0.25 - i * 0.4);
    if (i) box(group, riser, [0, 0, -0.25 - i * 0.4], [3.3, i * 0.16, 0.4]);
  }
  box(group, stone, [0, 0, -4.3], [3.3, 1.28, 1.9]);
  const rise = (i: number): number => 1.28 + i * 0.16;
  for (let i = 0; i < 22; i++) {
    step(i, 1.9, rise(i), -5.45 - i * 0.4);
    box(group, riser, [0, 0, -5.45 - i * 0.4], [1.9, rise(i), 0.4]);
    for (const s of [-1, 1]) {
      box(group, pale, [s * 1.12, 0, -5.45 - i * 0.4], [0.3, rise(i) + 0.5, 0.42]);
      box(group, stone, [s * 1.12, rise(i) + 0.5, -5.45 - i * 0.4], [0.36, 0.07, 0.42]);
      if (i % 6 === 0)
        box(group, pale, [s * 1.12, rise(i) + 0.5, -5.45 - i * 0.4], [0.44, 0.36, 0.52]);
    }
  }
  box(group, stone, [0, rise(22) - 0.2, -15], [2.6, 0.2, 1.6]);
  // The banks of the hill on both sides of the stairs.
  const bank = paint("#ffffff", { map: sheet("#8f9a54", ["#5f7a30", "#c2b47a", "#8a7a52"]) });
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(11, 17, 36, 60);
    g.rotateX(-Math.PI / 2);
    g.translate(s * 7.15, 0, -10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i);
      // Against the narrow flight the bank comes in to its walls.
      if (z < -5.3 && Math.abs(p.getX(i)) < 1.75) p.setX(i, s * 1.22);
      const rough = Math.sin(p.getX(i) * 2.3) * Math.sin(z * 1.9) * 0.12;
      const high = Math.min(rise(22), Math.max(0, -z * 0.42 - 0.6));
      p.setY(i, high > 0 ? high + rough : 0.005);
    }
    g.computeVertexNormals();
    mesh(group, g, bank);
  }
  bushes(
    kit,
    group,
    420,
    () => {
      const s = rnd() < 0.5 ? -1 : 1;
      const z = -3 - rnd() * 15;
      return {
        x: s * (1.5 + rnd() * 9),
        y: Math.min(rise(22), Math.max(0, -z * 0.42 - 0.6)) - 0.1,
        z,
        r: 0.2 + rnd() * 0.3,
      };
    },
    undefined,
    5,
  );
  // Earth under the grass where the two flights meet, so that no sky shows through.
  for (const s of [-1, 1]) {
    box(group, bank, [s * 1.75, 0, -5.3], [0.9, 1.45, 3.2]);
    box(group, bank, [s * 1.62, 0, -5.55], [0.68, 1.82, 0.8]);
  }
  // The pillar of the foot, pitted, with its plaque on the face turned to the reader.
  box(group, pale, [PILLAR.x, 0, PILLAR.z], [PILLAR.wide, PILLAR.tall, PILLAR.deep]);
  box(
    group,
    pale,
    [PILLAR.x, PILLAR.tall, PILLAR.z],
    [PILLAR.wide + 0.08, 0.12, PILLAR.deep + 0.08],
  );
  for (let i = 0; i < 90; i++) {
    const x = PILLAR.x + (rnd() - 0.5) * (PILLAR.wide - 0.1);
    const y = rnd() * PILLAR.tall;
    if (Math.abs(x - PLAQUE[0]) < 0.36 && Math.abs(y - PLAQUE[1]) < 0.18) continue;
    mesh(group, lump(0.02 + rnd() * 0.035, rnd, 0.4, 0), i % 3 ? pale : riser, [
      x,
      y,
      PILLAR.z + PILLAR.deep / 2 - 0.005,
    ]).scale.z = 0.35;
  }
  box(group, pale, [PILLAR.x + 1.5, 0, -1.5], [2.1, 0.5, 0.4]);
  mesh(
    group,
    new THREE.PlaneGeometry(0.56, 0.22),
    new THREE.MeshBasicMaterial({ map: plaque(), color: "#e4e2da" }),
    [PLAQUE[0], PLAQUE[1], PILLAR.z + PILLAR.deep / 2 + 0.025],
  );
  // Two black bollard lamps: at the foot on the left, and by the wall of the upper flight.
  const black = paint("#2c2c2e");
  for (const [x, y, z] of [
    [-2.35, 0, -0.2],
    [-1.45, 1.28, -4.9],
  ]) {
    bar(group, black, [x, y, z], [x, y + 0.82, z], 0.075);
    mesh(group, new THREE.CylinderGeometry(0.08, 0.08, 0.13, 16), paint("#e8e2c4"), [
      x,
      y + 0.82,
      z,
    ]);
  }

  bushes(
    kit,
    group,
    130,
    () => {
      const s = rnd() < 0.5 ? -1 : 1;
      const z = -2 - rnd() * 12;
      return {
        x: s * (2.6 + rnd() * 5),
        y: Math.max(0, -z * 0.42 - 0.6),
        z,
        r: 0.25 + rnd() * 0.55,
      };
    },
    undefined,
    6,
  );
  // Bougainvillea on the left.
  const flower = new THREE.MeshBasicMaterial({ color: "#d9367c", side: THREE.DoubleSide });
  bushes(
    kit,
    group,
    14,
    () => ({
      x: -3.1 - rnd() * 1.1,
      y: rnd() * 0.7,
      z: -1.4 - rnd(),
      r: 0.4,
    }),
    undefined,
    6,
  );
  scatter(group, new THREE.CircleGeometry(0.06, 5), flower, 260, (_i, d) => {
    d.position.set(-3 - rnd() * 1.4, 0.4 + rnd() * 1.1, -1 - rnd() * 1.2);
    d.rotation.set(rnd() - 0.5, rnd() - 0.5, rnd() * 3);
  });
  furnishCanal(kit, group, pale, rise(22));
  // The great trees.
  const bark = paint("#7a6248");
  const leaf = paint("#4a7a2e", { side: THREE.DoubleSide });
  const tuft = rosette(18, 0.85, 0.34, 0.5, rnd);
  for (const [x, z, h] of [
    [8.5, -10, 5.4],
    [-6.5, -10, 5.4],
    [7, -13, 6.2],
    [-4.5, -16, 6],
  ]) {
    const ground = Math.max(0, -z * 0.42 - 0.6);
    bar(group, bark, [x, ground - 0.3, z], [x - 0.2, ground + h * 0.6, z], 0.2, 0.1);
    scatter(group, tuft, leaf, 90, (_i, d) => {
      const a = rnd() * 6.3;
      const r = Math.sqrt(rnd()) * 2.3;
      d.position.set(
        x + Math.cos(a) * r,
        ground + h * 0.75 + (rnd() - 0.5) * 2,
        z + Math.sin(a) * r,
      );
      d.rotation.y = rnd() * 6.3;
    });
  }
  const map = puffTexture();
  for (let i = 0; i < 16; i++) {
    const sprite = puffSprite(map);
    sprite.position.set(-50 + i * 7 + rnd() * 6, 26 + rnd() * 10, -110);
    sprite.scale.set(14, 6, 1);
    sprite.material.opacity = 0.6;
    group.add(sprite);
  }
  return { group, update: () => undefined };
}
