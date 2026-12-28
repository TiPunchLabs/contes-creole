// The memorial to the unknown slave, after photographs of the site: across the road from the stairs,
// in the lawn, its front turned to them. A white marble plinth bears a tall dark drum on a grassed
// mound, with a flight of tiled steps and sloping walls before it and two tiled ramps behind. The
// plaque shows lines only: no inscription is made up.

import * as THREE from "three";
import { painted } from "@shared/people/canvases";
import { bar, box, mesh, type Kit, type P3 } from "../kit";
import { bushes } from "./land";

/** The middle of the plinth, at the foot of the mound. */
export const MEMORIAL: P3 = [6, 0, 10.5];

function marble(): THREE.Texture {
  return painted(256, 256, (g, w, h) => {
    g.fillStyle = "#f1efe9";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#c2bdb4";
    for (let i = 0; i < 14; i++) {
      let x = (i * 83) % w;
      let y = (i * 47) % h;
      g.lineWidth = 1 + (i % 3);
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++)
        g.lineTo((x += 18 + ((i + k) % 3) * 9), (y += ((i * k) % 5) * 9 - 16));
      g.stroke();
    }
  });
}

function inscription(): THREE.Texture {
  return painted(256, 300, (g, w, h) => {
    g.fillStyle = "#3b4048";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#c9a766";
    g.lineWidth = 6;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.lineWidth = 7;
    g.setLineDash([16, 7, 30, 7, 9, 7]);
    for (let i = 0; i < 10; i++) {
      const inset = 36 + (i % 3) * 14;
      g.beginPath();
      g.moveTo(inset, 40 + i * 24);
      g.lineTo(w - inset, 40 + i * 24);
      g.stroke();
    }
  });
}

export function buildMemorial(kit: Kit, parent: THREE.Object3D): void {
  const { paint, sheet } = kit;
  const group = new THREE.Group();
  group.position.set(...MEMORIAL);
  parent.add(group);
  const tile = paint("#9a6650");
  const edge = paint("#b98266");
  const wall = paint("#ead2ba");
  const grass = paint("#ffffff", { map: sheet("#7f9c46", ["#5f7a30", "#a9b860"]) });
  const white = paint("#ffffff", { map: marble() });
  const dark = paint("#3a221c");
  const skin = paint("#e6dccb");
  const red = paint("#8e3426");

  /** A profile drawn in the (z, y) plane, given a thickness across x. */
  const slab = (
    profile: [number, number][],
    thick: number,
    x: number,
    material: THREE.Material,
  ): void => {
    const shape = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
    g.rotateY(-Math.PI / 2);
    mesh(group, g, material, [x + thick / 2, 0, 0]);
  };

  // Seven tiled steps up to the landing.
  for (let i = 0; i < 7; i++) {
    const y = i * 0.15;
    const z = -2.6 + i * 0.3;
    box(group, tile, [0, 0, z + 0.15], [2.3, y + 0.11, 0.3]);
    box(group, edge, [0, y + 0.11, z + 0.13], [2.32, 0.04, 0.34]);
  }
  box(group, white, [0, 0, 0.45], [2.6, 1.05, 1.9]);
  for (const s of [-1, 1]) {
    // The walls beside the steps, with their tiled coping.
    slab(
      [
        [-3, 0],
        [-0.5, 0],
        [-0.5, 1.3],
        [-3, 0.3],
      ],
      0.32,
      s * 1.32,
      wall,
    );
    bar(group, edge, [s * 1.32, 0.33, -3], [s * 1.32, 1.33, -0.5], 0.12);
    // Behind, the white walls that carry the two tiled ramps.
    slab(
      [
        [1.4, 0],
        [3.6, 0],
        [1.4, 1.05],
      ],
      0.3,
      s * 1.1,
      white,
    );
    bar(group, tile, [s * 1.1, 1.08, 1.4], [s * 1.1, 0.06, 3.55], 0.17, 0.17);
    // The grass of the mound.
    const bank = new THREE.Shape([
      new THREE.Vector2(s * 1.3, 0),
      new THREE.Vector2(s * 3.4, 0),
      new THREE.Vector2(s * 1.3, 1),
    ]);
    mesh(
      group,
      new THREE.ExtrudeGeometry(bank, { depth: 2.2, bevelEnabled: false }),
      grass,
      [0, 0, -0.8],
    );
  }

  // The plinth, narrowing, with its plaque on the face turned to the stairs.
  const plinth = new THREE.CylinderGeometry(0.88, 1.2, 1.1, 4, 1);
  plinth.rotateY(Math.PI / 4);
  mesh(group, plinth, white, [0, 1.6, 0.45]);
  box(group, white, [0, 2.15, 0.45], [1.36, 0.13, 1.36]);
  const lean = Math.atan((0.32 * 0.707) / 1.1);
  const face = mesh(
    group,
    new THREE.PlaneGeometry(0.66, 0.74),
    new THREE.MeshBasicMaterial({ map: inscription() }),
    [0, 1.58, 0.45 - (1.04 * 0.707 + 0.02)],
  );
  face.rotation.set(lean, Math.PI, 0, "YXZ");
  face.rotation.x = -lean;
  // The drum: its foot, its deep bowl, the skin tied over it.
  const turned = (profile: [number, number][], material: THREE.Material): void => {
    const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
    mesh(group, new THREE.LatheGeometry(points, 32), material, [0, 2.28, 0.45]);
  };
  turned(
    [
      [0.38, 0],
      [0.2, 0.16],
      [0.16, 0.9],
      [0.22, 1.02],
      [0.55, 1.35],
      [0.72, 1.72],
      [0.76, 2.02],
    ],
    dark,
  );
  turned(
    [
      [0.78, 1.98],
      [0.8, 2.28],
      [0.7, 2.36],
      [0, 2.38],
    ],
    skin,
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.cos(a);
    const z = Math.sin(a);
    bar(group, red, [x * 0.7, 4.44, z * 0.7 + 0.45], [x * 0.96, 4.48, z * 0.96 + 0.45], 0.05);
  }
  // Low greenery on the mound.
  bushes(
    kit,
    group,
    110,
    (i) => {
      const x = 1.55 + kit.rnd() * 1.6;
      return {
        x: (i % 2 ? 1 : -1) * x,
        y: Math.max(0, (3.4 - x) / 2.1) * 0.9,
        z: -0.8 + kit.rnd() * 2.2,
        r: 0.14 + kit.rnd() * 0.12,
      };
    },
    undefined,
    6,
  );
}
