// What surrounds the stairs of Petit-Canal, after photographs of the site: a breadfruit tree with its
// great lobed leaves over the pillar, the road and the memorial beyond it, limestone showing in the grass, and
// at the head of the stairs the terrace walls and a white house.

import * as THREE from "three";
import { bushes } from "./land";
import { bar, box, floor, lump, mesh, rosette, scatter, type Kit, type P3 } from "../kit";
import { buildMemorial } from "./memorial";

/** One breadfruit leaf, a metre long, lying flat along x: deep lobes and a pointed tip. */
function breadfruitLeaf(): THREE.BufferGeometry {
  const edge: [number, number][] = [
    [0.12, 0.08],
    [0.3, 0.3],
    [0.34, 0.12],
    [0.52, 0.34],
    [0.56, 0.13],
    [0.74, 0.27],
    [0.77, 0.09],
    [1, 0],
  ];
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  for (const [x, y] of edge) shape.lineTo(x, y);
  for (const [x, y] of [...edge].reverse().slice(1)) shape.lineTo(x, -y);
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    // The leaf sags towards its tip and folds a little along its rib.
    p.setY(i, 0.12 * x - 0.3 * x * x + Math.abs(p.getZ(i)) * 0.25);
  }
  g.computeVertexNormals();
  return g;
}

/** A trunk forking low, its head of broad leaves centred on `crown`. */
function breadfruit(kit: Kit, parent: THREE.Object3D, foot: P3, crown: P3, reach: number): void {
  const { paint, rnd } = kit;
  const bark = paint("#6f5c48");
  const fork: P3 = [foot[0], foot[1] + (crown[1] - foot[1]) * 0.45, foot[2]];
  bar(parent, bark, foot, fork, 0.17, 0.12);
  for (const [dx, dz] of [
    [-0.7, 0.2],
    [0.6, -0.3],
    [0.1, 0.5],
  ])
    bar(parent, bark, fork, [crown[0] + dx, crown[1], crown[2] + dz], 0.1, 0.05);
  const tones = ["#2f6a24", "#44832c", "#5d9b34", "#7ab03e"];
  const leaf = paint("#ffffff", { side: THREE.DoubleSide });
  scatter(parent, breadfruitLeaf(), leaf, 620, (i, d, color) => {
    // Leaves gather on the outside of a squat ball.
    const a = rnd() * Math.PI * 2;
    const up = rnd() * 2 - 1;
    const out = (0.55 + rnd() * 0.45) * reach;
    const flat = Math.sqrt(1 - up * up);
    d.position.set(
      crown[0] + Math.cos(a) * flat * out,
      crown[1] + up * out * 0.75,
      crown[2] + Math.sin(a) * flat * out * 0.8,
    );
    d.rotation.set((rnd() - 0.5) * 0.7, -a + (rnd() - 0.5), -0.2 - rnd() * 0.5);
    d.scale.setScalar(0.42 + rnd() * 0.3);
    color.set(tones[Math.min(3, Math.floor((up + 1) * 1.5 + (i % 2)))]);
  });
}

/** A white house with a low roof, its windows towards the stairs, and a railing before it. */
function house(kit: Kit, parent: THREE.Object3D, at: P3): void {
  const { paint } = kit;
  const [x, y, z] = at;
  const wall = paint("#efe9da");
  const roof = paint("#b06a4e");
  const dark = paint("#4d5c66");
  const rail = paint("#5f8f86");
  box(parent, wall, [x, y, z], [3.4, 1.9, 2.2]);
  for (const s of [-1, 1])
    box(parent, roof, [x, y + 1.98, z + s * 0.6], [3.7, 0.12, 1.45], [s * 0.42, 0, 0]);
  for (const dx of [-1.05, 0, 1.05])
    box(parent, dark, [x + dx, y + 0.65, z + 1.11], [0.5, 0.75, 0.04]);
  // The little belfry of the house, with its rounded cap.
  for (const [dx, dz] of [
    [-0.3, -0.3],
    [0.3, -0.3],
    [-0.3, 0.3],
    [0.3, 0.3],
  ])
    box(parent, wall, [x - 0.6 + dx, y + 2.1, z + dz], [0.14, 1, 0.14]);
  box(parent, wall, [x - 0.6, y + 1.9, z], [0.86, 0.45, 0.86]);
  box(parent, wall, [x - 0.6, y + 3.1, z], [0.86, 0.14, 0.86]);
  mesh(parent, new THREE.SphereGeometry(0.4, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), wall, [
    x - 0.6,
    y + 3.24,
    z,
  ]);
  for (let i = 0; i <= 14; i++) box(parent, rail, [x - 2 + i * 0.29, y, z + 2], [0.04, 0.62, 0.04]);
  box(parent, rail, [x - 2 + 7 * 0.29, y + 0.62, z + 2], [4.1, 0.06, 0.06]);
}

/**
 * What lies between the stairs and the memorial, and beyond it: the low wall along the foot of the
 * hill, the road, the lawn with its paved approach and the great trees of the park.
 */
function square(kit: Kit, parent: THREE.Object3D, stone: THREE.Material): void {
  const { paint, sheet, rnd } = kit;
  const road = paint("#ffffff", { map: sheet("#8d8c8a", ["#6e6d6c", "#b4b2ae"]) });
  const lawn = paint("#ffffff", { map: sheet("#86a04a", ["#5f7a30", "#b4be6a"]) });
  floor(parent, road, -26, 26, 3.6, 6.2, 0.004, 1);
  floor(parent, lawn, -40, 40, 6.2, 52, 0.006, 8);
  // The straight road that runs from the foot of the stairs to the sea.
  floor(parent, road, -1.7, 1.7, 6.2, 52, 0.009, 4);
  floor(parent, paint("#2f8fb0"), -140, 140, 52, 220, 0.002, 1);
  for (let i = 0; i < 34; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (side > 0 ? 11 + rnd() * 16 : 4.5 + rnd() * 20);
    const z = 12 + rnd() * 34;
    bushes(
      kit,
      parent,
      26,
      () => ({
        x: x + (rnd() - 0.5) * 3.4,
        y: rnd() * 2.6,
        z: z + (rnd() - 0.5) * 3,
        r: 0.6 + rnd() * 0.8,
      }),
      ["#2f5a26", "#3f6e2a", "#4f7f30"],
      6,
    );
  }
  const pave = paint("#d9cbae");
  floor(parent, pave, 4.2, 7.8, 6.2, 7.5, 0.012, 1);
  for (let i = 0; i < 12; i++)
    box(
      parent,
      paint("#a9705a"),
      [5.05 + (i % 4) * 0.62, 0.008, 6.45 + Math.floor(i / 4) * 0.36],
      [0.56, 0.01, 0.3],
    );
  box(parent, stone, [8.6, 0, -0.9], [10, 0.55, 0.45]);
  box(parent, stone, [-10, 0, -0.9], [10, 0.55, 0.45]);
  const bark = paint("#6b5440");
  const leaf = paint("#3f6e2a", { side: THREE.DoubleSide });
  const tuft = rosette(14, 0.9, 0.34, 0.5, rnd);
  for (const [x, z, h] of [
    [-3, 20, 5],
    [2, 27, 6.5],
    [11, 26, 6],
    [15, 18, 5.4],
    [13, 30, 7],
    [20, 25, 6],
    [-10, 26, 6],
  ]) {
    bar(parent, bark, [x, 0, z], [x + 0.2, h * 0.6, z], 0.24, 0.12);
    scatter(parent, tuft, leaf, 110, (_i, d) => {
      const a = rnd() * 6.3;
      const r = Math.sqrt(rnd()) * 2.8;
      d.position.set(x + Math.cos(a) * r, h * 0.75 + (rnd() - 0.5) * 2.4, z + Math.sin(a) * r);
      d.rotation.y = rnd() * 6.3;
    });
  }
  // Two street lamps by the road.
  const post = paint("#b9bcc0");
  for (const x of [-5.5, 11]) {
    bar(parent, post, [x, 0, 3.4], [x, 4.6, 3.4], 0.06);
    box(parent, post, [x, 4.6, 3.55], [0.16, 0.14, 0.4]);
  }
}

export function furnishCanal(
  kit: Kit,
  group: THREE.Group,
  stone: THREE.Material,
  top: number,
): void {
  const { rnd } = kit;
  breadfruit(kit, group, [3.4, 0, -2.3], [3.15, 3.05, -2.5], 1.55);
  breadfruit(kit, group, [6.6, 1.6, -7], [6, 4.6, -7], 1.7);
  buildMemorial(kit, group);
  square(kit, group, stone);
  // The terrace walls on either side of the head of the stairs.
  for (const s of [-1, 1]) {
    box(group, stone, [s * 2.3, top - 0.5, -14.3], [2.4, 1.3, 0.6]);
    box(group, stone, [s * 2.3, top + 0.8, -14.3], [2.56, 0.14, 0.72]);
    box(group, stone, [s * 1.28, top - 0.3, -14.1], [0.46, 1.5, 0.56]);
  }
  house(kit, group, [4.4, top + 0.7, -17]);
  // Limestone showing through the grass of the banks.
  for (let i = 0; i < 46; i++) {
    const s = i % 3 === 0 ? 1 : -1;
    const z = -3.4 - rnd() * 10;
    const x = s * (1.55 + rnd() * rnd() * 4);
    const r = 0.1 + rnd() * 0.24;
    const rock = mesh(group, lump(r, rnd, 0.24, 1), stone, [x, Math.max(0, -z * 0.42 - 0.6), z]);
    rock.scale.set(1.3, 0.7, 1);
  }
}
